// Google Flow 驱动：调用本机已安装的 gflow CLI（https://github.com/ffroliva/gflow-cli）。
// 支持 auth status / auth renew / auth login 一键授权恢复，以及 image gen / video gen 稳定出图出视频。
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync} from 'node:fs';
import {homedir} from 'node:os';
import {basename, dirname, join} from 'node:path';

const FLOW_HOME = 'https://flow.google.com/';
const AUTH_TIMEOUT_MS = 90_000;
const IMAGE_TIMEOUT_MS = 4 * 60_000;
const VIDEO_TIMEOUT_MS = 8 * 60_000;

function fail(code, message) {
  return Object.assign(Error(message || code), {code});
}

export function findGflowPath() {
  if (process.env.FEIYUE_GFLOW_PATH) return process.env.FEIYUE_GFLOW_PATH;
  const localBin = join(homedir(), '.local', 'bin', process.platform === 'win32' ? 'gflow.exe' : 'gflow');
  if (existsSync(localBin)) return localBin;
  return process.platform === 'win32' ? 'gflow.exe' : 'gflow';
}

function detectImageExt(filePath) {
  try {
    const buf = readFileSync(filePath).subarray(0, 12);
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
    if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
      && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'webp';
  } catch {}
  return 'png';
}

function extractProjectId(projectUrl) {
  if (!projectUrl || typeof projectUrl !== 'string') return '';
  const m = projectUrl.match(/\/project\/([a-z0-9-]+)/i);
  if (m) return m[1];
  return /^[a-f0-9-]{16,}$/i.test(projectUrl.trim()) ? projectUrl.trim() : '';
}

function parseLastJson(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch {}
  const lines = trimmed.split(/\r?\n/).reverse();
  for (const line of lines) {
    const s = line.trim();
    if (s.startsWith('{') && s.endsWith('}')) {
      try { return JSON.parse(s); } catch {}
    }
  }
  const idx = trimmed.lastIndexOf('\n{');
  if (idx >= 0) {
    try { return JSON.parse(trimmed.slice(idx + 1)); } catch {}
  }
  return null;
}

function isAuthErrorText(text) {
  return /gflow auth login|not signed in|not to the flow app|session expired|auth_migrated|unauthorized|401|cookies_present:\s*false/i.test(text || '');
}

function isCreditsErrorText(text) {
  return /not enough credits|insufficient credits|点数不足|余额不足|exceeds.*max[- ]?credits/i.test(text || '');
}

function runGflow(args, {timeoutMs, signal, visible = false} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(fail('ABORTED', '操作已中止'));
    const bin = findGflowPath();
    const child = spawn(bin, args, {
      windowsHide: !visible,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', GFLOW_CLI_UPDATE_CHECK: '0'},
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (err, res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (err) reject(err);
      else resolve(res);
    };

    const killChild = () => {
      try { child.kill(); } catch {}
    };

    const onAbort = () => {
      killChild();
      finish(fail('ABORTED', '操作已中止'));
    };
    signal?.addEventListener('abort', onAbort, {once: true});

    const timer = timeoutMs ? setTimeout(() => {
      killChild();
      finish(fail('FLOW_TIMEOUT', `gflow 执行超时（${Math.round(timeoutMs / 1000)}s）`));
    }, timeoutMs) : null;
    timer?.unref?.();

    child.stdout?.on('data', chunk => { stdout += chunk.toString('utf8'); });
    child.stderr?.on('data', chunk => { stderr += chunk.toString('utf8'); });
    child.on('error', err => {
      if (err?.code === 'ENOENT') finish(fail('GFLOW_NOT_FOUND', `找不到 gflow CLI：${bin}`));
      else finish(fail('GFLOW_SPAWN_ERROR', err?.message || String(err)));
    });
    child.on('close', code => {
      finish(null, {code: code ?? 1, stdout, stderr});
    });
  });
}

export function createFlowDriver(electron, {onAuthReady = () => {}, log = () => {}} = {}) {
  const {shell} = electron;
  let authProcRunning = false;
  let closed = false;
  const lifetime = new AbortController();

  async function probeStatus(signal) {
    const res = await runGflow(['auth', 'status'], {timeoutMs: AUTH_TIMEOUT_MS, signal});
    const combined = `${res.stdout}\n${res.stderr}`;
    if (res.code === 0 && !isAuthErrorText(combined)) {
      return {ready: true};
    }
    return {ready: false, reason: 'Google Flow 会话未登录或已失效，请点击立即登录刷新授权', raw: combined};
  }

  async function checkAuth({signal} = {}) {
    const active = signal ? AbortSignal.any([lifetime.signal, signal]) : lifetime.signal;
    const first = await probeStatus(active);
    if (first.ready) return {ready: true};

    // 先尝试无头自动续期，尽量免去手动重登
    try {
      const renew = await runGflow(['auth', 'renew'], {timeoutMs: AUTH_TIMEOUT_MS, signal: active});
      const combined = `${renew.stdout}\n${renew.stderr}`;
      if (renew.code === 0 && !isAuthErrorText(combined)) {
        const after = await probeStatus(active);
        if (after.ready) return {ready: true};
      }
    } catch {}

    return {ready: false, reason: first.reason};
  }

  async function openAuthWindow() {
    if (closed) return {opened: false};
    if (authProcRunning) return {opened: true, alreadyRunning: true};
    authProcRunning = true;
    // 异步拉起 gflow auth login 交互登录窗，登录完成后自动探活并恢复
    void (async () => {
      try {
        const res = await runGflow(['auth', 'login'], {timeoutMs: 10 * 60_000, signal: lifetime.signal, visible: true});
        void log?.({direction: 'local', route: 'flow-draw-driver', stage: 'gflow-auth-login-exit', code: res.code});
        if (!closed) {
          const st = await probeStatus(lifetime.signal);
          if (st.ready) onAuthReady({});
        }
      } catch (err) {
        void log?.({direction: 'local', route: 'flow-draw-driver', stage: 'gflow-auth-login-err', message: err?.message || String(err)});
      } finally {
        authProcRunning = false;
      }
    })();
    return {opened: true};
  }

  async function openFlowWindow(projectUrl = '') {
    const target = (projectUrl && /^https:\/\/flow\.google\.com\//i.test(projectUrl)) ? projectUrl : FLOW_HOME;
    await shell?.openExternal?.(target);
    return {opened: true};
  }

  async function resolveProjectId(savedProjectUrl, signal) {
    const existing = extractProjectId(savedProjectUrl);
    if (existing) return existing;
    try {
      const res = await runGflow(['project', 'list', '--json'], {timeoutMs: 30_000, signal});
      const data = parseLastJson(res.stdout);
      const first = data?.projects?.[0]?.project_id;
      if (typeof first === 'string' && first.trim()) return first.trim();
    } catch {}
    return '';
  }

  async function generate({kind, prompt, refPath, outPath, projectUrl, signal, onSubmitted = () => {}}) {
    const active = signal ? AbortSignal.any([lifetime.signal, signal]) : lifetime.signal;
    mkdirSync(dirname(outPath), {recursive: true});

    const projectId = await resolveProjectId(projectUrl, active);
    const isVideo = kind === 'video';
    const modelAlias = isVideo ? 'veo-lite' : 'nano3';
    const aspect = '16:9';

    const args = isVideo
      ? ['video', 'gen', prompt, '--model', modelAlias, '--aspect', aspect, '--count', '1', '--out-file', outPath, '--json']
      : ['image', 'gen', prompt, '--model', modelAlias, '--aspect', aspect, '-n', '1', '--out-file', outPath, '--json'];

    if (refPath && existsSync(refPath)) {
      args.push('--ref', refPath);
    }
    if (projectId) {
      args.push('--project', projectId);
    }

    const res = await runGflow(args, {
      timeoutMs: isVideo ? VIDEO_TIMEOUT_MS : IMAGE_TIMEOUT_MS,
      signal: active,
    });

    const combined = `${res.stdout}\n${res.stderr}`;
    if (res.code !== 0) {
      if (isAuthErrorText(combined)) {
        throw fail('AUTH_REQUIRED', 'Google Flow 会话已失效，请点击立即登录刷新授权');
      }
      if (isCreditsErrorText(combined)) {
        throw fail('INSUFFICIENT_CREDITS', 'Google Flow 点数不足');
      }
      const brief = (res.stderr || res.stdout || '').trim().split(/\r?\n/).filter(Boolean).slice(-2).join(' | ').slice(0, 240);
      throw fail('GFLOW_FAILED', `gflow 生成失败（exit ${res.code}）：${brief || '未知错误'}`);
    }

    const parsed = parseLastJson(res.stdout) || {};
    let actualPath = '';
    const baseNoExt = outPath.replace(/\.[^.]+$/, '');
    const extCandidates = isVideo
      ? [outPath, `${baseNoExt}.mp4`, `${baseNoExt}.webm`]
      : [outPath, `${baseNoExt}.jpg`, `${baseNoExt}.jpeg`, `${baseNoExt}.webp`, `${baseNoExt}.png`];
    for (const p of extCandidates) {
      if (existsSync(p)) { actualPath = p; break; }
    }
    if (!actualPath) {
      const candidate = parsed.output_file || parsed.out_file || parsed.file || parsed.path
        || parsed.files?.[0] || parsed.images?.[0]?.file || parsed.images?.[0]?.path;
      if (typeof candidate === 'string' && existsSync(candidate)) {
        renameSync(candidate, outPath);
        actualPath = outPath;
      } else {
        throw fail('FLOW_EMPTY_MEDIA', 'gflow 执行完成但未找到输出成品文件');
      }
    }

    // 确认已生成文件后记配额，并按真实字节魔数校准图片扩展名
    onSubmitted();
    let finalPath = actualPath;
    if (!isVideo) {
      const realExt = detectImageExt(actualPath);
      const renamed = join(dirname(actualPath), basename(actualPath).replace(/\.[^.]+$/, `.${realExt}`));
      if (renamed !== actualPath) {
        renameSync(actualPath, renamed);
        finalPath = renamed;
      }
    }

    const nextProjectId = parsed.project_id || parsed.project || projectId || '';
    const nextProjectUrl = nextProjectId ? `https://flow.google.com/project/${nextProjectId}` : (projectUrl || '');

    return {
      actualName: basename(finalPath),
      projectUrl: nextProjectUrl,
      params: {
        model: parsed.model_name || parsed.model || (isVideo ? 'Veo 3.1 Lite' : 'Nano Banana 3'),
        aspectRatio: parsed.aspect || parsed.aspect_ratio || aspect,
        resolution: parsed.resolution || (isVideo ? '' : '2K'),
        thinkingLevel: parsed.thinking_level || '',
        videoDuration: parsed.duration ? `${parsed.duration}s` : '',
        outputCount: Number(parsed.count) || 1,
        creditsCost: Number(parsed.credits_charged ?? parsed.credits ?? parsed.cost) || 0,
      },
    };
  }

  function close() {
    if (closed) return;
    closed = true;
    lifetime.abort();
  }

  return {
    openAuthWindow,
    openFlowWindow,
    checkAuth,
    generate,
    close,
  };
}
