const api = window.feiyueFlowDraw;
const $ = id => document.getElementById(id);

const STAGE_LABEL = {
  checking: '检查 Flow 授权中…',
  conceiving: '绯月构思想法中…',
  gating: 'AI 扩展与 Decisions 门控中…',
  generating: 'Google Flow 生成中…',
};

let latest = null;
let toastTimer = null;

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function formatWait(ms) {
  if (!ms || ms <= 0) return '可用';
  const mins = Math.ceil(ms / 60_000);
  return `冷却 ${mins} 分`;
}

function formatJst(iso) {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  return new Date(ts + 9 * 3600_000).toISOString().replace('T', ' ').slice(5, 19) + ' JST';
}

function render(s) {
  latest = s;

  // 授权状态徽标
  const badge = $('authBadge');
  badge.dataset.state = s.authState;
  badge.textContent = s.authState === 'ready' ? '🔑 已授权' : s.authState === 'required' ? '🔑 需重授权' : '🔑 待检查';

  // 授权横幅
  const showAuth = s.authState === 'required';
  $('authBanner').hidden = !showAuth;
  if (showAuth) {
    $('authReason').textContent = s.paused || '首次使用或登录态失效，点击登录后进入工作区即自动恢复。';
  }

  // 非授权暂停或状态文件损坏提示横幅
  const showPause = Boolean(s.paused) && s.authState !== 'required';
  const showNotice = !showPause && Boolean(s.notice);
  $('pauseBanner').hidden = !(showPause || showNotice);
  if (showPause) {
    $('pauseText').textContent = `已暂停：${s.paused}`;
    $('resumeBtn').hidden = false;
  } else if (showNotice) {
    $('pauseText').textContent = s.notice;
    $('resumeBtn').hidden = true;
  }

  // 开关与阶段
  $('powerBtn').setAttribute('aria-checked', String(Boolean(s.on)));
  $('stageText').textContent = s.busy ? (STAGE_LABEL[s.busy] || '执行中…') : (s.on ? '闲时自主抽卡已开启' : '已关闭（可手动触发）');
  $('busyDot').hidden = !s.busy;

  // 配额状态
  const imgEl = $('imgQuota');
  imgEl.textContent = `🖼 图片：${formatWait(s.imageWaitMs)}`;
  imgEl.dataset.cool = s.imageWaitMs > 0 ? '1' : '0';

  const vidEl = $('vidQuota');
  vidEl.textContent = s.videoPaused
    ? '🎬 视频：已暂停'
    : `🎬 视频：${s.videoUsedToday ? '1/1（明日重置）' : '0/1（今日可用）'}`;
  vidEl.dataset.cool = (s.videoUsedToday || s.videoPaused) ? '1' : '0';

  // 手动按钮
  $('drawImgBtn').disabled = Boolean(s.busy) || s.imageWaitMs > 0;
  $('drawVidBtn').disabled = Boolean(s.busy) || s.videoUsedToday || s.videoPaused;

  // 参考图
  $('useRefCheck').checked = Boolean(s.useRef);
  const hasRef = Boolean(s.ref?.url);
  $('refPreview').hidden = !hasRef;
  $('clearRefBtn').hidden = !hasRef;
  if (hasRef) {
    $('refImg').src = s.ref.url;
    $('refName').textContent = s.ref.label || 'ref.png';
  }

  // 统计与最近一次执行回执
  $('statsBrief').textContent = `共 ${s.stats.total}（图 ${s.stats.image} · 视频 ${s.stats.video} · 留 ${s.stats.kept}）`;
  const box = $('lastRunBox');
  box.textContent = '';
  if (!s.lastRun) {
    box.textContent = '暂无抽卡记录。开启开关后，绯月会在空闲时自主构思并经模板扩展 + Decisions 门控后生成。';
  } else {
    const r = s.lastRun;
    const head = document.createElement('div');
    const stText = {ok: '✅ 已生成', rejected: '🛡 门控拦截', auth_required: '🔑 需授权', credits_low: '💳 点数不足', failed: '⚠ 失败'}[r.status] || r.status;
    const strong = document.createElement('strong');
    strong.textContent = `${stText} · ${formatJst(r.at)}`;
    head.appendChild(strong);
    box.appendChild(head);

    if (r.idea) {
      const p = document.createElement('div');
      p.textContent = `想法：${r.idea}`;
      box.appendChild(p);
    }
    if (r.reason) {
      const p = document.createElement('div');
      p.textContent = `说明：${r.reason}`;
      box.appendChild(p);
    }
    if (r.decisions) {
      const row = document.createElement('div');
      row.className = 'scores';
      for (const [k, v] of [['完备', r.decisions.complete], ['连贯', r.decisions.coherent], ['评分', r.decisions.qualityScore]]) {
        if (v === null || v === undefined) continue;
        const chip = document.createElement('span');
        chip.className = 'score-chip';
        chip.textContent = `${k} ${v}`;
        row.appendChild(chip);
      }
      box.appendChild(row);
    }
  }
}

async function refresh() {
  try {
    render(await api.run('state'));
  } catch (err) {
    showToast(`读取状态失败：${err?.message || err}`);
  }
}

async function safeRun(action, args, okMsg) {
  try {
    const res = await api.run(action, args);
    if (okMsg) showToast(okMsg);
    await refresh();
    return res;
  } catch (err) {
    showToast(err?.message || String(err));
    await refresh();
  }
}

$('powerBtn').addEventListener('click', () => safeRun('power', !latest?.on));
$('resumeBtn').addEventListener('click', () => safeRun('resume', undefined, '已恢复运行'));
$('authBadge').addEventListener('click', () => safeRun('openAuth', undefined, '已打开 Flow 授权窗口'));
$('loginBtn').addEventListener('click', () => safeRun('openAuth', undefined, '请在新窗口完成 Google 登录'));
$('recheckBtn').addEventListener('click', () => safeRun('checkAuth', undefined, '已刷新授权状态'));
$('openFlowBtn').addEventListener('click', () => safeRun('openFlowWindow'));
$('openGalleryBtn').addEventListener('click', () => safeRun('openGallery'));
$('drawImgBtn').addEventListener('click', () => safeRun('trigger', 'image'));
$('drawVidBtn').addEventListener('click', () => safeRun('trigger', 'video'));
$('useRefCheck').addEventListener('change', e => safeRun('setRef', {enabled: e.target.checked}));
$('pickRefBtn').addEventListener('click', () => safeRun('pickRef'));
$('clearRefBtn').addEventListener('click', () => safeRun('clearRef', undefined, '已移除默认参考图'));

api.onChanged(() => void refresh());
setInterval(() => { if (latest?.imageWaitMs > 0) void refresh(); }, 15_000);
void refresh();
