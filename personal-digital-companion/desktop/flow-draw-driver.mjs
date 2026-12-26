// Google Flow Electron 独立持久化会话驱动（persist:google-flow）。
// 仅在独立分区放行 Google Flow 及登录所需域名，与 defaultSession 离线拦截完全隔离。
import {mkdirSync, writeFileSync} from 'node:fs';
import {basename, dirname, join} from 'node:path';

export const FLOW_PARTITION = 'persist:google-flow';
const FLOW_HOME = 'https://flow.google.com/';
const IMAGE_TIMEOUT_MS = 3 * 60_000;
const VIDEO_TIMEOUT_MS = 6 * 60_000;
const AUTH_POLL_MS = 2000;

const ALLOWED_HOST_RE = /(?:^|\.)(?:flow\.google\.com|labs\.google|google\.com|googleapis\.com|gstatic\.com|googleusercontent\.com|ggpht\.com|gvt1\.com|gvt2\.com|youtube\.com|ytimg\.com)$/iu;

function detectImageExt(bytes) {
  if (!bytes || bytes.length < 12) return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'webp';
  return 'png';
}

function fail(code, message) {
  return Object.assign(Error(message || code), {code});
}

function isFlowWorkspaceUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    if (u.hostname !== 'flow.google.com') return false;
    if (/^\/about(?:\/|$)/i.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

function isAuthPageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return u.hostname === 'accounts.google.com' || /^\/about(?:\/|$)/i.test(u.pathname);
  } catch {
    return false;
  }
}

async function sleep(ms, signal) {
  if (signal?.aborted) throw fail('ABORTED', '操作已中止');
  await new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    const onAbort = () => { clearTimeout(t); reject(fail('ABORTED', '操作已中止')); };
    signal?.addEventListener('abort', onAbort, {once: true});
  });
}

export function createFlowDriver(electron, {onAuthReady = () => {}, log = () => {}} = {}) {
  const {BrowserWindow, session} = electron;
  let flowWin = null;
  let sessionReady = false;
  let authPollTimer = null;
  let closed = false;

  function ensureSession() {
    if (sessionReady) return session.fromPartition(FLOW_PARTITION);
    const ses = session.fromPartition(FLOW_PARTITION);
    const cleanUa = ses.getUserAgent().replace(/\sElectron\/[\d.]+/g, '');
    ses.setUserAgent(cleanUa);

    ses.webRequest.onBeforeRequest({urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*']}, (details, callback) => {
      try {
        const host = new URL(details.url).hostname;
        callback({cancel: !ALLOWED_HOST_RE.test(host)});
      } catch {
        callback({cancel: true});
      }
    });

    sessionReady = true;
    return ses;
  }

  function ensureWindow({show = false, title = '绯月 · Google Flow'} = {}) {
    if (closed) throw fail('CLOSED', 'Flow 驱动已关闭');
    ensureSession();
    if (flowWin && !flowWin.isDestroyed()) {
      flowWin.setTitle(title);
      if (show) {
        flowWin.show();
        flowWin.focus();
      }
      return flowWin;
    }
    flowWin = new BrowserWindow({
      width: 1180,
      height: 780,
      minWidth: 720,
      minHeight: 540,
      show,
      title,
      autoHideMenuBar: true,
      webPreferences: {
        partition: FLOW_PARTITION,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });
    flowWin.webContents.setWindowOpenHandler(({url}) => {
      if (url && /^https?:\/\//i.test(url)) {
        try {
          if (ALLOWED_HOST_RE.test(new URL(url).hostname)) {
            void flowWin.loadURL(url).catch(() => {});
          }
        } catch {}
      }
      return {action: 'deny'};
    });
    flowWin.on('close', event => {
      if (!closed) {
        event.preventDefault();
        stopAuthPolling();
        flowWin.hide();
      }
    });
    return flowWin;
  }

  function stopAuthPolling() {
    if (authPollTimer) {
      clearInterval(authPollTimer);
      authPollTimer = null;
    }
  }

  async function inspectWorkspace(win) {
    const url = win.webContents.getURL();
    if (isAuthPageUrl(url)) {
      return {ready: false, url, reason: 'Google Flow 需要登录授权'};
    }
    if (!isFlowWorkspaceUrl(url)) {
      return {ready: false, url, reason: '未进入 Google Flow 工作区'};
    }
    const info = await win.webContents.executeJavaScript(`
      (() => {
        const text = (document.body?.innerText || '').slice(0, 1500);
        const hasLoginBtn = /使用 Google Flow 创建|Sign in|登录以继续/i.test(text) && !document.querySelector('textarea, [contenteditable="true"], [role="textbox"]');
        const hasCaptcha = /verify you are human|人机身份验证|captcha/i.test(text);
        const hasWorkspace = Boolean(
          document.querySelector('textarea, [contenteditable="true"], [role="textbox"]')
          || /新建项目|New project|开始创建|所有媒体|All media/i.test(text)
        );
        return {hasLoginBtn, hasCaptcha, hasWorkspace};
      })()
    `).catch(() => ({hasLoginBtn: false, hasCaptcha: false, hasWorkspace: false}));

    if (info.hasCaptcha) return {ready: false, url, reason: 'Google Flow 需要人工安全验证'};
    if (info.hasLoginBtn || !info.hasWorkspace) return {ready: false, url, reason: 'Google Flow 登录态已失效'};
    const projectUrl = /\/project\/[a-z0-9-]+/i.test(url) ? url : '';
    return {ready: true, url, projectUrl};
  }

  async function openAuthWindow() {
    const win = ensureWindow({show: true, title: '绯月 · Google Flow 授权（登录进入工作区后自动恢复）'});
    await win.loadURL(FLOW_HOME).catch(() => {});
    stopAuthPolling();
    authPollTimer = setInterval(async () => {
      if (closed || !flowWin || flowWin.isDestroyed()) {
        stopAuthPolling();
        return;
      }
      const res = await inspectWorkspace(flowWin);
      if (res.ready) {
        stopAuthPolling();
        flowWin.hide();
        onAuthReady({projectUrl: res.projectUrl});
      }
    }, AUTH_POLL_MS);
    authPollTimer.unref?.();
    return {opened: true};
  }

  async function openFlowWindow(projectUrl = '') {
    const win = ensureWindow({show: true, title: '绯月 · Google Flow 工作区'});
    const current = win.webContents.getURL();
    if (!current || current === 'about:blank') {
      await win.loadURL(projectUrl || FLOW_HOME).catch(() => {});
    }
    return {opened: true};
  }

  async function waitWorkspaceReady(win, signal, maxMs = 10_000) {
    const deadline = Date.now() + maxMs;
    let last = {ready: false, url: '', reason: '等待 Google Flow 页面加载超时'};
    while (Date.now() < deadline) {
      last = await inspectWorkspace(win);
      if (last.ready || isAuthPageUrl(last.url)) return last;
      await sleep(500, signal);
    }
    return last;
  }

  async function checkAuth({projectUrl = '', signal} = {}) {
    const win = ensureWindow({show: false});
    const targetUrl = projectUrl || FLOW_HOME;
    // 无条件重新加载目标页，避免隐藏窗口停在过期旧页面导致误判已授权
    await win.loadURL(targetUrl);
    let res = await waitWorkspaceReady(win, signal, 10_000);
    // 若已保存的项目地址被删导致未找到工作区（非跳登录页），回退首页再测一次
    if (!res.ready && !isAuthPageUrl(res.url) && projectUrl && targetUrl !== FLOW_HOME) {
      await win.loadURL(FLOW_HOME);
      res = await waitWorkspaceReady(win, signal, 10_000);
    }
    return res;
  }

  async function ensureProjectPage(win, savedProjectUrl, signal) {
    const target = savedProjectUrl || FLOW_HOME;
    await win.loadURL(target);
    let state = await waitWorkspaceReady(win, signal, 10_000);
    if (!state.ready && !isAuthPageUrl(state.url) && savedProjectUrl) {
      await win.loadURL(FLOW_HOME);
      state = await waitWorkspaceReady(win, signal, 10_000);
    }
    if (!state.ready) throw fail('AUTH_REQUIRED', state.reason);

    // 若当前在项目列表首页，点击明确的新建项目按钮进入工作区
    if (!/\/project\/[a-z0-9-]+/i.test(win.webContents.getURL())) {
      const entered = await win.webContents.executeJavaScript(`
        (() => {
          const all = Array.from(document.querySelectorAll('a, button, [role="button"]'));
          const createBtn = all.find(el => /新建项目|New project/i.test((el.textContent || '').trim()));
          if (createBtn) { createBtn.click(); return 'new'; }
          return '';
        })()
      `);
      if (entered) await waitWorkspaceReady(win, signal, 10_000);
    }

    const after = await inspectWorkspace(win);
    if (!after.ready) throw fail('AUTH_REQUIRED', after.reason);
    return after.projectUrl || win.webContents.getURL();
  }

  async function uploadReferenceIfNeeded(win, refPath, signal) {
    if (!refPath) return false;
    // 尝试打开添加素材按钮让隐藏 file input 出现
    await win.webContents.executeJavaScript(`
      (() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          b => /添加素材|Add media|Upload|上传/i.test(b.getAttribute('aria-label') || b.textContent || '')
        );
        if (btn) btn.click();
      })()
    `).catch(() => {});
    await sleep(600, signal);

    const dbg = win.webContents.debugger;
    let attachedHere = false;
    try {
      if (!dbg.isAttached()) {
        dbg.attach('1.3');
        attachedHere = true;
      }
      const {root} = await dbg.sendCommand('DOM.getDocument', {depth: -1});
      const {nodeId} = await dbg.sendCommand('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'input[type="file"]',
      });
      if (!nodeId) return false;
      await dbg.sendCommand('DOM.setFileInputFiles', {nodeId, files: [refPath]});
      await sleep(1800, signal);
      return true;
    } catch (err) {
      void log?.({direction: 'local', route: 'flow-draw-driver', stage: 'ref-upload-warn', message: err?.message || String(err)});
      return false;
    } finally {
      if (attachedHere && dbg.isAttached()) {
        try { dbg.detach(); } catch {}
      }
    }
  }

  async function configureModeAndReadParams(win, kind, signal) {
    // 点击设置触发器并切换图片/视频与 x1（使用 String.raw 避免模板字符串吞掉正则反斜杠）
    const info = await win.webContents.executeJavaScript(String.raw`
      (async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const buttons = () => Array.from(document.querySelectorAll('button, [role="button"], [role="radio"]'));
        const trigger = buttons().find(b => /设置触发器|Nano Banana|Veo|Omni|x[1-4]/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '')));
        if (trigger) {
          trigger.click();
          await wait(450);
        }
        const wantMode = ${JSON.stringify(kind === 'video' ? '视频|Video' : '图片|Image')};
        const modeRe = new RegExp('^(' + wantMode + ')$', 'i');
        const modeBtn = buttons().find(b => modeRe.test((b.textContent || '').trim()));
        if (modeBtn) {
          modeBtn.click();
          await wait(450);
        }
        const x1Btn = buttons().find(b => /^x1$/i.test((b.textContent || '').trim()));
        if (x1Btn) {
          x1Btn.click();
          await wait(300);
        }
        // 仅在打开的设置弹层容器内读取参数，避免被历史 Prompt 污染
        const popover = document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')?.innerText
          || Array.from(document.querySelectorAll('[role="radiogroup"]')).map(el => el.parentElement?.innerText || el.innerText || '').join('\n')
          || '';
        const ratioMatch = popover.match(/\b(16:9|9:16|1:1|4:3|3:4|2:3|3:2)\b/);
        const resMatch = popover.match(/\b(1K|2K|4K|720p|1080p)\b/i);
        const durMatch = popover.match(/\b([4568]s|10s)\b/i);
        const costMatch = popover.match(/(\d+)\s*(?:个点数|credits?)/i);
        const insufficient = /点数不足|余额不足|not enough credits|insufficient credits/i.test(popover);
        const modelMatch = popover.match(/(Nano Banana\s*[\d.]*|Veo\s*[\d.]+(?:\s*(?:Lite|Fast|Quality))?|Gemini\s*Omni)/i);
        const thinkMatch = popover.match(/思考等级[\s\S]{0,40}?(低|中|高)/);
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
        return {
          model: modelMatch ? modelMatch[1].trim() : '',
          aspectRatio: ratioMatch ? ratioMatch[1] : '',
          resolution: resMatch ? resMatch[1].toUpperCase() : '',
          videoDuration: durMatch ? durMatch[1] : '',
          thinkingLevel: thinkMatch ? thinkMatch[1] : '',
          creditsCost: costMatch ? Number(costMatch[1]) : 0,
          insufficient,
        };
      })()
    `);
    await sleep(300, signal);
    if (kind === 'video' && info?.insufficient) {
      throw fail('INSUFFICIENT_CREDITS', 'Google Flow 点数不足，无法生成视频');
    }
    return info || {};
  }

  async function snapshotMediaUrls(win, kind) {
    if (kind === 'video') {
      return win.webContents.executeJavaScript(String.raw`
        (() => Array.from(document.querySelectorAll('video'))
          .filter(v => (v.videoWidth >= 256 || v.duration > 0) && /^(?:https?:|blob:)/i.test(v.currentSrc || v.src || ''))
          .map(v => v.currentSrc || v.src))()
      `).catch(() => []);
    }
    return win.webContents.executeJavaScript(String.raw`
      (() => Array.from(document.querySelectorAll('img'))
        .filter(img => img.complete && img.naturalWidth >= 512 && /^(?:blob:|https:\/\/[^/]*googleusercontent\.com\/)/i.test(img.currentSrc || img.src || ''))
        .map(img => img.currentSrc || img.src))()
    `).catch(() => []);
  }

  async function countErrorSignals(win) {
    return win.webContents.executeJavaScript(`
      (() => {
        const t = document.body?.innerText || '';
        return {
          credits: (t.match(/点数不足|余额不足|not enough credits|insufficient credits/gi) || []).length,
          genFailed: (t.match(/无法生成|生成失败|couldn't generate|policy violation/gi) || []).length,
        };
      })()
    `).catch(() => ({credits: 0, genFailed: 0}));
  }

  async function fetchMediaBytesFromPage(win, mediaUrl) {
    const b64 = await win.webContents.executeJavaScript(`
      (async () => {
        const resp = await fetch(${JSON.stringify(mediaUrl)});
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const buf = await resp.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
      })()
    `);
    return Buffer.from(b64, 'base64');
  }

  async function generate({kind, prompt, refPath, outPath, projectUrl, signal, onSubmitted = () => {}}) {
    const win = ensureWindow({show: false});
    const activeProjectUrl = await ensureProjectPage(win, projectUrl, signal);
    const params = await configureModeAndReadParams(win, kind, signal);

    if (refPath) {
      await uploadReferenceIfNeeded(win, refPath, signal);
    }

    const beforeUrls = new Set(await snapshotMediaUrls(win, kind));
    const beforeErrors = await countErrorSignals(win);

    // 填入提示词并点击开始生成
    const submitted = await win.webContents.executeJavaScript(`
      (async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const input = document.querySelector('textarea, [role="textbox"][contenteditable="true"], [contenteditable="true"]');
        if (!input) return {ok: false, reason: '找不到 Flow 提示词输入框'};
        input.focus();
        if ('value' in input) {
          const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set;
          if (setter) setter.call(input, ${JSON.stringify(prompt)});
          else input.value = ${JSON.stringify(prompt)};
          input.dispatchEvent(new Event('input', {bubbles: true}));
          input.dispatchEvent(new Event('change', {bubbles: true}));
        } else {
          input.textContent = ${JSON.stringify(prompt)};
          input.dispatchEvent(new InputEvent('input', {bubbles: true, data: ${JSON.stringify(prompt)}, inputType: 'insertText'}));
        }
        await wait(350);
        const genBtn = Array.from(document.querySelectorAll('button')).find(
          b => !b.disabled && /开始生成|Generate|Create/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || ''))
        );
        if (!genBtn) return {ok: false, reason: '找不到可用的「开始生成」按钮'};
        genBtn.click();
        return {ok: true};
      })()
    `);

    if (!submitted?.ok) {
      // 再次检查是否中途掉线
      const recheck = await inspectWorkspace(win);
      if (!recheck.ready) throw fail('AUTH_REQUIRED', recheck.reason);
      throw fail('FLOW_DOM_ERROR', submitted?.reason || 'Flow 提交生成失败');
    }

    // 正式提交后再记配额
    onSubmitted();

    // 等待新作品产出
    const deadline = Date.now() + (kind === 'video' ? VIDEO_TIMEOUT_MS : IMAGE_TIMEOUT_MS);
    let newMediaUrl = '';
    while (Date.now() < deadline) {
      await sleep(3000, signal);
      const currentUrl = win.webContents.getURL();
      if (isAuthPageUrl(currentUrl)) throw fail('AUTH_REQUIRED', '生成过程中 Google Flow 授权失效');

      const nowErrors = await countErrorSignals(win);
      if (nowErrors.credits > beforeErrors.credits) throw fail('INSUFFICIENT_CREDITS', 'Google Flow 点数不足');
      if (nowErrors.genFailed > beforeErrors.genFailed) throw fail('FLOW_GEN_FAILED', 'Google Flow 提示生成失败或被策略拦截');

      const nowUrls = await snapshotMediaUrls(win, kind);
      const found = nowUrls.find(u => !beforeUrls.has(u));
      if (found) {
        newMediaUrl = found;
        break;
      }
    }

    if (!newMediaUrl) {
      throw fail('FLOW_TIMEOUT', `等待 Google Flow ${kind === 'video' ? '视频' : '图片'}生成超时`);
    }

    // 直接在已授权会话内抓取媒体字节并落盘（稳定且不依赖下载按钮文案）
    const bytes = await fetchMediaBytesFromPage(win, newMediaUrl);
    if (!bytes || bytes.length < 512) {
      throw fail('FLOW_EMPTY_MEDIA', '下载到的成品文件为空或无效');
    }
    // 按真实字节魔数确定图片扩展名，避免扩展名与内容不符
    let finalPath = outPath;
    if (kind === 'image') {
      const realExt = detectImageExt(bytes);
      finalPath = join(dirname(outPath), basename(outPath).replace(/\.[^.]+$/, `.${realExt}`));
    }
    mkdirSync(dirname(finalPath), {recursive: true});
    writeFileSync(finalPath, bytes);

    return {
      actualName: basename(finalPath),
      projectUrl: /\/project\/[a-z0-9-]+/i.test(win.webContents.getURL()) ? win.webContents.getURL() : activeProjectUrl,
      params: {
        model: params.model || (kind === 'video' ? 'Veo 3.1' : 'Nano Banana 3'),
        aspectRatio: params.aspectRatio || '',
        resolution: params.resolution || '',
        thinkingLevel: params.thinkingLevel || '',
        videoDuration: params.videoDuration || '',
        outputCount: 1,
        creditsCost: Number(params.creditsCost) || 0,
      },
    };
  }

  function close() {
    if (closed) return;
    closed = true;
    stopAuthPolling();
    if (flowWin && !flowWin.isDestroyed()) {
      flowWin.destroy();
      flowWin = null;
    }
  }

  return {
    openAuthWindow,
    openFlowWindow,
    checkAuth,
    generate,
    close,
  };
}
