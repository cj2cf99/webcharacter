import test from 'node:test';
import assert from 'node:assert/strict';
import {createAiWorkflowModel} from '../../desktop/ai-workflow-model.mjs';

const textSchema={type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false};
const verdictSchema={type:'object',properties:{answer:{enum:['是','否']}},required:['answer'],additionalProperties:false};

function setup(t,reply){
  const calls=[],local=[];
  const key=process.env.bandao_api_key,geminiKey=process.env.gemini_aoxing_API_KEY,realFetch=globalThis.fetch;
  const agyPath=process.env.FEIYUE_AGY_PATH,agyWsl=process.env.FEIYUE_AGY_WSL_DISTRO;
  process.env.bandao_api_key='fixture-key';
  process.env.FEIYUE_AGY_WSL_DISTRO='off';
  process.env.FEIYUE_AGY_PATH='__missing_agy_for_cloud_lane_test__';
  delete process.env.gemini_aoxing_API_KEY;
  globalThis.fetch=async(url,options)=>{
    calls.push({url,headers:options.headers,body:JSON.parse(options.body)});
    return Response.json({choices:[{finish_reason:'stop',message:{content:reply}}]});
  };
  t.after(()=>{
    globalThis.fetch=realFetch;
    if(key===undefined)delete process.env.bandao_api_key;else process.env.bandao_api_key=key;
    if(geminiKey===undefined)delete process.env.gemini_aoxing_API_KEY;else process.env.gemini_aoxing_API_KEY=geminiKey;
    if(agyPath===undefined)delete process.env.FEIYUE_AGY_PATH;else process.env.FEIYUE_AGY_PATH=agyPath;
    if(agyWsl===undefined)delete process.env.FEIYUE_AGY_WSL_DISTRO;else process.env.FEIYUE_AGY_WSL_DISTRO=agyWsl;
  });
  const ai=createAiWorkflowModel({file:':memory:',model:{memory:async value=>{local.push(value);return {answer:'是'};},close:async()=>{}}});
  t.after(()=>ai.close());
  return {ai,calls,local};
}

test('非判断任务单次走半岛 deepseek-v4.1-flash，低档思考，JSON 输出',async t=>{
  const {ai,calls,local}=setup(t,JSON.stringify({text:'云端成稿'}));
  const result=await ai.memory('材料','写一段',textSchema,AbortSignal.timeout(5000),{name:'news-editorial',stage:'summary'});
  assert.deepEqual(result,{text:'云端成稿'});
  assert.equal(calls.length,1);assert.deepEqual(local,[]);
  const {url,headers,body}=calls[0];
  assert.equal(url,'https://sub.bandaoapi.com/v1/chat/completions');
  assert.equal(headers.authorization,'Bearer fixture-key');
  assert.equal(body.model,'deepseek-v4.1-flash');assert.equal(body.reasoning_effort,'low');
  assert.equal(body.thinking,undefined);assert.deepEqual(body.response_format,{type:'json_object'});
});

test('封闭判断留本机 4B，不请求云端',async t=>{
  const {ai,calls,local}=setup(t,'{}');
  const result=await ai.memory('材料','是否已说明',verdictSchema,AbortSignal.timeout(5000),{name:'personal-conversation',stage:'explained'});
  assert.deepEqual(result,{answer:'是'});assert.equal(local.length,1);assert.equal(calls.length,0);
});

test('私密任务留本机；云端结果与字段不符时报无效而非交付',async t=>{
  const {ai,calls,local}=setup(t,JSON.stringify({other:1}));
  await ai.memory('私密','写',textSchema,AbortSignal.timeout(5000),{name:'x',aiPrivate:true});
  assert.equal(local.length,1);assert.equal(calls.length,0);
  await assert.rejects(ai.memory('材料','写',textSchema,AbortSignal.timeout(5000),{name:'news-editorial',stage:'summary'}),
    {code:'DEEPSEEK_RESULT_INVALID'});
});

test('Gemini 文字在网关立即返回停用原因',async()=>{
  const {requestGemini}=await import('../../desktop/ai-gateway.mjs');
  const reason='Gemini 暂时被排除，理由：扣费明显快于预期';
  await assert.rejects(requestGemini({messages:[]},{key:'fixture-key',fetcher:()=>assert.fail('停用后不可发起请求'),
    audit:()=>assert.fail('停用后不可创建请求审计')}),{code:'GEMINI_EXCLUDED',message:reason});
});

test('半岛只用专用密钥发送 JPEG，文字仍读普通密钥，单次失败直接回执',async t=>{
  const {cloudVision,isBandaoVisionConfigured,requestBandao,setCloudTaskAudit}=await import('../../desktop/ai-gateway.mjs');
  const {bandao_api_key,bandao_api_high_key}=process.env;
  const calls=[],audits=[];
  let status=200;
  t.after(()=>{
    for(const [name,value] of Object.entries({bandao_api_key,bandao_api_high_key})){
      if(value===undefined)delete process.env[name];else process.env[name]=value;
    }
    setCloudTaskAudit(undefined);
  });
  process.env.bandao_api_key='fixture-text';
  process.env.bandao_api_high_key='fixture-vision';
  setCloudTaskAudit(event=>{audits.push(event);return async()=>{};});
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,authorization:options.headers.authorization,body:JSON.parse(options.body)});
    return status===200?Response.json({choices:[{finish_reason:'stop',message:{content:'图中有蓝色方块'}}]}):new Response('',{status});
  });
  const vision=cloudVision(),image={mime_type:'image/jpeg',data_base64:'/9j/AA=='};
  assert.equal(isBandaoVisionConfigured(),true);
  assert.deepEqual(await vision('图里有什么？',image),{text:'图中有蓝色方块'});
  assert.deepEqual(calls[0].body.messages[1].content,[
    {type:'image_url',image_url:{url:'data:image/jpeg;base64,/9j/AA=='}},{type:'text',text:'图里有什么？'}
  ]);
  assert.equal(audits[0].input.messages[1].content[0].image_url.url,'[JPEG 图像已省略]');
  assert.equal(audits[0].purpose,'半岛识图');
  await requestBandao({messages:[{role:'user',content:'文字检查'}]},{fallback:false});
  status=502;
  assert.deepEqual(await vision('图里有什么？',image),{reason:'半岛识图失败（HTTP 502）',code:'DEEPSEEK_HTTP_502'});
  assert.deepEqual(calls.map(call=>call.authorization),['Bearer fixture-vision','Bearer fixture-text','Bearer fixture-vision']);
  assert.ok(calls.every(call=>call.url==='https://sub.bandaoapi.com/v1/chat/completions'&&
    call.body.model==='deepseek-v4.1-flash'&&call.body.reasoning_effort==='low'));
  delete process.env.bandao_api_high_key;
  assert.equal(isBandaoVisionConfigured(),false);
  assert.equal((await vision('图里有什么？',image)).code,'DEEPSEEK_KEY_MISSING');
  assert.match((await vision('图里有什么？',{...image,mime_type:'image/png'})).reason,/JPEG/);
  assert.equal(calls.length,3);
});

test('公用识图模块优先走本机 AGY CLI 并自动清理临时图片，未安装时回退备用视觉',async t=>{
  const {mkdtemp,readdir,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {createAgyVision}=await import('../../desktop/vision-client.mjs');
  const tempDir=await mkdtemp(join(tmpdir(),'agy-vision-unit-'));
  t.after(()=>rm(tempDir,{recursive:true,force:true}));
  const seen=[];
  const vision=createAgyVision({
    tempDir,
    isAvailable:()=>true,
    runAgy:async({prompt,model})=>{
      const files=await readdir(tempDir);
      seen.push({prompt,model,files});
      return {success:true,response:'画面里是一块红色方块'};
    }
  });
  const image={mime_type:'image/png',data_base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII='};
  assert.deepEqual(await vision('图里有什么？',image,AbortSignal.timeout(5000)),{text:'画面里是一块红色方块'});
  assert.equal(seen.length,1);
  assert.equal(seen[0].files.length,1);
  assert.match(seen[0].files[0],/^vision-.*\.png$/);
  assert.match(seen[0].prompt,new RegExp(seen[0].files[0]));
  assert.deepEqual(await readdir(tempDir),[],'识图结束后应立即清理临时图片');
  assert.deepEqual(await vision('帮我抠图',image,AbortSignal.timeout(5000)),{reason:'视觉模型无法输出图像蒙版'});

  let fallbackCalls=0;
  const fallbackVision=createAgyVision({
    tempDir,
    isAvailable:()=>false,
    fallback:async()=>{fallbackCalls++;return {text:'备用视觉回答'};}
  });
  assert.deepEqual(await fallbackVision('图里有什么？',[],AbortSignal.timeout(5000)),{reason:'AGY CLI 识图参数无效'});
  assert.equal(fallbackCalls,0,'无效图片不应触发备用视觉');
  const aborted=new AbortController();aborted.abort();
  await assert.rejects(()=>fallbackVision('图里有什么？',image,aborted.signal),/AbortError/);
  assert.equal(fallbackCalls,0,'已取消请求不应触发备用视觉');
  assert.deepEqual(await fallbackVision('图里有什么？',image,AbortSignal.timeout(5000)),{text:'备用视觉回答'});
  assert.equal(fallbackCalls,1);

  const multiSeen=[];
  const multiVision=createAgyVision({
    tempDir,
    isAvailable:()=>true,
    runAgy:async({prompt})=>{
      const files=(await readdir(tempDir)).sort();
      multiSeen.push({prompt,files});
      return {success:true,response:'图1是红块，图2是蓝块'};
    }
  });
  assert.deepEqual(await multiVision('对比两张图',[image,{mime_type:'image/jpeg',data_base64:image.data_base64}],AbortSignal.timeout(5000)),{text:'图1是红块，图2是蓝块'});
  assert.equal(multiSeen[0].files.length,2);
  assert.match(multiSeen[0].prompt,/图1（vision-.*）.*图2（vision-.*）/);
  assert.deepEqual(await readdir(tempDir),[],'多图识读结束后应清理全部临时图片');

  const schema={type:'object',properties:{seen:{type:'string'},action:{enum:['ask','quiet']}},required:['seen','action'],additionalProperties:false};
  const structuredVision=createAgyVision({
    tempDir,
    isAvailable:()=>true,
    runAgy:async({schema:passedSchema})=>{
      assert.deepEqual(passedSchema,schema);
      return {success:true,structuredOutput:{seen:'桌面有一张图',action:'ask'},response:'{"seen":"桌面有一张图","action":"ask"}'};
    }
  });
  assert.deepEqual(await structuredVision('看图并判断',image,AbortSignal.timeout(5000),{schema}),
    {data:{seen:'桌面有一张图',action:'ask'},text:'{"seen":"桌面有一张图","action":"ask"}'});
});

test('路由策略集中在 ai-gateway：判断、复核、私密、短评留本机，其余在配置半岛后走云端',async t=>{
  const {routesToCloud}=await import('../../desktop/ai-gateway.mjs');
  const key=process.env.bandao_api_key;
  const agyPath=process.env.FEIYUE_AGY_PATH,agyWsl=process.env.FEIYUE_AGY_WSL_DISTRO;
  process.env.FEIYUE_AGY_WSL_DISTRO='off';
  process.env.FEIYUE_AGY_PATH='__missing_agy_for_cloud_lane_test__';
  t.after(()=>{
    if(key===undefined)delete process.env.bandao_api_key;else process.env.bandao_api_key=key;
    if(agyPath===undefined)delete process.env.FEIYUE_AGY_PATH;else process.env.FEIYUE_AGY_PATH=agyPath;
    if(agyWsl===undefined)delete process.env.FEIYUE_AGY_WSL_DISTRO;else process.env.FEIYUE_AGY_WSL_DISTRO=agyWsl;
  });
  delete process.env.bandao_api_key;
  assert.equal(routesToCloud({kind:'task'}),false);
  process.env.bandao_api_key='fixture-key';
  assert.equal(routesToCloud({kind:'task'}),true);
  assert.equal(routesToCloud({kind:'draft'}),true);
  for(const kind of ['judgment','review'])assert.equal(routesToCloud({kind}),false);
  assert.equal(routesToCloud({kind:'task',private:true}),false);
  assert.equal(routesToCloud({kind:'task',short:true}),false);
  // AGY CLI 可用时不再绕过 AGY 直走半岛
  process.env.FEIYUE_AGY_PATH=import.meta.filename;
  assert.equal(routesToCloud({kind:'task'}),false);
  assert.equal(routesToCloud({kind:'draft'}),false);
});

test('半岛返回正文而不是 JSON 时带提醒重试一次，仍不合格才报错',async t=>{
  const {askBandaoJson}=await import('../../desktop/ai-gateway.mjs');
  const key=process.env.bandao_api_key,realFetch=globalThis.fetch;
  process.env.bandao_api_key='fixture-key';
  const bodies=[];let replies;
  globalThis.fetch=async(_url,options)=>{bodies.push(JSON.parse(options.body));
    return Response.json({choices:[{finish_reason:'stop',message:{content:replies.shift()}}]});};
  t.after(()=>{globalThis.fetch=realFetch;if(key===undefined)delete process.env.bandao_api_key;else process.env.bandao_api_key=key;});
  const schema={type:'object',properties:{reply:{type:'string'}},required:['reply'],additionalProperties:false};
  replies=['直接写的正文',JSON.stringify({reply:'好的'})];
  assert.deepEqual(await askBandaoJson({instruction:'回答',schema,input:{问:'你好'}}),{reply:'好的'});
  assert.equal(bodies.length,2);
  assert.match(bodies[0].messages[1].content,/只返回一个 JSON 对象/);
  assert.match(bodies[1].messages.at(-1).content,/上一次输出不是/);
  bodies.length=0;replies=['正文一','正文二'];
  await assert.rejects(askBandaoJson({instruction:'回答',schema,input:'x',fallback:false}),{code:'DEEPSEEK_RESULT_INVALID',output:'正文二'});
  assert.equal(bodies.length,2);
});

test('requestAgyFirst 优先走 AGY CLI（文本与 JSON），失败或输出无效时自动兜底半岛',async t=>{
  const {requestAgyFirst}=await import('../../desktop/ai-gateway.mjs');
  const key=process.env.bandao_api_key;
  process.env.bandao_api_key='fixture-key';
  t.after(()=>{if(key===undefined)delete process.env.bandao_api_key;else process.env.bandao_api_key=key;});

  let bandaoCalls=0;
  const fetcher=async()=>{bandaoCalls++;return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({ok:true})}}]});};

  // 1. AGY 成功返回文本：不访问半岛
  const textRes=await requestAgyFirst({messages:[{role:'user',content:'公开问题'}]},{
    fetcher,
    agyReady:()=>true,
    agyRun:async()=>({success:true,response:'AGY 回答'})
  });
  assert.deepEqual(textRes,{content:'AGY 回答',finishReason:'stop'});
  assert.equal(bandaoCalls,0);

  // 2. AGY 成功返回 JSON：不访问半岛
  const jsonRes=await requestAgyFirst({response_format:{type:'json_object'},messages:[{role:'user',content:'生成 JSON'}]},{
    fetcher,
    agyReady:()=>true,
    agyRun:async()=>({success:true,response:'```json\n{"from":"agy"}\n```'})
  });
  assert.deepEqual(jsonRes,{content:'{"from":"agy"}',finishReason:'stop'});
  assert.equal(bandaoCalls,0);

  // 3. AGY 返回非 JSON 或失败：自动兜底半岛并记录回退日志
  const logs=[];
  const fbRes=await requestAgyFirst({response_format:{type:'json_object'},messages:[{role:'user',content:'生成 JSON'}]},{
    fetcher,
    agyReady:()=>true,
    agyRun:async()=>({success:true,response:'不是合法JSON'}),
    fallbackLog:entry=>logs.push(entry)
  });
  assert.deepEqual(fbRes,{content:'{"ok":true}',finishReason:'stop'});
  assert.equal(bandaoCalls,1);
  assert.equal(logs.length,1);
  assert.equal(logs[0].fallback,'半岛');
  assert.equal(logs[0].result,'已兜底恢复');

  // 4. singlePass 主模型（AGY CLI）单次完成 aiReview 任务，不走本机 4B 的 draft->check 多轮起草
  let calls=0;
  const agyWorkflow=createAiWorkflowModel({file:':memory:',model:{singlePass:true,memory:async()=>{calls++;return {text:'AGY 单次完成'};},close:async()=>{}}});
  t.after(()=>agyWorkflow.close());
  assert.deepEqual(await agyWorkflow.memory('材料','写一段',textSchema,AbortSignal.timeout(5000),{name:'news-summary',aiReview:true,aiStrictReview:true}),{text:'AGY 单次完成'});
  assert.equal(calls,1);
});
