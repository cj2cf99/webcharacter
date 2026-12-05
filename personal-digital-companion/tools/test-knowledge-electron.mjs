import * as electron from 'electron';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {startDesktop} from '../desktop/shell.mjs';
import {createLocalModel} from '../desktop/local-model.mjs';

const root=resolve(import.meta.dirname,'..'),out=join(root,'output/knowledge-qa');
mkdirSync(out,{recursive:true});
const profile=mkdtempSync(join(out,'profile-'));
const files={key:join(profile,'exported.key'),sqlite:join(profile,'exported.sqlite'),json:join(profile,'index.json')};
const liveResearch=process.argv.includes('--real-research');
const real=liveResearch||process.argv.includes('--real-cpu');
electron.app.setPath('userData',profile);
electron.app.on('window-all-closed',()=>{});
class TestTray{on(){} setToolTip(){} destroy(){}}
const dialogs={
  showSaveDialog:async(_window,options)=>({canceled:false,filePath:files[options.filters[0].extensions[0]]}),
  showOpenDialog:async(_window,options)=>({canceled:false,filePaths:[files[options.filters[0].extensions[0]]]}),
};
const rule='以后听到先放一下就保留草稿，除非已定稿且明确确认就走原归档确认。';
const canned={state:'continue',cards:'',group:'',point:'',title:'',answer:'',condition:'',evidence:'',linked:'',mistake:''};
async function until(check,label,ms=12000){
  const end=performance.now()+ms;
  while(performance.now()<end){if(await check())return;await delay(55);}
  throw Error(label);
}
async function test(){
  await electron.app.whenReady();
  const llm=real?createLocalModel({utilityProcess:electron.utilityProcess,device:'cpu',modelPath:join(root,'desktop/models/Qwen3.5-4B-Q4_K_M.gguf')}):null;
  const model={start(){},close:()=>llm?.close(),async memory(payload,instruction,schema,signal,{maxTokens}){
    if(llm){
      await llm.start();
      assert.equal(llm.snapshot().state,'ready');
      const result=await llm.analyze(payload,{hint:'personalityMemory',signal,skillInstruction:{instruction,schema,maxTokens}});
      console.log('隔离知识推理',JSON.stringify(result));
      assert.equal(result.error,undefined);
      return result;
    }
    const input=JSON.parse(payload),candidate=input.知识?.find(row=>row.kind==='negative');
    if(input.公开资料)return {title:'多肉植物',aliases:['肉肉'],definition:'能在叶、茎或根部储水的植物。',action:'此处指窗台的多肉植物。',
      curiosity:'我猜这能帮我认出窗台上那盆植物。',explains:true,fits:true,sameConcept:true,contradicts:false,reference:1,question:''};
    const meat=input.知识?.find(row=>row.title==='多肉植物');
    if(meat)return {...canned,state:'apply',cards:meat.id,answer:'在窗台场景，肉肉指多肉植物。'};
    if(!candidate)return canned;
    return {...canned,state:'apply',cards:candidate.id,answer:input.材料.includes('已定稿')?candidate.exceptions[0].do:candidate.instead};
  }};
  let cloud=0,searches=0,searchPause;
  const runtime=await startDesktop({...electron,dialog:dialogs,Tray:TestTray},{
    profile,localModel:model,htmlMenu:true,windowSource:()=>()=>{},
    knowledgeSearch:liveResearch?undefined:async term=>{
      assert.equal(term,'肉肉');searches++;
      await searchPause;
      return {sources:[{title:'测试资料',url:'https://example.org/succulents',snippet:'园艺语境中的「肉肉」指多肉植物。'}]};
    },
    screenQuestionClient:{forget(){},askStandalone(){cloud++;},askText(){cloud++;}},
  });
  try{
    await until(()=>runtime.win.isVisible(),'桌宠未显示');
    runtime.win.webContents.emit('context-menu');
    const popup=()=>electron.BrowserWindow.getAllWindows().find(win=>win.getTitle()==='绯月菜单');
    await until(()=>popup()?.isVisible(),'右键菜单未显示');
    const menu=popup().webContents;
    await menu.executeJavaScript(`document.querySelector('button[title="阅读与学习"]').click()`);
    await until(()=>menu.executeJavaScript(`Boolean(document.querySelector('button[title="知识库"]')?.offsetParent)`),'知识库入口未展开');
    await menu.executeJavaScript(`document.querySelector('button[title="知识库"]').click()`);
    await until(()=>runtime.knowledge.panel?.isVisible(),'知识库冷启动首击未显示');
    const panel=runtime.knowledge.panel;
    const js=code=>panel.webContents.executeJavaScript(code).catch(error=>{
      throw Error('知识库面板检查失败 · '+code,{cause:error});
    });
    const click=label=>js("([...document.querySelectorAll('button')].find(button=>button.textContent.trim()==="+JSON.stringify(label)+")??(()=>{throw Error('按钮缺失')})()).click()");
    const presented=text=>js("document.body.innerText.includes("+JSON.stringify(text)+")&&document.querySelector('main').getAttribute('aria-busy')==='false'");
    const waitText=text=>until(()=>presented(text),'页面未显示 '+text);
    await waitText('暂无条目');
    await click('新建');await waitText('新建 正向条目');
    const form=()=>[...document.querySelectorAll('form label')].map(el=>el.innerText.trim());
    await js("(()=>{const f="+form.toString()+"; const names=f();for(const [name,value] of Object.entries({'标题':'测试月报','定义':'月度报告','条件':'未定稿','做法':'放到草稿区'})){document.querySelectorAll('form label')[names.indexOf(name)].querySelector('input,textarea').value=value;}})()");
    await click('保存');await waitText('已保存。');
    for(const theme of ['light','dark']){
      electron.nativeTheme.themeSource=theme;panel.setSize(360,580);await delay(180);
      const layout=await js("({bars:document.querySelectorAll('header.fy-titlebar').length,width:innerWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth,overlay:navigator.windowControlsOverlay.getTitlebarAreaRect().width,caption:document.querySelector('.fy-caption h1').getBoundingClientRect().right})");
      assert.equal(layout.bars,1);assert(layout.scroll<=layout.width+1&&layout.main<=1,JSON.stringify(layout));assert(layout.caption<layout.overlay);
      writeFileSync(join(out,'knowledge-'+theme+'.png'),(await panel.webContents.capturePage()).toPNG());
    }
    if(liveResearch){
      await click('索引');await waitText('知识索引');
      await click('指定查询');await waitText('指定绯月查询');
      await js("document.querySelector('.editor-paper input').value='肉肉';document.querySelector('.editor-paper textarea').value='园艺中，窗台那盆叶片肥厚的植物被叫作肉肉。'");
      await click('查询并整理');
      await until(()=>js("!document.querySelector('#status').hidden&&document.querySelector('main').getAttribute('aria-busy')==='false'"),
        '真实查询未完成',130000);
      const result=await js("({status:document.querySelector('#status').textContent,source:document.querySelector('[data-field=source] textarea')?.value})");
      assert.match(result.status,/已收录|已放入待确认/,JSON.stringify(result));
      if(result.status.includes('已收录'))assert.match(result.source,/https?:\/\//);
      console.log('PASS：肉肉真实公开检索、本机 4B 和知识库面板 · '+result.status);
      return;
    }
    if(!real){
      await click('索引');await waitText('知识索引');
      await click('指定查询');await waitText('指定绯月查询');
      await js("document.querySelector('.editor-paper input').value='肉肉';document.querySelector('.editor-paper textarea').value='窗台的肉肉'");
      let releaseManual;
      searchPause=new Promise(resolve=>{releaseManual=resolve;});
      await click('查询并整理');
      try{
        await until(()=>js("document.querySelector('.research-live')?.innerText.includes('查询中')"),'手动查询没有显示实时步骤');
      }finally{releaseManual();}
      await waitText('已收录「多肉植物」');
      assert.equal(await js("document.querySelector('[data-field=supplement] textarea')?.maxLength"),1800);
      await click('返回');await waitText('知识索引');
      await click('指定查询');await waitText('指定绯月查询');
      await js("document.querySelector('.editor-paper input').value='肉肉'");
      await click('查询并整理');await waitText('标题或别称已命中原词条');
      assert.equal(searches,1);
      await click('返回');await waitText('知识索引');
      await js("[...document.querySelectorAll('.catalog-card')].find(item=>item.title==='测试月报').click()");
      await waitText('编辑 正向条目');
      await js("document.querySelector('[data-field=links] input').value='肉肉'");
      await click('保存');await waitText('链接到');
      await click('多肉植物（肉肉）');await waitText('被这些词条引用');
      await click('返回');await waitText('被引用 1');
      await runtime.knowledge.inspect({text:'窗台那盆肉肉是什么？',scope:'active',learn:false});
      await click('命中');await waitText('已采用');
      await js("document.querySelector('.hit-card details').open=true");
      await waitText('最终采用');
      await click('索引');await waitText('知识索引');
      for(const theme of ['light','dark']){
        electron.nativeTheme.themeSource=theme;
        await delay(250);
        const size=await js("({width:innerWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth})");
        assert(size.scroll<=size.width+1&&size.main<=1,JSON.stringify(size));
        writeFileSync(join(out,'index-'+theme+'.png'),(await panel.webContents.capturePage()).toPNG());
      }
      await click('批量提取');await waitText('筛选结果已导出');
      const exported=JSON.parse(readFileSync(files.json,'utf8')).find(row=>row.body.title==='多肉植物');
      assert.deepEqual(exported.body.aliases,['肉肉']);
      assert.equal(exported.backlinks[0].title,'测试月报');
      await click('查证');await waitText('查证记录');
      let releaseSearch;
      searchPause=new Promise(resolve=>{releaseSearch=resolve;});
      const checking=runtime.knowledge.research.run({term:'肉肉',manual:true,force:true});
      try{
        await waitText('查询中').catch(async error=>{
          error.message+=' · '+JSON.stringify({current:runtime.knowledge.research.activity(),text:await js('document.body.innerText')});
          throw error;
        });
        await waitText('重新整理');
      }finally{releaseSearch();}
      await checking;
      await until(()=>js("!document.querySelector('details[data-activity=current]')"),'查证记录未更新完成状态');
      await js("document.querySelector('details[data-activity]').open=true");
      await waitText('场景匹配');await waitText('测试资料');
      for(const theme of ['light','dark']){
        electron.nativeTheme.themeSource=theme;
        await delay(250);
        const size=await js("({width:innerWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth})");
        assert(size.scroll<=size.width+1&&size.main<=1,JSON.stringify(size));
        writeFileSync(join(out,'activity-'+theme+'.png'),(await panel.webContents.capturePage()).toPNG());
      }
      await click('打开词条');await waitText('编辑 正向条目');
    }
    await runtime.screenQuestion.open();
    const bubble=runtime.screenQuestion.panel;
    const ask=text=>bubble.webContents.executeJavaScript('window.screenQuestion.ask('+JSON.stringify(text)+')');
    const bubbleText=text=>bubble.webContents.executeJavaScript("document.body.innerText.includes("+JSON.stringify(text)+")");
    await ask(rule);
    await until(()=>bubbleText('已记住这条长期纠正'),'气泡未取得纠正回执');
    await bubble.webContents.executeJavaScript("document.querySelector('#knowledge-card').click()");
    await waitText('编辑 负向条目');
    await ask('先放一下');
    await until(()=>bubbleText('保留草稿'),'气泡未应用负向规则',real?45000:12000).catch(async error=>{
      error.message+=' · '+await bubble.webContents.executeJavaScript('document.querySelector("#reply").innerText');
      throw error;
    });
    await ask('已定稿且明确确认，这次先放一下');
    await until(()=>bubbleText('归档确认'),'气泡未应用规则例外',real?45000:12000);
    if(real){
      await ask('如果我只说先放一下，我没有告诉你已经定稿，这份资料要怎么处理？');
      await until(()=>bubbleText('保留草稿'),'真实模型未识别自然改述',45000).catch(async error=>{
        error.message+=' · '+await bubble.webContents.executeJavaScript('document.querySelector("#reply").innerText');
        throw error;
      });
    }
    assert.equal(cloud,0);
    await click('备份');
    await waitText('导出密钥');
    await click('检查备份');await waitText('预览恢复');
    assert.equal(await js("[...document.querySelectorAll('button')].filter(button=>button.textContent==='导出密钥').length"),1);
    assert.equal(await js("document.querySelectorAll('.archive-card').length"),1);
    await click('导出密钥');await waitText('密钥已导出');
    assert.equal(readFileSync(files.key).length,32);
    await click('导出备份');await waitText('备份已导出');
    await click('导入密钥');await waitText('已导入密钥');
    await click('选择备份文件');await waitText('恢复预览');
    assert(await presented('确认恢复'));
    await click('返回备份');await waitText('周月备份');
    console.log('PASS：知识库菜单首击、浅深色标题栏、气泡纠正和例外、导入导出与恢复预览。'+
      (real?'模型：Qwen3.5-4B CPU':'肉肉指定查询、别称命中、命中详情、批量提取。模型：替身'));
  }finally{await llm?.close();}
}
const timeout=setTimeout(()=>{console.error('知识库 Electron 测试超时');electron.app.exit(2);},real?150000:45000);
test().then(()=>{clearTimeout(timeout);electron.app.exit(0);},error=>{console.error(error);electron.app.exit(1);});
