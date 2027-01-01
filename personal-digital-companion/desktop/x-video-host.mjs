// X 视频下载的 Electron 宿主：「登记下载」小窗与「X视频管理」窗口、IPC、剪贴板和系统播放器。下载逻辑在 x-video.mjs。
import {readFile,stat} from 'node:fs/promises';
import {parse,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createXVideo,parseXUrl,readTools} from './x-video.mjs';
import {createElectronArticleFetcher} from './x-article.mjs';
import {createPanelWindow,showPanel} from './panel-window.mjs';

const WINDOWS={
  quick:{page:'x-video-quick.html',title:'绯月 · X视频登记下载',width:450,height:400,minWidth:340,minHeight:340},
  manage:{page:'x-video.html',title:'绯月 · X视频管理',width:780,height:700,minWidth:360,minHeight:420},
};

// overrides 供隔离检查替换进程、时钟和版本查询。
export function attachXVideo(electron,{root,bundle,profile,downloadRoot,notify,visible=true,overrides}){
  const {ipcMain,shell,clipboard,dialog,safeStorage,BrowserWindow,session}=electron;
  const panels={quick:null,manage:null},loading={quick:null,manage:null};
  let closed=false,tab=null,lastPickedLocals=new Set();
  function broadcast(){
    for(const panel of Object.values(panels))if(panel&&!panel.isDestroyed())panel.webContents.send('x-video:changed');
  }
  const core=createXVideo({profile,downloadRoot,safeStorage,notify,onChange:broadcast,tools:()=>readTools(root),
    openPath:path=>shell.openPath(path),showItem:path=>shell.showItemInFolder(path),
    fetchArticle:overrides?.fetchArticle??createElectronArticleFetcher({BrowserWindow,session}),...overrides});

  async function open(kind){
    if(closed)return;
    const spec=WINDOWS[kind],entry=resolve(bundle,spec.page);
    if(!panels[kind]||panels[kind].isDestroyed()){
      const {page,...options}=spec;
      const created=createPanelWindow(electron,{...options,show:false,autoHideMenuBar:true,webPreferences:{
        preload:resolve(root,'desktop/x-video-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,offscreen:!visible}},root);
      panels[kind]=created;
      created.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      created.webContents.on('will-navigate',(event,url)=>{if(url!==pathToFileURL(entry).href)event.preventDefault();});
      created.once('closed',()=>{if(panels[kind]===created)panels[kind]=null;});
      loading[kind]=created.loadFile(entry).catch(error=>{if(!created.isDestroyed())created.destroy();throw error;});
    }
    const current=panels[kind];
    await loading[kind];
    if(current!==panels[kind]||current.isDestroyed())return;
    if(visible){showPanel(current);current.focus();}
  }
  async function openManage(target){
    tab=target==='queue'?'queue':target==='library'?'library':null;
    await open('manage');
    if(tab&&panels.manage&&!panels.manage.isDestroyed())panels.manage.webContents.send('x-video:tab');
  }

  const handlers={
    // 引擎或磁盘恢复后没有别的事件会推动队列，读取快照时顺带调度一次。
    snapshot:()=>{core.kick();return core.snapshot();},
    submit:input=>{
      if(input?.kind==='article'&&!core.snapshot().cookie.savedAt){
        return {status:'invalid',message:'长文归档需先在「X视频管理 → 🍪」导入 X 登录 Cookie。'};
      }
      return core.enqueue({url:input?.url,name:input?.name,decision:input?.decision,kind:input?.kind,replies:input?.replies,overwrite:Boolean(input?.overwrite),source:'ui'});
    },
    'check-update':async()=>{await core.checkVersion();return core.snapshot().update;},
    update:action=>core.decideUpdate(action),
    task:async(action,id,decision)=>{
      if(action==='copy-link'){
        const task=core.snapshot().tasks.find(task=>task.id===id);
        if(!task?.url)throw Error('这条任务的原始链接已不可用。');
        clipboard.writeText(task.url);
        return {message:'已复制任务的原始链接'};
      }
      if(action==='resume'||action==='resume-all'){
        const hasVideo=action==='resume-all'?core.snapshot().tasks.some(t=>t.state==='paused'&&t.kind!=='article')
          :core.snapshot().tasks.find(t=>t.id===id)?.kind!=='article';
        if(hasVideo){
          const ask=await core.gate(decision);
          if(ask)return ask;
        }
      }
      return core.taskAction(action,id);
    },
    library:query=>core.library(query),
    thumb:id=>core.thumbnail(id),
    play:(id,index)=>core.play(id,index),
    reveal:id=>core.reveal(id),
    'copy-path':id=>{
      const paths=core.referencePaths(id);
      clipboard.writeText(paths.join('\n'));
      return {message:paths.length===1?'已复制文件地址':`已复制 ${paths.length} 个文件地址`};
    },
    archive:id=>core.archive(id),
    'pick-local-video':async()=>{
      const defaultPath=core.getLastLocalDir();
      const selected=await dialog.showOpenDialog(panels.manage,{title:'选择要移入管理的本地视频（可多选）',
        ...(defaultPath&&{defaultPath}),
        properties:['openFile','multiSelections'],
        filters:[{name:'视频文件',extensions:['mp4','mov','mkv','webm','avi','m4v','wmv','flv','ts']},{name:'所有文件',extensions:['*']}]});
      const files=(selected.filePaths??[]).filter(Boolean).map(p=>resolve(p));
      if(selected.canceled||!files.length)return null;
      core.setLastLocalDir(parse(files[0]).dir);
      lastPickedLocals=new Set(files);
      return {files:files.map(p=>({path:p,name:parse(p).name,fileName:parse(p).base}))};
    },
    'add-local':async input=>{
      const rawPaths=Array.isArray(input?.paths)?input.paths:[];
      const chosen=[...new Set(rawPaths.filter(p=>typeof p==='string'&&p.trim()).map(p=>resolve(p)))];
      if(!chosen.length||!lastPickedLocals.size||chosen.some(p=>!lastPickedLocals.has(p)))
        throw Error('请重新选择要移入的视频文件');
      const isMulti=chosen.length>1;
      const singleName=isMulti?'':input?.name;
      const added=[],failed=[];
      for(const sourcePath of chosen){
        try{
          const res=await core.addLocal({sourcePath,name:singleName});
          if(res?.ok)added.push(res);
          else failed.push({file:parse(sourcePath).base,error:res?.message||'添加失败'});
        }catch(error){
          failed.push({file:parse(sourcePath).base,error:error?.message||'添加失败'});
        }
      }
      lastPickedLocals.clear();
      if(!isMulti){
        if(added.length)return added[0];
        return {ok:false,added,failed,message:failed[0]?.error||'添加失败'};
      }
      const msg=failed.length
        ?`已移入 ${added.length} 个，失败 ${failed.length} 个（${failed[0].file}：${failed[0].error}）`
        :`已批量移入 ${added.length} 个本地视频`;
      return {ok:added.length>0,added,failed,message:msg};
    },
    clipboard:()=>parseXUrl(clipboard.readText(),{allowArticle:true})?.url??'',
    'cookie-import':text=>core.importCookies(text),
    'cookie-file':async()=>{
      const selected=await dialog.showOpenDialog(panels.manage,{title:'选择插件导出的 cookies.txt',properties:['openFile'],
        filters:[{name:'Cookie 文本',extensions:['txt']}]});
      const file=selected.filePaths?.[0];
      if(selected.canceled||!file)return null;
      if((await stat(file)).size>2_000_000)throw Error('文件过大，请选择插件导出的 cookies.txt。');
      return core.importCookies(await readFile(file,'utf8'));
    },
    'cookie-clear':()=>core.clearCookies(),
    'open-manage':target=>openManage(target),
    'take-tab':()=>{const value=tab;tab=null;return value;},
  };
  for(const [name,handler] of Object.entries(handlers))ipcMain.handle('x-video:'+name,(event,...args)=>{
    const owner=Object.values(panels).find(panel=>panel&&!panel.isDestroyed()&&event.sender===panel.webContents);
    if(!owner||event.senderFrame!==owner.webContents.mainFrame)throw Error('请从绯月的 X 视频窗口操作');
    return handler(...args);
  });

  return {
    core,
    openQuick:()=>open('quick'),
    openManage,
    // 提醒记录里的播放卡片。
    card:id=>core.card(id),
    play:(id,index)=>core.play(id,index),
    get quickPanel(){return panels.quick;},
    get managePanel(){return panels.manage;},
    close(){
      if(closed)return;
      closed=true;core.close();
      for(const panel of Object.values(panels))panel?.destroy();
      panels.quick=null;panels.manage=null;
      for(const name of Object.keys(handlers))ipcMain.removeHandler('x-video:'+name);
    },
  };
}
