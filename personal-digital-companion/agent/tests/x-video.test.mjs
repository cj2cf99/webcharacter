// X 视频下载核心：用模拟进程核对链接、命名、调度、超时、续传、更新门禁、归档、Cookie 与重启恢复。
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PassThrough} from 'node:stream';
import test from 'node:test';
import {createXVideo,parseXUrl,sanitizeName,defaultName,stampedName,newerVersion,parseCookies} from '../../desktop/x-video.mjs';
import {attachXVideo} from '../../desktop/x-video-host.mjs';
import {createReminderChecks} from '../../desktop/reminder-checks.mjs';
import {createDesktopTasks} from '../../desktop/task-lifecycle.mjs';
import worker from '../worker.mjs';
import {initializeDatabase,openTestDatabase} from './sqlite-d1.mjs';

const wait=(ms=15)=>new Promise(done=>setTimeout(done,ms));
const stamped=name=>name+'_2026-11-28_210000';// 测试时钟固定在东京时间这一秒
async function until(check,label){
  for(let i=0;i<200;i++){if(check())return;await wait(5);}
  assert.fail('等待超时：'+label);
}
const link=n=>`https://x.com/someone/status/${1000+n}`;
const COOKIES=['# Netscape HTTP Cookie File',
  '#HttpOnly_.x.com\tTRUE\t/\tTRUE\t0\tauth_token\tfake-auth',
  '.x.com\tTRUE\t/\tTRUE\t4102444800\tct0\tfake-ct0',
  '.example.com\tTRUE\t/\tTRUE\t0\tsession\tother-site'].join('\n');

// 模拟 yt-dlp / ffmpeg：进程由测试控制何时结束。
function world({version='2026.11.23',latest='2026.11.23',fetchFails=false,ytDlp=true,limit,encryption=true,thumbFails=false,holdThumb=false,openError='',fetchArticle,notify}={}){
  const base=mkdtempSync(join(tmpdir(),'feiyue-xv-')),profile=join(base,'profile'),root=join(base,'Xdownload');
  const state={version,latest,fetchFails,ytDlp,fetches:0,clock:Date.parse('2026-11-28T12:00:00Z'),downloads:[],updates:[],thumbs:[],killed:[],notices:[],opened:[],shown:[],changes:0};
  let pid=100;
  function spawn(command,args,options){
    const child=new EventEmitter();
    child.pid=++pid;child.stdout=new PassThrough();child.stderr=new PassThrough();child.done=false;
    child.exit=(code=0)=>{
      if(child.done)return;child.done=true;
      child.stdout.end();child.stderr.end();
      setImmediate(()=>child.emit('close',code));
    };
    const record={child,args,options};
    if(command==='fake-ffmpeg'){
      if(holdThumb)state.thumbs.push(record);
      else setImmediate(()=>{if(!thumbFails)writeFileSync(args.at(-1),'jpg');child.exit(thumbFails?1:0);});
    }else if(args.includes('--version')){
      setImmediate(()=>{child.stdout.write(state.version+'\n');child.exit(0);});
    }else if(args.includes('-U')){
      state.updates.push(record);
    }else{
      record.url=args.at(-1);record.dir=args[args.indexOf('-P')+1];
      const at=args.indexOf('--cookies');
      record.cookie=at<0?null:{file:args[at+1],text:readFileSync(args[at+1],'utf8')};
      record.progress=(...fields)=>child.stdout.write(['XVP',...fields].join('|')+'\n');
      record.finish=(count=1,code=0)=>{
        mkdirSync(record.dir,{recursive:true});
        for(let i=1;i<=count;i++){
          const path=join(record.dir,`part-${i}.mp4`);
          writeFileSync(path,'video '+i);
          child.stdout.write(`XVF|${i}|${i*3}|${path}\n`);
        }
        child.exit(code);
      };
      record.fail=line=>{child.stderr.write(line+'\n');child.exit(1);};
      state.downloads.push(record);
    }
    return child;
  }
  const kill=pid=>{
    if(!pid)return;
    state.killed.push(pid);
    for(const row of [...state.downloads,...state.updates,...state.thumbs])if(row.child.pid===pid)row.child.exit(1);
  };
  const safeStorage={isEncryptionAvailable:()=>encryption,encryptString:text=>Buffer.from('enc:'+Buffer.from(text).toString('base64')),
    decryptString:buffer=>Buffer.from(String(buffer).slice(4),'base64').toString()};
  const make=()=>createXVideo({profile,downloadRoot:root,safeStorage,spawn,kill,fetchArticle,
    tools:()=>({ytDlp:state.ytDlp?'fake-yt-dlp':'',ffmpeg:'fake-ffmpeg'}),
    fetcher:async()=>{state.fetches++;if(state.fetchFails)throw Error('offline');return Response.json({tag_name:state.latest});},
    notify:notify??(notice=>state.notices.push(notice)),onChange:()=>state.changes++,openPath:async path=>{state.opened.push(path);return openError;},
    showItem:path=>state.shown.push(path),now:()=>state.clock++,...(limit&&{runLimit:limit})});
  const core=make();
  return {core,state,base,profile,root,make,clean:()=>{core.close();rmSync(base,{recursive:true,force:true});}};
}
const tasks=w=>w.core.snapshot().tasks;
const byUrl=(w,n)=>w.state.downloads.filter(row=>row.url.endsWith(String(1000+n)));

test('云端 X 任务经提交号、任一电脑自动领取后，分流到视频和文章并回传本地登记回执',async t=>{
  const w=world({latest:'2026.11.29',fetchArticle:async({url})=>{
    assert.equal(url,'https://x.com/i/article/932');
    return {author:'测试作者',title:'测试文章',text:'文章正文',media:[],replies:[]};
  }});
  const db=openTestDatabase();
  initializeDatabase(db.sqlite);
  db.sqlite.exec(readFileSync(new URL('../seeds/tasklist-x-download.sql',import.meta.url),'utf8'));
  const request=(path,options={})=>worker.fetch(new Request('https://test.invalid'+path,{
    ...options,headers:{...options.headers,Authorization:'Bearer test'}}),{DB:db.DB,API_TOKEN:'test'});
  const post=(path,body)=>request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const submit=async params=>{
    const {submission_id}=await (await post('/api/task-submissions',{})).json();
    return post('/api/tasks',{type:'pc.x.download',target_device_id:'all',submission_id,params});
  };
  const reports=[];
  const desktop=await createDesktopTasks({profile:w.profile,request,enqueueXDownload:w.core.enqueue,
    dialog:{async showMessageBox(options){reports.push(options);return {response:0};}}});
  t.after(async()=>{await desktop.stop();db.close();w.clean();});
  assert.equal((await submit({url:'https://x.com.example.org/a/status/1'})).status,400);
  assert.equal((await submit({name:'无 URL'})).status,400);
  await desktop.pollOnce(); // 注册测试电脑。
  const video=await submit({url:link(90)+'/video/1?s=20'});
  const article=await submit({url:'https://x.com/i/article/932',name:'帖子 932'});
  assert.equal(video.status,201);
  assert.equal(article.status,201);
  const videoTask=await video.json(),articleTask=await article.json();
  assert.equal(videoTask.status,'PENDING');
  assert.equal(videoTask.target_device_id,'all');
  w.core.importCookies(COOKIES);
  await desktop.pollOnce();
  await desktop.settled();
  const details=async id=>(await (await request('/api/tasks/'+id)).json());
  const receivedVideo=await details(videoTask.task_id),receivedArticle=await details(articleTask.task_id);
  assert.equal(receivedVideo.status,'COMPLETED');
  assert.equal(receivedArticle.status,'COMPLETED');
  assert.equal(receivedVideo.result.status,'queued');
  assert.equal(receivedArticle.result.status,'queued');
  assert.deepEqual(reports,[]);
  assert.equal(w.state.updates.length,0);
  assert.equal(w.state.downloads[0].url,link(90));
  assert.match(tasks(w).find(task=>task.url===link(90)).name,/^2026-11-28_21/);
  w.state.downloads[0].finish();
  await until(()=>w.state.notices.filter(notice=>notice.kind==='x-download').length===2,'视频和文章成品');
  const catalog=JSON.parse(readFileSync(join(w.root,'catalog.json'),'utf8'));
  const savedArticle=catalog.items.find(item=>item.kind==='article');
  assert.match(readFileSync(join(w.root,savedArticle.dir,'article.md'),'utf8'),/文章正文/);
  assert.equal(savedArticle.name,stamped('帖子 932'));
  const existingArticle=await (await submit({url:'https://x.com/i/article/932'})).json();
  await desktop.pollOnce();
  await desktop.settled();
  assert.deepEqual((await details(existingArticle.task_id)).result,{status:'exists'});
});

async function cloud(w,{count,seeds=[],intercept=()=>null,...options}){
  const db=openTestDatabase();
  initializeDatabase(db.sqlite);
  for(const seed of ['tasklist-x-download.sql',...seeds])db.sqlite.exec(readFileSync(new URL('../seeds/'+seed,import.meta.url),'utf8'));
  const request=async(path,init={})=>{
    await wait(30);
    return intercept(path)??worker.fetch(new Request('https://test.invalid'+path,{...init,headers:{...init.headers,Authorization:'Bearer test'}}),{DB:db.DB,API_TOKEN:'test'});
  };
  const post=(path,body)=>request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const desktop=await createDesktopTasks({profile:w.profile,request,enqueueXDownload:w.core.enqueue,dialog:{async showMessageBox(){return {response:0};}},...options});
  await desktop.pollOnce();
  for(let n=1;n<=count;n++){
    const {submission_id}=await (await post('/api/task-submissions',{})).json();
    assert.equal((await post('/api/tasks',{type:'pc.x.download',target_device_id:'all',submission_id,params:{url:link(n)}})).status,201);
  }
  return {desktop,db,post};
}

test('插件选择类型后由任一电脑领取，同一帖子可归档正文或保存多段视频，时间名只保留一次',async t=>{
  const url=link(97),name='2026-11-29_151612';
  const w=world({fetchArticle:async input=>{
    assert.equal(input.url,url);
    return {author:'测试作者',title:'插件文章',text:'插件文章正文',media:[],replies:[]};
  }});
  const {desktop,db,post}=await cloud(w,{count:0});
  t.after(async()=>{await desktop.stop();db.close();w.clean();});
  w.core.importCookies(COOKIES);
  for(const kind of ['article','video']){
    const {submission_id}=await (await post('/api/task-submissions',{})).json();
    const response=await post('/api/tasks',{type:'pc.x.download',target_device_id:'all',submission_id,params:{url,name,kind}});
    assert.equal(response.status,201);
  }
  await desktop.pollOnce();
  await desktop.settled();
  await until(()=>byUrl(w,97).length===1,'视频实际开始');
  byUrl(w,97)[0].finish(3);
  await until(()=>w.state.notices.filter(notice=>notice.kind==='x-download').length===2,'归档及视频成品');
  const catalog=JSON.parse(readFileSync(join(w.root,'catalog.json'),'utf8'));
  assert.deepEqual(catalog.items.map(item=>item.name),[name,name]);
  for(const part of [1,2,3])assert.ok(existsSync(join(w.root,`${name}-${part}.mp4`)));
  assert.deepEqual(db.sqlite.prepare('SELECT status FROM tasks ORDER BY task_id').all().map(row=>row.status),['COMPLETED','COMPLETED']);
});

test('云端登记写盘失败时不留下虚假重复任务，旧失败项保持可重试',async t=>{
  const w=world();
  const temp=join(w.profile,'x-video','state.json.tmp');
  t.after(()=>{rmSync(temp,{recursive:true,force:true});w.clean();});
  const input={url:link(99),source:'cloud'};
  const readState=()=>JSON.parse(readFileSync(join(w.profile,'x-video','state.json'),'utf8')).tasks;
  await w.core.checkVersion();
  mkdirSync(temp);
  await assert.rejects(w.core.enqueue(input));
  await assert.rejects(w.core.enqueue(input));
  assert.deepEqual(tasks(w),[]);
  rmSync(temp,{recursive:true});
  assert.equal((await w.core.enqueue(input)).status,'queued');
  assert.equal(readState().length,1);
  byUrl(w,99)[0].fail('ERROR: Connection reset');
  await until(()=>readState()[0]?.state==='failed','失败状态落盘');
  mkdirSync(temp);
  await assert.rejects(w.core.enqueue({...input,name:'重试'}));
  assert.equal(tasks(w)[0].state,'failed');
  assert.equal(byUrl(w,99).length,1);
  rmSync(temp,{recursive:true});
  assert.equal((await w.core.enqueue({...input,name:'重试'})).status,'retried');
  assert.match(readState()[0].name,/^重试_/);
});

test('正式旧资料中的待确认更新任务可在用户选择跳过后继续',async t=>{
  const w=world({ytDlp:false,latest:'2026.11.30'});
  let reopened;
  t.after(()=>{reopened?.close();w.clean();});
  await w.core.enqueue({url:link(98),source:'cloud'});
  w.core.close();
  const file=join(w.profile,'x-video','state.json');
  const state=JSON.parse(readFileSync(file,'utf8'));
  Object.assign(state.tasks[0],{state:'confirm',source:'ui',reason:''});
  writeFileSync(file,JSON.stringify(state));
  w.state.ytDlp=true;
  reopened=w.make();
  await reopened.checkVersion();
  assert.equal(reopened.snapshot().tasks[0].state,'confirm');
  assert.equal(w.state.downloads.length,0);
  reopened.decideUpdate('skip');
  await until(()=>byUrl(w,98).length===1,'旧任务在用户确认后恢复下载');
});

test('一轮轮询接完多条 X 任务，网络有延迟或某条被别处领走也不用等下一轮',async t=>{
  const w=world();
  let rejected=0;
  const {desktop,db}=await cloud(w,{count:4,intercept:path=>path.endsWith('/claim')&&!rejected++
    ?Response.json({error:{code:'ALREADY_CLAIMED',message:'已被领取'}},{status:409}):null});
  t.after(async()=>{await desktop.stop();db.close();w.clean();});
  await desktop.pollOnce();
  await desktop.settled();
  assert.equal(rejected,4);
  assert.equal(tasks(w).length,3);
  const listed=(await (await worker.fetch(new Request('https://test.invalid/api/task-overview',{headers:{Authorization:'Bearer test'}}),
    {DB:db.DB,API_TOKEN:'test',companionBrowser:true})).json()).tasks;
  assert.equal(listed.length,4);
  assert.ok(listed.every(row=>row.custom_name===null));
});

test('X 下载登记不等登记批次，也不排在等待中的其它任务后面',async t=>{
  const w=world(),batch=Promise.withResolvers();
  let waits=0;
  const {desktop,db,post}=await cloud(w,{count:0,seeds:['tasklist-pc.sql'],
    beforeExecute:()=>{waits++;return batch.promise;},generateImage:async()=>({})});
  t.after(async()=>{batch.resolve();await desktop.settled();await desktop.stop();db.close();w.clean();});
  const add=async(type,params)=>{
    const {submission_id}=await (await post('/api/task-submissions',{})).json();
    assert.equal((await post('/api/tasks',{type,target_device_id:'all',submission_id,params})).status,201);
  };
  await add('pc.image.generate',{prompt:'等待中的生图'});
  await desktop.pollOnce(); // 生图任务停在登记批次后面。
  await until(()=>waits===1,'生图等待登记批次');
  for(const n of [1,2,3])await add('pc.x.download',{url:link(n)});
  await desktop.pollOnce();
  assert.equal(tasks(w).length,3);
  assert.equal(waits,1);
});

test('云端任务缺引擎时留在队列等待，恢复后开始；文章缺 Cookie 记为失败并可续办',async t=>{
  const w=world({ytDlp:false,fetchArticle:async()=>({})});
  t.after(w.clean);
  assert.equal((await w.core.enqueue({url:link(91),source:'cloud'})).status,'queued');
  assert.equal(tasks(w)[0].state,'queued');
  assert.equal(w.state.downloads.length,0);
  w.state.ytDlp=true;
  w.core.kick();
  assert.equal(w.state.downloads.length,1);
  await w.core.enqueue({url:'https://x.com/i/article/933',kind:'article',source:'cloud'});
  await until(()=>tasks(w).some(task=>task.kind==='article'&&task.state==='failed'),'缺 Cookie');
  assert.match(tasks(w).find(task=>task.kind==='article').error,/Cookie/);
});

test('链接校验、命名清理、版本比较',()=>{
  assert.deepEqual(parseXUrl(' https://twitter.com/Some_User/status/123456/video/1?s=20 '),{id:'123456',user:'Some_User',url:'https://x.com/Some_User/status/123456'});
  assert.equal(parseXUrl('https://x.com/i/web/status/99').url,'https://x.com/i/web/status/99');
  assert.equal(parseXUrl('https://mobile.x.com/a/status/5').id,'5');
  for(const bad of ['','x.com/a/status/1','https://x.com/a','https://x.com.evil.com/a/status/1','ftp://x.com/a/status/1','https://x.com/a/status/abc','https://x.com/a/status/12abc','--exec calc'])
    assert.equal(parseXUrl(bad),null,bad);
  assert.equal(sanitizeName(' 猫:踩/奶?*"<>|.mp4 '),'猫_踩_奶______');
  assert.equal(sanitizeName('..  .'),'');
  assert.equal(sanitizeName('CON'),'_CON');
  assert.equal(sanitizeName('..\\..\\evil'),'_.._evil');
  assert.equal([...sanitizeName('长'.repeat(300))].length,100);
  assert.equal(defaultName(Date.parse('2026-11-28T15:00:05Z')),'2026-11-29_000005');
  assert.equal(newerVersion('2026.11.23','2026.11.20'),true);
  assert.equal(newerVersion('2026.11.23','2026.11.23'),false);
  assert.equal(newerVersion('2026.11.23','2026.11.23.2320'),false);
  assert.equal(newerVersion('2027.1.2','2026.12.30'),true);
  const at=Date.parse('2026-11-28T12:00:00Z');
  assert.equal(stampedName('猫咪.mp4',at),stamped('猫咪'));
  assert.equal(stampedName(' . ',at),'');
  const long=stampedName('长'.repeat(200),at);
  assert.equal([...long].length,100);
  assert.equal(sanitizeName(long),long,'建目录再次清理时不截掉时间');
  assert.ok(long.endsWith(stamped('')));
});

test('提交前提：无效链接、缺引擎、盘不可用；在途同链接不重复占槽',async()=>{
  const w=world();
  assert.equal((await w.core.enqueue({url:'https://youtube.com/x'})).status,'invalid');
  w.state.ytDlp=false;
  await assert.rejects(w.core.enqueue({url:link(1)}),/yt-dlp/);
  assert.equal(w.core.snapshot().engine.ready,false);
  w.state.ytDlp=true;
  const missingDisk=createXVideo({profile:join(w.base,'p2'),downloadRoot:'Q:\\Xdownload',tools:()=>({ytDlp:'fake',ffmpeg:''}),safeStorage:null});
  if(!existsSync('Q:\\')){
    await assert.rejects(missingDisk.enqueue({url:link(1)}),/盘不可用/);
    assert.equal(missingDisk.snapshot().disk.ready,false);
  }
  missingDisk.close();
  assert.equal((await w.core.enqueue({url:link(1),name:'甲'})).status,'queued');
  const again=await w.core.enqueue({url:'https://twitter.com/other/status/1001'});
  assert.equal(again.status,'duplicate');
  assert.equal(tasks(w).length,1);
  const [a,b]=await Promise.all([w.core.enqueue({url:link(2)}),w.core.enqueue({url:link(2)})]);
  assert.deepEqual([a.status,b.status].sort(),['duplicate','queued']);
  w.clean();
});

test('最多 3 路并行，完成后按顺序补位；收尾移动、重名加序号、多段编号、缩略图与提醒',async()=>{
  const w=world();
  mkdirSync(w.root,{recursive:true});
  writeFileSync(join(w.root,stamped('同名')+'.mp4'),'old');
  for(let n=1;n<=5;n++)await w.core.enqueue({url:link(n),name:n<3?'同名':'片'+n});
  await until(()=>w.state.downloads.length===3,'三路启动');
  assert.equal(w.core.snapshot().occupied,3);
  assert.deepEqual(tasks(w).map(t=>t.state),['running','running','running','queued','queued']);
  const first=w.state.downloads[0];
  assert.equal(first.args.at(-2),'--');
  assert.ok(first.args.includes('--ignore-config')&&first.args.includes('--no-update')&&!first.args.includes('-U'));
  assert.ok(first.options.env.TEMP.startsWith(first.dir));
  first.finish(1);
  await until(()=>w.state.downloads.length===4,'补位');
  assert.equal(w.state.downloads[3].url,link(4));
  assert.equal(readFileSync(join(w.root,stamped('同名')+'.mp4'),'utf8'),'old');
  assert.ok(existsSync(join(w.root,stamped('同名')+' (2).mp4')));
  assert.equal(existsSync(first.dir),false);
  w.state.downloads[1].finish(3);
  await until(()=>w.state.notices.length===2,'第二条完成');
  for(const n of [1,2,3])assert.ok(existsSync(join(w.root,`${stamped('同名')}-${n}.mp4`)),'多段 '+n);
  const list=w.core.library({});
  assert.equal(list.total,2);
  assert.equal(list.items[0].files.length,3);
  assert.equal(list.items[0].hasThumb,true);
  assert.match(await w.core.thumbnail(list.items[0].id),/^data:image\/jpeg;base64,/);
  assert.deepEqual(w.state.notices.map(n=>n.kind),['x-download','x-download']);
  assert.equal(w.state.notices[1].targetId,list.items[0].id);
  assert.match(w.state.notices[1].body,/3 段/);
  assert.equal(w.core.library({query:'(2)'}).total,1);
  assert.equal((await w.core.enqueue({url:link(1)})).message.includes('下载过'),true);
  w.clean();
});

test('进度单调递增并按段折算',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  const run=w.state.downloads[0];
  const progress=()=>tasks(w)[0].progress;
  run.progress(1,2,'downloading',50,100,'NA','NA','NA');
  await until(()=>progress()>0,'首段进度');
  const half=progress();
  assert.ok(half>20&&half<25,String(half));
  run.progress(1,2,'finished',100,100,'NA','NA','NA');
  run.progress(1,2,'downloading',1,100,'NA','NA','NA');
  await wait();
  assert.ok(progress()>=half);
  run.progress(2,2,'downloading','10','NA','20',1,4);
  await until(()=>progress()>49.5,'第二段');
  assert.ok(progress()<=99);
  w.clean();
});

test('超时自动暂停降为最低优先级、让出槽位且不自动重跑；继续后重新计时并排在普通任务后',async()=>{
  const w=world({limit:60});
  await w.core.enqueue({url:link(1),name:'慢'});
  await until(()=>w.state.downloads.length===1,'启动');
  await until(()=>tasks(w)[0].state==='paused','超时暂停');
  const slow=tasks(w)[0];
  assert.equal(slow.reason,'timeout');
  assert.equal(slow.low,true);
  assert.equal(w.state.killed.length,1);
  assert.equal(w.state.notices[0].kind,'x-download-alert');
  assert.match(w.state.notices[0].title,/超时/);
  await wait(30);
  assert.equal(w.state.downloads.length,1,'不自动重跑');
  w.core.taskAction('resume',slow.id);
  await until(()=>w.state.downloads.length===2,'手动继续');
  assert.equal(w.state.downloads[1].dir,w.state.downloads[0].dir,'沿用断点目录');
  await until(()=>tasks(w)[0].state==='paused','再次超时');
  assert.match(w.state.notices.at(-1).body,/第 2 次/);
  w.clean();
});

test('最低优先级不抢占普通任务',async()=>{
  const w=world({limit:40});
  await w.core.enqueue({url:link(1)});
  await until(()=>tasks(w)[0]?.state==='paused','超时');
  const low=tasks(w)[0].id;
  w.core.close();
  const core=createXVideo({profile:w.profile,downloadRoot:w.root,safeStorage:null,now:()=>w.state.clock++,tools:()=>({ytDlp:'fake',ffmpeg:''}),
    fetcher:async()=>Response.json({tag_name:'2026.11.23'}),spawn:()=>{const c=new EventEmitter();c.stdout=new PassThrough();c.stderr=new PassThrough();c.pid=1;return c;},kill:()=>{}});
  for(let n=2;n<=5;n++)await core.enqueue({url:link(n)});
  core.taskAction('resume',low);
  const queued=core.snapshot().tasks.filter(t=>t.state==='queued');
  assert.deepEqual(queued.map(t=>t.url),[link(5),link(1)]);
  assert.equal(queued.at(-1).low,true);
  core.close();rmSync(w.base,{recursive:true,force:true});
});

test('手动暂停保留断点、进程退出前不重启；取消删除断点；失败可重试并写提醒',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1),name:'甲'});
  await until(()=>w.state.downloads.length===1,'启动');
  const id=tasks(w)[0].id,dir=w.state.downloads[0].dir;
  writeFileSync(join(dir,'part-1.mp4.part'),'half');
  w.core.taskAction('pause',id);
  w.core.taskAction('resume',id);
  assert.equal(w.state.downloads.length,1,'旧进程退出前不启动');
  await until(()=>w.state.downloads.length===2,'旧进程退出后续传');
  assert.ok(existsSync(join(dir,'part-1.mp4.part')));
  w.state.downloads[1].fail('ERROR: [twitter] 1001: NSFW tweet requires authentication. Use --cookies');
  await until(()=>tasks(w)[0].state==='failed','失败');
  assert.match(tasks(w)[0].error,/需要登录/);
  assert.match(w.state.notices.at(-1).body,/第 2 次尝试/);
  const retried=await w.core.enqueue({url:link(1),name:'乙'});
  assert.equal(retried.status,'retried');
  assert.equal(tasks(w).length,1);
  assert.equal(tasks(w)[0].name,stamped('乙'));
  await until(()=>w.state.downloads.length===3,'重试');
  w.core.taskAction('cancel',id);
  await until(()=>!existsSync(dir),'取消后清理断点');
  assert.equal(tasks(w).length,0);
  w.clean();
});

test('退出码为 0 但没有成品、缩略图失败的处理',async()=>{
  const w=world({thumbFails:true});
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  w.state.downloads[0].child.exit(0);
  await until(()=>tasks(w)[0].state==='failed','无成品记失败');
  w.core.taskAction('resume',tasks(w)[0].id);
  await until(()=>w.state.downloads.length===2,'重试');
  w.state.downloads[1].finish();
  await until(()=>w.core.library({}).total===1,'缩略图失败仍完成');
  assert.equal(w.core.library({}).items[0].hasThumb,false);
  w.clean();
});

test('更新门禁：每天只自动查一次，未经同意不更新，跳过后当天不再问',async()=>{
  const w=world({latest:'2026.11.30'});
  const ask=await w.core.enqueue({url:link(1)});
  assert.deepEqual([ask.status,ask.current,ask.latest],['update','2026.11.23','2026.11.30']);
  assert.equal(tasks(w).length,0,'取消不建任务');
  assert.equal((await w.core.enqueue({url:link(1)})).status,'update');
  assert.equal(w.state.fetches,1);
  assert.equal((await w.core.enqueue({url:link(1),decision:'skip'})).status,'queued');
  assert.equal((await w.core.enqueue({url:link(2)})).status,'queued');
  assert.equal(w.state.fetches,1);
  assert.equal(w.state.updates.length,0);
  w.state.clock+=86400_000;
  assert.equal((await w.core.enqueue({url:link(3)})).status,'update');
  assert.equal(w.state.fetches,2);
  w.clean();
});

test('更新门禁：同意后等在途下载结束才更新，期间不启动新任务，完成后继续',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'在途');
  w.state.latest='2026.11.30';
  await w.core.checkVersion();
  const added=await w.core.enqueue({url:link(2),decision:'apply'});
  assert.equal(added.status,'queued');
  assert.match(added.message,/更新完成后开始/);
  await wait(30);
  assert.equal(w.state.updates.length,0);
  assert.equal(w.state.downloads.length,1);
  assert.equal(w.core.snapshot().update.waiting,true);
  await assert.rejects(w.core.checkVersion(),/更新进行中/);
  w.state.downloads[0].finish();
  await until(()=>w.state.updates.length===1,'开始更新');
  assert.equal(w.state.downloads.length,1,'更新中不启动');
  assert.throws(()=>w.core.decideUpdate('cancel'),/已经开始/);
  w.state.version='2026.11.30';w.state.updates[0].child.exit(0);
  await until(()=>w.state.downloads.length===2,'更新后继续');
  assert.equal(w.core.snapshot().update.available,false);
  w.clean();
});

test('更新门禁：取消等待、更新失败继续原版本、检查失败不阻断',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'在途');
  w.state.latest='2026.11.30';await w.core.checkVersion();
  w.core.decideUpdate('apply');
  await w.core.enqueue({url:link(2)});
  w.core.decideUpdate('cancel');
  await until(()=>w.state.downloads.length===2,'取消后继续排队任务');
  for(const row of w.state.downloads)row.finish();
  await until(()=>w.core.library({}).total===2,'完成');
  w.core.decideUpdate('apply');
  await until(()=>w.state.updates.length===1,'更新');
  w.state.updates[0].child.exit(1);
  await until(()=>!w.core.snapshot().update.applying,'更新结束');
  assert.match(w.core.snapshot().update.error,/更新失败/);
  await w.core.enqueue({url:link(3)});
  await until(()=>w.state.downloads.length===3,'原版本继续');
  w.clean();
  const offline=world({fetchFails:true});
  const result=await offline.core.enqueue({url:link(1)});
  assert.equal(result.status,'queued');
  assert.match(result.warning,/版本检查未完成/);
  await offline.core.enqueue({url:link(2)});
  assert.equal(offline.state.fetches,1,'失败当天不重复自动检查');
  offline.clean();
});

test('云端任务遇到新版本照常下载，只提醒一次，更新仍待同意',async()=>{
  const w=world({latest:'2026.11.30'});
  for(const n of [1,2])assert.equal((await w.core.enqueue({url:link(n),source:'cloud'})).status,'queued');
  await until(()=>w.state.downloads.length===2,'当前版本直接下载');
  assert.equal(w.state.updates.length,0);
  assert.equal(w.core.snapshot().update.needsDecision,true);
  assert.deepEqual([...new Set(w.state.notices.map(notice=>notice.targetId+' '+notice.title))],['engine-2026.11.30 发现 yt-dlp 新版本 2026.11.30']);
  w.clean();
});

test('云端视频找不到可下载视频时保留原任务并提醒，导入 Cookie 后可继续下载视频',async t=>{
  let articleCalls=0;
  const w=world({fetchArticle:async()=>{articleCalls++;}});
  t.after(w.clean);
  const noVideo=['No video could be found in this tweet','No video formats found!',
    'No suitable extractor found for URL http://x.com/i/article/5','Requested format is not available'];
  const ids=[];
  for(const [index,message] of noVideo.entries()){
    const {id}=await w.core.enqueue({url:link(index+1),source:'cloud'});
    ids.push(id);
    await until(()=>w.state.downloads.length===index+1,'启动视频');
    const {args}=w.state.downloads[index];
    assert.equal(args[args.indexOf('--use-extractors')+1],'twitter.*');
    assert.equal(args[args.indexOf('--format')+1],'bv*+ba/bv*');
    w.state.downloads[index].fail('ERROR: '+message);
    await until(()=>tasks(w).some(task=>task.id===id&&task.state==='failed'),'视频失败原样保留');
    assert.equal(tasks(w).find(task=>task.id===id).kind,'video');
    assert.match(w.state.notices.at(-1).body,/未识别到可下载的视频.*登录 Cookie 后重试/);
  }
  assert.equal(w.core.library({}).total,0);
  assert.equal(articleCalls,0);
  w.core.importCookies(COOKIES);
  w.core.taskAction('resume',ids[0]);
  await until(()=>byUrl(w,1).length===2,'重新提取视频');
  assert.match(byUrl(w,1)[1].cookie.text,/fake-auth/);
  byUrl(w,1)[1].finish(2);
  await until(()=>w.core.library({}).total===1,'下载完成');
  assert.equal(w.core.library({}).items[0].kind,'video');
  assert.equal(w.core.library({}).items[0].files.length,2);
  assert.equal(articleCalls,0);
});

test('云端重新下发界面建过的失败任务时按云端任务处理',async t=>{
  const w=world({fetchArticle:async()=>({author:'作者',title:'长帖标题',text:'正文',media:[],replies:[]})});
  t.after(w.clean);
  w.core.importCookies(COOKIES);
  const noVideo='ERROR: No video could be found in this tweet';
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'界面启动');
  w.state.downloads[0].fail(noVideo);
  await until(()=>tasks(w)[0].state==='failed','界面失败');
  assert.equal((await w.core.enqueue({url:link(1),source:'cloud'})).status,'retried');
  await until(()=>w.state.downloads.length===2,'云端重试');
  w.state.downloads[1].fail(noVideo);
  await until(()=>tasks(w)[0].state==='failed','仍按视频失败');
  assert.equal(tasks(w)[0].kind,'video');
  assert.equal(w.state.downloads[1].args.includes('--use-extractors'),true);
  assert.equal(w.core.library({}).total,0);
});

test('云端任务遇到登录或网络错误保持视频任务失败',async t=>{
  const w=world();
  t.after(w.clean);
  w.core.importCookies(COOKIES);
  for(const [i,line] of ['ERROR: [twitter] 1001: NSFW tweet requires authentication','ERROR: [twitter] 1002: HTTP Error 503: Service Unavailable'].entries()){
    await w.core.enqueue({url:link(i+1),source:'cloud'});
    await until(()=>w.state.downloads.length===i+1,'启动');
    w.state.downloads[i].fail(line);
    await until(()=>tasks(w).filter(task=>task.state==='failed').length===i+1,'保持失败');
  }
  assert.ok(tasks(w).every(task=>task.kind==='video'));
});

test('同一新版本的提醒只写一次，本机版本中途变化或已读后也不重复',async t=>{
  const profile=mkdtempSync(join(tmpdir(),'feiyue-xv-notice-')),checks=createReminderChecks({profile});
  const w=world({latest:'2026.11.30',notify:notice=>checks.upsertNotice(notice)});
  t.after(()=>{w.clean();checks.close();rmSync(profile,{recursive:true,force:true});});
  await w.core.enqueue({url:link(1),source:'cloud'});
  checks.markRead(checks.notices().events[0].id);
  w.state.version='2026.11.24';
  await w.core.checkVersion();
  await w.core.enqueue({url:link(2),source:'cloud'});
  assert.equal(checks.notices('all').events.length,1);
  assert.equal(checks.unread,0);
});

test('重启后因退出暂停的云端任务续下；手动暂停的和界面任务保持暂停',async t=>{
  const w=world();
  t.after(w.clean);
  await w.core.enqueue({url:link(1),source:'cloud'});
  await w.core.enqueue({url:link(2),source:'cloud'});
  w.core.taskAction('pause',tasks(w).find(task=>task.url===link(2)).id);
  await w.core.enqueue({url:link(3)});
  await until(()=>w.state.downloads.length===3,'重启前启动');
  w.core.close();
  w.state.clock+=86_400_000;
  const fetches=w.state.fetches,core=w.make();
  try{
    await until(()=>w.state.downloads.length===4&&w.state.fetches===fetches+1,'自动续下并查版本');
    const states=Object.fromEntries(core.snapshot().tasks.map(task=>[task.url,task.state+'/'+task.reason]));
    assert.deepEqual(states,{[link(1)]:'running/',[link(2)]:'paused/manual',[link(3)]:'paused/exit'});
  }finally{core.close();}
});

test('界面提交的视频没有取到视频时仍按失败处理，不自动转文章',async t=>{
  const w=world();
  t.after(w.clean);
  w.core.importCookies(COOKIES);
  await w.core.enqueue({url:link(1),name:'指定名称'});
  await until(()=>w.state.downloads.length===1,'启动');
  w.state.downloads[0].fail('ERROR: [twitter] 1: No video could be found in this tweet');
  await until(()=>tasks(w)[0].state==='failed','失败');
  assert.equal(tasks(w)[0].kind,'video');
});

test('归档：全部分段移入 archive、同名加序号、缺失也可归档、提醒卡片与播放反馈',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1),name:'旅行'});
  await until(()=>w.state.downloads.length===1,'启动');
  w.state.downloads[0].finish(2);
  await until(()=>w.core.library({}).total===1,'完成');
  const id=w.core.library({}).items[0].id;
  const ready=await w.core.card(id);
  assert.equal(ready.state,'ready');assert.equal(ready.files.length,2);
  assert.equal((await w.core.play(id,1)).ok,true);
  assert.equal(w.state.opened[0],join(w.root,stamped('旅行')+'-2.mp4'));
  assert.equal(w.core.reveal(id).ok,true);
  assert.deepEqual(w.core.referencePaths(id),[1,2].map(part=>join(w.root,stamped('旅行')+`-${part}.mp4`)));
  rmSync(join(w.root,stamped('旅行')+'-1.mp4'));
  assert.equal(w.core.library({}).items[0].missing,1);
  assert.deepEqual(w.core.referencePaths(id),[join(w.root,stamped('旅行')+'-2.mp4')]);
  assert.match((await w.core.play(id,0)).message,/不存在/);
  mkdirSync(w.core.archiveDir,{recursive:true});
  writeFileSync(join(w.core.archiveDir,stamped('旅行')+'-2.mp4'),'older');
  w.core.archive(id);
  assert.ok(existsSync(join(w.core.archiveDir,stamped('旅行')+'-2 (2).mp4')));
  assert.equal(readFileSync(join(w.core.archiveDir,stamped('旅行')+'-2.mp4'),'utf8'),'older');
  assert.equal(w.core.library({}).total,0);
  assert.equal(readdirSync(join(w.profile,'x-video','thumbs')).length,0);
  assert.match((await w.core.card(id)).message,/已归档至/);
  assert.match((await w.core.play(id,0)).message,/已归档至/);
  assert.throws(()=>w.core.referencePaths(id),/已归档至/);
  await w.core.enqueue({url:link(2),name:'丢失'});
  await until(()=>w.state.downloads.length===2,'第二条');
  w.state.downloads[1].finish();
  await until(()=>w.core.library({}).total===1,'第二条完成');
  const gone=w.core.library({}).items[0];
  rmSync(join(w.root,gone.files[0].name));
  assert.equal((await w.core.card(gone.id)).state,'missing');
  assert.throws(()=>w.core.referencePaths(gone.id),/文件已缺失/);
  assert.match(w.core.archive(gone.id).message,/缺失/);
  assert.equal(w.core.library({}).total,0);
  w.clean();
});

test('通道固定：一路结束后其余任务留在原通道，新任务补进空位',async()=>{
  const w=world();
  for(let n=1;n<=4;n++)await w.core.enqueue({url:link(n)});
  await until(()=>w.state.downloads.length===3,'启动');
  const slots=()=>Object.fromEntries(tasks(w).filter(t=>t.state==='running').map(t=>[t.url.slice(-4),t.slot]));
  assert.deepEqual(slots(),{1001:0,1002:1,1003:2});
  w.state.downloads[1].finish();
  await until(()=>w.state.downloads.length===4,'补位');
  assert.deepEqual(slots(),{1001:0,1003:2,1004:1});
  w.clean();
});

test('引擎缺失时继续的任务保持排队，引擎恢复后调度即继续',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  w.core.taskAction('pause',tasks(w)[0].id);
  await until(()=>w.core.snapshot().occupied===0,'退出');
  w.state.ytDlp=false;
  w.core.taskAction('resume',tasks(w)[0].id);
  assert.equal(tasks(w)[0].state,'queued');
  w.state.ytDlp=true;
  w.core.kick();
  await until(()=>w.state.downloads.length===2,'引擎恢复后继续');
  w.clean();
});

test('移动成品失败时记失败、保留断点且不留缩略图',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1),name:'占位'});
  await until(()=>w.state.downloads.length===1,'启动');
  // 让成品目录变成同名文件，移动必然失败。
  rmSync(w.root,{recursive:true,force:true});
  mkdirSync(w.root,{recursive:true});
  const run=w.state.downloads[0];
  mkdirSync(run.dir,{recursive:true});
  const path=join(run.dir,'part-1.mp4');
  writeFileSync(path,'v');
  run.child.stdout.write(`XVF|1|3|${path}\nXVF|2|3|${path}\n`);
  run.child.exit(0);
  await until(()=>tasks(w)[0].state==='failed','移动失败');
  assert.ok(existsSync(path),'已移出的文件移回断点目录');
  assert.deepEqual(readdirSync(join(w.profile,'x-video','thumbs')),[]);
  assert.equal(w.core.library({}).total,0);
  w.clean();
});

test('进程退出后停止任务不再按旧 PID 结束进程',async()=>{
  const w=world({holdThumb:true});
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  const run=w.state.downloads[0];
  // 缩略图阶段暂停：下载进程已经退出。
  run.finish();
  await until(()=>w.state.thumbs.length===1,'进入收尾');
  w.core.taskAction('pause',w.core.snapshot().tasks[0].id);
  await wait(30);
  assert.deepEqual(w.state.killed,[w.state.thumbs[0].child.pid],'只结束仍在运行的缩略图进程');
  assert.equal(w.core.library({}).total,0);
  assert.equal(tasks(w)[0].state,'paused');
  w.clean();
});

test('手动继续当天首次也先检查更新，未决定时不启动',async()=>{
  const w=world();
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  const id=tasks(w)[0].id;
  w.core.taskAction('pause',id);
  await until(()=>w.core.snapshot().occupied===0,'退出');
  assert.equal(await w.core.gate(),null,'当天已检查过');
  assert.equal(w.state.fetches,1);
  w.state.clock+=86400_000;w.state.latest='2026.11.30';
  const ask=await w.core.gate();
  assert.deepEqual([ask.status,ask.latest],['update','2026.11.30']);
  assert.equal(w.state.fetches,2);
  assert.equal(tasks(w)[0].state,'paused');
  assert.equal(await w.core.gate('skip'),null);
  w.core.taskAction('resume',id);
  await until(()=>w.state.downloads.length===2,'跳过后继续');
  assert.equal(w.state.updates.length,0);
  w.clean();
});

test('成品记录版本号在完成和归档时变化',async()=>{
  const w=world();
  const first=w.core.snapshot().libraryRevision;
  const added=await w.core.enqueue({url:link(1)});
  assert.equal(added.url,link(1));
  await until(()=>w.state.downloads.length===1,'启动');
  w.state.downloads[0].finish();
  await until(()=>w.core.library({}).total===1,'完成');
  const done=w.core.snapshot().libraryRevision;
  assert.ok(done>first);
  w.core.archive(added.id);
  assert.ok(w.core.snapshot().libraryRevision>done);
  w.clean();
});

test('列表每页 30 条由新到旧',async()=>{
  const w=world();
  for(let n=1;n<=31;n++){
    await w.core.enqueue({url:link(n),name:'片'+n});
    await until(()=>w.state.downloads.length===n,'启动 '+n);
    w.state.downloads[n-1].finish();
    await until(()=>w.core.library({}).total===n,'完成 '+n);
  }
  const first=w.core.library({page:0}),second=w.core.library({page:1});
  assert.deepEqual([first.items.length,second.items.length,first.pages],[30,1,2]);
  assert.equal(first.items[0].name,stamped('片31'));assert.equal(second.items[0].name,stamped('片1'));
  assert.equal(w.core.library({page:99}).page,1);
  w.clean();
});

test('Cookie：只留 X 域名、缺登录项拒绝、加密保存、下载时临时落盘并删除、不进快照',async()=>{
  assert.throws(()=>parseCookies('auth_token=1; ct0=2'),/Netscape/);
  assert.throws(()=>parseCookies('.x.com\tTRUE\t/\tTRUE\t0\tct0\tv'),/auth_token/);
  assert.throws(()=>parseCookies('.x.com\tTRUE\t/\tTRUE\t1\tauth_token\ta\n.x.com\tTRUE\t/\tTRUE\t0\tct0\tv'),/auth_token/);
  assert.throws(()=>parseCookies(COOKIES.replaceAll('.x.com','.twitter.com')),/x\.com/);
  assert.throws(()=>parseCookies(COOKIES.replaceAll('.x.com','.evilx.com')),/Netscape/);
  const clean=parseCookies(COOKIES.replaceAll('\n','\r\n'));
  assert.ok(clean.includes('#HttpOnly_.x.com')&&!clean.includes('other-site'));
  const w=world();
  w.core.importCookies(COOKIES);
  const stored=readFileSync(join(w.profile,'x-video','cookies.bin'),'utf8');
  assert.ok(stored.startsWith('enc:')&&!stored.includes('fake-auth'));
  assert.ok(!JSON.stringify(w.core.snapshot()).includes('fake-auth'));
  assert.ok(!readFileSync(join(w.profile,'x-video','state.json'),'utf8').includes('fake-auth'));
  await w.core.enqueue({url:link(1)});
  await until(()=>w.state.downloads.length===1,'启动');
  const {cookie}=w.state.downloads[0];
  assert.ok(cookie.text.includes('fake-auth'));
  w.state.downloads[0].finish();
  await until(()=>!existsSync(cookie.file),'临时文件删除');
  w.core.clearCookies();
  assert.equal(w.core.snapshot().cookie.savedAt,null);
  await w.core.enqueue({url:link(2)});
  await until(()=>w.state.downloads.length===2,'无 Cookie');
  assert.equal(w.state.downloads[1].cookie,null);
  w.clean();
  const locked=world({encryption:false});
  assert.throws(()=>locked.core.importCookies(COOKIES),/加密/);
  assert.equal(existsSync(join(locked.profile,'x-video','cookies.bin')),false);
  locked.clean();
});

test('退出结束进程并存为暂停；重启后保留队列、清理临时 Cookie、不自动开始；记录损坏时保留原文件',async()=>{
  const w=world();
  w.core.importCookies(COOKIES);
  for(let n=1;n<=4;n++)await w.core.enqueue({url:link(n)});
  await until(()=>w.state.downloads.length===3,'启动');
  const cookie=w.state.downloads[0].cookie.file;
  w.core.close();
  assert.equal(w.state.killed.length,3);
  assert.equal(existsSync(cookie),false);
  await wait(30);
  writeFileSync(join(w.profile,'x-video','.tmp-cookie-old.txt'),'left');
  const again=w.make();
  assert.deepEqual(again.snapshot().tasks.map(t=>[t.state,t.reason]),Array(4).fill(['paused','exit']));
  assert.equal(existsSync(join(w.profile,'x-video','.tmp-cookie-old.txt')),false);
  assert.equal(w.state.downloads.length,3);
  again.taskAction('resume-all');
  await until(()=>w.state.downloads.length===6,'全部继续');
  assert.deepEqual(w.state.downloads.slice(3).map(r=>r.url),[link(1),link(2),link(3)]);
  again.close();
  const file=join(w.profile,'x-video','state.json');
  writeFileSync(file,'{broken');
  const broken=w.make();
  assert.match(broken.snapshot().error,/读取失败/);
  await assert.rejects(broken.enqueue({url:link(9)}),/读取失败/);
  broken.close();
  assert.equal(readFileSync(file,'utf8'),'{broken');
  rmSync(w.base,{recursive:true,force:true});
});

test('提醒写入既有 notices：完成可再次出现，超时重复发生不被吞掉',()=>{
  const profile=mkdtempSync(join(tmpdir(),'feiyue-xv-notice-'));
  const checks=createReminderChecks({profile,isBusy:()=>false});
  const note=body=>({kind:'x-download-alert',targetId:'t1',title:'下载超时已自动暂停 · 甲',body});
  assert.equal(checks.upsertNotice(note('第 1 次')),true);
  checks.markRead('all');
  assert.equal(checks.upsertNotice(note('第 2 次')),true);
  assert.equal(checks.unread,1);
  checks.close();rmSync(profile,{recursive:true,force:true});
});

test('宿主：只认两个 X 视频窗口的主框架，剪贴板只返回 X 帖子链接，关闭时清理通道',async()=>{
  const base=mkdtempSync(join(tmpdir(),'feiyue-xv-host-'));
  const handlers=new Map(),windows=[];
  let clip='hello';
  class BrowserWindow{
    constructor(){this.destroyed=false;this.webContents={mainFrame:{},send:()=>{},setWindowOpenHandler(){},on(){}};windows.push(this);}
    once(){} isDestroyed(){return this.destroyed;} loadFile(){return Promise.resolve();}
    show(){} showInactive(){} focus(){} moveTop(){} isVisible(){return true;} setTitleBarOverlay(){} destroy(){this.destroyed=true;}
  }
  const electron={BrowserWindow,ipcMain:{handle:(n,f)=>handlers.set(n,f),removeHandler:n=>handlers.delete(n)},
    shell:{openPath:async()=>'',showItemInFolder(){}},clipboard:{readText:()=>clip,writeText:value=>{clip=value;}},dialog:{},safeStorage:null};
  const root=join(import.meta.dirname,'../..');
  const host=attachXVideo(electron,{root,bundle:base,profile:base,downloadRoot:join(base,'dl'),notify(){},visible:false});
  await host.openQuick();
  const owner=host.quickPanel.webContents,trusted={sender:owner,senderFrame:owner.mainFrame};
  for(const event of [{sender:{},senderFrame:{}},{sender:owner,senderFrame:{}}]){
    assert.throws(()=>handlers.get('x-video:snapshot')(event),/X 视频窗口/);
    assert.throws(()=>handlers.get('x-video:copy-path')(event,'any'),/X 视频窗口/);
    assert.throws(()=>handlers.get('x-video:task')(event,'copy-link','any'),/X 视频窗口/);
  }
  assert.equal(handlers.get('x-video:clipboard')(trusted),'');
  await assert.rejects(handlers.get('x-video:task')(trusted,'copy-link','missing-task'),/原始链接已不可用/);
  assert.equal(clip,'hello','任务已移除时保留原剪贴板');
  clip='https://twitter.com/a/status/12?s=1';
  assert.equal(handlers.get('x-video:clipboard')(trusted),'https://x.com/a/status/12');
  await host.openManage('queue');
  assert.equal(handlers.get('x-video:take-tab')(trusted),'queue');
  assert.equal(handlers.get('x-video:take-tab')(trusted),null);
  host.close();
  assert.equal(handlers.size,0);
  rmSync(base,{recursive:true,force:true});
});

test('本地视频：仅名称无地址、移入统一管理目录、重名保护、禁止归档与 catalog 恢复',async()=>{
  const w=world();
  const srcDir=mkdtempSync(join(tmpdir(),'feiyue-xv-src-'));
  try{
    const src1=join(srcDir,'clip-one.mov');
    writeFileSync(src1,'local video 1');
    const res1=await w.core.addLocal({sourcePath:src1,name:'我的收藏'});
    assert.equal(res1.ok,true);
    assert.equal(existsSync(src1),false,'源文件应已移走');
    const dest1=join(w.root,'我的收藏.mov');
    assert.equal(existsSync(dest1),true,'应移动到统一管理目录');
    assert.equal(readFileSync(dest1,'utf8'),'local video 1');

    const lib1=w.core.library({query:'我的收藏'});
    assert.equal(lib1.items.length,1);
    assert.equal(lib1.items[0].kind,'local');
    assert.equal(lib1.items[0].url,'');
    assert.equal(lib1.items[0].name,'我的收藏');
    assert.equal(lib1.items[0].hasThumb,true);
    assert.deepEqual(w.core.referencePaths(res1.id),[dest1]);
    assert.equal((await w.core.play(res1.id)).ok,true);
    assert.deepEqual(w.state.opened,[dest1]);
    assert.equal(w.core.reveal(res1.id).ok,true);
    assert.deepEqual(w.state.shown,[dest1]);

    // 禁止归档
    assert.throws(()=>w.core.archive(res1.id),/不支持归档/);
    assert.equal(existsSync(dest1),true);

    // 同名文件移入自动加序号不覆盖
    const src2=join(srcDir,'second.mov');
    writeFileSync(src2,'local video 2');
    const res2=await w.core.addLocal({sourcePath:src2,name:'我的收藏'});
    assert.equal(res2.file,'我的收藏 (2).mov');
    assert.equal(existsSync(src2),false);
    assert.equal(existsSync(join(w.root,'我的收藏 (2).mov')),true);

    // 已在管理目录且已登记的拒绝重复登记
    await assert.rejects(()=>w.core.addLocal({sourcePath:dest1,name:'重复'}),/已在管理列表中/);

    // 已在管理目录但未登记的文件改名原地登记
    const loose=join(w.root,'raw.mp4');
    writeFileSync(loose,'loose video');
    const res3=await w.core.addLocal({sourcePath:loose,name:'散落视频'});
    assert.equal(existsSync(loose),false);
    assert.equal(existsSync(join(w.root,'散落视频.mp4')),true);
    assert.equal(res3.name,'散落视频');

    // 模拟搬迁到空资料目录，从 catalog.json 恢复无 url 的本地视频
    const catalog=JSON.parse(readFileSync(join(w.root,'catalog.json'),'utf8'));
    assert.equal(catalog.items.some(item=>item.id===res1.id&&item.kind==='local'&&item.url===''),true);
    const freshProfile=mkdtempSync(join(tmpdir(),'feiyue-xv-fresh-'));
    const safeStorage={isEncryptionAvailable:()=>true,encryptString:x=>Buffer.from(x),decryptString:x=>String(x)};
    const restored=createXVideo({profile:freshProfile,downloadRoot:w.root,safeStorage,tools:()=>({ytDlp:'',ffmpeg:''}),notify(){},openPath:async()=>'',showItem(){}});
    const found=restored.library({query:'我的收藏'});
    assert.equal(found.items.length,2);
    assert.equal(found.items.every(item=>item.kind==='local'&&item.url===''),true);
    restored.close();
    rmSync(freshProfile,{recursive:true,force:true});
  }finally{
    rmSync(srcDir,{recursive:true,force:true});
    w.clean();
  }
});

test('宿主：add-local 仅接受通过文件选择器选中的路径、记忆上次文件夹且多文件不改名',async()=>{
  const base=mkdtempSync(join(tmpdir(),'feiyue-xv-host-local-'));
  const dl=join(base,'dl'),srcDir=join(base,'videos');
  mkdirSync(srcDir,{recursive:true});
  const sample=join(srcDir,'sample.mp4'),multi1=join(srcDir,'clipA.mp4'),multi2=join(srcDir,'clipB.mov');
  writeFileSync(sample,'abc');writeFileSync(multi1,'m1');writeFileSync(multi2,'m2');
  const handlers=new Map(),dialogCalls=[];
  let nextFiles=[sample];
  class BrowserWindow{
    constructor(){this.destroyed=false;this.webContents={mainFrame:{},send:()=>{},setWindowOpenHandler(){},on(){}};}
    once(){} isDestroyed(){return this.destroyed;} loadFile(){return Promise.resolve();}
    show(){} showInactive(){} focus(){} moveTop(){} isVisible(){return true;} setTitleBarOverlay(){} destroy(){this.destroyed=true;}
  }
  const electron={BrowserWindow,ipcMain:{handle:(n,f)=>handlers.set(n,f),removeHandler:n=>handlers.delete(n)},
    shell:{openPath:async()=>'',showItemInFolder(){}},clipboard:{readText:()=>'',writeText(){}},
    dialog:{showOpenDialog:async(_win,opts)=>{dialogCalls.push(opts);return {canceled:false,filePaths:nextFiles};}},safeStorage:null};
  const root=join(import.meta.dirname,'../..');
  const host=attachXVideo(electron,{root,bundle:base,profile:base,downloadRoot:dl,notify(){},visible:false});
  await host.openManage();
  const owner=host.managePanel.webContents,trusted={sender:owner,senderFrame:owner.mainFrame};
  await assert.rejects(()=>handlers.get('x-video:add-local')(trusted,{paths:[sample],name:'未选择'}),/重新选择/);

  // 单文件选择并改名；首次无上次文件夹
  const picked=await handlers.get('x-video:pick-local-video')(trusted);
  assert.equal(dialogCalls[0].defaultPath,undefined);
  assert.equal(dialogCalls[0].properties.includes('multiSelections'),true);
  assert.equal(picked.files.length,1);
  assert.equal(picked.files[0].name,'sample');
  const added=await handlers.get('x-video:add-local')(trusted,{paths:[picked.files[0].path],name:'已选本地'});
  assert.equal(added.ok,true);
  assert.equal(existsSync(sample),false);
  assert.equal(existsSync(join(dl,'已选本地.mp4')),true);
  await assert.rejects(()=>handlers.get('x-video:add-local')(trusted,{paths:[picked.files[0].path],name:'复用'}),/重新选择/);

  // 多文件选择：自动带出上次文件夹，强制忽略传入的 name 按各自原名移入
  nextFiles=[multi1,multi2];
  const pickedMulti=await handlers.get('x-video:pick-local-video')(trusted);
  assert.equal(dialogCalls[1].defaultPath,srcDir,'应记忆上次加载文件夹');
  assert.equal(pickedMulti.files.length,2);
  const addedMulti=await handlers.get('x-video:add-local')(trusted,{paths:pickedMulti.files.map(f=>f.path),name:'不应生效的名称'});
  assert.equal(addedMulti.ok,true);
  assert.equal(addedMulti.added.length,2);
  assert.equal(addedMulti.failed.length,0);
  assert.equal(existsSync(multi1),false);
  assert.equal(existsSync(multi2),false);
  assert.equal(existsSync(join(dl,'clipA.mp4')),true);
  assert.equal(existsSync(join(dl,'clipB.mov')),true);
  assert.equal(existsSync(join(dl,'不应生效的名称.mp4')),false);
  host.close();

  // 重启后仍记住上次加载文件夹；文件夹删除后自动回退为空
  const host2=attachXVideo(electron,{root,bundle:base,profile:base,downloadRoot:dl,notify(){},visible:false});
  assert.equal(host2.core.getLastLocalDir(),srcDir);
  rmSync(srcDir,{recursive:true,force:true});
  assert.equal(host2.core.getLastLocalDir(),'');
  host2.close();
  rmSync(base,{recursive:true,force:true});
});
