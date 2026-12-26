// 绯月 Flow 自主抽卡 · 起念、基础模板底线、AI 扩展与 Gemini Decisions 完备性门控。
import {readFileSync} from 'node:fs';
import {tryGeminiDecisions} from './ai-gateway.mjs';

const PLACEHOLDER_RE = /^(?:待定|待补充|无|暂无|略|空|none|null|n\/a|tbd|todo|\.{2,}|-+|_+|…+)$/iu;

export const DECISION_THRESHOLDS = {
  complete: 0.80,
  coherent: 0.75,
  qualityScore: 2.0,
};

export function loadTemplates(filePath) {
  const raw = JSON.parse(readFileSync(filePath, 'utf8'));
  for (const kind of ['image', 'video']) {
    if (!raw?.[kind] || !Array.isArray(raw[kind].slots) || raw[kind].slots.length < 5) {
      throw Error(`Flow 基础模板缺少有效 ${kind} 配置`);
    }
  }
  return raw;
}

function cleanText(value, maxLen = 400) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function isUsableSlotText(text) {
  if (!text || text.length < 4) return false;
  if (PLACEHOLDER_RE.test(text)) return false;
  return true;
}

/**
 * 本地底线校验与兜底补齐：确保必填 5 槽位全部有有效内容，并按模板拼装最终 Prompt。
 */
export function ensureSlotBaseline(kind, rawSlots, templates, useRef = false) {
  const tpl = templates?.[kind];
  if (!tpl) throw Error(`未知生成类型：${kind}`);
  const filled = {};
  const fallbackKeys = [];
  for (const def of tpl.slots) {
    const val = cleanText(rawSlots?.[def.key], 360);
    if (isUsableSlotText(val)) {
      filled[def.key] = val;
    } else {
      filled[def.key] = def.fallback;
      fallbackKeys.push(def.key);
    }
  }
  const parts = [];
  if (useRef && tpl.refAnchor) parts.push(tpl.refAnchor);
  for (const def of tpl.slots) {
    parts.push(filled[def.key]);
  }
  if (tpl.baselineSuffix) parts.push(tpl.baselineSuffix);
  return {
    slots: filled,
    fallbackKeys,
    prompt: parts.join(' '),
  };
}

export function jstTimeBucket(nowMs = Date.now()) {
  const hour = new Date(nowMs + 9 * 3600_000).getUTCHours();
  if (hour < 6) return '深夜';
  if (hour < 11) return '清晨/上午';
  if (hour < 14) return '中午';
  if (hour < 18) return '下午';
  if (hour < 22) return '傍晚/夜晚';
  return '夜深';
}

/**
 * 第一步：绯月结合自身状态（情绪、近期日记/此刻所想/记忆、时段）自主起念。
 */
export async function conceiveIdea({context = {}, allowedKinds = ['image'], recentIdeas = [], askAi, now = Date.now, signal}) {
  if (!Array.isArray(allowedKinds) || !allowedKinds.length) {
    throw Error('当前没有可用的抽卡配额类型');
  }
  const schema = {
    type: 'object',
    additionalProperties: false,
    required: ['idea', 'kind'],
    properties: {
      idea: {type: 'string', minLength: 4, maxLength: 160},
      kind: {enum: allowedKinds},
    },
  };
  const mood = cleanText(context.mood || '平静', 40);
  const input = {
    当前东京时段: jstTimeBucket(now()),
    当前情绪: mood,
    近期日记摘录: (context.diary || []).slice(0, 4),
    近期念叨或此刻所想: (context.thoughts || []).slice(0, 4),
    最近抽过的主题_请避免重复: recentIdeas.slice(0, 10),
    本次允许的类型: allowedKinds,
  };
  const instruction = [
    '你是绯月，现在空闲下来，想借 Google Flow 抽一张图或一段短视频。',
    '结合你的当前情绪、时段、近期日记或念头，提出一个有画面感、不与最近主题重复的具体创意。',
    'idea 用绯月第一人称口吻写一句简短自然的想法（15~60字）。',
    allowedKinds.length > 1
      ? '本次允许 image 或 video：仅当你的想法特别适合连续动态镜头时选 video，否则优先选 image。'
      : `本次只能选择 ${allowedKinds[0]}。`,
    '只输出符合 schema 的 JSON。',
  ].join('\n');

  const res = await askAi({input: JSON.stringify(input), instruction, schema, signal, purpose: 'Flow 抽卡起念'});
  const idea = cleanText(res?.idea, 160);
  const kind = allowedKinds.includes(res?.kind) ? res.kind : allowedKinds[0];
  if (!isUsableSlotText(idea)) {
    throw Error('绯月本次起念为空，已跳过');
  }
  return {idea, kind, mood};
}

function buildExpandSchema(tpl) {
  const properties = {};
  const required = [];
  for (const def of tpl.slots) {
    properties[def.key] = {type: 'string', minLength: 6, maxLength: 360};
    required.push(def.key);
  }
  return {type: 'object', additionalProperties: false, required, properties};
}

async function expandSlotsOnce({idea, kind, mood, useRef, tpl, feedback, askAi, signal}) {
  const schema = buildExpandSchema(tpl);
  const slotGuide = tpl.slots.map(s => `- ${s.key}（${s.label}）：填写清晰具体的英文视觉描述`).join('\n');
  const instruction = [
    `请把绯月的简短想法扩展为面向 Google Flow（${kind === 'video' ? 'Veo / Omni 单镜头短视频' : 'Nano Banana 3 图片'}）的高质量结构化英文提示词槽位。`,
    '严格填写以下 5 个槽位，全部使用自然、具体的英文画面描述，不得出现占位词或空洞套话：',
    slotGuide,
    useRef ? '注意：本次会附带绯月角色参考图，请保持角色特征自然融入，不要编造与参考图冲突的外貌。' : '本次无参考图，自由发挥完整视觉细节。',
    feedback ? `上一次扩展未通过完备性审核，请重点针对以下不足返修补充：${feedback}` : '',
    '只输出符合 schema 的 JSON 对象。',
  ].filter(Boolean).join('\n');

  const input = JSON.stringify({
    类型: kind,
    绯月当前情绪: mood,
    绯月的想法: idea,
    是否附带参考图: Boolean(useRef),
  });
  const raw = await askAi({input, instruction, schema, signal, purpose: feedback ? 'Flow 提示词返修扩展' : 'Flow 提示词模板扩展'});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  // 至少有 3 个有效槽位才视为解析成功，避免全空对象被兜底句冒充通过
  const validCount = tpl.slots.filter(def => isUsableSlotText(cleanText(raw[def.key], 360))).length;
  if (validCount < 3) return null;
  return raw;
}

/**
 * 第二步 + 第三步：按基础模板扩展 Prompt → 本地底线兜底补齐 → Gemini Decisions 完备性门控（最多返修 1 次）。
 */
export async function expandAndGatePrompt({
  idea,
  kind,
  mood = '',
  useRef = false,
  templates,
  askAi,
  decide = tryGeminiDecisions,
  signal,
}) {
  const tpl = templates?.[kind];
  if (!tpl) throw Error(`未知生成类型：${kind}`);

  let feedback = '';
  let revised = false;

  for (let attempt = 0; attempt < 2; attempt++) {
    signal?.throwIfAborted?.();
    if (attempt === 1) revised = true;

    let rawSlots = null;
    try {
      rawSlots = await expandSlotsOnce({idea, kind, mood, useRef, tpl, feedback, askAi, signal});
    } catch (error) {
      if (signal?.aborted) throw error;
      rawSlots = null;
    }

    if (!rawSlots) {
      feedback = '上一次输出无法解析为有效结构化槽位，请严格按 5 个字段返回具体英文视觉描述。';
      if (attempt === 0) continue;
      return {ok: false, revised, reason: 'AI 扩展提示词格式无效，已放弃本次生成'};
    }

    const built = ensureSlotBaseline(kind, rawSlots, templates, useRef);

    const gate = await decide({
      input: JSON.stringify({
        生成类型: kind === 'video' ? '短视频' : '图片',
        原始想法: idea,
        附带参考图: Boolean(useRef),
        结构化槽位: built.slots,
        最终提示词: built.prompt,
      }),
      questions: {
        complete: {
          type: 'noul',
          instructions: kind === 'video'
            ? '该短视频提示词是否包含清晰主体、场景、连贯主动作、镜头运动与画面风格，属于基本完备可直接生成的提示词？'
            : '该图片提示词是否包含清晰主体、场景、构图、光影与画风细节，属于基本完备可直接生成的提示词？',
        },
        coherent: {
          type: 'noul',
          instructions: '该提示词是否语义连贯、无明显自相矛盾、无空洞占位词或乱码？',
        },
        quality_score: {
          type: 'score',
          instructions: '评估该提示词用于 AI 生成画面/视频的细节丰富度与可执行性。',
          criteria: [
            '空洞残缺或含占位符，不可用于生成',
            '要素勉强具备但画面细节匮乏',
            '要素完备、结构清晰，可直接用于生成',
            '细节精准生动、光影构图明确，生成质量预期高',
          ],
        },
      },
    }, {signal, purpose: 'Flow 抽卡提示词门控'});

    if (!gate?.answers) {
      return {
        ok: false,
        revised,
        prompt: built.prompt,
        slots: built.slots,
        reason: 'Decisions 门控暂不可用或冷却中，按规则保守放弃本次生成',
      };
    }

    const complete = gate.answers.complete?.noul;
    const coherent = gate.answers.coherent?.noul;
    const qualityScore = gate.answers.quality_score?.score;
    const decisions = {
      complete: typeof complete === 'number' ? Number(complete.toFixed(3)) : null,
      coherent: typeof coherent === 'number' ? Number(coherent.toFixed(3)) : null,
      qualityScore: typeof qualityScore === 'number' ? Number(qualityScore.toFixed(3)) : null,
    };

    const issues = [];
    if (typeof complete !== 'number' || complete < DECISION_THRESHOLDS.complete) {
      issues.push(`完备性不足（complete=${decisions.complete ?? '无'} < ${DECISION_THRESHOLDS.complete}）`);
    }
    if (typeof coherent !== 'number' || coherent < DECISION_THRESHOLDS.coherent) {
      issues.push(`连贯性不足（coherent=${decisions.coherent ?? '无'} < ${DECISION_THRESHOLDS.coherent}）`);
    }
    if (typeof qualityScore !== 'number' || qualityScore < DECISION_THRESHOLDS.qualityScore) {
      issues.push(`细节可执行性评分偏低（score=${decisions.qualityScore ?? '无'} < ${DECISION_THRESHOLDS.qualityScore}）`);
    }

    if (!issues.length) {
      return {
        ok: true,
        prompt: built.prompt,
        slots: built.slots,
        fallbackKeys: built.fallbackKeys,
        revised,
        decisions,
      };
    }

    feedback = issues.join('；');
    if (attempt === 1) {
      return {
        ok: false,
        revised,
        prompt: built.prompt,
        slots: built.slots,
        decisions,
        reason: `Decisions 门控未通过（已返修 1 次）：${feedback}`,
      };
    }
  }

  return {ok: false, revised, reason: '提示词门控未通过'};
}
