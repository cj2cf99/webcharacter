import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
import {dirname,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {normalizeImageList,normalizeVisionAnswer,parseVisionJson,rejectCutoutQuestion,VISION_SYSTEM_PROMPT} from './vision-client.mjs';
import {valid} from './ai-schema.mjs';

const executable='G:/t2t/feiyue-qwen35-08b-vision/llama-b12556/llama-server.exe';

async function availablePort(){
  const listener=createServer();
  await new Promise((resolve,reject)=>listener.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port}=listener.address();
  await new Promise((resolve,reject)=>listener.close(error=>error?reject(error):resolve()));
  return port;
}

export function localVision(modelPath){
  const projection=join(dirname(modelPath),'Qwen3.5-4B-mmproj-F16.gguf');
  return async (question,images,signal,options={})=>{
    signal?.throwIfAborted();
    const rejected=rejectCutoutQuestion(question);
    if(rejected)return {reason:rejected};
    const input=normalizeImageList(images);
    if(!input.length||input.some(image=>!image.data_base64))return {reason:'未提供可识别的图片'};
    const schema=options?.schema;
    let process;
    try{
      const port=await availablePort();
      signal?.throwIfAborted();
      const key=randomBytes(24).toString('hex'),url='http://127.0.0.1:'+port;
      const exited=new AbortController();
      const stop=AbortSignal.any([exited.signal,AbortSignal.timeout(90000),...(signal?[signal]:[])]);
      process=spawn(executable,['--model',modelPath,'--mmproj',projection,'--alias','feiyue','--offline',
        '--host','127.0.0.1','--port',String(port),'--api-key',key,'--no-webui','--no-warmup',
        '--gpu-layers','0','--threads','4','--parallel','1','--ctx-size',input.length>1?'16384':'4096',
        '--reasoning','off'],{windowsHide:true,stdio:'ignore'});
      process.once('error',()=>exited.abort());
      process.once('exit',()=>exited.abort());
      const options={headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:stop,redirect:'error'};
      for(;;){
        stop.throwIfAborted();
        const health=await fetch(url+'/health',options).catch(()=>null);
        if(health){
          await health.arrayBuffer();
          if(health.ok)break;
        }
        await delay(150,undefined,{signal:stop});
      }
      const content=input.map(image=>({type:'image_url',image_url:{url:'data:'+image.mime_type+';base64,'+image.data_base64}}));
      content.push({type:'text',text:question});
      const system=schema?VISION_SYSTEM_PROMPT+'\n只输出符合以下 JSON Schema 的 JSON 对象，不要附加说明或代码块：\n'+JSON.stringify(schema):VISION_SYSTEM_PROMPT;
      const response=await fetch(url+'/v1/chat/completions',{...options,method:'POST',body:JSON.stringify({
        model:'feiyue',temperature:0,max_tokens:schema?800:480,messages:[
          {role:'system',content:system},{role:'user',content}
        ]
      })});
      const choice=(await response.json()).choices?.[0];
      if(!response.ok||choice?.finish_reason!=='stop')return {reason:'本机视觉模型未返回完整答案'};
      if(schema){
        const data=parseVisionJson(choice.message?.content);
        return data!==undefined&&valid(data,schema)?{data,text:choice.message?.content??''}:{reason:'本机视觉模型返回格式无效'};
      }
      return normalizeVisionAnswer(choice.message?.content);
    }catch{
      signal?.throwIfAborted();
      return {reason:'本机视觉服务不可用或超时'};
    }finally{
      if(process?.exitCode===null)process.kill();
    }
  };
}
