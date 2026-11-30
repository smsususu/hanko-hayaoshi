import type {
  ActiveDocument,
  DocumentKind,
  EndReason,
  PromotionRank,
  StampOutcome,
  TimingJudge,
} from './types';

export const GAME_DURATION_SEC = 90;
export const MAX_DEMERITS = 3;
export const BASE_PERFECT_SCORE = 100;
export const URGENT_BONUS_MULTIPLIER = 2;
export const URGENT_COMBO_GAIN = 3;
export const LOW_INK_THRESHOLD = 25;
export const INK_COST_PER_STAMP = 14;
export const INK_MAX = 100;

export const PROMOTION_RANKS: readonly PromotionRank[] = [
  {
    id: 'hira',
    title: '平社員',
    minScore: 0,
    comment: 'まずはコピー用紙の補充とハンコの角度調整から再履修いたします。',
    demotionComment: '入社初日並みのスピードで倉庫管理課へ異動となりました。',
  },
  {
    id: 'shunin',
    title: '主任',
    minScore: 1500,
    comment: '現場の信頼を少しずつ獲得。まだ課長の手に翻弄されがちです。',
    demotionComment: '主任手当が支給される前に左遷辞令が先着いたしました。',
  },
  {
    id: 'kakaricho',
    title: '係長',
    minScore: 3500,
    comment: '堅実な決裁さばき。社内稟議の要として静かに存在感を示しています。',
    demotionComment: '係長としての実績も、始末書3枚の重みには抗えませんでした。',
  },
  {
    id: 'kacho',
    title: '課長',
    minScore: 6500,
    comment: '見事な中間管理職の手腕。そろそろ他人の書類に手を伸ばせる貫禄です。',
    demotionComment: '課長職からの華麗なる転落。デスクの観葉植物だけが見送りました。',
  },
  {
    id: 'bucho',
    title: '部長',
    minScore: 11000,
    comment: '圧倒的な決裁力。あなたが廊下を歩くだけで周囲の時間が止まります。',
    demotionComment: '部長級の腕前を持ちながら、裏面押印の誘惑に屈しました。',
  },
  {
    id: 'yakuin',
    title: '役員',
    minScore: 17000,
    comment: '経営陣も震える承認スピード。専用朱肉とハイヤーが手配されました。',
    demotionComment: '役員目前での痛恨の左遷。株主総会がざわついております。',
  },
  {
    id: 'king',
    title: '伝説の押印王',
    minScore: 25000,
    comment: '古今東西あらゆる稟議を制した究極の上司。社史の表紙を飾る偉業です。',
    demotionComment: '伝説級のスコアを叩き出しつつ左遷されるという前代未聞の怪記録です。',
  },
];

export interface DocumentTemplate {
  title: string;
  department: string;
}

export const NORMAL_DOC_TEMPLATES: readonly DocumentTemplate[] = [
  { title: '備品購入稟議書', department: '総務部' },
  { title: '出張旅費精算書', department: '営業一課' },
  { title: '有給休暇申請届', department: '人事部' },
  { title: '接待交際費伺書', department: '営業二課' },
  { title: '会議室冷房調整願', department: '施設管理課' },
  { title: '社内報原稿承認書', department: '広報室' },
  { title: '名刺増刷発注書', department: '企画推進部' },
  { title: '給湯室お茶葉稟議', department: '総務部' },
  { title: '残業申請報告書', department: '開発二課' },
  { title: '便座温度変更願', department: '衛生委員会' },
  { title: '観葉植物水やり届', department: '環境整備課' },
  { title: '社長似顔絵発注書', department: '秘書室' },
];

export const URGENT_DOC_TEMPLATES: readonly DocumentTemplate[] = [
  { title: '【至急】決算修正稟議', department: '経理部' },
  { title: '【至急】謝罪菓子折発注', department: '危機管理室' },
  { title: '【至急】サーバー復旧費', department: '情報システム' },
  { title: '【至急】大型受注契約書', department: '第一営業部' },
  { title: '【至急】社長弁当手配書', department: '秘書室' },
];

export const REVERSE_DOC_TEMPLATE: DocumentTemplate = {
  title: '（裏向き書類）',
  department: '要確認',
};

/**
 * Combo multiplier grows steadily as combo increases:
 * combo 1 -> 1.0x, combo 2 -> 1.2x, combo 5 -> 1.8x, combo 10 -> 2.8x, capped at 5.0x
 */
export function getComboMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  const raw = 1 + (combo - 1) * 0.2;
  return Math.min(5, Math.round(raw * 10) / 10);
}

export function isLowInkLevel(ink: number): boolean {
  return ink <= LOW_INK_THRESHOLD;
}

/**
 * Evaluate where the timing needle is relative to the document's glow window.
 */
export function evaluateTiming(
  cycleProgress: number,
  glowStart: number,
  glowEnd: number
): TimingJudge {
  if (cycleProgress >= glowStart && cycleProgress <= glowEnd) {
    return 'perfect';
  }
  if (cycleProgress < glowStart) {
    return 'early';
  }
  return 'late';
}

export interface StampCalculationInput {
  docKind: DocumentKind;
  cycleProgress: number;
  glowStart: number;
  glowEnd: number;
  currentCombo: number;
  ink: number;
}

export interface StampCalculationResult {
  outcome: StampOutcome;
  points: number;
  nextCombo: number;
  demeritAdded: number;
  wasLowInk: boolean;
  inkAfter: number;
  countsAsPerfect: boolean;
  countsAsStampAttempt: boolean;
}

/**
 * Pure calculation for tapping a document to stamp it.
 */
export function resolveDocumentTap(input: StampCalculationInput): StampCalculationResult {
  const { docKind, cycleProgress, glowStart, glowEnd, currentCombo, ink } = input;
  const wasLowInk = isLowInkLevel(ink);
  const inkAfter = Math.max(0, ink - INK_COST_PER_STAMP);

  if (docKind === 'reverse') {
    return {
      outcome: 'reverse_mistake',
      points: 0,
      nextCombo: 0,
      demeritAdded: 1,
      wasLowInk,
      inkAfter,
      countsAsPerfect: false,
      countsAsStampAttempt: true,
    };
  }

  const judge = evaluateTiming(cycleProgress, glowStart, glowEnd);
  if (judge !== 'perfect') {
    return {
      outcome: judge === 'early' ? 'crooked_early' : 'crooked_late',
      points: 0,
      nextCombo: 0,
      demeritAdded: 0,
      wasLowInk,
      inkAfter,
      countsAsPerfect: false,
      countsAsStampAttempt: true,
    };
  }

  const isUrgent = docKind === 'urgent';
  const nextCombo = currentCombo + (isUrgent ? URGENT_COMBO_GAIN : 1);
  const multiplier = getComboMultiplier(nextCombo);
  const basePoints = isUrgent ? BASE_PERFECT_SCORE * URGENT_BONUS_MULTIPLIER : BASE_PERFECT_SCORE;
  let points = Math.round(basePoints * multiplier);
  if (wasLowInk) {
    points = Math.floor(points / 2);
  }

  return {
    outcome: isUrgent ? 'perfect_urgent' : 'perfect',
    points,
    nextCombo,
    demeritAdded: 0,
    wasLowInk,
    inkAfter,
    countsAsPerfect: true,
    countsAsStampAttempt: true,
  };
}

export interface TimeoutResolution {
  outcome: 'timeout_remand' | 'reverse_safe';
  nextCombo: number;
  demeritAdded: number;
}

/**
 * Pure calculation when a document's time limit expires without being tapped.
 */
export function resolveDocumentTimeout(
  docKind: DocumentKind,
  currentCombo: number
): TimeoutResolution {
  if (docKind === 'reverse') {
    return {
      outcome: 'reverse_safe',
      nextCombo: currentCombo,
      demeritAdded: 0,
    };
  }
  return {
    outcome: 'timeout_remand',
    nextCombo: 0,
    demeritAdded: 0,
  };
}

export interface DifficultyProfile {
  /** 0 at start, 1 near 90s */
  intensity: number;
  normalDuration: number;
  urgentDuration: number;
  reverseDuration: number;
  cycleSpeed: number;
  glowWindowSize: number;
  urgentChance: number;
  reverseChance: number;
  managerHandChance: number;
  /** Min interval between global disruptions (director pass / remand) */
  globalEventInterval: number;
}

/**
 * Computes difficulty parameters based on elapsed time (0..90s).
 * Keeps opening 10-15s approachable and ramps pace + disruption frequency steadily.
 */
export function getDifficultyProfile(elapsedSeconds: number): DifficultyProfile {
  const clamped = Math.max(0, Math.min(GAME_DURATION_SEC, elapsedSeconds));
  const intensity = clamped / GAME_DURATION_SEC;

  // Approachable start: 3.4s per normal doc -> tight 1.95s late game
  const normalDuration = 3.4 - intensity * 1.45;
  const urgentDuration = 2.05 - intensity * 0.65;
  const reverseDuration = 1.95 - intensity * 0.5;

  // Glow pulse cycle speed ramps smoothly
  const cycleSpeed = 0.68 + intensity * 0.48;
  // Glow sweet spot stays fair (0.34 -> 0.25 of cycle)
  const glowWindowSize = 0.35 - intensity * 0.1;

  // Disruption probabilities ramp up after opening 8s grace
  const afterGrace = clamped < 8 ? 0 : Math.min(1, (clamped - 8) / 72);
  const urgentChance = clamped < 5 ? 0 : 0.1 + afterGrace * 0.14;
  const reverseChance = clamped < 8 ? 0 : 0.1 + afterGrace * 0.14;
  const managerHandChance = clamped < 12 ? 0 : 0.14 + afterGrace * 0.26;
  const globalEventInterval = 18 - afterGrace * 7; // 18s -> 11s

  return {
    intensity,
    normalDuration,
    urgentDuration,
    reverseDuration,
    cycleSpeed,
    glowWindowSize,
    urgentChance,
    reverseChance,
    managerHandChance,
    globalEventInterval,
  };
}

export function createNextDocument(
  id: number,
  elapsedSeconds: number,
  rng: () => number = Math.random
): ActiveDocument {
  const diff = getDifficultyProfile(elapsedSeconds);
  const roll = rng();

  let kind: DocumentKind = 'normal';
  if (roll < diff.reverseChance) {
    kind = 'reverse';
  } else if (roll < diff.reverseChance + diff.urgentChance) {
    kind = 'urgent';
  }

  let template: DocumentTemplate;
  let duration: number;
  if (kind === 'urgent') {
    template = URGENT_DOC_TEMPLATES[Math.floor(rng() * URGENT_DOC_TEMPLATES.length)];
    duration = diff.urgentDuration;
  } else if (kind === 'reverse') {
    template = REVERSE_DOC_TEMPLATE;
    duration = diff.reverseDuration;
  } else {
    template = NORMAL_DOC_TEMPLATES[Math.floor(rng() * NORMAL_DOC_TEMPLATES.length)];
    duration = diff.normalDuration;
  }

  const glowWindow = kind === 'urgent' ? Math.max(0.24, diff.glowWindowSize) : diff.glowWindowSize;
  // Place glow window cleanly in the middle/latter portion so player always sees approach
  const glowStart = 0.36 + rng() * 0.16;
  const glowEnd = Math.min(0.88, glowStart + glowWindow);

  const docNumber = `決裁第${String(100 + ((id * 17) % 899)).padStart(3, '0')}号`;

  return {
    id,
    kind,
    title: template.title,
    department: template.department,
    docNumber,
    duration,
    elapsed: 0,
    glowStart,
    glowEnd,
    cycleProgress: 0,
    cycleSpeed: kind === 'urgent' ? diff.cycleSpeed * 1.15 : diff.cycleSpeed,
    shiftX: 0,
    shiftY: 0,
    resolved: false,
    resolvedOutcome: null,
    resolvedTimer: 0,
    stampOffsetX: 0,
    stampOffsetY: 0,
    stampAngle: 0,
    stampedInkStrength: 1,
    awardedPoints: 0,
    wasLowInk: false,
  };
}

export function getPromotionRank(score: number): PromotionRank {
  let matched = PROMOTION_RANKS[0];
  for (const rank of PROMOTION_RANKS) {
    if (score >= rank.minScore) {
      matched = rank;
    }
  }
  return matched;
}

export function calculateAccuracy(perfectStamps: number, totalAttempts: number): number {
  if (totalAttempts <= 0) return 0;
  return Math.round((perfectStamps / totalAttempts) * 100);
}

export function checkEndCondition(timeLeft: number, demerits: number): EndReason | null {
  if (demerits >= MAX_DEMERITS) return 'demotion';
  if (timeLeft <= 0) return 'timeup';
  return null;
}

/**
 * Generates X share text strictly <= 100 characters including score and rank.
 */
export function buildXShareText(params: {
  score: number;
  rankTitle: string;
  maxCombo: number;
  endReason: EndReason;
}): string {
  const endingTag = params.endReason === 'demotion' ? '【左遷エンド】' : '【決裁完走】';
  const text = `『上司のハンコ早押し』${endingTag} スコア${params.score.toLocaleString('ja-JP')}点・最大${params.maxCombo}コンボ！査定ランクは「${params.rankTitle}」でした！ #上司のハンコ早押し`;
  if (text.length <= 100) {
    return text;
  }
  // Compact fallback if huge score ever pushes over 100 chars
  const compact = `『上司のハンコ早押し』スコア${params.score}点・ランク「${params.rankTitle}」！ #上司のハンコ早押し`;
  return compact.slice(0, 100);
}

export function buildXShareUrl(params: {
  score: number;
  rankTitle: string;
  maxCombo: number;
  endReason: EndReason;
}): string {
  const text = buildXShareText(params);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}
