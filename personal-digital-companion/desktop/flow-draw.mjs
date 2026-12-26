// 绯月 Flow 自主抽卡 · 核心状态机、配额调度、授权恢复与作品元数据管理。
// 不引用 Electron；时钟、AI 扩展、Decisions 门控、Flow 驱动、回收站均由调用方注入。
import {copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {conceiveIdea, expandAndGatePrompt, loadTemplates} from './flow-draw-prompt.mjs';

export const IMAGE_COOLDOWN_MS = 60 * 60_000;
export const TICK_MS = 30_000;
export const PAGE_SIZE = 20;
export const MAX_FAILS = 2;
export const MAX_RECENT_IDEAS = 20;

const FILE_NAME_RE = /^\d{8}-\d{6}\.(?:png|jpg|webp|mp4)$/;
const JST_OFFSET = 9 * 3600_000;

export function todayJst(ts = Date.now()) {
  return new Date(ts + JST_OFFSET).toISOString().slice(0, 10);
}

export function formatJstTime(isoOrMs) {
  const ts = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ts)) return '';
  return new Date(ts + JST_OFFSET).toISOString().replace('T', ' ').slice(0, 19) + ' JST';
}

export function mediaFileName(ts, kind, ext = '') {
  const safeExt = kind === 'video' ? 'mp4' : (['png', 'jpg', 'webp'].includes(ext) ? ext : 'png');
  return new Date(ts + JST_OFFSET)
    .toISOString()
    .replace(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}).*$/, `$1$2$3-$4$5$6.${safeExt}`);
}

function writeAtomic(file, data) {
  const temp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(temp, data);
    renameSync(temp, file);
  } finally {
    rmSync(temp, {force: true});
  }
}

export function createFlowDraw({
  dataDir,
  pictureRoot,
  templatesFile,
  askAi,
  decide,
  driver,
  readContext = () => ({}),
  isIdle = () => true,
  trash = async () => {},
  now = Date.now,
  onChange = () => {},
  onNotice = () => {},
  onAuthChange = () => {},
  onAuthAlert = () => {},
  log = () => {},
}) {
  const stateFile = join(dataDir, 'state.json');
  const refFile = join(dataDir, 'ref.png');
  const dirs = () => {
    const base = typeof pictureRoot === 'function' ? pictureRoot() : pictureRoot;
    return {image: join(base, '图片'), video: join(base, '视频')};
  };

  const state = {
    on: false,
    paused: '',
    resumeOn: false,
    authState: 'unknown', // unknown | required | ready
    authAlert: false,
    videoPaused: false,
    videoPausedReason: '',
    projectUrl: '',
    lastImageAt: 0,
    lastVideoDay: '',
    lastAttemptAt: 0,
    useRef: false,
    refLabel: '',
    recentIdeas: [],
    items: [],
    lastRun: null,
  };

  let notice = '';
  let fails = 0;
  let busy = null; // null | 'checking' | 'conceiving' | 'gating' | 'generating'
  let timer = null;
  let closed = false;
  const closing = new AbortController();

  function load() {
    if (!existsSync(stateFile)) return;
    try {
      const data = JSON.parse(readFileSync(stateFile, 'utf8'));
      if (!data || typeof data !== 'object') throw Error('格式无效');
      state.on = data.on === true;
      state.paused = String(data.paused ?? '');
      state.resumeOn = data.resumeOn === true;
      state.authState = ['unknown', 'required', 'ready'].includes(data.authState) ? data.authState : 'unknown';
      state.authAlert = data.authAlert === true;
      state.videoPaused = data.videoPaused === true;
      state.videoPausedReason = String(data.videoPausedReason ?? '');
      state.projectUrl = typeof data.projectUrl === 'string' ? data.projectUrl : '';
      state.lastImageAt = Number(data.lastImageAt) || 0;
      state.lastVideoDay = typeof data.lastVideoDay === 'string' ? data.lastVideoDay : '';
      state.lastAttemptAt = Number(data.lastAttemptAt) || 0;
      state.useRef = data.useRef === true;
      state.refLabel = typeof data.refLabel === 'string' ? data.refLabel : '';
      state.recentIdeas = Array.isArray(data.recentIdeas) ? data.recentIdeas.filter(x => typeof x === 'string').slice(0, MAX_RECENT_IDEAS) : [];
      state.items = Array.isArray(data.items)
        ? data.items.filter(it => it && typeof it === 'object' && FILE_NAME_RE.test(it.name) && (it.kind === 'image' || it.kind === 'video'))
        : [];
      state.lastRun = data.lastRun && typeof data.lastRun === 'object' ? data.lastRun : null;
    } catch {
      try { renameSync(stateFile, `${stateFile}.bad-${now()}`); } catch {}
      notice = '状态文件损坏，已按默认设置启动。';
    }
  }

  function save() {
    mkdirSync(dataDir, {recursive: true});
    writeAtomic(stateFile, JSON.stringify(state, null, 2));
  }

  function changed() {
    save();
    onChange();
  }

  function refInfo() {
    if (!existsSync(refFile)) return null;
    try {
      const st = statSync(refFile);
      return {
        file: refFile,
        label: state.refLabel || 'ref.png',
        url: `${pathToFileURL(refFile).href}?v=${Math.round(st.mtimeMs)}`,
      };
    } catch {
      return null;
    }
  }

  function imageWaitMs() {
    if (!state.lastImageAt) return 0;
    return Math.max(0, IMAGE_COOLDOWN_MS - (now() - state.lastImageAt));
  }

  function videoUsedToday() {
    return state.lastVideoDay === todayJst(now());
  }

  function allowedKinds() {
    const list = [];
    if (imageWaitMs() === 0) list.push('image');
    if (!videoUsedToday() && !state.videoPaused) list.push('video');
    return list;
  }

  function itemFilePath(item) {
    return join(dirs()[item.kind], item.name);
  }

  function existingItems() {
    return state.items.filter(item => existsSync(itemFilePath(item)));
  }

  function setAuthAlert(nextAlert, reason = '') {
    const prev = state.authAlert;
    state.authAlert = Boolean(nextAlert);
    if (prev !== state.authAlert) {
      onAuthChange(state.authAlert);
      if (state.authAlert) onAuthAlert(reason || 'Google Flow 授权已失效，请重新登录');
    }
  }

  function markAuthRequired({reason = 'Google Flow 需要登录授权', triggerAlert = false} = {}) {
    state.authState = 'required';
    if (state.on) {
      state.resumeOn = true;
      state.on = false;
      state.paused = reason;
    }
    if (triggerAlert) {
      setAuthAlert(true, reason);
      onNotice('Flow 授权已掉线，请重新登录');
    }
    changed();
  }

  function markAuthReady({projectUrl = ''} = {}) {
    const wasAlert = state.authAlert;
    const shouldResume = state.resumeOn;
    state.authState = 'ready';
    if (projectUrl) state.projectUrl = projectUrl;
    if (shouldResume) {
      state.on = true;
      state.resumeOn = false;
      state.paused = '';
      fails = 0;
    } else if (/授权|登录/.test(state.paused)) {
      state.paused = '';
    }
    setAuthAlert(false);
    changed();
    if (wasAlert || shouldResume) onNotice('Flow 授权已恢复');
  }

  function pause(reason) {
    // 非授权类失败暂停不设置 resumeOn，避免被后续授权恢复误解除
    state.on = false;
    state.paused = reason;
    onNotice(`Flow 抽卡已暂停：${reason}`);
    changed();
  }

  function clearPause() {
    state.paused = '';
    state.resumeOn = false;
    fails = 0;
  }

  function recordRun(summary) {
    state.lastRun = {at: new Date(now()).toISOString(), ...summary};
  }

  function snapshot() {
    const items = existingItems();
    const imageCount = items.filter(i => i.kind === 'image').length;
    const videoCount = items.filter(i => i.kind === 'video').length;
    const keptCount = items.filter(i => i.keep).length;
    const models = [...new Set(items.map(i => i.params?.model).filter(Boolean))].sort();
    const ref = refInfo();
    return {
      on: state.on,
      paused: state.paused,
      notice,
      authState: state.authState,
      authAlert: state.authAlert,
      videoPaused: state.videoPaused,
      videoPausedReason: state.videoPausedReason,
      busy,
      imageWaitMs: imageWaitMs(),
      videoUsedToday: videoUsedToday(),
      todayJst: todayJst(now()),
      useRef: state.useRef,
      ref,
      projectUrl: state.projectUrl,
      lastRun: state.lastRun,
      stats: {
        total: items.length,
        image: imageCount,
        video: videoCount,
        kept: keptCount,
        unkept: items.length - keptCount,
      },
      models,
    };
  }

  async function execute(source, forcedKind = null) {
    if (closed || busy) throw Error('当前有任务正在执行中');
    if (forcedKind && !['image', 'video'].includes(forcedKind)) throw Error('无效的抽卡类型');

    const allowed = allowedKinds();
    if (forcedKind) {
      if (forcedKind === 'image' && imageWaitMs() > 0) {
        const mins = Math.ceil(imageWaitMs() / 60_000);
        throw Error(`图片每小时最多 1 次，还需等待约 ${mins} 分钟`);
      }
      if (forcedKind === 'video' && videoUsedToday()) {
        throw Error('视频每日（东京时间）最多 1 次，今日配额已用完');
      }
      if (forcedKind === 'video' && state.videoPaused) {
        throw Error(`视频已暂停：${state.videoPausedReason || '点数不足'}`);
      }
    } else if (!allowed.length) {
      return {skipped: true, reason: '配额冷却中'};
    }

    const triggerAlert = source === 'manual' || state.on;
    const runKinds = forcedKind ? [forcedKind] : allowed;
    const ref = state.useRef ? refInfo() : null;
    const useRef = Boolean(ref);
    const startTs = now();
    let currentKind = forcedKind || runKinds[0];

    // 进入即上锁，覆盖 checkAuth 异步窗口，防止并发重入
    busy = 'checking';
    onChange();

    try {
      // 1. 前置授权探活（不扣配额）
      if (driver?.checkAuth) {
        const authRes = await driver.checkAuth({projectUrl: state.projectUrl, signal: closing.signal});
        if (!authRes?.ready) {
          markAuthRequired({reason: authRes?.reason || 'Google Flow 授权已失效，请重新登录', triggerAlert});
          return {skipped: true, authRequired: true};
        }
        if (state.authState !== 'ready' || state.authAlert) {
          markAuthReady({projectUrl: authRes.projectUrl || state.projectUrl});
        }
      } else if (state.authState === 'required') {
        markAuthRequired({reason: 'Google Flow 需要登录授权', triggerAlert});
        return {skipped: true, authRequired: true};
      }

      busy = 'conceiving';
      onChange();

      const templates = loadTemplates(templatesFile);
      const context = await Promise.resolve(readContext());

      // 2. 绯月起念
      const conceived = await conceiveIdea({
        context,
        allowedKinds: runKinds,
        recentIdeas: state.recentIdeas,
        askAi,
        now,
        signal: closing.signal,
      });
      currentKind = conceived.kind;

      // 3. 基础模板扩展 + 本地底线校验 + Decisions 完备性门控
      busy = 'gating';
      onChange();

      const gated = await expandAndGatePrompt({
        idea: conceived.idea,
        kind: conceived.kind,
        mood: conceived.mood,
        useRef,
        templates,
        askAi,
        decide,
        signal: closing.signal,
      });

      if (!gated.ok) {
        // 门控拒批记录退避时间戳，防止 30 秒 tick 连续消耗 AI 额度（不扣 Flow 配额，手动触发不受限）
        if (source === 'auto') state.lastAttemptAt = now();
        recordRun({
          status: 'rejected',
          kind: conceived.kind,
          source,
          idea: conceived.idea,
          reason: gated.reason,
          decisions: gated.decisions ?? null,
        });
        void log?.({direction: 'local', route: 'flow-draw', stage: 'gate-rejected', kind: conceived.kind, reason: gated.reason});
        changed();
        return {ok: false, rejected: true, reason: gated.reason};
      }

      // 4. 正式调用 Google Flow 生成
      busy = 'generating';
      onChange();

      const targetDir = dirs()[conceived.kind];
      mkdirSync(targetDir, {recursive: true});
      const baseTs = now();
      const defaultName = mediaFileName(baseTs, conceived.kind);
      const outPath = join(targetDir, defaultName);

      let quotaCharged = false;
      const chargeQuota = () => {
        if (quotaCharged) return;
        quotaCharged = true;
        if (conceived.kind === 'image') state.lastImageAt = now();
        else state.lastVideoDay = todayJst(now());
        save();
      };

      const genRes = await driver.generate({
        kind: conceived.kind,
        prompt: gated.prompt,
        refPath: useRef ? ref.file : null,
        outPath,
        projectUrl: state.projectUrl,
        signal: closing.signal,
        onSubmitted: chargeQuota,
      });

      // 若驱动未回调 onSubmitted 但生成已成功，补记配额
      chargeQuota();

      const outName = (genRes?.actualName && FILE_NAME_RE.test(genRes.actualName)) ? genRes.actualName : defaultName;

      if (genRes?.projectUrl) state.projectUrl = genRes.projectUrl;
      const finishedAt = now();
      const item = {
        name: outName,
        kind: conceived.kind,
        createdAt: new Date(finishedAt).toISOString(),
        durationMs: Math.max(0, finishedAt - startTs),
        source,
        keep: false,
        mood: conceived.mood,
        idea: conceived.idea,
        slots: gated.slots,
        prompt: gated.prompt,
        revised: Boolean(gated.revised),
        decisions: gated.decisions,
        params: {
          model: genRes?.params?.model || (conceived.kind === 'video' ? 'Veo 3.1' : 'Nano Banana 3'),
          aspectRatio: genRes?.params?.aspectRatio || '16:9',
          resolution: genRes?.params?.resolution || (conceived.kind === 'video' ? '' : '2K'),
          thinkingLevel: genRes?.params?.thinkingLevel || '',
          videoDuration: genRes?.params?.videoDuration || '',
          outputCount: Number(genRes?.params?.outputCount) || 1,
          creditsCost: Number(genRes?.params?.creditsCost) || 0,
          usedRef: useRef,
          refLabel: useRef ? ref.label : '',
          projectUrl: genRes?.projectUrl || state.projectUrl || '',
        },
      };

      state.items.unshift(item);
      state.recentIdeas = [conceived.idea, ...state.recentIdeas.filter(x => x !== conceived.idea)].slice(0, MAX_RECENT_IDEAS);
      fails = 0;
      recordRun({
        status: 'ok',
        kind: conceived.kind,
        source,
        name: outName,
        idea: conceived.idea,
        decisions: gated.decisions,
      });
      changed();
      onNotice(conceived.kind === 'video' ? '绯月用 Flow 抽好了一段新视频~' : '绯月用 Flow 抽好了一张新图~');
      void log?.({direction: 'local', route: 'flow-draw', stage: 'done', kind: conceived.kind, name: outName});
      return {ok: true, item};
    } catch (error) {
      if (closed || closing.signal.aborted) return {ok: false, aborted: true};
      const code = error?.code || '';
      const msg = error?.message || String(error);
      void log?.({direction: 'local', route: 'flow-draw', stage: 'error', code, message: msg});

      if (code === 'AUTH_REQUIRED') {
        markAuthRequired({reason: msg || 'Google Flow 授权已失效，请重新登录', triggerAlert});
        recordRun({status: 'auth_required', source, reason: msg});
        changed();
        return {ok: false, authRequired: true, reason: msg};
      }
      if (code === 'INSUFFICIENT_CREDITS' && currentKind === 'video') {
        state.videoPaused = true;
        state.videoPausedReason = msg || 'Google Flow 点数不足';
        recordRun({status: 'credits_low', kind: 'video', source, reason: state.videoPausedReason});
        onNotice(`Flow 视频已暂停：${state.videoPausedReason}`);
        changed();
        return {ok: false, creditsLow: true, reason: state.videoPausedReason};
      }

      fails += 1;
      recordRun({status: 'failed', source, reason: msg});
      if (fails >= MAX_FAILS) {
        pause(`连续失败 ${fails} 次：${msg}`);
      } else {
        changed();
      }
      return {ok: false, reason: msg};
    } finally {
      busy = null;
      if (!closed) onChange();
    }
  }

  function tick() {
    if (closed || busy || !state.on || state.paused || state.authState === 'required') return;
    if (state.lastAttemptAt && now() - state.lastAttemptAt < IMAGE_COOLDOWN_MS) return;
    if (!isIdle()) return;
    if (!allowedKinds().length) return;
    void execute('auto').catch(() => {});
  }

  function listItems({kind = 'all', keep = 'all', model = '', source = 'all', q = '', page = 1} = {}) {
    const query = typeof q === 'string' ? q.trim().toLowerCase() : '';
    let matched = existingItems();
    if (kind === 'image' || kind === 'video') matched = matched.filter(i => i.kind === kind);
    if (keep === 'kept') matched = matched.filter(i => i.keep);
    else if (keep === 'unkept') matched = matched.filter(i => !i.keep);
    if (model) matched = matched.filter(i => (i.params?.model || '') === model);
    if (source === 'auto' || source === 'manual') matched = matched.filter(i => i.source === source);
    if (query) {
      matched = matched.filter(i => {
        const hay = [
          i.idea, i.prompt, i.mood, i.name,
          i.params?.model, i.params?.aspectRatio, i.params?.resolution,
          ...Object.values(i.slots || {}),
        ].filter(Boolean).join('\n').toLowerCase();
        return hay.includes(query);
      });
    }
    const total = matched.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));
    const slice = matched.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map(item => ({
      ...item,
      timeJst: formatJstTime(item.createdAt),
      url: pathToFileURL(itemFilePath(item)).href,
    }));
    return {items: slice, total, page: safePage, totalPages, pageSize: PAGE_SIZE};
  }

  function validName(name) {
    if (typeof name !== 'string' || !FILE_NAME_RE.test(name)) throw Error('文件名无效');
    return name;
  }

  const actions = {
    state: () => snapshot(),
    power(on) {
      if (typeof on !== 'boolean') throw Error('开关值无效');
      state.on = on;
      if (on) {
        clearPause();
        if (state.authState === 'required') {
          markAuthRequired({reason: '请先登录 Google Flow 授权后再开启自动抽卡', triggerAlert: true});
          return snapshot();
        }
      } else {
        state.resumeOn = false;
      }
      changed();
      return snapshot();
    },
    resume() {
      state.on = state.on || state.resumeOn;
      state.videoPaused = false;
      state.videoPausedReason = '';
      clearPause();
      changed();
      return snapshot();
    },
    setRef({enabled} = {}) {
      if (typeof enabled !== 'boolean') throw Error('参数无效');
      state.useRef = enabled;
      changed();
      return snapshot();
    },
    importRef(sourcePath) {
      if (typeof sourcePath !== 'string' || !sourcePath.trim() || !existsSync(sourcePath)) {
        throw Error('参考图文件不存在');
      }
      mkdirSync(dataDir, {recursive: true});
      copyFileSync(sourcePath, refFile);
      state.refLabel = basename(sourcePath);
      state.useRef = true;
      changed();
      return snapshot();
    },
    clearRef() {
      rmSync(refFile, {force: true});
      state.useRef = false;
      state.refLabel = '';
      changed();
      return snapshot();
    },
    async trigger(kind) {
      if (!['image', 'video'].includes(kind)) throw Error('无效的抽卡类型');
      return execute('manual', kind);
    },
    list: (args) => listItems(args || {}),
    keep({name, keep} = {}) {
      validName(name);
      const item = state.items.find(i => i.name === name);
      if (!item) throw Error('找不到该作品记录');
      item.keep = Boolean(keep);
      changed();
      return {ok: true, name, keep: item.keep};
    },
    unchecked() {
      return existingItems().filter(i => !i.keep).map(i => i.name);
    },
    async clean(names) {
      if (!Array.isArray(names)) throw Error('清理列表无效');
      let removed = 0;
      let failed = 0;
      const removedSet = new Set();
      for (const raw of names) {
        const name = validName(raw);
        const item = state.items.find(i => i.name === name);
        if (!item || item.keep) continue;
        const file = itemFilePath(item);
        if (!existsSync(file)) {
          removedSet.add(name);
          continue;
        }
        try {
          await trash(file);
          removed += 1;
          removedSet.add(name);
        } catch {
          failed += 1;
        }
      }
      if (removedSet.size) {
        state.items = state.items.filter(i => !removedSet.has(i.name));
        changed();
      }
      return {removed, failed};
    },
  };

  load();

  return {
    action(type, args) {
      if (!Object.prototype.hasOwnProperty.call(actions, type)) throw Error(`未知操作：${type}`);
      return actions[type](args);
    },
    snapshot,
    markAuthRequired,
    markAuthReady,
    get authAlert() { return state.authAlert; },
    get authState() { return state.authState; },
    get busy() { return busy; },
    tick,
    start() {
      if (timer || closed) return;
      timer = setInterval(tick, TICK_MS);
      timer.unref?.();
    },
    close() {
      if (closed) return;
      closed = true;
      if (timer) { clearInterval(timer); timer = null; }
      closing.abort();
    },
  };
}
