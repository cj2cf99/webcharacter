import assert from 'node:assert/strict';
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import {createKnowledgeStore} from '../../desktop/knowledge-store.mjs';
import {createKnowledgeBackups,knowledgePeriods} from '../../desktop/knowledge-backups.mjs';
import {createKnowledgeRuntime,explicitKnowledgeRule} from '../../desktop/knowledge-runtime.mjs';
import {createKnowledgeResearch} from '../../desktop/knowledge-research.mjs';
import {analyzeKnowledgeSources,searchKnowledgeSources} from '../../desktop/public-search.mjs';
import {createConversationThreads} from '../../desktop/conversation-threads.mjs';
import {createThreadReplies} from '../../desktop/conversation-thread-replies.mjs';
import {createPersonalityNags} from '../../desktop/personality-nags.mjs';
import {withOnDevice} from '../../desktop/ai-gateway.mjs';
import {createAiWorkflowModel} from '../../desktop/ai-workflow-model.mjs';
import {createAgyCliModel} from '../../desktop/agy-local-model.mjs';

const positive={title:'月报存放',aliases:['未定稿报告'],definition:'月报是月度报告',cases:[{when:'未定稿',do:'放草稿区'}]};
const privateText='合成知识隐私见证_6b1e52ed';
const negative={title:'先放一下',aliases:[privateText],condition:'先放一下',mistake:'立即归档',
  reason:'仍未定稿',instead:'保留草稿',exceptions:[{when:'已定稿且明确确认',do:'走原归档确认'}]};
const counter=(source,point='未定稿报告放哪',extra={})=>({kind:'positive',source,point,title:point,evidence:'未定稿报告是什么时候归档的？',...extra});
const noAnswer={state:'continue',cards:'',group:'',point:'',title:'',answer:'',evidence:'',condition:'',linked:'',mistake:''};
function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'feiyue-knowledge-'));
  const stores=[];
  t.after(()=>{for(const store of stores.reverse())store.close();rmSync(root,{recursive:true,force:true});});
  function profile(name,now){
    const path=join(root,name);mkdirSync(path);
    const store=createKnowledgeStore(path,now);stores.push(store);
    return {path,store,backups:createKnowledgeBackups(path,store,now)};
  }
  return {root,profile,stores};
}

test('两库分开计数，原事件跨重启过三次只建一张草稿，拆组会重算',t=>{
  const {profile}=fixture(t),{path,store}=profile('origin');
  const p=store.record(counter('a'));
  store.record(counter('b'));
  const n=store.record({...counter('a'),kind:'negative'});
  assert.notEqual(p.id,n.id);
  store.close();
  const reopened=createKnowledgeStore(path);
  try{
    assert.equal(reopened.record(counter('c')).state,'pending');
    assert.equal(reopened.record(counter('c','换种说法',{groupId:p.id})).count,3);
    assert.equal(reopened.record(counter('d')).count,4);
    assert.equal(reopened.items({view:'pending'}).rows.length,1);
    const detail=reopened.detail(p.id,true);
    const {original,separated}=reopened.split({id:p.id,revision:detail.revision,title:'不同问题',
      instanceIds:detail.instances.slice(0,2).map(row=>row.id)});
    assert.equal(original.state,'collecting');
    assert.equal(separated.count,2);
    assert.equal(reopened.items({view:'pending'}).rows.length,0);
    assert.equal(reopened.record(counter('e')).count,3);
  }finally{reopened.close();}
});

test('结清选定缺口，保留另一个缺口的次数和旧基线',t=>{
  const {store}=fixture(t).profile('origin');
  const card=store.saveCard({kind:'positive',body:positive});
  const first=store.record(counter('a','哪时归档',{cardId:card.id}));
  const second=store.record(counter('b','草稿如何命名',{cardId:card.id}));
  store.record(counter('c','草稿如何命名',{cardId:card.id}));
  const edited=store.saveCard({id:card.id,revision:1,kind:'positive',body:positive,resolved:[first.id]});
  assert.equal(edited.revision,2);
  assert.equal(store.detail(first.id,true).state,'closed');
  assert.equal(store.record(counter('d','草稿如何命名',{cardId:card.id})).count,3);
  const draft=store.detail(second.id,true);
  assert.throws(()=>store.saveGroup({id:second.id,revision:draft.revision,body:positive,confirm:true}),/当前条目/u);
  assert.equal(store.saveGroup({id:second.id,revision:draft.revision,body:positive,confirm:true,useCurrent:true}).revision,3);
});

test('打开和写入均只用独立密钥，复制到新资料目录后恢复整库',t=>{
  const {root,profile}=fixture(t);
  const now=()=>Date.parse('2026-11-23T01:30:00+09:00');
  const origin=profile('first',now),newMachine=profile('second',now);
  const positiveCard=origin.store.saveCard({kind:'positive',body:positive});
  const rule=origin.store.saveCard({kind:'negative',body:{...negative,related:positiveCard.id}});
  const gap=origin.store.record(counter('a'));
  origin.store.record(counter('b'));
  origin.backups.rotate();
  const backup=origin.backups.list().find(row=>row.kind==='month');
  assert.equal(backup.counts.instances,2);
  const exported=join(root,'archive.sqlite'),key=join(root,'feiyue-knowledge.key'),wrongKey=join(root,'other.key');
  origin.backups.exportSnapshot(backup.name,exported);
  origin.store.keyring.exportKey(origin.store.currentKey(),key);
  for(const file of [origin.store.file,exported])assert(!readFileSync(file).includes(Buffer.from(privateText)));
  assert.equal(readFileSync(key).length,32);
  assert.throws(()=>newMachine.backups.previewFile(exported),/缺少匹配/u);
  writeFileSync(wrongKey,Buffer.alloc(32,2));
  newMachine.store.importKey(wrongKey);
  const empty=newMachine.store.currentKey();
  assert.throws(()=>newMachine.backups.previewFile(exported),/不匹配/u);
  newMachine.store.importKey(key);
  const preview=newMachine.backups.previewFile(exported);
  assert.equal(preview.difference.instances,2);
  const receipt=newMachine.backups.restore(preview.token);
  assert(receipt.healthy);
  assert.notEqual(newMachine.store.currentKey(),empty);
  assert.equal(newMachine.store.detail(rule.id).related.id,positiveCard.id);
  assert.equal(newMachine.store.items({view:'negative',query:privateText}).rows[0].id,rule.id);
  assert.equal(newMachine.store.record(counter('c')).count,3);
  assert.equal(newMachine.store.detail(gap.id,true).state,'pending');
  assert.throws(()=>newMachine.store.importKey(wrongKey),/原密钥已保留/u);
  assert.equal(newMachine.store.detail(rule.id).related.id,positiveCard.id);
  assert.throws(()=>origin.store.keyring.exportKey(origin.store.currentKey(),key),{code:'EEXIST'});
});

test('丢失密钥、记录篡改和损坏备份均停止，损坏现库可以保全后恢复',t=>{
  const {root,profile}=fixture(t),{store,backups,path}=profile('origin');
  store.saveCard({kind:'positive',body:positive});
  store.saveCard({kind:'negative',body:negative});
  backups.rotate();
  const good=backups.list()[0],key=join(root,'saved.key');
  store.keyring.exportKey(good.counts.keyId,key);
  const moved=join(path,'knowledge.key');
  store.close();rmSync(moved);
  assert.throws(()=>store.items({view:'positive'}),/缺少匹配/u);
  assert.throws(()=>backups.preview(good.name),/缺少匹配/u);
  assert(!existsSync(moved));
  store.importKey(key,backups.protectedKey());
  const bad=join(root,'bad.sqlite');
  backups.exportSnapshot(good.name,bad);
  const corrupt=new DatabaseSync(bad);
  corrupt.exec("UPDATE cards SET body=randomblob(length(body)) WHERE kind='negative'");
  corrupt.close();
  assert.throws(()=>backups.previewFile(bad),/完整性校验/u);
  const substitute=join(root,'substitute.sqlite');
  copyFileSync(bad,substitute);
  writeFileSync(substitute,Buffer.from('broken'));
  assert.throws(()=>backups.previewFile(substitute));
  store.close();
  writeFileSync(store.file,Buffer.from('故障原件'));
  const prepared=backups.preview(good.name);
  assert.equal(prepared.current,null);
  const restored=backups.restore(prepared.token);
  assert.equal(restored.healthy,false);
  assert.equal(readFileSync(join(path,'knowledge-backups',restored.original,'original-knowledge.sqlite'),'utf8'),'故障原件');
  assert.equal(store.items({view:'positive'}).rows.length,1);
});

test('读取已有知识库时采用原密钥，自动建立单一密钥文件',t=>{
  const {path,store}=fixture(t).profile('legacy');
  const row=store.saveCard({kind:'positive',body:positive}),id=store.currentKey();
  store.close();
  const oldKey=join(path,'knowledge-keys');
  mkdirSync(oldKey);
  renameSync(join(path,'knowledge.key'),join(oldKey,id+'.key'));
  assert.equal(store.detail(row.id).body.title,positive.title);
  assert.equal(store.currentKey(),id);
  assert(readFileSync(join(path,'knowledge.key')).equals(readFileSync(join(oldKey,id+'.key'))));
});

test('东京自然周月各保留一份，同一快照只显示一次，缺现库不会建空库',t=>{
  let stamp=Date.parse('2026-01-01T00:00:00+09:00');
  const {store,backups,path}=fixture(t).profile('origin',()=>stamp);
  assert.deepEqual(knowledgePeriods(Date.parse('2026-11-30T14:59:59Z')),{week:'2026-11-30',month:'2026-11'});
  assert.deepEqual(knowledgePeriods(Date.parse('2026-11-30T15:00:00Z')),{week:'2026-11-30',month:'2026-12'});
  store.saveCard({kind:'positive',body:positive});
  backups.rotate();
  assert.deepEqual(backups.catalog().map(row=>row.kinds.slice().sort()),[['month','week']]);
  for(let i=0;i<8;i++){stamp+=7*86400000;backups.rotate();}
  const rows=backups.list();
  assert.equal(rows.filter(row=>row.kind==='week').length,1);
  assert.equal(rows.filter(row=>row.kind==='month').length,1);
  store.close();rmSync(store.file);
  assert.throws(()=>store.connection(),/原知识库文件缺失/u);
  assert(!existsSync(store.file));
  assert.equal(backups.restore(backups.preview(rows[0].name).token).counts.positive,1);
  assert(existsSync(join(path,'knowledge.sqlite')));
});

test('三种目录每页六条，待确认按类型筛选，搜索后按匹配数分页',t=>{
  const {store}=fixture(t).profile('catalog');
  for(const [kind,body] of [['positive',positive],['negative',negative]]){
    for(let index=0;index<8;index++){
      store.saveCard({kind,body:{...body,title:kind+'目录 '+index,aliases:[(index<7?'常用':'专项')+index]}});
      for(let occurrence=0;occurrence<3;occurrence++)store.record({kind,source:kind+'/'+index+'/'+occurrence,
        point:'案例 '+index,title:kind+'案例 '+index,evidence:'独立实例 '+occurrence});
    }
    assert.equal(store.items({view:kind}).rows.length,6);
    assert.equal(store.items({view:kind,page:2}).rows.length,2);
    assert.equal(store.items({view:kind,query:'常用',page:2}).rows.length,1);
    assert.equal(store.items({view:'pending',kind}).pages,2);
    assert.equal(store.items({view:'pending',kind,page:3}).page,2);
  }
  assert.equal(store.items({view:'pending'}).pages,3);
  assert.equal(store.items({view:'pending',page:3}).rows.length,4);
});

const meatSource={title:'多肉植物测试资料',snippet:'多肉植物在叶、茎或根中储水，园艺爱好者也会称为肉肉。',
  url:'https://example.org/gardening/succulents'};
const meat=({fits=true,contradicts=false}={})=>({title:'多肉植物',aliases:['肉肉'],definition:'在叶、茎或根部储水的植物。',
  action:'这里指窗台上那盆多肉植物。',curiosity:'我猜这能帮我听懂你说起窗台植物时的昵称。',sameConcept:true,
  explains:true,fits,contradicts,reference:1,question:'这里的「肉肉」指窗台植物吗？'});

test('肉肉：指定查询写入一张卡，别称查重，双向引用和筛选提取指向同一 ID',async t=>{
  const {store}=fixture(t).profile('meat');
  let searched=0;
  const research=createKnowledgeResearch({store,model:{memory:async()=>meat()},inspect:async()=>({state:'continue'}),
    search:async(term,...args)=>{assert.equal(term,'肉肉');assert.equal(args.length,1);searched++;return {sources:[meatSource]};}});
  const result=await research.run({term:'肉肉',context:'窗台有一盆肉肉。',manual:true});
  assert.equal(result.state,'saved');
  assert.equal(store.card(result.id).body.title,'多肉植物');
  assert.deepEqual(store.card(result.id).body.aliases,['肉肉']);
  assert.deepEqual(store.named(['肉肉','多肉植物','不存在'],'positive').map(row=>row.id),[result.id]);
  assert.equal((await research.run({term:'肉肉',manual:true})).id,result.id);
  assert.equal((await research.run({term:'多肉植物',manual:true})).id,result.id);
  assert.equal(searched,1);
  assert.throws(()=>store.saveCard({kind:'positive',body:{...positive,title:'肉肉',aliases:[]}}),/已属于/);
  const related=store.saveCard({kind:'positive',body:{...positive,title:'窗台养护',aliases:[],links:['肉肉']}});
  assert.equal(store.detail(related.id).links[0].id,result.id);
  assert.equal(store.detail(result.id).backlinks[0].id,related.id);
  assert.equal(store.items({view:'index',query:'肉肉'}).rows[0].id,result.id);
  const [batch]=store.extract({query:'肉肉'});
  assert.equal(batch.backlinks[0].id,related.id);
  const row=store.card(result.id);
  store.saveCard({...row,body:{...row.body,title:'储水植物'}});
  assert.equal(store.detail(related.id).links[0].title,'储水植物');
});

test('肉肉：自主疑问先查库，未覆盖才检索，私论和改旧须确认',async t=>{
  let at=Date.parse('2026-11-29T03:00:00Z'),inspected=0,queries=0;
  const {store}=fixture(t).profile('curiosity',()=>at);
  let assessment={state:'apply'},ready=false,contradicts=false;
  const research=createKnowledgeResearch({store,now:()=>at,inspect:async()=>{inspected++;return assessment;},
    search:async term=>{assert.equal(term,'肉肉');queries++;return {sources:[meatSource]};},
    model:{memory:async(input,_instruction,_schema,_signal,{stage})=>{
      if(stage==='筛选待查概念')return {term:'肉肉',question:'这场景里的肉肉指什么？'};
      assert(JSON.parse(input).概念);
      return meat({fits:ready,contradicts});
    }}});
  const records=['请帮窗台的肉肉浇水。'];
  assert.equal((await research.discover({records})).state,'covered');
  assert.equal(queries,0);
  assessment={state:'unknown'};
  const draft=await research.discover({records});
  assert.equal(draft.state,'pending');
  assert.equal(inspected,2);assert.equal(queries,1);
  assert.equal((await research.discover({records})).state,'skip');
  assert.equal(queries,1);
  const n={title:'肉肉',localContext:records[0],knowledgeDraft:draft.id,questions:1,talk:[{who:'你',text:'这里指我的多肉植物。'}]};
  assert.equal((await research.answer(n)).done,false);
  n.talk.unshift({who:'绯月',text:meat().question+' 公开资料提到：这是昵称。'});
  assert.equal((await research.answer(n)).done,true);
  n.questions=5;
  assert.equal((await research.answer(n)).done,true);
  ready=true;
  assert.equal((await research.answer(n)).done,true);
  assert.equal(store.named('肉肉','positive').length,0);
  const pending=store.detail(draft.id,true);
  const card=store.saveGroup({...pending,confirm:true});
  assert.equal(card.body.title,'多肉植物');
  assert.match(card.body.source,/私论/);
  contradicts=true;
  const correction=await research.run({term:'肉肉',id:card.id,force:true,manual:true});
  assert.equal(correction.state,'pending');
  assert.equal(correction.clueOnly,true);
  assert.equal(store.card(card.id).revision,card.revision);
  assert.equal(store.detail(correction.id,true).current.id,card.id);
  at+=86400000;
  assert.equal((await research.discover({records})).state,'skip');
});

test('肉肉在本机完成消歧后只调用一次 AI，同时取概述和可核对的补充',async t=>{
  const {store}=fixture(t).profile('precise');
  const events=[];
  const context='隔离见证_771b：窗台那盆叶片肥厚的肉肉。';
  const quote='春秋生长季宜在盆土干透后再浇水。';
  const precise={...meatSource,snippet:meatSource.snippet+quote};
  const generic={title:'肉肉的不同说法',snippet:'肉肉也用于昵称。',url:'https://example.org/nickname'};
  async function request(payload,options){
    const input=JSON.parse(payload.messages[1].content);
    assert.equal(JSON.stringify(input).includes('隔离见证_771b'),false);
    assert.equal(JSON.stringify(input).includes('窗台'),false);
    assert.equal(options.allowAgyFallback,false);
    events.push('AI '+input.公开查询词);
    assert.deepEqual(input.公开摘录.map(row=>row.标题),[precise.title]);
    assert.match(payload.messages[0].content,/约200字/);
    return {content:JSON.stringify({summary:'根据公开摘录整理的介绍。',references:[1],items:[{label:'养护',quote,reference:1},
      {label:'错误来源',quote,reference:9},{label:'编造',quote:'这句不在任何摘录里面。',reference:1}]})};
  }
  const research=createKnowledgeResearch({store,analyzePublic:(...args)=>analyzeKnowledgeSources(...args,request),
    search:async term=>{
      events.push('搜索 '+term);
      return {sources:term==='肉肉'?[generic]:[precise,generic]};
    },
    model:{async memory(payload){
      const input=JSON.parse(payload);
      assert.equal(input.本机场景,context);
      if(input.公开资料[0].title===generic.title){
        events.push('首次核对');
        return {...meat({fits:false}),focus:'园艺'};
      }
      events.push('精准核对');
      return meat();
    }}});
  const result=await research.run({term:'肉肉',context,manual:true});
  assert.equal(result.state,'saved');
  assert.deepEqual(events,['搜索 肉肉','首次核对','搜索 肉肉 园艺','精准核对','AI 肉肉 园艺']);
  const saved=store.detail(result.id).body;
  assert.equal(saved.definition,meat().definition);
  assert.equal(saved.supplement,['公开概述','根据公开摘录整理的介绍。',precise.url,'','养护',quote,precise.url].join('\n'));
  const [record]=store.researchActivities();
  assert.equal(record.state,'saved');
  assert.equal(record.cardId,result.id);
  assert.deepEqual(record.queries.map(attempt=>[attempt.query,attempt.count]),[['肉肉',1],['肉肉 园艺',2]]);
  assert.equal(record.reference.url,precise.url);
  assert.deepEqual(record.assessment,{explains:true,fits:true});
  assert.equal(JSON.stringify(record).includes('隔离见证_771b'),false);
});

test('查证记录显示进行中、待确认及收录，并兼容只记录主题的旧回执',async t=>{
  const {store}=fixture(t).profile('activity');
  let started,complete,startedModel,completeModel;
  const searching=new Promise(resolve=>{started=resolve;});
  const gate=new Promise(resolve=>{complete=resolve;});
  const checking=new Promise(resolve=>{startedModel=resolve;});
  const modelGate=new Promise(resolve=>{completeModel=resolve;});
  const stages=[];
  const research=createKnowledgeResearch({store,
    search:async()=>{started();await gate;return {sources:[meatSource]};},
    model:{memory:async()=>{startedModel();await modelGate;return meat({fits:false});}},
    onActivity:()=>stages.push(research.activity()?.stage??'结束')});
  const pending=research.run({term:'肉肉',manual:true});
  await searching;
  assert.equal(research.activity().stage,'查询公开资料');
  assert.equal(research.activity().queries[0].state,'running');
  complete();
  await checking;
  const current=research.activity();
  assert.equal(current.stage,'本机核对');
  assert.equal(store.researchActivities(1,current.receipt).length,0);
  completeModel();
  const result=await pending;
  assert.equal(research.activity(),null);
  assert.equal(store.researchActivities()[0].state,'pending');
  assert.equal(store.researchActivities()[0].draftId,result.id);
  const draft=store.detail(result.id,true);
  const saved=store.saveGroup({...draft,confirm:true,body:{...draft.body,definition:meat().definition,
    cases:[{when:'园艺',do:'理解为多肉植物'}]}});
  const [settled]=store.researchActivities();
  assert.equal(settled.state,'settled');
  assert.equal(settled.message,undefined);
  assert.equal(settled.cardId,saved.id);
  assert.equal(settled.currentDefinition,saved.body.definition);
  assert.deepEqual(stages,['查本机知识','查询公开资料','本机核对','结束']);
  store.note('research-activity',{term:'备份以前的草稿',state:'pending',draftId:'missing',message:'已放入待确认'});
  const archived=store.researchActivities().find(item=>item.term==='备份以前的草稿');
  assert.equal(archived.state,'archived');
  assert.equal(archived.draftId,null);
  assert.equal(archived.message,undefined);
  store.note('research',{term:'早先查询',keys:['早先查询']},1);
  assert.equal(store.researchActivities().at(-1).legacy,true);
  const offline=createKnowledgeResearch({store,search:async()=>{throw Error('offline');}});
  await offline.run({term:'另一个概念',manual:true});
  assert.equal(store.researchActivities().find(item=>item.term==='另一个概念').state,'failed');
  assert.equal(store.journal('research').length,2);
});

test('查证记录以已保存的词条为准，提醒故障不误报收录失败',async t=>{
  const {store}=fixture(t).profile('known-outcome');
  const research=createKnowledgeResearch({store,search:async()=>({sources:[meatSource]}),model:{memory:async()=>meat()},
    notify:()=>{throw Error('提醒暂不可用');}});
  const result=await research.run({term:'肉肉',manual:true});
  assert.equal(result.state,'saved');
  const [receipt]=store.journal('research');
  store.finishResearchActivity(receipt.id,{term:'肉肉',state:'failed',message:'旧读数未更新'});
  const [record]=store.researchActivities();
  assert.equal(record.state,'saved');
  assert.equal(record.cardId,result.id);
  assert.equal(record.message,undefined);
});

test('明确给出公开领域时直接精准搜索，已有词条能解释场景时不再搜索或调用 AI',async t=>{
  const {store}=fixture(t).profile('focused');
  const searches=[],calls=[];
  const research=createKnowledgeResearch({store,search:async term=>{searches.push(term);return {sources:[meatSource]};},
    inspect:async()=>({state:'apply',rules:store.named('肉肉','positive')}),
    model:{memory:async()=>meat()},
    analyzePublic:async query=>{calls.push(query);return {summary:'这是根据公开资料写的概述。'.repeat(30),references:[1]};}});
  const result=await research.run({term:'肉肉',context:'园艺',manual:true});
  assert.equal(result.state,'saved');
  const summary=store.card(result.id).body.supplement.split('\n')[1];
  assert(summary.length<=240&&summary.endsWith('。'));
  assert.equal((await research.run({term:'肉肉',context:'窗台的那盆植物',manual:true})).id,result.id);
  assert.deepEqual(searches,['肉肉 园艺']);
  assert.deepEqual(calls,['肉肉 园艺']);
});

test('同一别称在新场景是另一个含义时，原词条和补充保持原样',async t=>{
  const {store}=fixture(t).profile('homonym');
  const original=store.saveCard({kind:'positive',body:{...positive,title:'多肉植物',aliases:['肉肉']}});
  let cloud=0;
  const research=createKnowledgeResearch({store,inspect:async()=>({state:'unknown'}),
    search:async()=>({sources:[meatSource]}),analyzePublic:async()=>{cloud++;},
    model:{memory:async()=>({...meat(),title:'宠物昵称',definition:'昵称的一种。',sameConcept:false})}});
  assert.equal((await research.run({term:'肉肉',context:'在叫家里的宠物。',manual:true})).state,'ambiguous');
  assert.deepEqual(store.card(original.id),original);
  assert.equal(cloud,0);
});

test('手动指定查询也先采用匹配的负向条目，避免把已有规则的问题发给公共搜索',async t=>{
  const {store}=fixture(t).profile('negative-first');
  const card=store.saveCard({kind:'negative',body:{...negative,title:'收件地址'}});
  const research=createKnowledgeResearch({store,inspect:async()=>({state:'apply',rules:[card],answer:'先在本机确认收件地址。'}),
    search:async()=>assert.fail('已有规则可用，不应联网')});
  assert.deepEqual(await research.run({term:'收件地址',context:'确认前怎么处理',manual:true}),
    {state:'existing',id:card.id,text:'先在本机确认收件地址。'});
});

test('知识检索和 AI 补充共同拒绝明确指向本人的私有材料',async t=>{
  const {store}=fixture(t).profile('private-query');
  const research=createKnowledgeResearch({store,search:async()=>assert.fail('私有查询不能发出')});
  assert.equal((await research.run({term:'我的日记',manual:true})).state,'invalid');
  assert.equal((await searchKnowledgeSources('我的日记')).state,'error');
  assert.equal(await analyzeKnowledgeSources('用户的私信',[meatSource],undefined,async()=>assert.fail('私有查询不能交给 AI')),null);
  assert.equal(store.journal('research').length,0);
});

test('场景达到词条上限时提示整理，保留原卡和待确认草稿',async t=>{
  const {store}=fixture(t).profile('cases-full');
  const original=store.saveCard({kind:'positive',body:{...positive,title:'多肉植物',aliases:['肉肉'],
    cases:Array.from({length:12},(_,i)=>({when:'场景 '+i,do:'原做法 '+i}))}});
  const research=createKnowledgeResearch({store,model:{memory:async()=>meat()},search:async()=>({sources:[meatSource]}),
    analyzePublic:async()=>assert.fail('无法追加时不发补充请求')});
  const result=await research.run({term:'肉肉',manual:true,context:'新场景'});
  assert.equal(result.state,'failed');
  assert.match(result.text,/场景已满/);
  assert.deepEqual(store.card(original.id),original);
  const draft=store.draft({term:'肉肉',body:{title:'多肉植物'},cardId:original.id});
  const reply=await research.answer({knowledgeDraft:draft.id,title:'肉肉',localContext:'新场景',questions:1,
    talk:[{who:'你',text:'这是新场景里的多肉。'}]});
  assert.match(reply.text,/场景已满/);
  assert.equal(store.detail(draft.id,true).revision,draft.revision);
});

test('肉肉的私论连发两句时合并整理，首轮在途结果不提前生成草稿',async t=>{
  let lines,replies,engine;
  t.after(async()=>{await replies?.close();await engine?.close();lines?.close();});
  const f=fixture(t),{store,path}=f.profile('matching-turns');
  let started,release;
  const firstStarted=new Promise(resolve=>{started=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  let inputs=0;
  const research=createKnowledgeResearch({store,model:{async memory(payload){
    const input=JSON.parse(payload);
    if(++inputs===1){started();await gate;assert.deepEqual(input.回答,['是我家里的叫法。']);}
    else assert.deepEqual(input.回答,['是我家里的叫法。','具体指窗台那盆多肉。']);
    return meat();
  }}});
  const draft=store.draft({term:'肉肉',body:{title:'多肉植物',aliases:['肉肉']}});
  const nags=[];
  engine=createPersonalityNags({store:{nags:()=>nags,saveNag(){},queueQuestion:n=>{nags.push(n);return true;}},knowledge:{research}});
  assert(engine.enqueueResearch({id:draft.id,revision:draft.revision,term:'肉肉',question:'这里指什么，哪个场景使用？'}));
  const [n]=engine.pendingQuestions();
  lines=createConversationThreads(path,{encryptString:text=>Buffer.from(text),decryptString:bytes=>bytes.toString()});
  const line=lines.create({id:n.id,kind:'question',title:n.title});
  replies=createThreadReplies({store:lines,activeQuestion:engine.threadAnswer,
    reference:()=>assert.fail('私论回答不走对话引用登记')});
  lines.submit(line.id,{text:'是我家里的叫法。',knowledgePrivate:true,organize:false});
  const first=replies.run(line.id,{foreground:true});
  await firstStarted;
  lines.submit(line.id,{text:'具体指窗台那盆多肉。',knowledgePrivate:true,organize:false});
  release();
  await first;
  assert.equal(store.detail(draft.id,true).revision,draft.revision);
  assert.equal(engine.pendingQuestions().length,1);
  await replies.run(line.id,{foreground:true});
  assert.equal(inputs,2);
  const ready=store.detail(draft.id,true);
  assert.match(ready.body.source,/是我家里的叫法。\n具体指窗台那盆多肉。/);
  assert.notEqual(lines.get(line.id).closed,null);
  assert.equal(engine.pendingQuestions().length,0);
  assert.equal(store.named('肉肉','positive').length,0);
  assert.equal(store.saveGroup({...ready,confirm:true}).body.title,'多肉植物');
});

test('证据不足时禁止使用私有场景词再查，公开修订等用户确认后才补充',async t=>{
  const {store}=fixture(t).profile('approved');
  const original=store.saveCard({kind:'positive',body:{...positive,title:'多肉植物',aliases:['肉肉']}});
  const searches=[];
  let contradiction=false,supplements=0;
  const quote='多肉植物在叶、茎或根中储水';
  const research=createKnowledgeResearch({store,search:async term=>{searches.push(term);return {sources:[meatSource]};},
    model:{memory:async(_input,_instruction,_schema,_signal,{stage})=>stage==='确认后的公开资料核对'?{reference:0}:
      {...meat({fits:contradiction,contradicts:contradiction}),focus:'内部软装号'}},
    analyzePublic:async()=>{
      supplements++;
      return {items:[{label:'辨认',quote,reference:1}]};
    }});
  const pending=await research.run({term:'肉肉',context:'内部软装号',manual:true});
  assert.equal(pending.state,'pending');
  assert.equal(supplements,0);
  assert.deepEqual(searches,['肉肉']);
  assert.match(store.detail(pending.id,true).body.source,/公开解释线索/);
  const privateDraft=store.detail(pending.id,true);
  const privateCard=store.saveGroup({...privateDraft,confirm:true,body:{...privateDraft.body,
    definition:'家里的临时暗号',cases:[{when:'家里说起',do:'只向本人确认'}],source:'私论 · 只有自己知道的约定'}});
  assert.equal((await research.enrichApproved(pending.id,privateCard)).body.supplement,'');
  assert.equal(supplements,0);
  contradiction=true;
  const correction=await research.run({term:'肉肉',id:original.id,context:'窗台植物',force:true,manual:true});
  assert.equal(correction.state,'pending');
  assert.equal(supplements,0);
  const approved=store.saveGroup({...store.detail(correction.id,true),confirm:true});
  const updated=await research.enrichApproved(correction.id,approved);
  assert.equal(supplements,1);
  assert.match(updated.body.supplement,/储水/);
});

test('自主额度按东京日，网络失败不占次数，忽略项可以手动重新整理',async t=>{
  let at=Date.parse('2026-11-29T14:59:30Z'),fail=true,pulls=0;
  const {store}=fixture(t).profile('quota',()=>at);
  const research=createKnowledgeResearch({store,now:()=>at,inspect:async()=>({state:'continue'}),
    search:async()=>{pulls++;if(fail)throw Error('offline');return {sources:[]};}});
  assert.equal((await research.run({term:'肉肉',news:true})).state,'failed');
  assert.equal(store.journal('research').length,0);
  fail=false;
  assert.equal((await research.run({term:'肉肉',news:true})).state,'pending');
  assert.equal((await research.run({term:'新闻概念一',news:true})).state,'skip');
  for(let i=0;i<9;i++)assert.equal((await research.run({term:'记录概念'+i})).state,'pending');
  assert.equal((await research.run({term:'记录超额'})).state,'skip');
  assert.equal(pulls,11);
  research.exclude('肉肉');
  at+=60000;
  assert.equal((await research.run({term:'肉肉'})).state,'skip');
  assert.equal((await research.run({term:'肉肉',manual:true,force:true})).state,'pending');
  assert.equal((await research.run({term:'新闻概念一',news:true})).state,'pending');
  assert.equal(pulls,13);
});

test('搜索机会按进入检索的东京日记一次，收录提醒按完成日归档',async t=>{
  const before=Date.parse('2026-11-29T14:59:59Z');
  let at=before,notices=[];
  const {store}=fixture(t).profile('midnight',()=>at);
  const research=createKnowledgeResearch({store,now:()=>at,notify:notice=>notices.push(notice),
    search:async()=>{at=before+2000;return {sources:[meatSource]};},model:{memory:async()=>meat()}});
  const saved=await research.run({term:'肉肉',manual:true});
  assert.equal(saved.state,'saved');
  const [receipt,...rest]=store.journal('research');
  assert.deepEqual(rest,[]);
  assert.equal(receipt.at,before);
  assert.equal(receipt.completedAt,before+2000);
  assert.deepEqual(notices.map(({day,items})=>[day,items.map(row=>row.cardId)]),[['2026-11-30',[saved.id]]]);
  const failed=createKnowledgeResearch({store,now:()=>at,search:async()=>({sources:[meatSource]}),model:{memory:async()=>null}});
  assert.equal((await failed.run({term:'另一个概念',manual:true})).state,'failed');
  assert.equal(store.journal('research').length,2);
  assert.equal((await failed.run({term:'另一个概念'})).state,'skip');
});

test('查证草稿拆分实例后仍可确认，拆出的实例继续独立计数',t=>{
  const {store}=fixture(t).profile('split-research');
  const draft=store.draft({term:'肉肉',body:{...positive,title:'肉肉'}});
  store.note('research',{term:'肉肉',keys:['肉肉'],draftId:draft.id});
  for(const source of ['原问题一','原问题二'])store.record(counter(source,'肉肉',{groupId:draft.id}));
  const detail=store.detail(draft.id,true);
  const result=store.split({id:draft.id,revision:detail.revision,instanceIds:[detail.instances[0].id],title:'其他昵称'});
  assert.equal(result.original.state,'pending');
  assert.equal(result.separated.state,'collecting');
  const ready=store.detail(draft.id,true);
  assert.equal(store.saveGroup({...ready,confirm:true}).body.title,'肉肉');
});

test('相同待确认场景复用原草稿，新场景查证成功后结束原草稿',async t=>{
  const {store}=fixture(t).profile('resolve-by-context');
  const searches=[];
  const research=createKnowledgeResearch({store,search:async query=>{searches.push(query);return {sources:[meatSource]};},
    model:{async memory(payload){
      return JSON.parse(payload).本机场景==='园艺'?meat():{...meat({fits:false}),aliases:['待核对的另一个含义']};
    }}});
  const pending=await research.run({term:'肉肉',context:'看到一个没说明用途的称呼',manual:true});
  const draft=store.detail(pending.id,true);
  assert.equal(draft.body.title,'肉肉');
  assert.deepEqual(draft.body.aliases,[]);
  assert.equal((await research.run({term:'肉肉',context:'看到一个没说明用途的称呼',manual:true})).id,pending.id);
  assert.equal((await research.run({term:'肉肉',manual:true})).id,pending.id);
  assert.deepEqual(searches,['肉肉']);
  const saved=await research.run({term:'肉肉',context:'园艺',manual:true});
  assert.equal(saved.state,'saved');
  assert.equal(saved.closedDraftId,pending.id);
  assert.equal(store.detail(pending.id,true).state,'closed');
  assert.deepEqual(searches,['肉肉','肉肉 园艺']);
});

test('恢复后找不到的查证草稿可以收尾，处理中新编辑的草稿不被旧结果关闭',async t=>{
  const {store}=fixture(t).profile('draft-revisions');
  const research=createKnowledgeResearch({store});
  const missing=await research.answer({knowledgeDraft:'backup-only'});
  assert.equal(missing.done,true);
  assert.match(missing.text,/重新指定查询/);
  const draft=store.draft({term:'肉肉',body:{...positive,title:'肉肉'}});
  const edited=store.saveGroup({id:draft.id,revision:draft.revision,body:{...draft.body,definition:'用户刚保存的说明'}});
  const other=store.saveCard({kind:'positive',body:{...positive,title:'多肉植物',aliases:[]}});
  assert.equal(store.closeDraft(draft.id,other.id,draft.revision),false);
  assert.equal(store.detail(draft.id,true).revision,edited.revision);
  assert.equal(store.detail(draft.id,true).state,'pending');
});

test('肉肉私论进入原待确认队列，保留公开线索，草稿同一时间只挂一问',async t=>{
  const rows=[],excluded=[];
  const knowledge={research:{exclude:term=>excluded.push(term)}};
  const store={nags:()=>rows,queueQuestion:n=>{rows.push(n);return true;},saveNag:()=>{}};
  const engine=createPersonalityNags({store,knowledge});
  t.after(()=>engine.close());
  const draft={id:'draft-one',revision:1,term:'肉肉',question:'你这里说的肉肉指什么？',clue:'园艺里可以指多肉植物。'};
  assert.equal(engine.enqueueResearch(draft),true);
  assert.equal(engine.enqueueResearch({...draft,revision:2}),false);
  const active=engine.pendingQuestions()[0];
  assert.equal(active.localOnly,true);
  assert.match(active.next,/公开资料提到：园艺里可以指多肉植物/);
  engine.threadEnd(active.id);
  assert.deepEqual(excluded,['肉肉']);
  assert.equal(engine.enqueueResearch({...draft,revision:2}),true);
  assert.notEqual(engine.pendingQuestions()[0].id,active.id);
  const pendingId=engine.pendingQuestions()[0].id;
  assert.deepEqual(engine.resolveResearch(draft.id),[pendingId]);
  assert.equal(engine.pendingQuestions().length,0);
  assert.deepEqual(excluded,['肉肉']);
});

test('恢复切换途中退出，重开沿已确认的暂存副本继续',t=>{
  const {store,backups,path}=fixture(t).profile('origin');
  const first=store.saveCard({kind:'positive',body:positive});
  backups.rotate();
  const name=backups.list()[0].name;
  store.saveCard({kind:'negative',body:negative});
  const directory=join(path,'knowledge-backups'),folder='recovery-20261123-1234567890abcdef';
  const recovery=join(directory,folder);
  mkdirSync(recovery);
  copyFileSync(join(directory,name),join(recovery,'replacement.sqlite'));
  store.close();
  copyFileSync(store.file,join(recovery,'original-knowledge.sqlite'));
  writeFileSync(join(directory,'restore-in-progress.json'),JSON.stringify({folder}));
  backups.completeInterrupted();
  assert(!existsSync(join(directory,'restore-in-progress.json')));
  assert.equal(store.card(first.id).body.definition,positive.definition);
  assert.equal(store.items({view:'negative'}).rows.length,0);
  assert(existsSync(join(recovery,'original-knowledge.sqlite')));
});

test('长期规则只认直接原话，例外和冲突交给本机核对，不传知识到云端',async t=>{
  const {profile,stores}=fixture(t),{store,path}=profile('origin');
  const model={memory:async payload=>{
    const input=JSON.parse(payload),candidate=input.知识[0];
    if(!candidate)return noAnswer;
    if(input.材料==='两条规则冲突')return {...noAnswer,state:'conflict',cards:input.知识.map(card=>card.id).join(',')};
    return {...noAnswer,state:'apply',cards:candidate.id,answer:input.材料.includes('已定稿')
      ?candidate.exceptions[0].do:candidate.instead};
  }};
  const runtime=createKnowledgeRuntime({store,model});
  const phrase='以后听到先放一下就保留草稿，除非已定稿且明确确认就走原归档确认。';
  assert.equal(explicitKnowledgeRule('他说「'+phrase+'」'),null);
  const saved=await runtime.inspect({text:phrase,source:'teaching',direct:true});
  assert.equal(saved.state,'reply');
  assert.equal((await runtime.inspect({text:phrase,source:'teaching',direct:true})).card,saved.card);
  assert.equal(store.items({view:'negative'}).rows.length,1);
  const used=await runtime.inspect({text:'先放一下',source:'one'});
  assert.equal(used.answer,'保留草稿');assert.equal(used.private,true);
  const except=await runtime.inspect({text:'已定稿且明确确认，这次先放一下',source:'two'});
  assert.equal(except.answer,'走原归档确认');
  assert((await runtime.inspect({text:phrase+'另外帮我归档',source:'mix',direct:true})).answer.includes('单独'));
  const lines=createConversationThreads(path,{
    encryptString:clear=>Buffer.from(clear),decryptString:buffer=>buffer.toString(),
  });
  stores.push(lines);
  const line=lines.create();
  lines.submit(line.id,{text:'先放一下'});
  let sent=0;
  const replies=createThreadReplies({store:lines,knowledge:runtime,cloud:async()=>sent++});
  await replies.run(line.id,{foreground:true});
  await replies.close();
  assert.equal(lines.detail(line.id).messages.at(-1).text,'保留草稿');
  assert.equal(lines.archiveTurns('2026-11-23').length,0);
  assert.deepEqual(lines.organizationLinks(),[]);
  assert.equal(sent,0);
  store.saveCard({kind:'negative',body:{...negative,title:'另一条存放规则',aliases:[]}});
  const conflict=await runtime.inspect({text:'两条规则冲突',source:'three',scope:'question'});
  assert.equal(conflict.state,'conflict');
  assert.equal(conflict.cards.length,2);
});

test('本机自主查证只核对有命中的词条，保留弱命中和负向例外',async t=>{
  const {store}=fixture(t).profile('research-budget');
  const available=store.saveCard({kind:'positive',body:{...positive,title:'行程中的边走',aliases:[]}});
  store.saveCard({kind:'negative',body:{...negative,title:'行程决策',aliases:[],condition:'决定路线',
    exceptions:[{when:'现场情况变化',do:'重新确认'}]}});
  for(const title of ['植栽浇水','海鸟迁徙','照片归档','皮鞋收纳'])
    store.saveCard({kind:'positive',body:{...positive,title,aliases:[],supplement:'无关补充。'.repeat(220)}});
  let calls=0;
  const runtime=createKnowledgeRuntime({store,model:{async memory(payload,_instruction,_schema,_signal,options){
    calls++;
    assert.equal(options.onDevice,true);
    assert.equal(options.aiPrivate,true);
    const input=JSON.parse(payload);
    assert.deepEqual(input.知识.map(card=>card.title),['行程中的边走','行程决策']);
    assert.deepEqual(input.知识[1].exceptions,[{when:'现场情况变化',do:'重新确认'}]);
    assert.deepEqual(input.已知疑问与错因,[]);
    return {...noAnswer,state:'apply',cards:'C1',answer:'按需要逐步了解。'};
  }}});
  const options={scope:'active',learn:false,onDevice:true,context:{场景:'选择旅游线路'}};
  const result=await runtime.inspect({...options,text:'边走边看是如何决定行程的？'});
  assert.equal(result.rules?.[0].id,available.id);
  assert.equal((await runtime.inspect({...options,text:'珊瑚怎么繁殖？'})).state,'continue');
  assert.equal(calls,1);
});

test('自主查证的知识核对只交 AGY，保留手动本机核对并限制发送字段',async t=>{
  const {store}=fixture(t).profile('research-judge-route');
  store.saveCard({kind:'positive',body:{...positive,title:'园艺肉肉',aliases:[],definition:'多肉植物',
    source:'卡片来源标记',curiosity:'私人感想标记',supplement:'卡外补充标记'}});
  store.saveCard({kind:'positive',body:{title:'无关词条标记',definition:'海鸟科普',cases:[{when:'海边',do:'观鸟'}]}});
  const seen=[],audit=[];
  const local={close:async()=>{},async memory(input,_instruction,_schema,_signal,skill){
    seen.push(skill.stage);
    return skill.stage==='筛选待查概念'?{term:'肉肉',question:'肉肉在这里指什么？'}:noAnswer;
  }};
  let fail=false;
  const agy=createAgyCliModel({ownsStandby:false,log:event=>audit.push(event),fallback:()=>assert.fail('不能调用半岛'),
    async agyRun({prompt,schema,signal}){
      assert(signal);
      assert(schema.properties.state.enum.includes('apply'));
      seen.push('AGY');
      const input=JSON.parse(prompt.split('【任务内容】\n')[1]);
      assert.deepEqual(input.上下文,{概念:'肉肉',场景:'得给窗台的肉肉浇水。'});
      assert.deepEqual(input.知识.map(card=>card.title),['园艺肉肉']);
      assert.doesNotMatch(prompt,/卡片来源标记|私人感想标记|卡外补充标记|无关词条标记|另一条材料标记/);
      return fail?{success:false,error:'Command failed: '+prompt}:
        {success:true,structuredOutput:{...noAnswer,state:'apply',cards:'C1',answer:'这里指多肉植物。'},agyModel:'test-medium'};
    }});
  const model=createAiWorkflowModel({file:':memory:',model:withOnDevice(agy,local)});
  t.after(()=>model.close());
  const runtime=createKnowledgeRuntime({store,model});
  let searches=0;
  const research=createKnowledgeResearch({store,model,inspect:runtime.inspect,
    search:async()=>{searches++;return {sources:[]};}});
  const signal=new AbortController().signal;
  const records=['得给窗台的肉肉浇水。','另一条材料标记'];
  assert.equal((await research.discover({records,signal})).state,'covered');
  assert.deepEqual(seen,['筛选待查概念','AGY']);
  assert.equal(searches,0);
  assert.equal(audit.at(-1).ai_phase,'核对适用知识');
  assert.equal(audit.at(-1).agy_model,'test-medium');

  fail=true;
  const failed=await research.discover({records,signal});
  assert.equal(failed.state,'failed');
  assert.match(failed.text,/AGY CLI/);
  assert.deepEqual(seen.slice(2),['筛选待查概念','AGY']);
  assert.equal(searches,0);
  assert.equal(audit.at(-1).error,'AGY_CLI_FAILED');
  assert.doesNotMatch(JSON.stringify(audit),/窗台|浇水|任务内容/);

  await research.run({term:'肉肉',context:'窗台附近',manual:true,signal});
  assert.deepEqual(seen.slice(4),['核对适用知识']);
  assert.equal(searches,1);
  const offline=createKnowledgeRuntime({store,model:withOnDevice(null,local)});
  const result=await offline.inspect({text:'肉肉',context:{概念:'肉肉',场景:records[0]},scope:'active',learn:false,agyOnly:true});
  assert.equal(result.state,'unavailable');
  assert.deepEqual(seen.slice(4),['核对适用知识']);
});

test('主动疑问的已解回执跨重启复用，条目版本变化后重新核对',async t=>{
  const {profile,stores}=fixture(t),{store,path}=profile('origin');
  const card=store.saveCard({kind:'positive',body:positive});
  let modelCalls=0;
  const model={memory:async payload=>{
    modelCalls++;
    const input=JSON.parse(payload);
    return {...noAnswer,state:'apply',cards:input.知识[0].id,answer:input.知识[0].cases[0].do};
  }};
  const query={text:'月报存放怎么办？',scope:'active',source:'original/event',context:{状态:'未定稿'}};
  assert.equal((await createKnowledgeRuntime({store,model}).inspect(query)).answer,'放草稿区');
  store.close();
  const reloaded=createKnowledgeStore(path);stores.push(reloaded);
  const runtime=createKnowledgeRuntime({store:reloaded,model});
  assert.equal((await runtime.inspect(query)).answer,'放草稿区');
  assert.equal(modelCalls,1);
  reloaded.saveCard({id:card.id,revision:1,kind:'positive',body:{...positive,cases:[{when:'未定稿',do:'放项目草稿区'}]}});
  assert.equal((await runtime.inspect(query)).answer,'放项目草稿区');
  assert.equal(modelCalls,2);
});

test('真实入口合并近义疑问，重复纠正按原决定去重，工具故障不计数',async t=>{
  const {store}=fixture(t).profile('origin');
  const runtime=createKnowledgeRuntime({store,model:{memory:async payload=>{
    const data=JSON.parse(payload),feedback=Boolean(data.是否一次纠正);
    if(data.材料.includes('工具超时'))return noAnswer;
    const prior=data.已知疑问与错因.find(group=>group.kind===(feedback?'negative':'positive'));
    return {...noAnswer,state:feedback?'feedback':'unknown',point:feedback?'归档过早':'未定稿存放位置',
      title:feedback?'归档过早':'未定稿存放位置',evidence:data.材料,
      group:prior?.id??'',mistake:feedback?'未定稿时归档':'',condition:'未定稿',answer:feedback?'放进草稿区':''};
  }}});
  for(const [index,text] of ['月报没定稿，放哪？','月底报告还在改，怎么处理？','定稿前的报告怎么办？'].entries())
    await runtime.inspect({text,scope:'question',source:'message/'+index});
  await runtime.inspect({text:'定稿前的报告怎么办？',scope:'transcription',source:'message/2'});
  await runtime.inspect({text:'工具超时怎么办？',scope:'question',source:'tool'});
  const correction='这次做错了，未定稿时不该归档，应该放进草稿区。';
  for(const [index,id] of ['decision-1','decision-1','decision-2','decision-3'].entries())
    await runtime.inspect({text:correction,direct:true,source:'feedback/'+index,previous:{id,text:'未定稿时归档'}});
  const pending=store.items({view:'pending'}).rows;
  assert.deepEqual(pending.map(row=>[row.kind,row.count]).sort(),[['negative',3],['positive',3]]);
  assert.equal(store.items({view:'negative'}).rows.length,0);
});

test('新闻自主查证只生成待确认草稿不发起私论追问，不挤占日常候选且满额后不再调用模型',async t=>{
  const {store}=fixture(t).profile('news-tight');
  let discoverCalls=0;
  const research=createKnowledgeResearch({
    store,
    inspect:async()=>({state:'continue'}),
    search:async()=>({sources:[meatSource]}),
    model:{memory:async(_payload,_inst,_schema,_sig,meta)=>{
      if(meta.stage==='筛选待查概念'){
        discoverCalls++;
        return {term:'肉肉',question:'新闻里的肉肉指什么？'};
      }
      return meat();
    }}
  });
  const nags=[];
  const nagStore={
    nags:()=>nags,
    saveNag(){},
    syncNags:async()=>{},
    pages:()=>[],
    api:async()=>({records:[],complete:true}),
    queueQuestion:n=>{nags.push(n);return true;},
  };
  const engine=createPersonalityNags({
    store:nagStore,
    idle:()=>true,
    knowledge:{research,inspect:async()=>({state:'continue'})},
    researchRecords:async news=>news?['科技 · 今日热点肉肉概念升温']:[],
  });
  t.after(()=>engine.close());
  // 当存在日常候选（旧念叨遗留）时，先处理日常候选，不先跑新闻自主查证
  nags.push({id:'nag-daily',source:'diary',source_id:'2026-12-25.1/1',title:'旧事项',status:'回合结束',
    remaining:'这件事后续定了吗？',talk:[{who:'绯月',text:'之前聊过。'},{who:'你',text:'稍后看。'}]});
  const first=await engine.poll(new AbortController().signal);
  assert.equal(first.detail,'已新增 1 个待确认问题');
  assert.equal(discoverCalls,0,'有日常候选时新闻不挤占');
  // 清理日常待确认后再轮询：命中新闻自主查证，生成知识库待确认草稿但不入主动追问队列
  nags.length=0;
  const second=await engine.poll(new AbortController().signal);
  assert.equal(second.detail,'已生成新闻查证草稿，请核对后确认。');
  assert.equal(nags.length,0,'新闻查证不发起私论追问');
  const drafts=store.items({view:'pending'}).rows;
  assert.equal(drafts.length,1);
  assert.equal(drafts[0].title,'多肉植物');
  assert.equal(store.items({view:'positive'}).rows.length,0,'新闻自主查证等待用户确认后再生效');
  // 当日新闻配额（1条）已满后，再次 discover 不再调用模型
  const callsAfterFirst=discoverCalls;
  assert.equal((await research.discover({records:['科技 · 另一条热点新闻'],news:true})).state,'skip');
  assert.equal(discoverCalls,callsAfterFirst);
});

test('上一条为新闻来源时，跨日也不能连续使用新闻素材，须间隔非新闻查证',async t=>{
  let at=Date.parse('2026-12-25T10:00:00+09:00'),discoverCalls=0;
  const {store}=fixture(t).profile('no-consecutive-news',()=>at);
  const research=createKnowledgeResearch({
    store,now:()=>at,
    inspect:async()=>({state:'continue'}),
    search:async()=>({sources:[meatSource]}),
    model:{memory:async(_payload,_inst,_schema,_sig,meta)=>{
      if(meta.stage==='筛选待查概念'){discoverCalls++;return {term:'新闻新词',question:'新闻里的新词是什么？'};}
      return meat();
    }}
  });
  assert.equal((await research.run({term:'肉肉',news:true})).state,'pending');
  // 跨到次日，即使当日新闻额度已重置，但上一条仍是新闻来源，必须跳过且不调用模型
  at+=86400000;
  assert.equal((await research.discover({records:['科技 · 次日新闻新词'],news:true})).state,'skip');
  assert.equal(discoverCalls,0);
  assert.equal((await research.run({term:'新闻新词',news:true})).state,'skip');
  // 间隔一条非新闻来源查证后，恢复允许新闻来源
  assert.equal((await research.run({term:'日常概念',news:false})).state,'saved');
  assert.equal((await research.run({term:'新闻新词',news:true})).state,'pending');
});

test('有日常念叨候选时，日常知识自主查证不截胡，无候选时才执行',async t=>{
  const {store}=fixture(t).profile('daily-nag-first');
  let discoverCalls=0;
  const research=createKnowledgeResearch({
    store,
    inspect:async()=>({state:'continue'}),
    search:async()=>({sources:[meatSource]}),
    model:{memory:async(_payload,_inst,_schema,_sig,meta)=>{
      if(meta.stage==='筛选待查概念'){
        discoverCalls++;
        return {term:'肉肉',question:'日常里的肉肉指什么？'};
      }
      return meat();
    }}
  });
  const nags=[];
  const nagStore={
    nags:()=>nags,
    saveNag(){},
    syncNags:async()=>{},
    pages:()=>[],
    api:async()=>({records:[],complete:true}),
    queueQuestion:n=>{nags.push(n);return true;},
  };
  const engine=createPersonalityNags({
    store:nagStore,
    idle:()=>true,
    knowledge:{research,inspect:async()=>({state:'continue'})},
    researchRecords:async news=>news?[]:['今天聊到肉肉的养护'],
  });
  t.after(()=>engine.close());
  nags.push({id:'nag-daily-1',source:'diary',source_id:'2026-12-26.1/1',title:'旧事项',status:'回合结束',
    remaining:'这件事后续定了吗？',talk:[{who:'绯月',text:'之前聊过。'},{who:'你',text:'稍后看。'}]});
  const first=await engine.poll(new AbortController().signal);
  assert.equal(first.detail,'已新增 1 个待确认问题');
  assert.equal(discoverCalls,0,'有日常念叨候选时日常知识研究不截胡');
  nags.length=0;
  const second=await engine.poll(new AbortController().signal);
  assert.match(second.detail,/已收录通论/);
  assert.equal(discoverCalls,1);
});

test('重新整理待确认草稿期间 activity 暴露 activeDraftId，完成后恢复为空',async t=>{
  const {store}=fixture(t).profile('researching-draft');
  const draft=store.draft({term:'肉肉',body:{title:'肉肉',aliases:[],definition:'',cases:[],source:''}});
  let seenDuringRun=null;
  const research=createKnowledgeResearch({
    store,
    inspect:async()=>({state:'continue'}),
    search:async()=>{
      seenDuringRun=research.activity();
      return {sources:[meatSource]};
    },
    model:{memory:async()=>meat()}
  });
  const result=await research.run({term:'肉肉',draftId:draft.id,force:true,manual:true});
  assert.equal(result.state,'saved');
  assert.equal(seenDuringRun?.state,'running');
  assert.equal(seenDuringRun?.activeDraftId,draft.id);
  assert.equal(seenDuringRun?.origin,'重新整理');
  assert.equal(research.activity(),null);
});

test('手动查证与重新整理支持排队依次执行，并暴露 queue 状态与防重复入队',async t=>{
  const {store}=fixture(t).profile('research-queue');
  const draft1=store.draft({term:'肉肉',body:{title:'肉肉',aliases:[],definition:'',cases:[],source:''}});
  const draft2=store.draft({term:'多肉植物',body:{title:'多肉植物',aliases:[],definition:'',cases:[],source:''}});
  let releaseFirst;
  const firstEntered=new Promise(resolve=>{
    releaseFirst=resolve;
  });
  let unlockFirst;
  const firstGate=new Promise(resolve=>{unlockFirst=resolve;});
  const order=[];
  const research=createKnowledgeResearch({
    store,
    inspect:async()=>({state:'continue'}),
    search:async query=>{
      order.push(query);
      if(order.length===1){releaseFirst();await firstGate;}
      return {sources:[meatSource]};
    },
    model:{memory:async(input)=>{
      const parsed=JSON.parse(input);
      return {...meat(),title:parsed.概念==='多肉植物'?'景天科多肉':'多肉植物',aliases:[parsed.概念]};
    }}
  });
  const p1=research.run({term:'肉肉',draftId:draft1.id,force:true,manual:true});
  await firstEntered;
  const p2=research.run({term:'多肉植物',draftId:draft2.id,force:true,manual:true});
  const dup=await research.run({term:'多肉植物',draftId:draft2.id,force:true,manual:true});
  assert.equal(dup.state,'queued');
  assert.equal(research.queue().length,1);
  assert.equal(research.queue()[0].activeDraftId,draft2.id);
  assert.equal(research.queue()[0].state,'queued');
  unlockFirst();
  const [r1,r2]=await Promise.all([p1,p2]);
  assert.equal(r1.state,'saved');
  assert.equal(r2.state,'saved');
  assert.deepEqual(order,['肉肉','多肉植物']);
  assert.equal(research.activity(),null);
  assert.equal(research.queue().length,0);
});
