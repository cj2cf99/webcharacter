import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  isDecisionsConfigured,
  requestGeminiDecisions,
  resetDecisionsCooldown,
  tryGeminiDecisions
} from '../../desktop/ai-gateway.mjs';
import {choosePublicImage} from '../../desktop/public-search.mjs';
import {reviewDiaryThread} from '../../desktop/personality-diary.mjs';
import {conversationRoute, refineFallbackRoute} from '../../desktop/conversation-routing.mjs';
import {selectAgyDeepThink} from '../../desktop/agy-cli-client.mjs';
import {createKnowledgeStore} from '../../desktop/knowledge-store.mjs';
import {createKnowledgeResearch} from '../../desktop/knowledge-research.mjs';
import {createSceneCuriosity} from '../../desktop/scene-curiosity.mjs';

const KEY_ENV = 'decisions-api-free';
const signal = new AbortController().signal;

function withDecisionsFetch(t, handler) {
  const prevKey = process.env[KEY_ENV];
  const prevFetch = globalThis.fetch;
  process.env[KEY_ENV] = 'test-free-key-only';
  resetDecisionsCooldown();
  globalThis.fetch = handler;
  t.after(() => {
    resetDecisionsCooldown();
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env[KEY_ENV];
    else process.env[KEY_ENV] = prevKey;
  });
}

function jsonResp(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'content-type': 'application/json'}
  });
}

test('网关：无密钥时返回 null，429 触发冷却，连续 2 次网络故障触发冷却', async t => {
  const prevKey = process.env[KEY_ENV];
  delete process.env[KEY_ENV];
  resetDecisionsCooldown();
  t.after(() => {
    resetDecisionsCooldown();
    if (prevKey === undefined) delete process.env[KEY_ENV];
    else process.env[KEY_ENV] = prevKey;
  });

  assert.equal(isDecisionsConfigured(), false);
  assert.equal(await tryGeminiDecisions({input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}}), null);

  // 429 触发冷却
  await assert.rejects(
    () => requestGeminiDecisions(
      {input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}},
      {key: 'k', fetcher: async () => jsonResp({error: {message: 'rate'}}, 429)}
    ),
    {code: 'DECISIONS_HTTP_429'}
  );
  await assert.rejects(
    () => requestGeminiDecisions(
      {input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}},
      {key: 'k', fetcher: async () => jsonResp({answers: {q: {noul: 0.9}}})}
    ),
    {code: 'DECISIONS_COOLDOWN'}
  );

  // 连续 2 次网络不可达触发冷却
  resetDecisionsCooldown();
  const netFail = async () => { throw new TypeError('network down'); };
  await assert.rejects(
    () => requestGeminiDecisions({input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}}, {key: 'k', fetcher: netFail}),
    {code: 'DECISIONS_UNAVAILABLE'}
  );
  await assert.rejects(
    () => requestGeminiDecisions({input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}}, {key: 'k', fetcher: netFail}),
    {code: 'DECISIONS_UNAVAILABLE'}
  );
  await assert.rejects(
    () => requestGeminiDecisions({input: 'x', questions: {q: {type: 'noul', instructions: 'y'}}}, {key: 'k', fetcher: async () => jsonResp({answers: {q: {noul: 0.9}}})}),
    {code: 'DECISIONS_COOLDOWN'}
  );
});

test('阶段 A：公开图片挑选 choice 置信度命中与回退', async t => {
  let called = 0;
  withDecisionsFetch(t, async () => {
    called++;
    return jsonResp({answers: {pick: {choice: '2', confidence: called === 1 ? 0.8 : 0.4}}});
  });
  let fallbackCalls = 0;
  const model = {memory: async () => { fallbackCalls++; return {index: 1}; }};

  assert.equal(await choosePublicImage('猫', ['狗', '猫'], model, signal), 1);
  assert.equal(fallbackCalls, 0);
  assert.equal(await choosePublicImage('猫', ['狗', '猫'], model, signal), 0);
  assert.equal(fallbackCalls, 1);
});

test('阶段 A：手记悬念 reviewDiaryThread 按 benefit=无 短路、score 期望分映射 1..5', async t => {
  let mode = 'none';
  withDecisionsFetch(t, async () => {
    if (mode === 'none') {
      return jsonResp({answers: {benefit: {choice: '无', confidence: 0.9}, score: {score: 0.2, confidence: 0.4}}});
    }
    return jsonResp({answers: {benefit: {choice: '照顾', confidence: 0.8}, score: {score: 2.3, confidence: 0.42}}});
  });

  let writeCalls = 0;
  const write = async (_input, stage) => {
    writeCalls++;
    assert.equal(stage, 'answerThread');
    return {answer: '', quote: ''};
  };

  assert.equal(await reviewDiaryThread({fact: '买了水。', question: '水瓶什么颜色？'}, write), 0);
  assert.equal(writeCalls, 0);

  mode = 'care';
  assert.equal(await reviewDiaryThread({fact: '今天胃疼还没去医院。', question: '什么时候去看医生？'}, write), 3);
  assert.equal(writeCalls, 1);
});

test('阶段 B：对话路由正则优先 + Decisions 高置信度兜底保底', async t => {
  let calls = 0;
  withDecisionsFetch(t, async () => {
    calls++;
    return jsonResp({answers: {intent: {choice: 'registration', confidence: 0.86}}});
  });

  // 正则已抓到明确指令时不走 refineFallbackRoute
  const explicit = conversationRoute('帮我记录一下今天喝了咖啡', 'auto', false);
  assert.equal(explicit.kind, 'registration');
  assert.deepEqual(await refineFallbackRoute('帮我记录一下今天喝了咖啡', explicit, {mode: 'auto', withScreen: false}), explicit);
  assert.equal(calls, 0);

  // 否定登记句不走 Decisions
  const optOut = conversationRoute('先别提醒我喝水', 'auto', false);
  assert.equal(optOut.kind, 'question');
  assert.deepEqual(await refineFallbackRoute('先别提醒我喝水', optOut, {mode: 'auto', withScreen: false}), optOut);
  assert.equal(calls, 0);

  // 口语漏网句兜底触发 registration
  const fallback = conversationRoute('我刚吃了一碗拉面，帮我留意着', 'auto', false);
  assert.equal(fallback.kind, 'question');
  const refined = await refineFallbackRoute('我刚吃了一碗拉面，帮我留意着', fallback, {mode: 'auto', withScreen: false});
  assert.deepEqual(refined, {kind: 'registration'});
  assert.equal(calls, 1);
});

test('阶段 B：AGY 中档中高思考动态选型（高思考优先、排除 ultra/orchestrator/lite）', () => {
  const catalog = [
    'gemini-4-hydrogen-medium\tGemini 4 Hydrogen (Medium)',
    'gemini-4-ultra-high\tGemini 4 Ultra (High)',
    'gemini-4-orchestrator-high\tGemini 4 Orchestrator (High)',
    'gemini-4-pro-medium\tGemini 4 Pro (Medium)',
    'gemini-4-pro-high\tGemini 4 Pro (High)',
    'claude-sonnet-4-medium\tClaude Sonnet 4 (Medium)'
  ].join('\n');

  assert.equal(selectAgyDeepThink(catalog), 'gemini-4-pro-high');
  assert.equal(selectAgyDeepThink(catalog, 'gemini-4-pro-high'), 'gemini-4-pro-medium');
  assert.equal(selectAgyDeepThink('gemini-4-hydrogen-medium\tGemini 4 Hydrogen (Medium)'), undefined);
});

test('阶段 B：知识库落库前判定不合理触发 AGY 深度思考矫正，矫正通过后落库', async t => {
  const root = await mkdtemp(join(tmpdir(), 'feiyue-kb-judge-'));
  const store = createKnowledgeStore(root);
  t.after(async () => {
    store.close();
    await rm(root, {recursive: true, force: true});
  });

  let judgeStep = 0;
  withDecisionsFetch(t, async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.questions.s0) {
      return jsonResp({answers: {s0: {score: 1.9, confidence: 0.5}, s1: {score: 0.2, confidence: 0.8}}});
    }
    judgeStep++;
    if (judgeStep === 1) {
      return jsonResp({answers: {
        explains_score: {score: 0.9, confidence: 0.5},
        fits_score: {score: 1.1, confidence: 0.5},
        same_concept: {noul: 0.95},
        contradicts: {noul: 0.05}
      }});
    }
    return jsonResp({answers: {
      explains_score: {score: 2.6, confidence: 0.5},
      fits_score: {score: 2.5, confidence: 0.5},
      same_concept: {noul: 0.95},
      contradicts: {noul: 0.05}
    }});
  });

  let deepCalls = 0;
  const corrected = {
    title: '多肉植物',
    aliases: ['肉肉'],
    definition: '在叶、茎或根部储水的植物，常见于窗台盆栽。',
    action: '指窗台上那盆耐旱的储水植物。',
    curiosity: '这下能听懂你说的肉肉了。',
    sameConcept: true,
    explains: true,
    fits: true,
    contradicts: false,
    reference: 1,
    question: '',
    focus: ''
  };
  const research = createKnowledgeResearch({
    store,
    inspect: async () => ({state: 'continue'}),
    search: async () => ({sources: [
      {title: '多肉植物百科', snippet: '多肉植物在叶、茎或根中储水，常被称为肉肉。', url: 'https://example.org/succulent'},
      {title: '无关广告', snippet: '限时促销优惠券', url: 'https://example.org/ad'}
    ]}),
    model: {memory: async () => ({...corrected, definition: '跑偏的错误定义'})},
    deepThink: async () => {
      deepCalls++;
      return {success: true, structuredOutput: corrected};
    }
  });

  const result = await research.run({term: '肉肉', context: '窗台多肉', manual: true, signal});
  assert.equal(result.state, 'saved');
  assert.equal(deepCalls, 1);
  assert.equal(store.card(result.id).body.definition, corrected.definition);
});

test('F-02：深度思考矫正后复检若返回 null 或仍冲突，保守落待确认不放行', async t => {
  const root = await mkdtemp(join(tmpdir(), 'feiyue-kb-recheck-'));
  const store = createKnowledgeStore(root);
  t.after(async () => {
    store.close();
    await rm(root, {recursive: true, force: true});
  });

  let judgeStep = 0;
  withDecisionsFetch(t, async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.questions.s0) {
      return jsonResp({answers: {s0: {score: 2.0, confidence: 0.5}}});
    }
    judgeStep++;
    if (judgeStep === 1) {
      return jsonResp({answers: {
        explains_score: {score: 0.8, confidence: 0.5},
        fits_score: {score: 1.0, confidence: 0.5},
        same_concept: {noul: 0.9},
        contradicts: {noul: 0.1}
      }});
    }
    return jsonResp({error: {message: 'temporary error'}}, 500);
  });

  const draft = {
    title: '多肉植物',
    aliases: ['肉肉'],
    definition: '在叶、茎或根部储水的植物。',
    action: '指窗台上那盆耐旱的储水植物。',
    curiosity: '记下了。',
    sameConcept: true,
    explains: true,
    fits: true,
    contradicts: false,
    reference: 1,
    question: '',
    focus: ''
  };
  const research = createKnowledgeResearch({
    store,
    inspect: async () => ({state: 'continue'}),
    search: async () => ({sources: [
      {title: '多肉植物百科', snippet: '多肉植物在叶、茎或根中储水，常被称为肉肉。', url: 'https://example.org/succulent'}
    ]}),
    model: {memory: async () => draft},
    deepThink: async () => ({success: true, structuredOutput: draft})
  });

  const result = await research.run({term: '肉肉', context: '窗台多肉', manual: true, signal});
  assert.equal(result.state, 'pending');
});

test('阶段 B：「此刻所想」先文字后窥屏判忙闲，忙时暂缓不落盘截图、不忙再发', async t => {
  const profile = await mkdtemp(join(tmpdir(), 'feiyue-curiosity-busy-'));
  t.after(() => rm(profile, {recursive: true, force: true}));

  let busy = true;
  let captures = 0;
  const views = [];
  const prompts = [];
  const image = {isEmpty: () => false, toJPEG: () => Buffer.from([255, 216, 255, 217]), getSize: () => ({width: 100, height: 100}), crop: () => image};
  const svc = createSceneCuriosity({
    profile,
    memory: {folder: () => profile},
    diary: {recordScene: async () => {}},
    model: {
      memory: async (_data, prompt) => {
        prompts.push(prompt);
        return prompts.length === 1
          ? {choice: 'reflect', idea: '想问一个哲学问题'}
          : {action: 'share', record: 'diary', text: '如果记忆能备份，那还是同一个我吗？', focus: '', drawing: ''};
      }
    },
    vision: async (_q, _img, _sig, opts) => {
      assert.ok(opts?.schema?.properties?.busy);
      return {data: {busy, reason: busy ? '全屏会议中' : '闲置浏览'}};
    },
    electron: {
      screen: {getCursorScreenPoint: () => ({x: 1, y: 1}), getDisplayNearestPoint: () => ({id: 1, size: {width: 100, height: 100}})},
      desktopCapturer: {getSources: async () => { captures++; return [{display_id: '1', thumbnail: image}]; }},
      nativeImage: {createFromPath: () => image}
    },
    show: async s => { views.push(s); return true; },
    eligible: () => true,
    wake: () => {},
    context: () => '平静'
  });
  t.after(() => svc.close());

  const first = await svc.run(signal);
  assert.match(first.detail, /正忙/);
  assert.equal(captures, 1);
  assert.equal(views.length, 0);

  busy = false;
  const second = await svc.run(signal);
  assert.match(second.detail, /已展示/);
  assert.equal(captures, 2);
  assert.equal(views.length, 1);
  assert.deepEqual(views[0].frames, []);
});
