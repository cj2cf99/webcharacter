// 绯月 Flow 自主抽卡宿主：常驻主进程调度器，托管控制面板与作品展示分析页两个独立窗口。
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createFlowDraw} from './flow-draw.mjs';
import {createFlowDriver} from './flow-draw-driver.mjs';
import {createPanelWindow, showPanel} from './panel-window.mjs';
import {tryGeminiDecisions} from './ai-gateway.mjs';

export function attachFlowDraw(electron, {
  root,
  bundle,
  profile,
  pictureRoot,
  enabled = true,
  visible = true,
  askAi,
  decide = tryGeminiDecisions,
  readContext = () => ({}),
  isIdle = () => true,
  onNotice = () => {},
  onAuthChange = () => {},
  log = () => {},
  overrides = {},
}) {
  const {ipcMain, shell, app, dialog, Notification} = electron;
  const controlEntry = resolve(bundle, 'flow-draw.html');
  const galleryEntry = resolve(bundle, 'flow-gallery.html');
  const dataDir = join(profile, 'flow-draw');

  let controlPanel = null;
  let galleryPanel = null;
  let closed = false;

  function notifyPanels() {
    for (const p of [controlPanel, galleryPanel]) {
      if (p && !p.isDestroyed()) p.webContents.send('flow-draw:changed');
    }
  }

  let core = null;
  const driver = overrides.driver ?? createFlowDriver(electron, {
    onAuthReady: info => core?.markAuthReady(info),
    log,
  });

  function sendAuthNotification(reason) {
    if (!Notification?.isSupported?.()) return;
    try {
      const n = new Notification({
        title: '绯月 · Google Flow 需重新授权',
        body: `${reason || '授权已失效'}，点击此处直接打开登录窗口。`,
      });
      n.on('click', () => { void openAuth(); });
      n.show();
    } catch {}
  }

  core = createFlowDraw({
    dataDir,
    templatesFile: resolve(root, 'desktop/flow-draw-templates.json'),
    pictureRoot: pictureRoot ?? (() => join(app.getPath('pictures'), '绯月Flow抽卡')),
    askAi,
    decide,
    driver,
    readContext,
    isIdle,
    trash: file => shell.trashItem(file),
    onChange: notifyPanels,
    onNotice,
    onAuthChange,
    onAuthAlert: sendAuthNotification,
    log,
    ...overrides,
  });

  async function openAuth() {
    if (closed) return {opened: false};
    return driver.openAuthWindow();
  }

  async function openFlowWindow() {
    if (closed) return {opened: false};
    return driver.openFlowWindow(core.snapshot().projectUrl);
  }

  async function checkAuthNow() {
    const res = await driver.checkAuth({projectUrl: core.snapshot().projectUrl});
    if (res?.ready) core.markAuthReady({projectUrl: res.projectUrl});
    else core.markAuthRequired({reason: res?.reason || 'Google Flow 需要登录授权', triggerAlert: false});
    return core.snapshot();
  }

  async function openWindow(kind) {
    if (closed) return;
    const isGallery = kind === 'gallery';
    const current = isGallery ? galleryPanel : controlPanel;
    if (current && !current.isDestroyed()) {
      if (visible) { showPanel(current); current.focus(); }
      return;
    }
    const entry = isGallery ? galleryEntry : controlEntry;
    const created = createPanelWindow(electron, {
      title: isGallery ? '绯月 · Flow 抽卡作品' : '绯月 · Flow 抽卡',
      width: isGallery ? 1040 : 640,
      height: isGallery ? 760 : 560,
      minWidth: 360,
      minHeight: isGallery ? 480 : 440,
      show: false,
      autoHideMenuBar: true,
      webPreferences: {
        preload: resolve(root, 'desktop/flow-draw-preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        offscreen: !visible,
      },
    }, root);

    if (isGallery) galleryPanel = created;
    else controlPanel = created;

    created.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
    created.webContents.on('will-navigate', (event, url) => {
      if (url !== pathToFileURL(entry).href) event.preventDefault();
    });
    created.once('closed', () => {
      if (isGallery && galleryPanel === created) galleryPanel = null;
      if (!isGallery && controlPanel === created) controlPanel = null;
    });

    try {
      await created.loadFile(entry);
      const latest = isGallery ? galleryPanel : controlPanel;
      if (latest !== created || created.isDestroyed()) return;
      if (visible) { showPanel(created); created.focus(); }
    } catch (error) {
      if (!created.isDestroyed()) created.destroy();
      throw error;
    }
  }

  const openControl = () => openWindow('control');
  const openGallery = () => openWindow('gallery');

  ipcMain.handle('flow-draw:action', async (event, type, args) => {
    const validSender = [controlPanel, galleryPanel].some(
      p => p && !p.isDestroyed() && event.sender === p.webContents && event.senderFrame === p.webContents.mainFrame,
    );
    if (!validSender) throw Error('仅绯月 Flow 抽卡窗口可使用');

    if (type === 'openAuth') return openAuth();
    if (type === 'openFlowWindow') return openFlowWindow();
    if (type === 'checkAuth') return checkAuthNow();
    if (type === 'openGallery') { await openGallery(); return {ok: true}; }
    if (type === 'openControl') { await openControl(); return {ok: true}; }
    if (type === 'pickRef') {
      const parent = controlPanel && !controlPanel.isDestroyed() ? controlPanel : undefined;
      const picked = await dialog.showOpenDialog(parent, {
        title: '选择绯月默认参考图',
        properties: ['openFile'],
        filters: [{name: '图片文件', extensions: ['png', 'jpg', 'jpeg', 'webp']}],
      });
      if (picked.canceled || !picked.filePaths?.[0]) return {canceled: true};
      return core.action('importRef', picked.filePaths[0]);
    }
    if (type === 'importRef') throw Error('请通过系统文件选择器选择参考图');
    return core.action(type, args);
  });

  if (enabled) core.start();

  return {
    openControl,
    openGallery,
    openAuth,
    core,
    get authAlert() { return core.authAlert; },
    get controlPanel() { return controlPanel; },
    get galleryPanel() { return galleryPanel; },
    close() {
      if (closed) return;
      closed = true;
      core.close();
      driver.close?.();
      ipcMain.removeHandler('flow-draw:action');
      controlPanel?.destroy();
      galleryPanel?.destroy();
    },
  };
}
