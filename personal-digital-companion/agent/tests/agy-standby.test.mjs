import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAgyConversation,runAgyIsolated,runAgyPrompt,selectAgyLightMedium,startAgyStandby,stopAgyStandby,agyStandbyReady} from '../../desktop/agy-cli-client.mjs';
import {createAgyCliModel} from '../../desktop/agy-local-model.mjs';

const fake=join(import.meta.dirname,'fixtures/fake-agy.mjs');
function withFake(t){
  const dir=mkdtempSync(join(tmpdir(),'fake-agy-'));
  

  const previous=process.env.FEIYUE_AGY_PATH;
  process.env.FEIYUE_AGY_PATH=fake;
  t.after(()=>{stopAgyStandby();if(previous===undefined)delete process.env.FEIYUE_AGY_PATH;else process.env.FEIYUE_AGY_PATH=previous;rmSync(dir,{recursive:true,force:true});});
}
const schema={type:'object',properties:{answer:{enum:['是','否']}},required:['answer'],additionalProperties:false};
async function until(check,message){for(let i=0;i<100&&!await check();i++)await new Promise(r=>setTimeout(r,50));assert.ok(await check(),message);}

test('未开启待命时每次冷启动，结构化输出走 --json-schema',async t=>{
  withFake(t);
  const result=await runAgyPrompt({prompt:'问',schema,timeoutMs:20000});
  assert.equal(result.success,true);assert.equal(result.warm,undefined);
  assert.deepEqual(result.structuredOutput,{answer:'是'});
});

test('从 CLI 清单自动选轻量中度，型号退役时刷新清单并重跑一次', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-model-rotation-'));
  const script = join(dir, 'agy-models.mjs');
  const state = join(dir, 'state.txt');
  const queries = join(dir, 'queries.txt');
  const previous = process.env.FEIYUE_AGY_PATH;
  process.env.FEIYUE_AGY_PATH = script;
  t.after(() => {
    stopAgyStandby();
    if (previous === undefined) delete process.env.FEIYUE_AGY_PATH;
    else process.env.FEIYUE_AGY_PATH = previous;
    rmSync(dir, {recursive: true, force: true});
  });
  const hydrogen = 'gemini-4-hydrogen-medium';
  const successor = 'gemini-5-lite-medium';
  const newest = 'gemini-6-flash-medium';
  writeFileSync(state, 'current');
  writeFileSync(script, `
import {appendFileSync, readFileSync} from 'node:fs';
const phase = readFileSync(${JSON.stringify(state)}, 'utf8');
const args = process.argv.slice(2);
if (args[0] === 'models') {
  appendFileSync(${JSON.stringify(queries)}, 'models\\n');
  console.log('gemini-4-neon-medium\\tGemini 4 Neon (Medium)');
  console.log('gemini-5-lite-high\\tGemini 5 Lite (High)');
  if (phase !== 'no-light') console.log('${hydrogen}\\tGemini 4 Hydrogen (Medium)');
  if (phase === 'retired' || phase === 'newer') console.log('${successor}\\tGemini 5 Lite (Medium)');
  if (phase === 'newer') console.log('${newest}\\tGemini 6 Flash (Medium)');
} else {
  const model = args.includes('--model') ? args[args.indexOf('--model') + 1] : undefined;
  if (phase === 'retired' && model === '${hydrogen}') {
    console.error('Error: invalid model "${hydrogen}"');
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify({status:'SUCCESS',response:model ?? args[args.indexOf('--effort') + 1]}));
  }
}
`);
  assert.equal(selectAgyLightMedium('gemini-4-neon-medium\tGemini 4 Neon (Medium)'), undefined);
  assert.equal((await runAgyPrompt({prompt: '测试'})).agyModel, hydrogen);
  writeFileSync(state, 'retired');
  assert.equal((await runAgyPrompt({prompt: '测试'})).agyModel, successor);
  const explicit = 'gemini-4-neon-medium';
  assert.equal((await runAgyPrompt({prompt: '测试', model: explicit})).agyModel, explicit);
  assert.equal(readFileSync(queries, 'utf8'), 'models\nmodels\n');
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  writeFileSync(state, 'newer');
  assert.equal((await runAgyPrompt({prompt: '测试'})).agyModel, successor);
  now += 21 * 60_000;
  assert.equal((await runAgyPrompt({prompt: '测试'})).agyModel, newest);
  writeFileSync(state, 'no-light');
  now += 21 * 60_000;
  const unavailable = {success:false,error:'AGY_LIGHT_MODEL_UNAVAILABLE'};
  assert.deepEqual(await runAgyPrompt({prompt:'测试'}),unavailable);
  assert.deepEqual(await runAgyIsolated({prompt:'借用测试'}),unavailable);
  const talk = createAgyConversation();
  t.after(()=>talk.close());
  assert.deepEqual(await talk.ask('会话测试'),{result:null,fresh:true,error:unavailable.error});
  await startAgyStandby();
  assert.equal(agyStandbyReady(),false);
});

test('agy models 遭遇账号风控/认证失效或查询异常时区分错误码', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-auth-err-'));
  const script = join(dir, 'agy-auth.mjs');
  const state = join(dir, 'state.txt');
  const previous = process.env.FEIYUE_AGY_PATH;
  process.env.FEIYUE_AGY_PATH = script;
  t.after(() => {
    stopAgyStandby();
    if (previous === undefined) delete process.env.FEIYUE_AGY_PATH;
    else process.env.FEIYUE_AGY_PATH = previous;
    rmSync(dir, {recursive: true, force: true});
  });
  writeFileSync(script, `
import {readFileSync} from 'node:fs';
const mode = readFileSync(${JSON.stringify(state)}, 'utf8');
if (mode === 'eligibility') {
  console.error('Error: Eligibility check failed: Your current account is not eligible for Antigravity. Verify your account to continue.');
  process.exit(1);
}
if (mode === 'query-fail') {
  console.error('WSL transport error');
  process.exit(1);
}
console.log('gemini-4-hydrogen-medium\\tGemini 4 Hydrogen (Medium)');
`);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  writeFileSync(state, 'eligibility');
  assert.deepEqual(await runAgyPrompt({prompt: '测试'}), {success: false, error: 'AGY_AUTH_REQUIRED'});
  assert.deepEqual(await runAgyIsolated({prompt: '借用'}), {success: false, error: 'AGY_AUTH_REQUIRED'});
  const talk = createAgyConversation();
  t.after(() => talk.close());
  assert.deepEqual(await talk.ask('会话'), {result: null, fresh: true, error: 'AGY_AUTH_REQUIRED'});
  writeFileSync(state, 'query-fail');
  now += 2 * 60_000;
  assert.deepEqual(await runAgyPrompt({prompt: '测试'}), {success: false, error: 'AGY_MODELS_QUERY_FAILED'});
});

test('开启待命后用预热进程应答，用完即弃并立刻预热下一个',async t=>{
  withFake(t);
  startAgyStandby();
  await until(()=>agyStandbyReady(),'备用进程未就绪');
  const first=await runAgyPrompt({prompt:'问',schema,timeoutMs:20000});
  assert.equal(first.warm,true);assert.deepEqual(first.structuredOutput,{answer:'是'});
  await until(()=>agyStandbyReady(),'用完后未预热下一个');
  const second=await runAgyPrompt({prompt:'你好',timeoutMs:20000});
  assert.equal(second.warm,true);assert.match(second.response,/第1轮/);
  assert.notEqual(first.conversationId,second.conversationId,'每轮必须是新进程，不能共享上下文');
});

test('待命结果不符合 Schema 时回到冷启动的 --json-schema',async t=>{
  withFake(t);
  startAgyStandby();
  await until(()=>agyStandbyReady(),'备用进程未就绪');
  const strict={type:'object',properties:{answer:{enum:['否']}},required:['answer'],additionalProperties:false};
  const result=await runAgyPrompt({prompt:'问',schema:strict,timeoutMs:20000});
  assert.equal(result.success,true);assert.equal(result.warm,undefined);
});

test('AGY 本机模型启动即预热，memory 失败时抛错而不是返回错误对象，关闭时停止待命',async t=>{
  withFake(t);
  const model=createAgyCliModel({});
  await model.start();
  assert.equal(model.snapshot().state,'ready');
  await until(()=>model.standbyReady(),'启动后应预热备用进程');
  assert.deepEqual(await model.memory('材料','判断',schema,undefined,{name:'t'}),{answer:'是'});
  process.env.FEIYUE_AGY_PATH=join(tmpdir(),'不存在的agy.exe');
  stopAgyStandby();
  await assert.rejects(model.memory('材料','判断',schema,undefined,{name:'t'}),error=>typeof error.code==='string'&&error.code.length>0);
  await model.close();
  assert.equal(model.standbyReady(),false);
});

test('对话会话保留同一个进程跨多轮，任务调用仍各用新进程',async t=>{
  withFake(t);
  const model=createAgyCliModel({});
  await model.start();
  await until(()=>model.standbyReady(),'备用进程未就绪');
  const pidOf=r=>/pid(\d+)/.exec(r.reply)[1];
  const a=await model.analyze('你好',{hint:'auto'});
  const b=await model.analyze('在吗',{hint:'auto',previous:{用户:'你好',绯月:'嗨'}});
  const c=await model.analyze('晚安',{hint:'direct'});
  assert.match(a.reply,/第1轮/);assert.match(b.reply,/第2轮/);
  assert.equal(pidOf(a),pidOf(b));
  assert.match(c.reply,/第3轮/);assert.equal(pidOf(c),pidOf(a),'direct 与 auto 共用同一会话');
  assert.equal(model.conversation.turns,3);
  // 任务调用不进会话
  assert.deepEqual(await model.memory('材料','判断',schema,undefined,{name:'t'}),{answer:'是'});
  assert.equal(model.conversation.turns,3);
  await model.close();
  assert.equal(model.conversation.active,false);
});

test('会话进程中途退出后下一轮自动换新进程；轮数达上限也会换',async t=>{
  withFake(t);
  const talk=createAgyConversation({maxTurns:2});
  t.after(()=>talk.close());
  const pid=r=>/pid(\d+)/.exec(r.result.response)[1];
  const one=await talk.ask('你好',{timeoutMs:20000}),two=await talk.ask('再来',{timeoutMs:20000});
  assert.equal(one.fresh,true);assert.equal(two.fresh,false);assert.equal(pid(one),pid(two));
  const three=await talk.ask('第三句',{timeoutMs:20000});
  assert.equal(three.fresh,true);assert.notEqual(pid(three),pid(one),'达到轮数上限后应换新会话');
  process.kill(Number(pid(three)));
  await new Promise(r=>setTimeout(r,300));
  const four=await talk.ask('被杀之后',{timeoutMs:20000});
  assert.equal(four.fresh,true);assert.notEqual(pid(four),pid(three));
});

test('一次预热结束后一旦开始使用才立刻预热下一条，且新对话会话可直接复用预热进程',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'agy-preheat-order-'));
  const logFile=join(dir,'events.log');
  const script=join(dir,'slow-init-agy.mjs');
  writeFileSync(script,`
import {appendFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
if (process.argv[2] === 'models') {
  console.log('gemini-4-hydrogen-medium\\tGemini 4 Hydrogen (Medium)');
  process.exit(0);
}
appendFileSync(${JSON.stringify(logFile)}, 'spawn:'+process.pid+'\\n');
setTimeout(()=>{
  appendFileSync(${JSON.stringify(logFile)}, 'init:'+process.pid+'\\n');
  console.log(JSON.stringify({event:'init',conversation_id:'c-'+process.pid}));
  createInterface({input:process.stdin}).on('line',line=>{
    const msg=JSON.parse(line);
    appendFileSync(${JSON.stringify(logFile)}, 'turn:'+process.pid+'\\n');
    console.log(JSON.stringify({event:'result',result:{conversation_id:'c-'+process.pid,status:'SUCCESS',response:'ok pid'+process.pid+' '+msg.message.content,duration_seconds:0.01}}));
  });
}, 180);
`,'utf8');
  const previous=process.env.FEIYUE_AGY_PATH;
  process.env.FEIYUE_AGY_PATH=script;
  t.after(()=>{stopAgyStandby();if(previous===undefined)delete process.env.FEIYUE_AGY_PATH;else process.env.FEIYUE_AGY_PATH=previous;rmSync(dir,{recursive:true,force:true});});

  const events=()=>readFileSync(logFile,'utf8').trim().split('\n').filter(Boolean);
  await startAgyStandby();
  // 在第 1 次预热尚未结束前立即发起调用：不应提前并发启动第 2 个预热进程
  const pending=runAgyPrompt({prompt:'第一问',timeoutMs:10000});

  const res=await pending;
  assert.equal(res.warm,true);
  await until(()=>events().filter(e=>e.startsWith('spawn:')).length>=2,'开始使用后应立刻启动第 2 条预热');
  const allAfterFirst=events();
  const firstInitIdx=allAfterFirst.findIndex(e=>e.startsWith('init:'));
  const spawnsBeforeInit=allAfterFirst.slice(0,firstInitIdx).filter(e=>e.startsWith('spawn:')).length;
  assert.equal(spawnsBeforeInit,1,'第 1 次预热尚未结束前不应提前启动下一条预热');
  const secondSpawnIdx=allAfterFirst.findIndex((e,i)=>i>0&&e.startsWith('spawn:'));
  assert.ok(firstInitIdx>=0&&secondSpawnIdx>firstInitIdx,'应在第 1 条预热结束后开始使用时再启动第 2 条预热');

  // 等第 2 条预热就绪后，新对话会话应直接领用第 2 条，并立刻预热第 3 条
  await until(()=>agyStandbyReady(),'第 2 条预热未就绪');
  const talk=createAgyConversation();
  t.after(()=>talk.close());
  const secondPid=events().filter(e=>e.startsWith('init:'))[1].split(':')[1];
  const convRes=await talk.ask('对话首句',{timeoutMs:10000});
  assert.match(convRes.result.response,new RegExp('pid'+secondPid),'新对话会话应直接复用已预热进程');
  await until(()=>agyStandbyReady(),'对话开始使用后应立刻预热第 3 条');
  assert.ok(events().filter(e=>e.startsWith('spawn:')).length>=3);
});
