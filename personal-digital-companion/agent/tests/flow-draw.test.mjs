import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {ensureSlotBaseline, expandAndGatePrompt, loadTemplates} from '../../desktop/flow-draw-prompt.mjs';
import {createFlowDraw, IMAGE_COOLDOWN_MS} from '../../desktop/flow-draw.mjs';

const TEMPLATES_FILE = resolve(import.meta.dirname, '../../desktop/flow-draw-templates.json');

function makeTempDir() {
  return mkdtempSync(join(tmpdir(), 'feiyue-flow-draw-test-'));
}

function goodImageSlots() {
  return {
    subject: 'a graceful anime girl holding a warm paper lantern in winter snow',
    scene: 'quiet traditional wooden courtyard with snow-covered eaves at dusk',
    composition: 'medium portrait shot, eye-level angle, crisp focus on face and lantern',
    lighting: 'warm golden lantern glow contrasting with cool blue twilight snow',
    style: 'high-detail painterly anime illustration with rich brushwork and soft bokeh',
  };
}

function goodVideoSlots() {
  return {
    opening: 'Starts on a medium shot of an anime girl standing beneath a blooming plum tree in light rain',
    action: 'She slowly lifts an oiled-paper umbrella and smiles gently toward the falling petals',
    camera: 'Smooth slow push-in camera movement with stable horizon',
    atmosphere: 'Gentle breeze drifting pink petals and soft raindrops catching warm twilight',
    consistency: 'Consistent painterly anime visual style and stable character features throughout one continuous shot',
  };
}

function passDecision() {
  return {
    answers: {
      complete: {noul: 0.92},
      coherent: {noul: 0.89},
      quality_score: {score: 2.7},
    },
  };
}

test('基础模板底线校验：缺失或占位词槽位自动补齐默认值，开启参考图附带锚点句', () => {
  const templates = loadTemplates(TEMPLATES_FILE);
  const res = ensureSlotBaseline('image', {
    subject: '待定',
    scene: 'sunlit coastal terrace overlooking turquoise sea',
    composition: '',
    lighting: 'golden hour sunlight with warm rim highlights',
    style: 'clean painterly anime illustration',
  }, templates, true);

  assert.deepEqual(res.fallbackKeys, ['subject', 'composition']);
  assert.match(res.prompt, /Strictly preserve the exact facial features/);
  assert.match(res.prompt, /sunlit coastal terrace/);
  assert.match(res.prompt, /no watermark/);
});

test('AI 扩展 + Decisions 门控：未通过时自动返修 1 次通过；仍不过或 Decisions 不可用时保守放弃', async () => {
  const templates = loadTemplates(TEMPLATES_FILE);

  // 1) 第一次分数偏低，自动返修 1 次后通过
  let aiCalls = 0;
  let decCalls = 0;
  const okAfterRevise = await expandAndGatePrompt({
    idea: '想画雪夜提灯',
    kind: 'image',
    mood: '惬意',
    useRef: false,
    templates,
    askAi: async () => { aiCalls += 1; return goodImageSlots(); },
    decide: async () => {
      decCalls += 1;
      if (decCalls === 1) {
        return {answers: {complete: {noul: 0.6}, coherent: {noul: 0.8}, quality_score: {score: 1.4}}};
      }
      return passDecision();
    },
  });
  assert.equal(okAfterRevise.ok, true);
  assert.equal(okAfterRevise.revised, true);
  assert.equal(aiCalls, 2);
  assert.equal(decCalls, 2);

  // 2) Decisions 返回 null（未配置/冷却）时必须保守放弃
  const unavailable = await expandAndGatePrompt({
    idea: '想画雨中赏梅',
    kind: 'video',
    mood: '平静',
    useRef: false,
    templates,
    askAi: async () => goodVideoSlots(),
    decide: async () => null,
  });
  assert.equal(unavailable.ok, false);
  assert.match(unavailable.reason, /保守放弃/);
});

test('配额控制：图片 60 分钟最多 1 次，视频东京自然日最多 1 次，跨 JST 00:00 重置', async () => {
  const dir = makeTempDir();
  try {
    // 2026-12-26 23:30:00 JST = 2026-12-26T14:30:00.000Z
    let clock = Date.parse('2026-12-26T14:30:00.000Z');
    const draw = createFlowDraw({
      dataDir: join(dir, 'data'),
      pictureRoot: join(dir, 'pics'),
      templatesFile: TEMPLATES_FILE,
      now: () => clock,
      askAi: async ({input, purpose}) => {
        if (purpose === 'Flow 抽卡起念') return {idea: '雪夜屋檐下的暖灯', kind: input.includes('"video"') ? 'video' : 'image'};
        return input.includes('"类型":"video"') ? goodVideoSlots() : goodImageSlots();
      },
      decide: async () => passDecision(),
      driver: {
        checkAuth: async () => ({ready: true, projectUrl: 'https://flow.google.com/project/demo-1'}),
        generate: async ({outPath, kind, onSubmitted}) => {
          onSubmitted();
          writeFileSync(outPath, Buffer.alloc(1024, 1));
          return {
            projectUrl: 'https://flow.google.com/project/demo-1',
            params: {model: kind === 'video' ? 'Veo 3.1 Fast' : 'Nano Banana 3', aspectRatio: '16:9', resolution: kind === 'video' ? '' : '2K', outputCount: 1, creditsCost: kind === 'video' ? 20 : 0},
          };
        },
      },
    });

    // 第 1 次图片成功
    const img1 = await draw.action('trigger', 'image');
    assert.equal(img1.ok, true);
    assert.equal(img1.item.params.model, 'Nano Banana 3');
    assert.equal(img1.item.decisions.complete, 0.92);

    // 30 分钟后第 2 次图片被拒
    clock += 30 * 60_000;
    await assert.rejects(() => draw.action('trigger', 'image'), /每小时最多 1 次/);

    // 满 60 分钟后图片放行
    clock += 30 * 60_000;
    const img2 = await draw.action('trigger', 'image');
    assert.equal(img2.ok, true);

    // 2026-12-27 00:30 JST 之前测试视频：先把时钟回拨到 2026-12-26 23:50 JST
    clock = Date.parse('2026-12-26T14:50:00.000Z');
    const vid1 = await draw.action('trigger', 'video');
    assert.equal(vid1.ok, true);
    assert.equal(vid1.item.kind, 'video');

    // 同一东京自然日 23:55 JST 第 2 次视频被拒
    clock += 5 * 60_000;
    await assert.rejects(() => draw.action('trigger', 'video'), /每日（东京时间）最多 1 次/);

    // 跨过 JST 00:00（来到 2026-12-27 00:05 JST）视频配额重置
    clock += 10 * 60_000;
    const vid2 = await draw.action('trigger', 'video');
    assert.equal(vid2.ok, true);

    draw.close();
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('授权掉线不扣配额、触发便捷提醒并在登录后自动恢复原开关', async () => {
  const dir = makeTempDir();
  try {
    let clock = Date.parse('2026-12-26T10:00:00.000Z');
    const authChanges = [];
    const authAlerts = [];
    let authReady = true;

    const draw = createFlowDraw({
      dataDir: join(dir, 'data'),
      pictureRoot: join(dir, 'pics'),
      templatesFile: TEMPLATES_FILE,
      now: () => clock,
      onAuthChange: v => authChanges.push(v),
      onAuthAlert: msg => authAlerts.push(msg),
      askAi: async ({purpose}) => purpose === 'Flow 抽卡起念' ? {idea: '窗边猫影', kind: 'image'} : goodImageSlots(),
      decide: async () => passDecision(),
      driver: {
        checkAuth: async () => authReady ? {ready: true} : {ready: false, reason: '会话已过期'},
        generate: async () => { throw Object.assign(Error('登录失效'), {code: 'AUTH_REQUIRED'}); },
      },
    });

    // 开启自动开关后模拟掉线
    draw.markAuthReady({projectUrl: 'https://flow.google.com/project/p1'});
    draw.action('power', true);
    authReady = false;

    const res = await draw.action('trigger', 'image');
    assert.equal(res.authRequired, true);
    const snap1 = draw.snapshot();
    assert.equal(snap1.authState, 'required');
    assert.equal(snap1.authAlert, true);
    assert.equal(snap1.on, false);
    assert.equal(snap1.imageWaitMs, 0, '掉线不应扣除图片配额');
    assert.equal(authAlerts.length, 1);

    // 模拟用户完成登录进入工作区 -> 自动恢复原开关与清除提醒
    draw.markAuthReady({projectUrl: 'https://flow.google.com/project/p1'});
    const snap2 = draw.snapshot();
    assert.equal(snap2.authState, 'ready');
    assert.equal(snap2.authAlert, false);
    assert.equal(snap2.on, true, '登录恢复后应自动恢复先前开启的开关');
    assert.equal(snap2.paused, '');
    assert.deepEqual(authChanges, [true, false]);

    draw.close();
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('独立作品展示页筛选、关键词搜索、保留与一键清理仅移走未保留文件', async () => {
  const dir = makeTempDir();
  try {
    let clock = Date.parse('2026-12-26T06:00:00.000Z');
    const trashed = [];
    let seq = 0;

    const draw = createFlowDraw({
      dataDir: join(dir, 'data'),
      pictureRoot: join(dir, 'pics'),
      templatesFile: TEMPLATES_FILE,
      now: () => clock,
      trash: async file => { trashed.push(file); rmSync(file, {force: true}); },
      askAi: async ({purpose}) => {
        if (purpose === 'Flow 抽卡起念') {
          seq += 1;
          return {idea: seq === 1 ? '樱花雨下的月色' : '冬日暖茶与书桌', kind: 'image'};
        }
        return goodImageSlots();
      },
      decide: async () => passDecision(),
      driver: {
        checkAuth: async () => ({ready: true}),
        generate: async ({outPath, onSubmitted}) => {
          onSubmitted();
          writeFileSync(outPath, Buffer.alloc(1024, 2));
          return {params: {model: seq === 1 ? 'Nano Banana 3' : 'Nano Banana 3 Pro', aspectRatio: '16:9', resolution: '2K', outputCount: 1, creditsCost: 0}};
        },
      },
    });

    const r1 = await draw.action('trigger', 'image');
    clock += IMAGE_COOLDOWN_MS + 1000;
    const r2 = await draw.action('trigger', 'image');

    // 保留第 1 张
    draw.action('keep', {name: r1.item.name, keep: true});

    // 搜索与筛选
    const searchRes = draw.action('list', {q: '樱花雨'});
    assert.equal(searchRes.total, 1);
    assert.equal(searchRes.items[0].name, r1.item.name);

    const modelRes = draw.action('list', {model: 'Nano Banana 3 Pro'});
    assert.equal(modelRes.total, 1);
    assert.equal(modelRes.items[0].name, r2.item.name);

    // 清理未保留
    const unchecked = draw.action('unchecked');
    assert.deepEqual(unchecked, [r2.item.name]);
    const cleanRes = await draw.action('clean', unchecked);
    assert.deepEqual(cleanRes, {removed: 1, failed: 0});
    assert.equal(trashed.length, 1);
    assert.equal(existsSync(join(dir, 'pics', '图片', r1.item.name)), true);
    assert.equal(existsSync(join(dir, 'pics', '图片', r2.item.name)), false);

    // 非法文件名拒绝
    await assert.rejects(() => draw.action('clean', ['../evil.png']), /文件名无效/);

    draw.close();
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('点数不足仅暂停视频不影响图片，非登录失败连续 2 次自动暂停', async () => {
  const dir = makeTempDir();
  try {
    let clock = Date.parse('2026-12-26T08:00:00.000Z');
    let mode = 'credits';

    const draw = createFlowDraw({
      dataDir: join(dir, 'data'),
      pictureRoot: join(dir, 'pics'),
      templatesFile: TEMPLATES_FILE,
      now: () => clock,
      askAi: async ({input, purpose}) => {
        if (purpose === 'Flow 抽卡起念') return {idea: '暮色云海与飞鸟', kind: input.includes('"video"') ? 'video' : 'image'};
        return input.includes('"类型":"video"') ? goodVideoSlots() : goodImageSlots();
      },
      decide: async () => passDecision(),
      driver: {
        checkAuth: async () => ({ready: true}),
        generate: async ({outPath, kind, onSubmitted}) => {
          if (mode === 'credits' && kind === 'video') {
            throw Object.assign(Error('余额为 0'), {code: 'INSUFFICIENT_CREDITS'});
          }
          if (mode === 'dom_fail') {
            throw Object.assign(Error('找不到按钮'), {code: 'FLOW_DOM_ERROR'});
          }
          onSubmitted();
          writeFileSync(outPath, Buffer.alloc(1024, 3));
          return {params: {model: 'Nano Banana 3', aspectRatio: '16:9', resolution: '2K', outputCount: 1, creditsCost: 0}};
        },
      },
    });

    // 1) 视频点数不足：仅暂停视频，不影响 0 点数图片
    const vRes = await draw.action('trigger', 'video');
    assert.equal(vRes.creditsLow, true);
    assert.equal(draw.snapshot().videoPaused, true);
    assert.equal(draw.snapshot().paused, '');

    const iRes = await draw.action('trigger', 'image');
    assert.equal(iRes.ok, true);

    // 2) 非登录类失败连续 2 次自动暂停
    clock += IMAGE_COOLDOWN_MS + 1000;
    mode = 'dom_fail';
    const f1 = await draw.action('trigger', 'image');
    assert.equal(f1.ok, false);
    assert.equal(draw.snapshot().paused, '', '失败 1 次不应暂停');

    const f2 = await draw.action('trigger', 'image');
    assert.equal(f2.ok, false);
    assert.match(draw.snapshot().paused, /连续失败 2 次/);

    // 连续失败暂停不应被授权恢复误解除
    draw.markAuthReady({projectUrl: 'https://flow.google.com/project/p2'});
    assert.equal(draw.snapshot().on, false);
    assert.match(draw.snapshot().paused, /连续失败 2 次/);

    draw.close();
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('复审回归：门控拒批自动退避 60 分钟、unknown 态可触发探活、checkAuth 期间防重入', async () => {
  const dir = makeTempDir();
  try {
    let clock = Date.parse('2026-12-26T09:00:00.000Z');
    let aiCount = 0;
    let releaseAuth = null;

    const draw = createFlowDraw({
      dataDir: join(dir, 'data'),
      pictureRoot: join(dir, 'pics'),
      templatesFile: TEMPLATES_FILE,
      now: () => clock,
      askAi: async ({purpose}) => {
        aiCount += 1;
        return purpose === 'Flow 抽卡起念' ? {idea: '夜雨青苔', kind: 'image'} : goodImageSlots();
      },
      decide: async () => null, // 模拟 Decisions 不可用 -> 门控拒批
      driver: {
        checkAuth: () => new Promise(resolve => {
          if (releaseAuth === 'immediate') return resolve({ready: true});
          releaseAuth = resolve;
        }),
        generate: async () => { throw Error('不应进入生成'); },
      },
    });

    // 1) 初始 authState === 'unknown'，开启开关后 tick 能进入执行并在 checkAuth 期间锁住 busy
    assert.equal(draw.snapshot().authState, 'unknown');
    draw.action('power', true);
    draw.tick();
    assert.equal(draw.busy, 'checking');

    // 2) checkAuth 挂起期间第二次手动触发被串行锁拒绝
    await assert.rejects(() => draw.action('trigger', 'image'), /正在执行中/);

    // 放行 checkAuth -> 进入起念/扩展/门控 -> Decisions 返回 null 拒批并记录 lastAttemptAt
    releaseAuth({ready: true});
    // 等待异步 tick 执行结束
    for (let i = 0; i < 40 && draw.busy; i++) await new Promise(r => setTimeout(r, 10));
    assert.equal(draw.busy, null);
    assert.equal(draw.snapshot().lastRun.status, 'rejected');
    const callsAfterFirst = aiCount;
    assert.ok(callsAfterFirst >= 2);

    // 3) 30 分钟内再次 tick 必须退避，不再调用 AI
    releaseAuth = 'immediate';
    clock += 30 * 60_000;
    draw.tick();
    await new Promise(r => setTimeout(r, 30));
    assert.equal(aiCount, callsAfterFirst, '60 分钟退避期内 tick 不应重复调用 AI');

    // 4) 满 60 分钟后 tick 恢复自动尝试
    clock += 30 * 60_000;
    draw.tick();
    for (let i = 0; i < 40 && draw.busy; i++) await new Promise(r => setTimeout(r, 10));
    assert.ok(aiCount > callsAfterFirst, '退避期满后应恢复自动尝试');

    draw.close();
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
