// 绯月所有对 AI 的出站调用统一从这里走：云端客户端、路由策略、半岛文字、Gemini 视觉与生图。
// 本机 4B 由 balanced-local-model 加载；是否留本机由 routesToCloud 决定，其余一律走这里的云端入口。
import {dirname,join} from 'node:path';
import {valid} from './ai-schema.mjs';
// 本机模型层只在这里装配；业务模块不得直接 import 它们（见 ai-gateway-guard 测试）。
import {createBalancedLocalModel,readGpuLoad} from './balanced-local-model.mjs';
import {createAiWorkflowModel} from './ai-workflow-model.mjs';
import {createLocalModel,desktopModelPath,LOCAL_MODEL_FILE} from './local-model.mjs';
import {createAgyCliModel,testAgyCliPipeline} from './agy-local-model.mjs';
import {agyActiveCalls,extractJson,isAgyInstalled,isAgyResourceExhausted,resolveAgyDeepModel,runAgyIsolated,runAgyPrompt,standbyDir} from './agy-cli-client.mjs';

// 本机借用接口的 agy 文本通道：未安装时不提供；绯月自身在用或额度冷却时让借用方等待。
export function agyBorrow(){
  return isAgyInstalled()?{agy:input=>runAgyIsolated(input),
    agyBusy:()=>isAgyResourceExhausted()?'cooldown':agyActiveCalls()?'busy':null}:{};
}
import {createAgyVision,normalizeImageList,normalizeVisionAnswer,parseVisionJson,rejectCutoutQuestion,VISION_SYSTEM_PROMPT} from './vision-client.mjs';
import {createAiNetworkPool} from './ai-network-pool.mjs';
import {capTimeoutMs} from './ai-execution-round.mjs';

const networkPool=createAiNetworkPool();
const nativeFetch=globalThis.fetch;

export {readGpuLoad,desktopModelPath,testAgyCliPipeline};

// ───────── 本机 AI 装配 ─────────
// AGY CLI 访问失败时交给半岛处理文字或结构化推理，半岛失败即返回。
function createBandaoFallback(){
  return async ({instruction,input,prompt,schema,signal,purpose})=>{
    if(!isBandaoConfigured())return {success:false,error:'DEEPSEEK_KEY_MISSING'};
    try{
      if(schema){
        const structuredOutput=await askBandaoJson({
          instruction:instruction||'请按要求输出结果。',
          schema,
          input:input??prompt??'',
          signal,
          purpose:purpose||'AGY 兜底',
          fallback:false
        });
        return {success:true,structuredOutput,response:JSON.stringify(structuredOutput),fallback:'bandao'};
      }
      const messages=instruction
        ?[{role:'system',content:instruction},{role:'user',content:String(input??prompt??'')}]
        :[{role:'user',content:String(prompt??input??'')}];
      const {content}=await requestBandao({messages},{signal,purpose:purpose||'AGY 兜底',fallback:false});
      return {success:true,response:content,fallback:'bandao'};
    }catch(error){
      signal?.throwIfAborted?.();
      return {success:false,error:error?.code||error?.message||'DEEPSEEK_UNAVAILABLE'};
    }
  };
}

// 临时开关：暂时用 AGY CLI 代替本机 4B 访问（含 direct 直连与 onDevice 任务）；
// 恢复本机 4B 时改为 false 即可，withOnDevice 逻辑完整保留。
const TEMP_AGY_REPLACES_LOCAL_AI=true;

// 业务模块拿到的 AI 对象就是这里返回的 localModel：memory（结构化）、work、analyze（对话）。
// 本机后端：已安装 AGY CLI 时用它（常驻备用进程，随时待命；访问失败时由半岛文字兜底），否则装配本机 4B；base 可由测试或调用方注入。
// AGY 实际在云端推理，直连原另配一份本机 4B（按需装载），见 withOnDevice；临时开关开启时一并由 AGY CLI 代替。
export function createLocalAi({base,utilityProcess,modelPath,file,log,onBusy,safeStorage,useAgy=true,agyFallback,replaceLocalWithAgy=TEMP_AGY_REPLACES_LOCAL_AI}={}){
  const fallback=agyFallback===undefined?createBandaoFallback():agyFallback;
  const agy=useAgy&&isAgyInstalled()?createAgyCliModel({log,fallback}):null;
  const device=()=>utilityProcess?createBalancedLocalModel({utilityProcess,modelPath,log,localFirst:true,taskDevice:'gpu'}):null;
  const model=base??(replaceLocalWithAgy&&agy?agy:withOnDevice(agy,device()));
  if(!model)return null;
  try{return createAiWorkflowModel({model,file,log,onBusy,safeStorage});}
  catch(error){
    void log?.({direction:'local',route:'AI 询问池',stage:'本机队列暂不可用',error:error.code??error.name});
    return model;
  }
}

// 直连只走本机：hint 为 direct 的对话、带 onDevice 的任务和直连预热交给 device，其余照走 cloud。
// 没有本机模型时报错，不回落到云端。
export function withOnDevice(cloud,device){
  if(!cloud){
    if(!device)return null;
    return {...device,async memory(text,instruction,schema,signal,skill,meter){
      if(skill?.agyOnly)throw Object.assign(Error('AGY CLI 未就绪'),{code:'AGY_NOT_AVAILABLE'});
      return device.memory(text,instruction,schema,signal,skill,meter);
    }};
  }
  const unavailable=()=>Object.assign(Error('直连需要本机模型，当前未就绪'),{code:'LOCAL_AI_NOT_READY'});
  const local=()=>{if(!device)throw unavailable();return device;};
  return {...cloud,
    analyze:async(text,options={})=>options.hint!=='direct'?cloud.analyze(text,options):
      device?device.analyze(text,options):{error:unavailable().code},
    preheatConversation:async(route,signal)=>route!=='direct'?cloud.preheatConversation(route,signal):
      device?device.preheatConversation(route,signal):{error:unavailable().message},
    memory:async(text,instruction,schema,signal,skill,meter)=>
      (skill?.onDevice?local():cloud).memory(text,instruction,schema,signal,skill,meter),
    isBusy:()=>Boolean(cloud.isBusy?.()||device?.isBusy()),
    // 让出显卡时两边一起停；任一边正忙就都不停。
    async suspend(){
      if(!await cloud.suspend())return false;
      if(device&&!await device.suspend()){cloud.resume();return false;}
      return true;
    },
    resume(){cloud.resume();device?.resume();},
    async close(){await Promise.all([cloud.close(),device?.close()]);}};
}

// 绯月专聊的模型：AGY CLI 已安装时同样用它（失败时由半岛兜底），否则独占一份 4B（CPU），避免和主对话抢 GPU。
export function createPrivateModel({utilityProcess,modelPath,log,useAgy=true,agyFallback}){
  const fallback=agyFallback===undefined?createBandaoFallback():agyFallback;
  if(useAgy&&isAgyInstalled())return createAgyCliModel({log,fallback,ownsStandby:false});
  return createLocalModel({utilityProcess,modelPath:join(dirname(modelPath),LOCAL_MODEL_FILE),device:'cpu',log});
}

// ───────── 路由策略 ─────────
// AGY CLI 可用且未熔断时优先走 AGY 主通道（自带失败兜底半岛）；
// AGY 不可用或熔断时：判断、复核与私密任务留本机，其余交半岛云端。
export const localKinds=['judgment','review'];
export const isAgyTextReady=()=>isAgyInstalled()&&!isAgyResourceExhausted();
export function routesToCloud({kind,private:isPrivate=false,short=false}={}){
  if(isAgyTextReady())return false;
  return !isPrivate&&!short&&!localKinds.includes(kind)&&isBandaoConfigured();
}

// 云端 OpenAI 兼容接口的公用客户端：鉴权、超时、取消、密钥脱敏和任务日志审计。
// 各供应商只在 本文件下面各供应商段声明端点、密钥变量和默认参数。
let taskAudit;
let cloudFallbackLog;

export function setCloudTaskAudit(audit){
  taskAudit=audit;
}

export function setCloudFallbackLog(log){
  cloudFallbackLog=log;
}

export function createCloudClient({endpoint,keyName,codePrefix,defaults={}}){
  const unavailable=code=>Object.assign(Error(code),{code});
  const isConfigured=()=>Boolean(process.env[keyName]?.trim());
  async function request(payload,{signal,timeoutMs=30000,fetcher=fetch,key=process.env[keyName],audit=taskAudit,purpose='模型调用',priority=1}={}){
    payload={...defaults,...payload};
    const secret=key?.trim();
    const scrub=value=>value===undefined?value:JSON.parse(JSON.stringify(value,(_key,entry)=>{
      if(typeof entry!=='string')return entry;
      if(entry.startsWith('data:image/jpeg;base64,'))return '[JPEG 图像已省略]';
      return secret?entry.replaceAll(secret,'[已隐藏 API 密钥]'):entry;
    }));
    let finish;
    try{
      finish=await audit?.({purpose,input:scrub(payload)});
    }catch{
      throw unavailable(codePrefix+'AUDIT_FAILED');
    }
    const start=performance.now();
    const effectiveTimeoutMs=capTimeoutMs(timeoutMs,30_000);
    const deadline=AbortSignal.timeout(effectiveTimeoutMs);
    const active=signal?AbortSignal.any([signal,deadline]):deadline;
    let status,output,errorCode;
    try{
      if(!secret)throw unavailable(codePrefix+'KEY_MISSING');
      active.throwIfAborted();
      let responseOk,raw,body;
      if(fetcher===nativeFetch){
        const res=await networkPool.dispatch({
          endpoint,
          headers:{authorization:'Bearer '+secret,'content-type':'application/json'},
          body:JSON.stringify(payload),
          timeoutMs:effectiveTimeoutMs,
          signal,
          priority
        });
        if(!res.ok){
          signal?.throwIfAborted();
          throw unavailable(res.timedOut?codePrefix+'TIMEOUT':codePrefix+'UNAVAILABLE');
        }
        status=res.status;responseOk=res.responseOk;raw=res.raw;body=res.body;
      }else{
        let response;
        try{
          response=await fetcher(endpoint,{
            method:'POST',redirect:'error',signal:active,
            headers:{authorization:'Bearer '+secret,'content-type':'application/json'},
            body:JSON.stringify(payload)
          });
          status=response.status;responseOk=response.ok;
          raw=await response.text();
        }catch{
          signal?.throwIfAborted();
          throw unavailable(deadline.aborted?codePrefix+'TIMEOUT':codePrefix+'UNAVAILABLE');
        }
        try{body=JSON.parse(raw);}catch{/* 非 JSON 错误回执仍可在本地查看。 */}
      }
      if(!responseOk){
        output=body?.error??body??raw;
        throw unavailable(codePrefix+'HTTP_'+status);
      }
      const choice=body?.choices?.[0];
      output=choice?{content:choice.message?.content,finishReason:choice.finish_reason,model:body.model,usage:body.usage}
        :body?.error??body??raw;
      active.throwIfAborted();
      if(typeof choice?.message?.content!=='string'||!choice.message.content.trim())throw Error();
      return {content:choice.message.content,finishReason:choice.finish_reason};
    }catch(error){
      errorCode=signal?.aborted?codePrefix+'CANCELLED':deadline.aborted?codePrefix+'TIMEOUT':
        typeof error.code==='string'?error.code:codePrefix+'RESULT_INVALID';
      signal?.throwIfAborted();
      throw Object.assign(Error(errorCode),{code:errorCode,...(finish?.stepId?{stepId:finish.stepId}:{})});
    }finally{
      if(finish)try{
        await finish({output:scrub(output),error:errorCode,httpStatus:status,durationMs:Math.round(performance.now()-start)});
      }catch{
        throw unavailable(codePrefix+'AUDIT_FAILED');
      }
    }
  }
  return {request,isConfigured};
}

// ───────── 半岛文字（deepseek-v4.1-flash，低档思考；失败时依次兜底 Gemini → AGY CLI）─────────

// 半岛中转站 deepseek-v4.1-flash，统一低档思考。错误码沿用 DEEPSEEK_ 前缀，调用方无需改动。
const bandaoProvider={
  endpoint:'https://sub.bandaoapi.com/v1/chat/completions',codePrefix:'DEEPSEEK_',
  defaults:{model:'deepseek-v4.1-flash',reasoning_effort:'low'}
};
const bandaoClient=createCloudClient({...bandaoProvider,keyName:'bandao_api_key'});
export const isBandaoConfigured=bandaoClient.isConfigured;
const bandaoVisionClient=createCloudClient({...bandaoProvider,keyName:'bandao_api_high_key'});
export const isBandaoVisionConfigured=bandaoVisionClient.isConfigured;

// ───────── Gemini 文字与视觉 ─────────

const geminiApiExcluded=true;
const geminiKeyName='gemini_aoxing_API_KEY';
function requireGeminiApi(){
  if(geminiApiExcluded)throw Object.assign(Error('Gemini 暂时被排除，理由：扣费明显快于预期'),{code:'GEMINI_EXCLUDED'});
}

// Google 官方 OpenAI 兼容端点，视觉使用 flash-lite，思考强度中档（2.5 系列已对新用户下线）。
const geminiClient=createCloudClient({
  endpoint:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',keyName:geminiKeyName,
  codePrefix:'GEMINI_',defaults:{model:'gemini-3.1-flash-lite',reasoning_effort:'medium'}
});
export async function requestGemini(payload,options){
  requireGeminiApi();
  return geminiClient.request(payload,options);
}
export const isGeminiConfigured=()=>!geminiApiExcluded&&geminiClient.isConfigured();

const nonFallbackBandaoCodes=new Set(['DEEPSEEK_KEY_MISSING','DEEPSEEK_AUDIT_FAILED','DEEPSEEK_CANCELLED']);
const canFallbackBandaoError=error=>!nonFallbackBandaoCodes.has(error?.code);
const FALLBACK_TIMEOUT_CAP_MS=30_000;
const fallbackTimeoutMs=(timeoutMs,fallback=30_000)=>Math.min(capTimeoutMs(timeoutMs,fallback),FALLBACK_TIMEOUT_CAP_MS);
const isAgyFallbackReady=()=>(globalThis.fetch===nativeFetch||Boolean(process.env.FEIYUE_AGY_PATH))&&isAgyInstalled()&&!isAgyResourceExhausted();

const BANDAO_COOLDOWN_MS=3*60_000;
const BANDAO_COOLDOWN_STREAK=3;
let bandaoFailureStreak=0,bandaoCooldownUntil=0,bandaoCooldownCode='';
export function resetBandaoCooldown(){bandaoFailureStreak=0;bandaoCooldownUntil=0;bandaoCooldownCode='';}
const isBandaoTransientError=error=>/^DEEPSEEK_HTTP_5\d\d$/u.test(error?.code??'')||error?.code==='DEEPSEEK_TIMEOUT'||error?.code==='DEEPSEEK_UNAVAILABLE';
function noteBandaoSuccess(){bandaoFailureStreak=0;bandaoCooldownUntil=0;bandaoCooldownCode='';}
function noteBandaoFailure(error){
  if(!isBandaoTransientError(error)){bandaoFailureStreak=0;return;}
  bandaoFailureStreak++;
  if(bandaoFailureStreak>=BANDAO_COOLDOWN_STREAK){
    bandaoCooldownUntil=Date.now()+BANDAO_COOLDOWN_MS;
    bandaoCooldownCode=error.code;
  }
}
const isBandaoCooling=(enabled)=>enabled&&Date.now()<bandaoCooldownUntil;
const cooldownError=()=>Object.assign(Error(bandaoCooldownCode||'DEEPSEEK_HTTP_502'),{code:bandaoCooldownCode||'DEEPSEEK_HTTP_502'});

function toGeminiPayload(payload){
  const {model:_model,reasoning_effort:_effort,...rest}=payload??{};
  return rest;
}

function messagesToAgyPrompt(messages,jsonObject=false){
  const parts=[];
  for(const msg of messages??[]){
    const text=typeof msg?.content==='string'?msg.content:JSON.stringify(msg?.content??'');
    if(!text.trim())continue;
    parts.push(msg.role==='assistant'?'【此前回复】\n'+text:text);
  }
  if(jsonObject)parts.push('只输出一个合法的 JSON 对象，不要附加说明或代码块。');
  return parts.join('\n\n');
}

async function runAgyWithTimeout(agyRun,{prompt,schema,signal,timeoutMs}){
  const limitMs=fallbackTimeoutMs(timeoutMs,30_000);
  const deadline=AbortSignal.timeout(limitMs);
  const active=signal?AbortSignal.any([signal,deadline]):deadline;
  try{
    return await agyRun({prompt,schema,signal:active,timeoutMs:limitMs});
  }catch{
    signal?.throwIfAborted?.();
    return {success:false,error:deadline.aborted?'TIMEOUT':'AGY_CLI_FAILED'};
  }
}

function parseJsonObject(text){
  const parsed=extractJson(text);
  return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:undefined;
}

function stripCodeFence(text){
  return String(text??'').trim().replace(/^```(?:json)?\s*/iu,'').replace(/\s*```$/u,'');
}

function logCloudFallback({log=cloudFallbackLog,purpose='模型调用',primaryError,fallback,outcome,error,cooldown=false}={}){
  if(typeof log!=='function')return;
  const code=primaryError?.code??primaryError?.name??'DEEPSEEK_FAILED';
  const stage=outcome==='ok'
    ?(cooldown?`半岛冷却中（前序故障：${code}），已由 ${fallback} 兜底成功`:`主请求失败（${code}），已由 ${fallback} 兜底成功`)
    :`主请求失败（${code}），兜底均失败`;
  void log({
    direction:'local',
    route:'DeepSeek 兜底',
    operation:purpose,
    stage,
    primary_error:code,
    ai_step_id:primaryError?.stepId??null,
    ...(fallback?{fallback}:{}),
    result:outcome==='ok'?'已兜底恢复':'兜底失败',
    ...(cooldown?{cooldown:true}:{}),
    ...(error?{error}:{})
  });
}

// 优先走本机 AGY CLI，失败、超时或额度熔断时自动兜底半岛（不再反向回跳 AGY）。
// 调用方显式注入测试 fetcher/key 或替换全局 fetch（且未注入 agyRun/agyReady）时保留既有半岛单测路径。
export async function requestAgyFirst(payload,options={}){
  const {
    signal,timeoutMs=60_000,fetcher=fetch,agyRun=runAgyPrompt,agyReady=isAgyTextReady,
    purpose='模型调用',fallbackLog=cloudFallbackLog
  }=options;
  signal?.throwIfAborted();
  const jsonMode=payload?.response_format?.type==='json_object';
  const customAgy=options.agyRun!==undefined||options.agyReady!==undefined;
  const useAgy=(customAgy||options.key===undefined&&fetcher===nativeFetch&&globalThis.fetch===nativeFetch)&&agyReady();
  let agyError;
  if(useAgy){
    const rawPrompt=messagesToAgyPrompt(payload?.messages,jsonMode);
    const hasSystem=Array.isArray(payload?.messages)&&payload.messages.some(m=>m?.role==='system');
    const agyPrompt=rawPrompt&&!jsonMode&&!hasSystem?'直接简明回答，不要执行本机操作或访问本机文件。\n\n'+rawPrompt:rawPrompt;
    if(agyPrompt){
      try{
        const limitMs=capTimeoutMs(timeoutMs);
        const deadline=AbortSignal.timeout(limitMs);
        const active=signal?AbortSignal.any([signal,deadline]):deadline;
        const agyRes=await agyRun({prompt:agyPrompt,signal:active,timeoutMs:limitMs});
        signal?.throwIfAborted?.();
        if(agyRes?.success){
          if(jsonMode){
            const parsed=parseJsonObject(agyRes.response);
            if(parsed)return {content:JSON.stringify(parsed),finishReason:'stop'};
            agyError=Object.assign(Error('AGY 返回 JSON 格式无效'),{code:'AGY_RESULT_INVALID'});
          }else{
            const text=String(agyRes.response??'').trim();
            if(text)return {content:text,finishReason:'stop'};
            agyError=Object.assign(Error('AGY 返回空文本'),{code:'AGY_RESULT_INVALID'});
          }
        }else{
          agyError=Object.assign(Error(agyRes?.error||'AGY_CLI_FAILED'),{code:agyRes?.error||'AGY_CLI_FAILED'});
        }
      }catch(error){
        signal?.throwIfAborted?.();
        agyError=error;
      }
    }
  }
  try{
    const res=await requestBandao(payload,{...options,...(useAgy?{fallback:false,allowAgyFallback:false}:{})});
    if(agyError)logCloudFallback({log:fallbackLog,purpose,primaryError:agyError,fallback:'半岛',outcome:'ok'});
    return res;
  }catch(error){
    if(agyError)logCloudFallback({log:fallbackLog,purpose,primaryError:agyError,fallback:'半岛',outcome:'failed',error:error?.code||error?.message});
    throw error;
  }
}

// 半岛文字统一入口：半岛失败时先兜底 Gemini，再兜底 AGY CLI；单条兜底超时自动停止并跳过，全部失败保留半岛原始错误码。
export async function requestBandao(payload,options={}){
  const {
    signal,timeoutMs=30000,fetcher=fetch,audit=taskAudit,purpose='模型调用',priority=1,key=process.env.bandao_api_key,
    fallback,allowAgyFallback=true,fallbackLog=cloudFallbackLog,
    geminiRequest=requestGemini,agyRun=runAgyPrompt,
    geminiReady=isGeminiConfigured,agyReady=isAgyFallbackReady
  }=options;
  signal?.throwIfAborted();
  // 调用方显式注入测试 fetcher 时默认仅测半岛本身，除非显式开启 fallback:true。
  const useFallback=fallback===undefined?fetcher===fetch:Boolean(fallback);
  const jsonMode=payload?.response_format?.type==='json_object';
  const useCooldown=useFallback&&fetcher===nativeFetch&&globalThis.fetch===nativeFetch&&Boolean(key?.trim())&&
    (geminiReady()||(allowAgyFallback&&agyReady()));
  async function callBandao(){
    const res=await bandaoClient.request(payload,options);
    if(!jsonMode)return res;
    if(res?.finishReason==='stop'){
      const parsed=parseJsonObject(res.content);
      if(parsed)return {content:JSON.stringify(parsed),finishReason:'stop'};
    }
    throw Object.assign(Error('云端结果与任务字段不符'),{code:'DEEPSEEK_RESULT_INVALID'});
  }
  let primaryError,cooldownSkipped=false;
  if(isBandaoCooling(useCooldown)){
    cooldownSkipped=true;
    primaryError=cooldownError();
  }else{
    try{
      const res=await callBandao();
      if(useCooldown)noteBandaoSuccess();
      return res;
    }catch(error){
      signal?.throwIfAborted?.();
      if(useCooldown)noteBandaoFailure(error);
      primaryError=error;
      if(!useFallback||!canFallbackBandaoError(error))throw error;
    }
  }
  const fbTimeoutMs=fallbackTimeoutMs(timeoutMs,30_000);
  let attempted=false;
  if(geminiReady()){
    attempted=true;
    try{
      const gemRes=await geminiRequest(toGeminiPayload(payload),{
        signal,timeoutMs:fbTimeoutMs,audit,priority,purpose:`${purpose}（Gemini 兜底）`
      });
      if(!jsonMode){
        logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'Gemini',outcome:'ok',cooldown:cooldownSkipped});
        return gemRes;
      }
      if(gemRes?.finishReason==='stop'){
        const parsed=parseJsonObject(gemRes.content);
        if(parsed){
          logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'Gemini',outcome:'ok',cooldown:cooldownSkipped});
          return {content:JSON.stringify(parsed),finishReason:'stop'};
        }
      }
    }catch(error){
      signal?.throwIfAborted?.();
    }
  }
  if(allowAgyFallback&&agyReady()){
    const agyPrompt=messagesToAgyPrompt(payload?.messages,jsonMode);
    if(agyPrompt){
      attempted=true;
      const agyRes=await runAgyWithTimeout(agyRun,{prompt:agyPrompt,signal,timeoutMs:fbTimeoutMs});
      signal?.throwIfAborted?.();
      if(agyRes?.success){
        if(jsonMode){
          const parsed=parseJsonObject(agyRes.response);
          if(parsed){
            logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'AGY CLI',outcome:'ok',cooldown:cooldownSkipped});
            return {content:JSON.stringify(parsed),finishReason:'stop'};
          }
        }else{
          const text=String(agyRes.response??'').trim();
          if(text){
            logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'AGY CLI',outcome:'ok',cooldown:cooldownSkipped});
            return {content:text,finishReason:'stop'};
          }
        }
      }
    }
  }
  if(cooldownSkipped){
    resetBandaoCooldown();
    try{
      const res=await callBandao();
      return res;
    }catch(error){
      signal?.throwIfAborted?.();
      primaryError=error;
    }
  }
  if(attempted)logCloudFallback({log:fallbackLog,purpose,primaryError,outcome:'failed',error:'DEEPSEEK_FALLBACK_FAILED'});
  throw primaryError;
}

// ───────── 结构化 JSON 输出 ─────────

// 本地调用文字模型的唯一云端入口：半岛 deepseek-v4.1-flash，JSON 输出并按 schema 校验。
// 半岛失败（含 HTTP 502/超时或连续两次非 JSON）时依次兜底 Gemini → AGY CLI；单条兜底超时自动停止并跳过，全部失败抛半岛原始错误。
export async function askBandaoJson({instruction,schema,input,signal,purpose='AI 任务',timeoutMs=90_000,
  fallback=true,allowAgyFallback=true,fallbackLog=cloudFallbackLog,geminiRequest=requestGemini,agyRun=runAgyPrompt,
  geminiReady=isGeminiConfigured,agyReady=isAgyFallbackReady}={}){
  signal?.throwIfAborted();
  const text=typeof input==='string'?input:JSON.stringify(input);
  const system=instruction+'\n只输出符合以下 JSON Schema 的 JSON 对象，不附加说明。\n'+JSON.stringify(schema);
  // 中转站的 json_object 模式并不总是强制 JSON：模型偶尔直接写正文。用户消息末尾再提醒一次，仍不合格就带原因重来一次。
  const reminder='\n\n（只返回一个 JSON 对象，字段见系统提示的 Schema。）';
  async function runJsonClient(clientRequest,tag,stepTimeoutMs,allowFence=true){
    let last;
    for(let attempt=0;attempt<2;attempt++){
      const messages=[{role:'system',content:system},{role:'user',content:text+reminder}];
      if(attempt)messages.push({role:'user',content:'上一次输出不是符合 Schema 的 JSON 对象。请重新作答，只输出 JSON 对象。'});
      const {content,finishReason}=await clientRequest({response_format:{type:'json_object'},messages},{signal,timeoutMs:stepTimeoutMs,purpose:tag?`${purpose}（${tag}）`:purpose});
      let value;
      try{value=JSON.parse(allowFence?stripCodeFence(content):content);}catch{/* 下面尝试提取或按无效结果处理。 */}
      if(value===undefined&&allowFence)value=parseJsonObject(content);
      if(finishReason==='stop'&&valid(value,schema))return value;
      last=content;
    }
    throw Object.assign(Error('云端结果与任务字段不符'),{code:'DEEPSEEK_RESULT_INVALID',output:String(last??'').slice(0,200)});
  }
  const useCooldown=Boolean(fallback)&&globalThis.fetch===nativeFetch&&isBandaoConfigured()&&
    (geminiReady()||(allowAgyFallback&&agyReady()));
  let primaryError,cooldownSkipped=false;
  if(isBandaoCooling(useCooldown)){
    cooldownSkipped=true;
    primaryError=cooldownError();
  }else{
    try{
      const value=await runJsonClient(bandaoClient.request,undefined,timeoutMs,true);
      if(useCooldown)noteBandaoSuccess();
      return value;
    }catch(error){
      signal?.throwIfAborted?.();
      if(useCooldown)noteBandaoFailure(error);
      primaryError=error;
      if(!fallback||!canFallbackBandaoError(error))throw error;
    }
  }
  const fbTimeoutMs=fallbackTimeoutMs(timeoutMs,30_000);
  let attempted=false;
  if(geminiReady()){
    attempted=true;
    try{
      const value=await runJsonClient(geminiRequest,'Gemini 兜底',fbTimeoutMs,true);
      logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'Gemini',outcome:'ok',cooldown:cooldownSkipped});
      return value;
    }catch(error){
      signal?.throwIfAborted?.();
    }
  }
  if(allowAgyFallback&&agyReady()){
    attempted=true;
    const agyRes=await runAgyWithTimeout(agyRun,{prompt:instruction+'\n\n'+text,schema,signal,timeoutMs:fbTimeoutMs});
    signal?.throwIfAborted?.();
    if(agyRes?.success){
      const value=agyRes.structuredOutput!==undefined?agyRes.structuredOutput:extractJson(agyRes.response);
      if(valid(value,schema)){
        logCloudFallback({log:fallbackLog,purpose,primaryError,fallback:'AGY CLI',outcome:'ok',cooldown:cooldownSkipped});
        return value;
      }
    }
  }
  if(cooldownSkipped){
    resetBandaoCooldown();
    try{
      return await runJsonClient(bandaoClient.request,undefined,timeoutMs,true);
    }catch(error){
      signal?.throwIfAborted?.();
      primaryError=error;
    }
  }
  if(attempted)logCloudFallback({log:fallbackLog,purpose,primaryError,outcome:'failed',error:'DEEPSEEK_FALLBACK_FAILED'});
  throw primaryError;
}

// ───────── 对练对话生成（固定顺序逐家兜底）─────────

const deepseekClient=createCloudClient({
  endpoint:'https://api.deepseek.com/chat/completions',keyName:'DEEPSEEK_API_KEY',codePrefix:'DEEPSEEK_OFFICIAL_',
  defaults:{model:'deepseek-flash'}
});

// 顺序：AGY CLI → 半岛 → DeepSeek 官方。某家返回通过 accept 的 JSON 即结束；访问失败或内容不合格换下一家，
// 全部失败时报出各家原因。每家只试一次。
export async function askOrderedJson({instruction,input,schema,accept,signal,purpose='AI 任务',maxTokens=4096,timeoutMs=150_000,
  log=cloudFallbackLog,agyRun=runAgyPrompt,agyReady=()=>isAgyInstalled()&&!isAgyResourceExhausted(),
  bandaoRequest=bandaoClient.request,deepseekRequest=deepseekClient.request}){
  const text=JSON.stringify(input);
  const chat=request=>async()=>{
    const {content,finishReason}=await request({response_format:{type:'json_object'},max_tokens:maxTokens,
      messages:[{role:'system',content:instruction},{role:'user',content:text}]},{signal,timeoutMs,purpose});
    if(finishReason==='length')throw Error('输出被截断');
    return content;
  };
  const providers=[
    ['AGY CLI',async()=>{
      if(!agyReady())throw Error('未安装或额度熔断中');
      const result=await agyRun({prompt:instruction+'\n\n任务数据：'+text+'\n只输出一个 JSON 对象，不要附加说明或代码块。',schema,signal,timeoutMs});
      if(!result?.success)throw Error(result?.error||'调用失败');
      return result.structuredOutput===undefined?result.response:JSON.stringify(result.structuredOutput);
    }],
    ['半岛',chat(bandaoRequest)],['DeepSeek',chat(deepseekRequest)],
  ];
  const failures=[];
  for(const [provider,ask] of providers){
    signal?.throwIfAborted();
    try{
      const value=accept(parseJsonObject(await ask()));
      void log?.({direction:'local',route:'对练生成',operation:purpose,stage:provider+' 完成',...(failures.length?{failures}:{})});
      return {value,provider};
    }catch(error){
      signal?.throwIfAborted();
      failures.push(provider+'：'+(error.code||error.message));
    }
  }
  void log?.({direction:'local',route:'对练生成',operation:purpose,stage:'全部失败',failures});
  throw Error('生成失败。'+failures.join('；'));
}

// ───────── 视觉问答 ─────────

// 半岛识图使用专用密钥，直接发送 JPEG，失败由问答入口处理。
export function cloudVision({request=bandaoVisionClient.request}={}){
  return async (question,imageOrImages,signal,options={})=>{
    signal?.throwIfAborted();
    const rejected=rejectCutoutQuestion(question);
    if(rejected)return {reason:rejected};
    const images=normalizeImageList(imageOrImages);
    if(!images.length||images.some(image=>image.mime_type!=='image/jpeg'||!image.data_base64))
      return {reason:'未提供可识别的 JPEG 图片'};
    const schema=options?.schema;
    try{
      const system=schema?VISION_SYSTEM_PROMPT+'\n只输出符合以下 JSON Schema 的 JSON 对象，不附加说明：\n'+JSON.stringify(schema):VISION_SYSTEM_PROMPT;
      const {content,finishReason}=await request({temperature:0,max_tokens:schema?800:480,
        messages:[{role:'system',content:system},
          {role:'user',content:[...images.map(image=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+image.data_base64}})),{type:'text',text:question}]}]
      },{signal,timeoutMs:30000,purpose:'半岛识图',priority:6});
      if(finishReason!=='stop')return {reason:'视觉模型未返回完整答案'};
      if(schema){
        const data=parseVisionJson(content);
        return data!==undefined&&valid(data,schema)?{data,text:content}:{reason:'视觉模型返回格式无效'};
      }
      return normalizeVisionAnswer(content);
    }catch(error){
      signal?.throwIfAborted();
      const code=error?.code;
      const reason=code==='DEEPSEEK_KEY_MISSING'?'半岛识图未配置专用密钥':code==='DEEPSEEK_TIMEOUT'?'半岛识图超时':
        /^DEEPSEEK_HTTP_\d{3}$/u.test(code??'')?'半岛识图失败（HTTP '+code.slice(-3)+'）':'半岛识图服务不可用';
      return {reason,code};
    }
  };
}

// 截图与附件识读统一走本机 AGY CLI，通过公用 vision-client 模块将图片临时写入 AGY 工作目录并清理。
// 当 AGY 处于 RESOURCE_EXHAUSTED 20 分钟熔断期时直接内部跳过，不写临时图、不访问 AGY CLI，按访问失败走备用视觉。
export function agyVision({runAgy=runAgyPrompt,isAvailable=isAgyInstalled,tempDir=standbyDir,model,timeoutMs,fallback}={}){
  const base=createAgyVision({runAgy,isAvailable,tempDir,model,timeoutMs,fallback});
  return async (question,imageOrImages,signal,options={})=>{
    if(runAgy===runAgyPrompt&&isAgyResourceExhausted()){
      signal?.throwIfAborted?.();
      const rejected=rejectCutoutQuestion(question);
      if(rejected)return {reason:rejected};
      const images=normalizeImageList(imageOrImages);
      if(!images.length||images.some(img=>!img?.data_base64))return {reason:'AGY CLI 识图参数无效'};
      return typeof fallback==='function'?await fallback(question,imageOrImages,signal,options):{reason:'AGY CLI 识图失败'};
    }
    return base(question,imageOrImages,signal,options);
  };
}

// 桌面手动识图只启动离线模型。
export {localVision as createVision} from './local-vision.mjs';

// ───────── Gemini Decisions API（独立免费档判断通道）─────────
const decisionsEndpoint='https://generativelanguage.googleapis.com/v1beta/decisions';
const decisionsKeyName='decisions-api-free';
const decisionsDefaultModel='gemini-decision-2';
const DECISIONS_COOLDOWN_MS=60_000;
let decisionsCooldownUntil=0,decisionsFailureStreak=0;

export function resetDecisionsCooldown(){decisionsCooldownUntil=0;decisionsFailureStreak=0;}
export const isDecisionsConfigured=()=>Boolean(process.env[decisionsKeyName]?.trim());

export async function tryGeminiDecisions(payload,options={}){
  if(!isDecisionsConfigured())return null;
  try{return await requestGeminiDecisions(payload,options);}
  catch(error){
    if(options.signal?.aborted)throw error;
    return null;
  }
}

export async function runAgyDeepThink({prompt,schema,signal,timeoutMs=90_000}={}){
  if(!isAgyInstalled()||isAgyResourceExhausted())return {success:false,error:'AGY_UNAVAILABLE'};
  const model=await resolveAgyDeepModel();
  if(!model)return {success:false,error:'AGY_DEEP_MODEL_UNAVAILABLE'};
  return runAgyPrompt({prompt,schema,model,signal,timeoutMs});
}

export async function requestGeminiDecisions({input,questions,model=process.env.GEMINI_DECISIONS_MODEL?.trim()||decisionsDefaultModel},{signal,timeoutMs=10_000,fetcher=fetch,key=process.env[decisionsKeyName],audit=taskAudit,purpose='Decisions 判断',priority=1}={}){
  const secret=key?.trim();
  if(!secret)throw fail('DECISIONS_KEY_MISSING','未配置 decisions-api-free');
  if(Date.now()<decisionsCooldownUntil)throw fail('DECISIONS_COOLDOWN','Decisions 通道冷却中');
  const payload={model,input,questions};
  const scrub=value=>value===undefined?value:JSON.parse(JSON.stringify(value,(_k,entry)=>
    typeof entry==='string'&&secret?entry.replaceAll(secret,'[已隐藏 API 密钥]'):entry));
  let finish;
  try{finish=await audit?.({purpose,input:scrub(payload)});}
  catch{throw fail('DECISIONS_AUDIT_FAILED');}
  const start=performance.now();
  const effectiveTimeoutMs=capTimeoutMs(timeoutMs,10_000);
  const deadline=AbortSignal.timeout(effectiveTimeoutMs);
  const active=signal?AbortSignal.any([signal,deadline]):deadline;
  let status,output,errorCode;
  try{
    active.throwIfAborted();
    let responseOk,raw,body;
    if(fetcher===nativeFetch){
      const res=await networkPool.dispatch({
        endpoint:decisionsEndpoint,
        headers:{'x-goog-api-key':secret,'content-type':'application/json'},
        body:JSON.stringify(payload),
        timeoutMs:effectiveTimeoutMs,
        signal,
        priority
      });
      if(!res.ok){
        signal?.throwIfAborted();
        throw fail(res.timedOut?'DECISIONS_TIMEOUT':'DECISIONS_UNAVAILABLE');
      }
      status=res.status;responseOk=res.responseOk;raw=res.raw;body=res.body;
    }else{
      let response;
      try{
        response=await fetcher(decisionsEndpoint,{
          method:'POST',redirect:'error',signal:active,
          headers:{'x-goog-api-key':secret,'content-type':'application/json'},
          body:JSON.stringify(payload)
        });
        status=response.status;responseOk=response.ok;
        raw=await response.text();
      }catch{
        signal?.throwIfAborted();
        throw fail(deadline.aborted?'DECISIONS_TIMEOUT':'DECISIONS_UNAVAILABLE');
      }
      try{body=JSON.parse(raw);}catch{/* 非 JSON 错误回执按原文保留。 */}
    }
    if(!responseOk){
      output=body?.error??body??raw;
      if(status===429)decisionsCooldownUntil=Date.now()+DECISIONS_COOLDOWN_MS;
      throw fail('DECISIONS_HTTP_'+status);
    }
    output=body?.answers?{answers:body.answers,usageMetadata:body.usageMetadata}:body?.error??body??raw;
    active.throwIfAborted();
    if(!body?.answers||typeof body.answers!=='object')throw fail('DECISIONS_RESULT_INVALID');
    decisionsFailureStreak=0;
    decisionsCooldownUntil=0;
    return {answers:body.answers,usageMetadata:body.usageMetadata};
  }catch(error){
    errorCode=signal?.aborted?'DECISIONS_CANCELLED':deadline.aborted?'DECISIONS_TIMEOUT':
      typeof error.code==='string'?error.code:'DECISIONS_RESULT_INVALID';
    if(errorCode==='DECISIONS_TIMEOUT'||errorCode==='DECISIONS_UNAVAILABLE'){
      decisionsFailureStreak+=1;
      if(decisionsFailureStreak>=2)decisionsCooldownUntil=Date.now()+DECISIONS_COOLDOWN_MS;
    }
    signal?.throwIfAborted();
    throw Object.assign(Error(errorCode),{code:errorCode,...(finish?.stepId?{stepId:finish.stepId}:{})});
  }finally{
    if(finish)try{
      await finish({output:scrub(output),error:errorCode,httpStatus:status,durationMs:Math.round(performance.now()-start)});
    }catch{
      throw fail('DECISIONS_AUDIT_FAILED');
    }
  }
}

// ───────── Gemini 生图 ─────────
// Gemini 生图：官方 generateContent 原生接口（兼容层不支持图像模型）。文字加最多若干参考图，返回一张图。
export const geminiImageModel='gemini-3.1-flash-image';
export const isGeminiImageConfigured=isGeminiConfigured;

const fail=(code,message)=>Object.assign(Error(message??code),{code});

export async function requestGeminiImage({prompt,images=[],aspectRatio,signal,timeoutMs=120_000,fetcher=fetch,key=process.env[geminiKeyName],model=geminiImageModel}){
  requireGeminiApi();
  const secret=key?.trim();
  if(!secret)throw fail('GEMINI_KEY_MISSING','未配置 gemini_aoxing_API_KEY');
  const deadline=AbortSignal.timeout(capTimeoutMs(timeoutMs,120_000));
  const active=signal?AbortSignal.any([signal,deadline]):deadline;
  let response,raw;
  try{
    response=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
      method:'POST',redirect:'error',signal:active,headers:{'x-goog-api-key':secret,'content-type':'application/json'},
      body:JSON.stringify({contents:[{parts:[{text:prompt},...images.map(image=>({inlineData:{mimeType:image.mime,data:Buffer.from(image.bytes).toString('base64')}}))]}],
        generationConfig:{responseModalities:['IMAGE','TEXT'],...(aspectRatio?{imageConfig:{aspectRatio}}:{})}})});
    raw=await response.text();
  }catch{
    signal?.throwIfAborted();
    throw fail(deadline.aborted?'GEMINI_TIMEOUT':'GEMINI_UNAVAILABLE',deadline.aborted?'Gemini 生图超时':'无法连接 Gemini');
  }
  let body;
  try{body=JSON.parse(raw);}catch{/* 非 JSON 回执按错误处理。 */}
  if(!response.ok)throw fail('GEMINI_HTTP_'+response.status,'Gemini 生图失败（HTTP '+response.status+'）'+(body?.error?.message?'：'+String(body.error.message).slice(0,120):''));
  const candidate=body?.candidates?.[0];
  const image=candidate?.content?.parts?.find(part=>part.inlineData?.data);
  if(!image)throw fail('GEMINI_NO_IMAGE','Gemini 没有返回图片（'+(candidate?.finishReason??body?.promptFeedback?.blockReason??'无原因')+'）');
  return {mime:image.inlineData.mimeType??'image/png',bytes:Buffer.from(image.inlineData.data,'base64')};
}

// 读取 PNG/JPEG 头部尺寸，供回执显示。
export function imageSize(bytes){
  if(bytes.length>24&&bytes.readUInt32BE(0)===0x89504e47)return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  if(bytes[0]===0xff&&bytes[1]===0xd8){
    for(let i=2;i+9<bytes.length;){
      if(bytes[i]!==0xff){i++;continue;}
      const marker=bytes[i+1];
      if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return {height:bytes.readUInt16BE(i+5),width:bytes.readUInt16BE(i+7)};
      i+=2+bytes.readUInt16BE(i+2);
    }
  }
  return {width:0,height:0};
}
