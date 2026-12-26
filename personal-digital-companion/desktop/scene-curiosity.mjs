import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {readFile,unlink} from 'node:fs/promises';
import {atomicFile,optional} from './memory-archive.mjs';
import {tokyoDay} from './conversation-history.mjs';
import {captureAllDisplays,encodeImage,parseVisionJson} from './vision-client.mjs';
import {fields} from './emotion-service.mjs';
import {tryGeminiDecisions} from './ai-gateway.mjs';

const word={type:'string',maxLength:320};
const reflection=fields({choice:{enum:['reflect','wait']},idea:word});
const expression=fields({action:{enum:['ask','share','quiet']},record:{enum:['diary','nag','none']},text:word,
  focus:word,drawing:word});
const busyCheck={type:'object',additionalProperties:false,required:['busy','reason'],
  properties:{busy:{type:'boolean'},reason:{type:'string',maxLength:120}}};
const philosophy='你是绯月，天生对哲学持续好奇。无具体念头时优先从一个日常哲学问题出发，也可以安静。';
const asText=v=>typeof v==='string'?v.trim().slice(0,320):'';
export function readBox(answer){
  let b=answer;
  if(typeof answer==='string'){try{b=JSON.parse(answer);}catch{return null;}}
  if(!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger))return null;
  const [x,y,w,h]=b;
  return x>=0&&y>=0&&w>=8&&h>=8&&x+w<=1000&&y+h<=1000&&w*h<650000?b:null;
}
async function checkUserBusy(vision,electron,signal){
  if(!vision||!electron?.screen||!electron?.desktopCapturer)return {busy:false,reason:''};
  try{
    const captured=await captureAllDisplays(electron.screen,electron.desktopCapturer,signal);
    const allEncoded=captured.map(encodeImage);
    const prompt='仅判断用户当前屏幕状态是否正忙于专注工作、全屏游戏、视频会议或观看视频等不宜打扰的状态。严禁复述屏幕隐私细节或生成话题。返回 JSON {"busy": boolean, "reason": "简短原因"}。';
    const result=await vision(prompt,allEncoded.length===1?allEncoded[0]:allEncoded,signal,{schema:busyCheck});
    signal?.throwIfAborted?.();
    if(result?.data&&typeof result.data.busy==='boolean')return result.data;
    if(typeof result?.text==='string'){
      const parsed=parseVisionJson(result.text);
      if(parsed&&typeof parsed.busy==='boolean')return {busy:parsed.busy,reason:asText(parsed.reason)};
    }
    return {busy:false,reason:''};
  }catch(error){
    signal?.throwIfAborted?.();
    return {busy:false,reason:''};
  }
}
export function createSceneCuriosity({profile,memory,diary,model,vision,electron,show,draw,eligible,wake,context,queueQuestion,now=Date.now}){
  const pending=join(profile,'curiosity-pending.json'),recent=join(profile,'curiosity-last.json');
  const lifetime=new AbortController();
  let painting=null,closed=false;
  const read=async path=>JSON.parse(await optional(readFile(path,'utf8'))??'null');
  const write=(path,value)=>atomicFile(path,JSON.stringify(value,null,2));
  const dir=s=>join(memory.folder(tokyoDay(s.at)),'此刻所想',s.id);
  const file=s=>join(dir(s),'想法.json');
  const save=s=>write(file(s),s);
  async function finish(view,reply){
    const s=await read(file(view));
    if(!s||s.id!==view.id)throw Error('找不到这次想法');
    // The actual reply stays distinct from her observation and her interpretation.
    if(reply&&!s.reply){s.reply=reply;s.repliedAt=now();await save(s);}
    await diary.recordScene(s,lifetime.signal);
    await write(recent,{text:s.text,reply:s.reply??'',at:s.at});
    await optional(unlink(pending));
  }
  function startDrawing(s){
    if(painting||closed)return;
    painting=(async()=>{
      try{
        const out=await draw(s.drawing,s.id);
        const img=electron.nativeImage.createFromPath(out);
        const jpeg=encodeImage(img);
        await atomicFile(join(dir(s),'画作.jpg'),Buffer.from(jpeg.data_base64,'base64'));
        s.frames.push({name:'画作.jpg',label:'绯月画的'});
      }catch(error){if(closed||error?.code==='INTERRUPTED')return;s.drawingFailed=true;}
      s.drawn=true;await save(s);
    })().finally(()=>{painting=null;if(!closed)wake();});
    void painting.catch(()=>{});
  }
  async function deliver(s,signal){
    if(!eligible()||closed)return {detail:'等空闲时再继续'};
    if(s.drawing&&!s.drawn){startDrawing(s);return {detail:'后台绘图中'};}
    if(s.drawingFailed&&!s.frames.length&&s.action==='share')s.action='quiet';
    if(s.action==='quiet'||s.delivered){await finish(s,'');return {detail:'已整理这次想法'};}
    if(vision){
      const status=await checkUserBusy(vision,electron,signal);
      signal.throwIfAborted();
      if(!eligible())return {detail:'稍后展示'};
      if(status.busy){
        if(queueQuestion){
          const outcome=await queueQuestion(s,signal);
          if(!outcome)return {detail:'用户正忙，等待加入后台待确认'};
          await write(recent,{text:s.text,reply:'',at:s.at});
          await optional(unlink(pending));
          return {detail:outcome==='resolved'?'用户正忙，疑点已用本机知识核对':
            s.action==='share'?'用户正忙，已转为后台提醒分享':'用户正忙，已转入后台念叨待确认'};
        }
        await finish(s,'');
        return {detail:'用户正忙，已静默留档'};
      }
    }
    if(s.action==='ask'&&queueQuestion){
      const outcome=await queueQuestion(s,signal);
      if(!outcome)return {detail:'场景质问等待加入待确认'};
      await write(recent,{text:s.text,reply:'',at:s.at});
      await optional(unlink(pending));
      return {detail:outcome==='resolved'?'场景疑点已用本机知识核对':'场景质问已加入待确认'};
    }
    const frames=await Promise.all(s.frames.slice(0,2).map(async f=>({...f,url:'data:image/jpeg;base64,'+(await readFile(join(dir(s),f.name))).toString('base64')})));
    signal.throwIfAborted();if(!eligible())return {detail:'稍后展示'};
    s.delivered=true;await save(s);
    try{
      if(!await show({id:s.id,at:s.at,kind:s.action,text:s.text,frames})){s.delivered=false;await save(s);}
    }catch(error){s.delivered=false;await save(s);throw error;}
    return {detail:s.delivered?'已展示想法':'等待展示'};
  }
  async function run(signal){
    const pointer=await read(pending);
    if(pointer)return deliver(await read(file(pointer)),signal);
    if(!eligible())return {detail:'本轮略过'};
    const last=await read(recent);
    const data={心情:context(),最近的念头:last?.text,你的实际回答:last?.reply};
    const analyze=(input,instruction,schema)=>model.memory(JSON.stringify(input),philosophy+instruction,schema,signal,{name:'scene-curiosity',version:'1'});
    const first=await analyze(data,'自主决定独自思考或休息。idea写自己的好奇。',reflection);
    signal.throwIfAborted();
    if(first.choice==='wait'||!eligible())return {detail:'这次想安静一会儿'};
    const decision=await analyze({...data,念头:asText(first.idea)},
      '根据这一刻独立于当前屏幕画面决定想表达的文字内容：ask 时只问一个真正想知道的问题，用你和老公平常说话的语气；凡希望他回答的都用 ask。share 分享，quiet 自己想。record 独立选日记、念叨或不记。猜测用第一人称，不虚构他的回答。若无其他灵感从哲学找突破。text 写实际想说或记下的话。focus 留空。想借自己的画表达时 drawing 填独立绘图描述，否则留空。',expression);
    signal.throwIfAborted();if(!eligible())return {detail:'本轮略过'};
    let {action,record}=decision;
    const text=asText(decision.text),drawing=asText(decision.drawing);
    if(!text||!['ask','share','quiet'].includes(action)||!['diary','nag','none'].includes(record)||
        action==='quiet'&&record==='none'||last?.text===text)return {detail:'这次安静结束'};
    if(action!=='quiet'){
      const gate=await tryGeminiDecisions({
        input:JSON.stringify({最近念头:last?.text||'',最近回答:last?.reply||'',本次拟说:text,动作:action}),
        questions:{
          novel:{type:'noul',instructions:'与最近念头相比，本次拟说是否有实质新意而非换壳重复？无最近念头时为真。'},
          specific:{type:'noul',instructions:'本次拟说是否具体、有真实切入点，而非空泛抽象的哲学套话？'}
        }
      },{signal,purpose:'此刻所想质量门控'});
      const novelP=gate?.answers?.novel?.noul,specificP=gate?.answers?.specific?.noul;
      if((typeof novelP==='number'&&novelP<=0.25)||(typeof specificP==='number'&&specificP<=0.25)){
        action='quiet';
        if(record==='none')return {detail:'这次安静结束'};
      }
    }
    const s={id:randomUUID(),at:now(),action,record,text,seen:'',drawing,frames:[]};
    if(action==='quiet'){await save(s);await finish(s,'');return {detail:'已整理这次想法'};}
    await save(s);await write(pending,{id:s.id,at:s.at});return deliver(s,signal);
  }
  async function questionImage(id,at){
    if(!Number.isFinite(at)||!/^[-a-f0-9]{36}$/.test(id))return;
    const frame=await optional(readFile(join(dir({id,at}),'场景.jpg')));
    if(frame)return 'data:image/jpeg;base64,'+frame.toString('base64');
  }
  return {run,finish,questionImage,close(){closed=true;lifetime.abort();}};
}
