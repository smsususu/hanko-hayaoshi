export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type EndReason = 'timeup' | 'demotion';

export type DocumentKind = 'normal' | 'urgent' | 'reverse';

export type TimingJudge = 'perfect' | 'early' | 'late';

export type StampOutcome =
  | 'perfect'
  | 'perfect_urgent'
  | 'crooked_early'
  | 'crooked_late'
  | 'reverse_mistake';

export type DisruptionType =
  | 'none'
  | 'manager_cover'
  | 'manager_shift'
  | 'director_pass'
  | 'remand_event';

export interface ActiveDocument {
  id: number;
  kind: DocumentKind;
  title: string;
  department: string;
  docNumber: string;
  /** Total time allowed on desk in seconds */
  duration: number;
  /** Time elapsed on desk in seconds */
  elapsed: number;
  /** Sweet spot window start (normalized 0..1 of timing cycle) */
  glowStart: number;
  /** Sweet spot window end (normalized 0..1 of timing cycle) */
  glowEnd: number;
  /** Timing cycle progress 0..1 */
  cycleProgress: number;
  /** Speed of glow cycle (cycles per second) */
  cycleSpeed: number;
  /** Horizontal offset applied by manager's hand (-1..1 ratio) */
  shiftX: number;
  /** Vertical offset applied by manager's hand (-1..1 ratio) */
  shiftY: number;
  /** Whether already stamped / resolved and playing exit animation */
  resolved: boolean;
  resolvedOutcome: StampOutcome | 'timeout_remand' | 'reverse_safe' | null;
  resolvedTimer: number;
  /** Visual stamp mark offset (0 for perfect, tilted/offset for crooked) */
  stampOffsetX: number;
  stampOffsetY: number;
  stampAngle: number;
  /** Ink strength at the moment of stamping (0..1) */
  stampedInkStrength: number;
  /** Points awarded on this document */
  awardedPoints: number;
  /** Whether ink was low when stamped */
  wasLowInk: boolean;
}

export interface ManagerHandState {
  active: boolean;
  mode: 'cover' | 'shift';
  /** 0 = offscreen, 1 = fully extended */
  progress: number;
  /** Entering, holding, retreating */
  phase: 'in' | 'hold' | 'out';
  timer: number;
  holdDuration: number;
  side: 'left' | 'right';
  targetShiftX: number;
  targetShiftY: number;
}

export interface DirectorPassState {
  active: boolean;
  /** 0..1 walking across screen */
  progress: number;
  duration: number;
  direction: 1 | -1;
}

export interface RemandBannerState {
  active: boolean;
  reason: string;
  timer: number;
  duration: number;
}

export interface HudSnapshot {
  score: number;
  combo: number;
  maxCombo: number;
  timeLeft: number;
  demerits: number; // 0..3 始末書
  ink: number; // 0..100
  isLowInk: boolean;
  commentary: string;
  commentaryId: number;
  directorPassing: boolean;
  remandReason: string | null;
  activeDocLabel: string;
}

export interface RunResult {
  score: number;
  maxCombo: number;
  totalStamps: number;
  perfectStamps: number;
  accuracy: number; // 0..100 integer
  demerits: number;
  endReason: EndReason;
  rank: PromotionRank;
  isNewRecord: boolean;
}

export interface PromotionRank {
  id: string;
  title: string;
  minScore: number;
  comment: string;
  demotionComment: string;
}

export interface HighScoreRecord {
  bestScore: number;
  bestRankTitle: string;
}
