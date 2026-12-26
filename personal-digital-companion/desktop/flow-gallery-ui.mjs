const api = window.feiyueFlowDraw;
const $ = id => document.getElementById(id);

const filter = {kind: 'all', keep: 'all', model: '', source: 'all', q: '', page: 1};
let currentItem = null;
let pendingCleanNames = [];
let toastTimer = null;
let searchTimer = null;
let lastGridKey = '';

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`已复制${label}`);
  } catch {
    showToast(`复制${label}失败`);
  }
}

function renderStatsAndModels(s) {
  $('stTotal').textContent = `共 ${s.stats.total}`;
  $('stImg').textContent = `图 ${s.stats.image}`;
  $('stVid').textContent = `视频 ${s.stats.video}`;
  $('stKeep').textContent = `留 ${s.stats.kept}`;
  $('unkeptNum').textContent = String(s.stats.unkept);
  $('cleanBtn').disabled = s.stats.unkept <= 0;

  const sel = $('modelFilter');
  const prev = sel.value;
  sel.textContent = '';
  const optAll = document.createElement('option');
  optAll.value = '';
  optAll.textContent = '全部模型';
  sel.appendChild(optAll);
  for (const m of s.models || []) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    sel.appendChild(opt);
  }
  sel.value = s.models?.includes(prev) ? prev : '';
  filter.model = sel.value;
}

function openDetail(item) {
  currentItem = item;
  $('dTitle').textContent = `${item.kind === 'video' ? '🎬 视频' : '🖼 图片'} · ${item.name}`;
  $('dTime').textContent = `${item.timeJst}${item.durationMs ? ` · 耗时 ${(item.durationMs / 1000).toFixed(1)}s` : ''}`;

  const keepBtn = $('dKeepBtn');
  keepBtn.dataset.kept = item.keep ? '1' : '0';
  keepBtn.textContent = item.keep ? '★ 已保留' : '☆ 保留';

  const media = $('dMedia');
  media.textContent = '';
  if (item.kind === 'video') {
    const v = document.createElement('video');
    v.src = item.url;
    v.controls = true;
    v.loop = true;
    v.preload = 'metadata';
    media.appendChild(v);
  } else {
    const img = document.createElement('img');
    img.src = item.url;
    img.alt = item.idea || item.name;
    media.appendChild(img);
  }

  $('dMoodSource').textContent = `${item.source === 'manual' ? '手动触发' : '自主闲时'} · 情绪：${item.mood || '—'}`;
  $('dIdea').textContent = item.idea || '（无）';
  $('dPrompt').textContent = item.prompt || '';
  $('dRevised').textContent = item.revised ? '经过 1 次 AI 返修' : '一次通过门控';

  const decBox = $('dDecisions');
  decBox.textContent = '';
  const d = item.decisions || {};
  for (const [label, val] of [['完备性 complete', d.complete], ['连贯性 coherent', d.coherent], ['质量分 qualityScore', d.qualityScore]]) {
    const span = document.createElement('span');
    span.className = 'chip-item';
    span.textContent = `${label}：${val ?? '—'}`;
    decBox.appendChild(span);
  }

  const pBox = $('dParams');
  pBox.textContent = '';
  const p = item.params || {};
  const pairs = [
    ['模型', p.model || '—'],
    ['宽高比', p.aspectRatio || '—'],
    ['分辨率', p.resolution || '—'],
    ['思考等级', p.thinkingLevel || '—'],
    ['视频时长', p.videoDuration || '—'],
    ['输出数量', p.outputCount ? `x${p.outputCount}` : 'x1'],
    ['消耗点数', `${p.creditsCost ?? 0}`],
    ['参考图', p.usedRef ? (p.refLabel || '已附带') : '无'],
    ['Flow 项目', p.projectUrl || '—'],
  ];
  for (const [k, v] of pairs) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = String(v);
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    pBox.appendChild(wrap);
  }

  const sBox = $('dSlots');
  sBox.textContent = '';
  for (const [k, v] of Object.entries(item.slots || {})) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = String(v);
    sBox.appendChild(dt);
    sBox.appendChild(dd);
  }

  $('detailDialog').showModal();
}

function renderGrid(res) {
  const grid = $('grid');
  grid.textContent = '';
  $('emptyBox').hidden = res.items.length > 0;
  $('pageInfo').textContent = `${res.page} / ${res.totalPages}（共 ${res.total} 条）`;
  $('prevBtn').disabled = res.page <= 1;
  $('nextBtn').disabled = res.page >= res.totalPages;

  for (const item of res.items) {
    const li = document.createElement('li');
    li.className = 'work-card';
    li.addEventListener('click', () => openDetail(item));

    const wrap = document.createElement('div');
    wrap.className = 'thumb-wrap';
    if (item.kind === 'video') {
      const v = document.createElement('video');
      v.src = item.url;
      v.muted = true;
      v.preload = 'metadata';
      wrap.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = item.url;
      img.loading = 'lazy';
      img.alt = item.idea || item.name;
      wrap.appendChild(img);
    }

    const badge = document.createElement('span');
    badge.className = 'kind-badge';
    badge.textContent = item.kind === 'video' ? '🎬 视频' : '🖼 图片';
    wrap.appendChild(badge);

    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'keep-star';
    star.dataset.kept = item.keep ? '1' : '0';
    star.textContent = item.keep ? '★' : '☆';
    star.title = item.keep ? '取消保留' : '标记保留';
    star.addEventListener('click', async e => {
      e.stopPropagation();
      await toggleKeep(item.name, !item.keep);
    });
    wrap.appendChild(star);

    const info = document.createElement('div');
    info.className = 'card-info';
    const idea = document.createElement('p');
    idea.className = 'card-idea';
    idea.textContent = item.idea || item.name;
    info.appendChild(idea);

    const tags = document.createElement('div');
    tags.className = 'card-tags';
    for (const txt of [item.params?.model, item.params?.aspectRatio, item.params?.resolution, item.source === 'manual' ? '手动' : '自主'].filter(Boolean)) {
      const t = document.createElement('span');
      t.className = 'mini-tag';
      t.textContent = txt;
      tags.appendChild(t);
    }
    info.appendChild(tags);

    const time = document.createElement('div');
    time.className = 'card-time';
    time.textContent = item.timeJst;
    info.appendChild(time);

    li.appendChild(wrap);
    li.appendChild(info);
    grid.appendChild(li);
  }
}

async function toggleKeep(name, keep) {
  try {
    await api.run('keep', {name, keep});
    if (currentItem && currentItem.name === name) {
      currentItem.keep = keep;
      const keepBtn = $('dKeepBtn');
      keepBtn.dataset.kept = keep ? '1' : '0';
      keepBtn.textContent = keep ? '★ 已保留' : '☆ 保留';
    }
    await refresh();
  } catch (err) {
    showToast(err?.message || String(err));
  }
}

async function refresh(forceGrid = true) {
  try {
    const s = await api.run('state');
    renderStatsAndModels(s);
    const key = `${s.stats.total}:${s.stats.image}:${s.stats.video}:${s.stats.kept}:${JSON.stringify(filter)}`;
    if (!forceGrid && key === lastGridKey) return;
    lastGridKey = key;
    renderGrid(await api.run('list', filter));
  } catch (err) {
    showToast(`加载失败：${err?.message || err}`);
  }
}

$('openControlBtn').addEventListener('click', () => void api.run('openControl'));
$('kindTabs').addEventListener('click', e => {
  const btn = e.target.closest('button[data-kind]');
  if (!btn) return;
  for (const b of $('kindTabs').querySelectorAll('button')) b.setAttribute('aria-selected', String(b === btn));
  filter.kind = btn.dataset.kind;
  filter.page = 1;
  void refresh();
});
$('keepFilter').addEventListener('change', e => { filter.keep = e.target.value; filter.page = 1; void refresh(); });
$('modelFilter').addEventListener('change', e => { filter.model = e.target.value; filter.page = 1; void refresh(); });
$('sourceFilter').addEventListener('change', e => { filter.source = e.target.value; filter.page = 1; void refresh(); });
$('searchInput').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    filter.q = e.target.value;
    filter.page = 1;
    void refresh();
  }, 260);
});

$('prevBtn').addEventListener('click', () => { if (filter.page > 1) { filter.page -= 1; void refresh(); } });
$('nextBtn').addEventListener('click', () => { filter.page += 1; void refresh(); });

$('dCloseBtn').addEventListener('click', () => $('detailDialog').close());
$('dKeepBtn').addEventListener('click', () => { if (currentItem) void toggleKeep(currentItem.name, !currentItem.keep); });
$('copyPromptBtn').addEventListener('click', () => { if (currentItem) void copyText(currentItem.prompt || '', ' Prompt'); });
$('copyJsonBtn').addEventListener('click', () => {
  if (!currentItem) return;
  const payload = {
    name: currentItem.name,
    kind: currentItem.kind,
    createdAt: currentItem.createdAt,
    timeJst: currentItem.timeJst,
    durationMs: currentItem.durationMs,
    source: currentItem.source,
    mood: currentItem.mood,
    idea: currentItem.idea,
    slots: currentItem.slots,
    prompt: currentItem.prompt,
    revised: currentItem.revised,
    decisions: currentItem.decisions,
    params: currentItem.params,
  };
  void copyText(JSON.stringify(payload, null, 2), '完整复现 JSON');
});

$('cleanBtn').addEventListener('click', async () => {
  try {
    pendingCleanNames = await api.run('unchecked');
    if (!pendingCleanNames.length) {
      showToast('没有可清理的未保留作品');
      return;
    }
    $('confirmText').textContent = `确认将 ${pendingCleanNames.length} 个未保留的 Flow 作品移入系统回收站吗？已保留的作品不会被删除。`;
    $('confirmDialog').showModal();
  } catch (err) {
    showToast(err?.message || String(err));
  }
});
$('confirmCancel').addEventListener('click', () => $('confirmDialog').close());
$('confirmDialog').addEventListener('close', async () => {
  if ($('confirmDialog').returnValue !== 'ok' || !pendingCleanNames.length) return;
  const names = pendingCleanNames;
  pendingCleanNames = [];
  try {
    const res = await api.run('clean', names);
    showToast(res.failed ? `已移走 ${res.removed} 个，失败 ${res.failed} 个` : `已清理 ${res.removed} 个未保留作品`);
    await refresh();
  } catch (err) {
    showToast(err?.message || String(err));
  }
});

api.onChanged(() => void refresh(false));
void refresh(true);
