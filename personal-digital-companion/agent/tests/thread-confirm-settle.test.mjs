import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {createConversationThreads} from '../../desktop/conversation-threads.mjs';
import {createConversationTranscription} from '../../desktop/conversation-transcription.mjs';
import {createPersonalityNags} from '../../desktop/personality-nags.mjs';
import {attachScreenQuestion} from '../../desktop/screen-question-host.mjs';
import {fixture} from './screen-question-fixture.mjs';

const codec={encryptString:value=>Buffer.from(value),decryptString:value=>value.toString()};
const closing='这条我先收起来啦。';

function folder(t,cleanup){
  const profile=mkdtempSync(join(tmpdir(),'feiyue-settle-'));
  t.after(async()=>{for(const close of cleanup)await close();rmSync(profile,{recursive:true,force:true});});
  return profile;
}

test('生成后结束对话：待确认线与普通聊天线一样，不受其他发言影响',t=>{
  const cleanup=[];
  const profile=folder(t,cleanup);
  const store=createConversationThreads(profile,codec);
  cleanup.push(()=>store.close());
  const settle=id=>store.notice(id,'已登记 1 项。',{},{result:true,closing});

  const question=store.create({kind:'question',first:[{who:'绯月',text:'晚饭吃了什么？'}]});
  assert.equal(settle(question.id).closed,true);
  const ended=store.get(question.id);
  assert.notEqual(ended.closed,null);
  assert.equal(ended.endedBy,'绯月');
  assert.equal(store.detail(question.id).messages.at(-1).text,'已登记 1 项。'+closing);
  assert.equal(ended.preview.transcriptId,undefined,'结果留言不再让预览显示待核对');

  // 已结束的线仍记下确认结果，“整理完成”提示照旧不追加。
  assert.equal(settle(question.id).text,'已登记 1 项。');
  assert.equal(store.notice(question.id,'已整理出 1 项待确认'),null);

  const ordinary=store.create();
  store.submit(ordinary.id,{text:'还有一句'});
  assert.equal(settle(ordinary.id).closed,true);
  assert.notEqual(store.get(ordinary.id).closed,null);
  assert.deepEqual(store.organizationLinks(),[ordinary.id],'结束后未整理的发言仍会整理');

  // 受阻的结果不带收尾语，线保持打开并保留可重试状态。
  const blocked=store.create();
  store.submit(blocked.id,{text:'还有一句',organize:false});
  store.fail(blocked.id,{text:'本机暂未答复'});
  assert.equal(store.notice(blocked.id,'登记还没全部完成。',{},{result:true}).closed,false);
  assert.equal(store.get(blocked.id).error.text,'本机暂未答复','留言不清掉可重试状态');
});

const row=(id,title,extra={})=>({id,type:'diaries.create',label:'日记',params:{title,content:title},conditions:[],
  dependsOn:[],missing:[],sources:[],evidence:[{sourceId:id,quote:title}],...extra});

function jobs(t,{result='completed',skipped=[],prepare,error}={}){
  const cleanup=[],notes=[];
  const profile=folder(t,cleanup);
  const store=createConversationTranscription({profile,safeStorage:codec,model:{},
    prepareBatch:prepare??(async rows=>({plan:{ids:rows.map(item=>item.id)}})),
    registration:{async submitBatch(_id,plan,_submission,issued){
      issued('submission');
      if(error)throw Error(error);
      return {status:result,chain:{nodes:plan.ids.map(key=>({key,skipped:skipped.includes(key),
        current_task:{status:result==='completed'?'COMPLETED':'PENDING'}}))}};
    }}});
  cleanup.unshift(()=>store.close());
  store.onThreadSettled(note=>notes.push(note));
  const add=(id,rows,thread='line')=>{
    const db=new DatabaseSync(join(profile,'conversation-transcription.sqlite'));
    db.prepare('INSERT INTO transcriptions VALUES(?,?,?,?,?)').run(id,'ready',Date.now(),
      codec.encryptString(JSON.stringify({line:{thread},result:{rows,notes:[],summaries:[]}})),JSON.stringify({thread}));
    db.close();
  };
  const next=async count=>{
    for(let i=0;i<200&&notes.length<count;i++)await delay(15);
    assert.equal(notes.length,count);
    return notes.at(-1);
  };
  return {store,add,next,notes};
}

test('全部生成与全部不生成都了结这次确认',async t=>{
  const {store,add,next}=jobs(t);
  add('a',[row('r1','晚饭'),row('r2','跑步')]);
  store.decide({id:'a',selected:['r1','r2']});
  assert.deepEqual(await next(1),{thread:'line',id:'a',final:true,text:'已登记 2 项。'});
  add('b',[row('r1','午饭')]);
  store.decide({id:'b',selected:[]});
  assert.deepEqual(await next(2),{thread:'line',id:'b',final:true,text:'好，这次不登记了。'});
  store.decide({id:'b',selected:[]});
  await next(2);
});

test('部分生成列出没生成的项目；缺信息的项目写明缺什么，同样结束',async t=>{
  const {store,add,next}=jobs(t);
  add('a',[row('r1','晚饭'),row('r2','一个标题特别特别长需要被截断的跑步记录条目')]);
  store.decide({id:'a',selected:['r1']});
  const chosen=await next(1);
  assert.equal(chosen.final,true);
  assert.equal(chosen.text,'已登记 1 项。这些没生成：《一个标题特别特别长需要被截断的…》。');
  add('b',[row('r1','晚饭'),row('r2','[看牙]绯月助记-2026-11-25 11:00:00',{missing:['deadline','内容待核对']})]);
  store.decide({id:'b',selected:['r1']});
  const incomplete=await next(2);
  assert.equal(incomplete.final,true);
  assert.equal(incomplete.text,'已登记 1 项。缺信息没生成：《看牙》（缺 截止日期、内容待核对）。要登记的话，另开一条对话完整说一遍。');
});

test('旧草稿只保存正文时保留文字缺项，确认后本条和后续登记均可勾选',async t=>{
  const {store,add,next}=jobs(t);
  const note='使用的具体物品';
  add('edit',[row('purchase','购物',{missing:[note]}),
    row('next','整理清单',{dependsOn:['purchase'],missing:['有效的前置登记']}),
    row('other','其他购物',{missing:[note]})]);
  const key={id:'edit',rowId:'purchase'};
  const rows=()=>store.detail('edit').result.rows;
  const content='购物时使用了两张书券。';
  assert.deepEqual((await store.edit(key)).missingNotes,[note]);
  await store.edit({...key,values:{content}});
  assert.equal(rows()[0].params.content,content);
  assert.deepEqual(rows()[0].missing,[note]);
  assert.throws(()=>store.decide({id:'edit',selected:['purchase']}),/缺项/);

  const saved=rows()[0];
  await store.edit({...key,values:{content},confirmedNotes:[note]});
  assert.deepEqual(rows()[0],{...saved,missing:[]},'已改过的正文和来源原样保留');
  assert.deepEqual(rows()[1].missing,[]);
  assert.deepEqual(rows()[2].missing,[note]);
  assert.equal(store.detail('edit').state,'ready');
  assert.throws(()=>store.decide({id:'edit',selected:['next']}),/前置/);
  store.decide({id:'edit',selected:['purchase','next']});
  assert.match((await next(1)).text,/已登记 2 项/);
});

test('确认文字补充时仍校验登记字段和前置关系，失败时保留原草稿',async t=>{
  const {store,add}=jobs(t);
  const note='要带的材料';
  add('edit',[row('remind','提醒',{type:'reminders.create',dependsOn:['absent'],
    missing:[note,'deadline','有效提醒时间','有效的前置登记']})]);
  const key={id:'edit',rowId:'remind'};
  const read=()=>store.detail('edit').result.rows[0];
  const before=read();
  assert.deepEqual((await store.edit(key)).missingNotes,[note]);
  for(const issue of ['deadline','有效提醒时间','标题超出登记上限','有效的前置登记'])
    await assert.rejects(store.edit({...key,values:{},confirmedNotes:[issue]}),/重新打开/);
  for(const [values,error] of [[{title:' '},/必填/],[{title:'字'.repeat(301)},/上限/],
    [{deadline:'2099-02-30'},/无效/],[{deadline:'2000-01-01'},/到期/]])
    await assert.rejects(store.edit({...key,values,confirmedNotes:[note]}),error);
  assert.deepEqual(read(),before);

  await store.edit({...key,values:{content:'带上借书证。'},confirmedNotes:[note]});
  assert.equal(read().params.content,'带上借书证。');
  assert.deepEqual(read().missing,['deadline','有效提醒时间','有效的前置登记']);
  await store.edit({...key,values:{deadline:'2099-01-01'}});
  assert.deepEqual(read().missing,['有效的前置登记']);
  assert.throws(()=>store.decide({id:'edit',selected:['remind']}),/前置/);
});

test('跳过、停止、未完成、报错与登记前缺项各有留言',async t=>{
  const skip=jobs(t,{skipped:['r2']});
  skip.add('a',[row('r1','晚饭'),row('r2','跑步')]);
  skip.store.decide({id:'a',selected:['r1','r2']});
  assert.equal((await skip.next(1)).text,'已登记 1 项。登记时跳过了：《跑步》。');

  for(const [options,final,card,pattern] of [
    [{result:'stopped'},false,undefined,/^登记已停止，完成了 0 项。$/],
    [{result:'waiting'},false,true,/^登记还没全部完成。打开待确认卡点“重试”可以接着办。$/],
    [{error:'云端登记操作失败。'},false,true,/^登记还没全部完成。云端登记操作失败。打开/],
    [{prepare:async()=>({missing:[{id:'r1',message:'提醒日期已过，请另行确认新日期'}]})},false,true,
      /^还不能登记：《晚饭》提醒日期已过，请另行确认新日期。改好后再点生成。$/],
  ]){
    const run=jobs(t,options);
    run.add('a',[row('r1','晚饭')]);
    run.store.decide({id:'a',selected:['r1']});
    const note=await run.next(1);
    assert.equal(Boolean(note.final),final);assert.equal(note.card,card);assert.match(note.text,pattern);
  }
});

test('引用原话生成的提醒卡确认后回到原对话线',async t=>{
  const {store,next}=jobs(t);
  await store.referencedReminder({id:'reference-1',at:Date.now(),text:'明天看牙',title:'看牙',deadline:'2099-01-01',thread:'line'});
  store.decide({id:'reference-1',selected:[]});
  assert.equal((await next(1)).thread,'line');
});

test('确认收尾的质问不留续问，也不记成用户结束',()=>{
  const saved=[];
  const nag={id:'n',source:'diary',status:'等待回应',next:'充值是哪一笔？',remaining:'旧续问',talk:[{who:'绯月',text:'充值是哪一笔？'}]};
  const nags=createPersonalityNags({store:{nags:()=>[nag],saveNag:value=>saved.push(structuredClone(value)),
    auditState:()=>({})},show:async()=>false,idle:()=>false});
  saved.length=0;
  nags.threadResolved('n');
  assert.equal(saved.at(-1).status,'回合结束');
  assert.equal(saved.at(-1).remaining,undefined);
  assert.equal(saved.at(-1).talk.length,1);
  const count=saved.length;
  nags.threadResolved('n');nags.threadResolved('missing');
  assert.equal(saved.length,count);
});

test('主程序接线：确认结果写进对话线，结束对话并结掉原质问',async t=>{
  const cleanup=[];
  const profile=folder(t,cleanup);
  const seed=createConversationThreads(profile,codec);
  const line=seed.create({kind:'question',first:[{who:'绯月',text:'晚饭吃了什么？'}]});
  seed.close();
  const {electron,win,history}=fixture(),resolved=[];
  let settled;
  const host=attachScreenQuestion({...electron,safeStorage:{...codec,isEncryptionAvailable:()=>true}},{win,profile,history,
    root:join(import.meta.dirname,'../..'),bundle:profile,visible:false,
    transcription:{onThreadSettled:callback=>{settled=callback;}},
    threadOptions:{questions:()=>[],resolveQuestion:id=>resolved.push(id)}});
  cleanup.push(async()=>{host.close();await delay(30);});
  settled({thread:line.id,id:'job',final:false,card:true,text:'登记还没全部完成。'});
  assert.deepEqual(resolved,[]);
  assert.equal(host.threadArchive('2000-01-01').length,0);
  settled({thread:line.id,id:'job',final:true,text:'已登记 1 项。'});
  assert.deepEqual(resolved,[line.id]);
  const view=createConversationThreads(profile,codec);
  const saved=view.detail(line.id);
  view.close();
  assert.notEqual(saved.closed,null);
  assert.deepEqual(saved.messages.slice(-2).map(message=>[message.text,message.transcriptId]),
    [['登记还没全部完成。','job'],['已登记 1 项。'+closing,undefined]]);
});
