import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { soundEngine } from '../game/audio';
import { pickCommentary, pickRemandExcuse } from '../game/commentary';
import {
  FloatingTextPool,
  ParticlePool,
  computeDocumentRect,
  drawBossHankoStamper,
  drawDirectorPass,
  drawDocument,
  drawManagerHand,
  drawOfficeDesk,
  type DocumentRect,
} from '../game/pixelSprites';
import {
  GAME_DURATION_SEC,
  INK_MAX,
  calculateAccuracy,
  checkEndCondition,
  createNextDocument,
  getDifficultyProfile,
  getPromotionRank,
  isLowInkLevel,
  resolveDocumentTap,
  resolveDocumentTimeout,
} from '../game/rules';
import { saveHighScoreIfBetter } from '../game/storage';
import type {
  ActiveDocument,
  DirectorPassState,
  EndReason,
  GamePhase,
  HudSnapshot,
  ManagerHandState,
  RemandBannerState,
  RunResult,
} from '../game/types';

export interface DeskCanvasHandle {
  startNewRun: () => void;
  refillInk: () => void;
  triggerStampFromKey: () => void;
}

interface DeskCanvasProps {
  phase: GamePhase;
  topSafePx: number;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (result: RunResult) => void;
}

interface SimState {
  timeLeft: number;
  elapsedRun: number;
  score: number;
  combo: number;
  maxCombo: number;
  demerits: number;
  ink: number;
  totalStamps: number;
  perfectStamps: number;
  docCounter: number;
  activeDoc: ActiveDocument | null;
  spawnDelay: number;
  hankoSlamTimer: number;
  hankoTargetX: number;
  hankoTargetY: number;
  hitstopTimer: number;
  shakeTrauma: number;
  inkRefillFlash: number;
  commentary: string;
  commentaryId: number;
  managerHand: ManagerHandState;
  directorPass: DirectorPassState;
  remandBanner: RemandBannerState;
  nextGlobalEventAt: number;
  pendingEndReason: EndReason | null;
  pendingEndTimer: number;
  lowInkWarned: boolean;
}

function createInitialSimState(): SimState {
  return {
    timeLeft: GAME_DURATION_SEC,
    elapsedRun: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    demerits: 0,
    ink: INK_MAX,
    totalStamps: 0,
    perfectStamps: 0,
    docCounter: 0,
    activeDoc: null,
    spawnDelay: 0.15,
    hankoSlamTimer: 0,
    hankoTargetX: 0,
    hankoTargetY: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    inkRefillFlash: 0,
    commentary: pickCommentary('start'),
    commentaryId: 1,
    managerHand: {
      active: false,
      mode: 'cover',
      progress: 0,
      phase: 'in',
      timer: 0,
      holdDuration: 0.9,
      side: 'right',
      targetShiftX: 0,
      targetShiftY: 0,
    },
    directorPass: {
      active: false,
      progress: 0,
      duration: 1.6,
      direction: 1,
    },
    remandBanner: {
      active: false,
      reason: '',
      timer: 0,
      duration: 1.5,
    },
    nextGlobalEventAt: 16,
    pendingEndReason: null,
    pendingEndTimer: 0,
    lowInkWarned: false,
  };
}

export const DeskCanvas = forwardRef<DeskCanvasHandle, DeskCanvasProps>(function DeskCanvas(
  { phase, topSafePx, onHudUpdate, onGameOver },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const topSafeRef = useRef<number>(topSafePx);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onGameOverRef = useRef(onGameOver);

  phaseRef.current = phase;
  topSafeRef.current = topSafePx;
  onHudUpdateRef.current = onHudUpdate;
  onGameOverRef.current = onGameOver;

  const simRef = useRef<SimState>(createInitialSimState());
  const particlesRef = useRef<ParticlePool>(new ParticlePool());
  const floatingTextsRef = useRef<FloatingTextPool>(new FloatingTextPool());
  const lastDocRectRef = useRef<DocumentRect | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 390,
    height: 844,
    dpr: 1,
  });
  const lastHudKeyRef = useRef<string>('');

  const pushHudIfChanged = (force = false) => {
    const s = simRef.current;
    const displayTime = Math.max(0, Math.ceil(s.timeLeft));
    const lowInk = isLowInkLevel(s.ink);
    const remand = s.remandBanner.active ? s.remandBanner.reason : null;
    const docLabel = s.activeDoc ? s.activeDoc.title : '待機中';
    const key = `${s.score}|${s.combo}|${displayTime}|${s.demerits}|${s.ink}|${s.commentaryId}|${s.directorPass.active}|${remand ?? ''}|${docLabel}`;

    if (force || key !== lastHudKeyRef.current) {
      lastHudKeyRef.current = key;
      onHudUpdateRef.current({
        score: s.score,
        combo: s.combo,
        maxCombo: s.maxCombo,
        timeLeft: displayTime,
        demerits: s.demerits,
        ink: s.ink,
        isLowInk: lowInk,
        commentary: s.commentary,
        commentaryId: s.commentaryId,
        directorPassing: s.directorPass.active,
        remandReason: remand,
        activeDocLabel: docLabel,
      });
    }
  };

  const setCommentary = (category: Parameters<typeof pickCommentary>[0]) => {
    const s = simRef.current;
    s.commentary = pickCommentary(category, s.commentary);
    s.commentaryId += 1;
  };

  const spawnDocument = () => {
    const s = simRef.current;
    s.docCounter += 1;
    const doc = createNextDocument(s.docCounter, s.elapsedRun);
    s.activeDoc = doc;

    // Reset manager hand on new document
    s.managerHand.active = false;
    s.managerHand.progress = 0;

    if (doc.kind === 'urgent') {
      soundEngine.playUrgentAlert();
      setCommentary('urgent_appear');
    } else if (doc.kind === 'reverse') {
      setCommentary('reverse_appear');
    } else {
      // Potentially trigger Manager's Hand disruption on normal documents
      const diff = getDifficultyProfile(s.elapsedRun);
      if (Math.random() < diff.managerHandChance) {
        const mode = Math.random() < 0.5 ? 'cover' : 'shift';
        const side = Math.random() < 0.5 ? 'right' : 'left';
        s.managerHand = {
          active: true,
          mode,
          progress: 0,
          phase: 'in',
          timer: 0,
          holdDuration: mode === 'cover' ? 0.72 : 0.85,
          side,
          targetShiftX: mode === 'shift' ? (side === 'right' ? -0.9 : 0.9) : 0,
          targetShiftY: mode === 'shift' ? (Math.random() - 0.5) * 0.7 : 0,
        };
        soundEngine.playManagerHand();
        setCommentary('manager_hand');
      }
    }

    pushHudIfChanged();
  };

  const finalizeGameOver = (reason: EndReason) => {
    const s = simRef.current;
    const rank = getPromotionRank(s.score);
    const { isNewRecord } = saveHighScoreIfBetter(s.score, rank.title);
    const accuracy = calculateAccuracy(s.perfectStamps, s.totalStamps);
    soundEngine.playGameOver(reason === 'demotion');

    const result: RunResult = {
      score: s.score,
      maxCombo: s.maxCombo,
      totalStamps: s.totalStamps,
      perfectStamps: s.perfectStamps,
      accuracy,
      demerits: s.demerits,
      endReason: reason,
      rank,
      isNewRecord,
    };
    onGameOverRef.current(result);
  };

  const executeStamp = (tapX?: number, tapY?: number) => {
    if (phaseRef.current !== 'playing') return;
    const s = simRef.current;
    if (s.pendingEndReason || s.directorPass.active) return;
    const doc = s.activeDoc;
    if (!doc || doc.resolved) return;

    const rect = lastDocRectRef.current;
    const res = resolveDocumentTap({
      docKind: doc.kind,
      cycleProgress: doc.cycleProgress,
      glowStart: doc.glowStart,
      glowEnd: doc.glowEnd,
      currentCombo: s.combo,
      ink: s.ink,
    });

    // Update core stats
    s.score += res.points;
    s.combo = res.nextCombo;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
    s.demerits = Math.min(3, s.demerits + res.demeritAdded);
    s.ink = res.inkAfter;
    if (res.countsAsStampAttempt) s.totalStamps += 1;
    if (res.countsAsPerfect) s.perfectStamps += 1;

    // Resolve visual stamp impression
    doc.resolved = true;
    doc.resolvedOutcome = res.outcome;
    doc.resolvedTimer = 0;
    doc.awardedPoints = res.points;
    doc.wasLowInk = res.wasLowInk;
    doc.stampedInkStrength = res.wasLowInk ? 0.34 : Math.max(0.55, s.ink / 100);

    const stampCenterX = rect
      ? doc.kind === 'reverse'
        ? rect.x + rect.w / 2
        : rect.stampBoxX + rect.stampBoxSize / 2
      : sizeRef.current.width / 2;
    const stampCenterY = rect
      ? doc.kind === 'reverse'
        ? rect.y + rect.h * 0.5
        : rect.stampBoxY + 18 + (rect.stampBoxSize - 18) / 2
      : sizeRef.current.height / 2;

    s.hankoSlamTimer = 0.22;
    s.hankoTargetX = tapX ?? stampCenterX;
    s.hankoTargetY = tapY ?? stampCenterY;

    if (res.outcome === 'perfect' || res.outcome === 'perfect_urgent') {
      doc.stampOffsetX = 0;
      doc.stampOffsetY = 0;
      doc.stampAngle = (Math.random() - 0.5) * 0.06;
      s.hitstopTimer = res.outcome === 'perfect_urgent' ? 0.055 : 0.035;
      s.shakeTrauma = Math.min(1, s.shakeTrauma + (res.outcome === 'perfect_urgent' ? 0.42 : 0.22));
      soundEngine.playPerfectStamp(s.combo, res.outcome === 'perfect_urgent', res.wasLowInk);

      particlesRef.current.burst(
        stampCenterX,
        stampCenterY,
        res.outcome === 'perfect_urgent' ? 20 : 12,
        res.outcome === 'perfect_urgent'
          ? ['#FACC15', '#EF4444', '#F97316', '#FFFFFF']
          : ['#C8281E', '#FACC15', '#FB923C']
      );

      const label = res.outcome === 'perfect_urgent' ? `至急決裁 +${res.points}` : `+${res.points}`;
      const sub = res.wasLowInk
        ? 'インク薄（半減）'
        : res.outcome === 'perfect_urgent'
          ? `COMBO +3 (${s.combo}連続)`
          : s.combo >= 3
            ? `${s.combo}連続承認！`
            : 'きれい！';
      floatingTextsRef.current.spawn(
        stampCenterX,
        stampCenterY - 26,
        label,
        res.outcome === 'perfect_urgent' ? '#B91C1C' : '#C8281E',
        sub
      );

      if (res.wasLowInk) {
        setCommentary('low_ink');
        s.lowInkWarned = true;
      } else if (res.outcome === 'perfect_urgent') {
        setCommentary('urgent_success');
      } else if (s.combo >= 5 && s.combo % 3 === 0) {
        setCommentary('combo');
      } else {
        setCommentary('perfect');
      }
    } else if (res.outcome === 'crooked_early' || res.outcome === 'crooked_late') {
      const sign = res.outcome === 'crooked_early' ? -1 : 1;
      doc.stampOffsetX = sign * (14 + Math.random() * 10);
      doc.stampOffsetY = (Math.random() - 0.5) * 16;
      doc.stampAngle = sign * (0.34 + Math.random() * 0.22);
      s.shakeTrauma = Math.min(1, s.shakeTrauma + 0.25);
      soundEngine.playCrookedStamp();
      particlesRef.current.burst(stampCenterX, stampCenterY, 6, ['#94A3B8', '#CBD5E1']);
      floatingTextsRef.current.spawn(
        stampCenterX,
        stampCenterY - 20,
        'ズレ印…',
        '#475569',
        res.outcome === 'crooked_early' ? '早すぎ！コンボ途切れ' : '遅すぎ！コンボ途切れ'
      );
      setCommentary('crooked');
    } else if (res.outcome === 'reverse_mistake') {
      doc.stampOffsetX = 0;
      doc.stampOffsetY = 0;
      doc.stampAngle = -0.18;
      s.hitstopTimer = 0.075;
      s.shakeTrauma = 0.85;
      soundEngine.playDemeritBuzzer();
      particlesRef.current.burst(stampCenterX, stampCenterY, 22, ['#DC2626', '#7F1D1D', '#1E293B']);
      floatingTextsRef.current.spawn(
        stampCenterX,
        stampCenterY - 24,
        '始末書 +1',
        '#B91C1C',
        '裏向きに押してしまった！'
      );

      if (s.demerits >= 3) {
        setCommentary('end_demotion');
        s.pendingEndReason = 'demotion';
        s.pendingEndTimer = 0.55;
      } else if (s.demerits === 2) {
        setCommentary('demerit_warning');
      } else {
        setCommentary('reverse_mistake');
      }
    }

    // Warn player if ink just dropped to low level
    if (isLowInkLevel(s.ink) && !s.lowInkWarned && !s.pendingEndReason) {
      s.lowInkWarned = true;
      setCommentary('low_ink');
    }

    pushHudIfChanged();
  };

  useImperativeHandle(ref, () => ({
    startNewRun: () => {
      simRef.current = createInitialSimState();
      particlesRef.current.clear();
      floatingTextsRef.current.clear();
      lastHudKeyRef.current = '';
      soundEngine.unlock();
      soundEngine.playStart();
      spawnDocument();
      pushHudIfChanged(true);
    },
    refillInk: () => {
      if (phaseRef.current !== 'playing') return;
      const s = simRef.current;
      if (s.directorPass.active || s.pendingEndReason) return;
      soundEngine.unlock();
      soundEngine.playInkRefill();
      s.ink = INK_MAX;
      s.lowInkWarned = false;
      s.inkRefillFlash = 0.25;
      floatingTextsRef.current.spawn(
        sizeRef.current.width - 78,
        sizeRef.current.height - 96,
        'インク満タン！',
        '#C8281E',
        'トントン補充完了'
      );
      setCommentary('ink_refill');
      pushHudIfChanged();
    },
    triggerStampFromKey: () => {
      executeStamp();
    },
  }));

  // Main Canvas2D simulation & render loop (decoupled from React renders)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { width: w, height: h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();
    let ambientTime = 0;

    const stepSimulation = (dt: number) => {
      const s = simRef.current;

      // Always decay screen shake, particles, floating text, hanko animation in real dt
      s.shakeTrauma = Math.max(0, s.shakeTrauma - dt * 2.4);
      s.hankoSlamTimer = Math.max(0, s.hankoSlamTimer - dt);
      s.inkRefillFlash = Math.max(0, s.inkRefillFlash - dt);
      particlesRef.current.update(dt);
      floatingTextsRef.current.update(dt);

      if (s.remandBanner.active) {
        s.remandBanner.timer += dt;
        if (s.remandBanner.timer >= s.remandBanner.duration) {
          s.remandBanner.active = false;
          pushHudIfChanged();
        }
      }

      // Pending game-over dramatic beat
      if (s.pendingEndReason) {
        s.pendingEndTimer -= dt;
        if (s.pendingEndTimer <= 0) {
          const reason = s.pendingEndReason;
          s.pendingEndReason = null;
          finalizeGameOver(reason);
        }
        return;
      }

      // Hitstop freezes gameplay clocks momentarily on impact
      if (s.hitstopTimer > 0) {
        s.hitstopTimer = Math.max(0, s.hitstopTimer - dt);
        return;
      }

      // Director Pass event freezes all timers, documents, and manager hand for 1-2s!
      if (s.directorPass.active) {
        s.directorPass.progress += dt / s.directorPass.duration;
        if (s.directorPass.progress >= 1) {
          s.directorPass.active = false;
          s.directorPass.progress = 0;
          pushHudIfChanged();
        }
        return;
      }

      // Advance main 90-second timer
      s.timeLeft = Math.max(0, s.timeLeft - dt);
      s.elapsedRun += dt;

      const endCheck = checkEndCondition(s.timeLeft, s.demerits);
      if (endCheck) {
        setCommentary(endCheck === 'demotion' ? 'end_demotion' : 'end_timeup');
        s.pendingEndReason = endCheck;
        s.pendingEndTimer = 0.45;
        pushHudIfChanged();
        return;
      }

      // Check scheduled global disruption (Director Pass or Remand Event)
      if (s.elapsedRun >= s.nextGlobalEventAt && s.timeLeft > 4) {
        const diff = getDifficultyProfile(s.elapsedRun);
        s.nextGlobalEventAt = s.elapsedRun + diff.globalEventInterval * (0.85 + Math.random() * 0.3);

        // Choose between Director Pass (freeze 1.3-1.8s) and Remand Event (presentation only; combo is NOT reset)
        const triggerRemand = s.combo >= 2 && Math.random() < 0.45;
        if (triggerRemand) {
          // Remand Event no longer resets the combo: it is a random event the
          // player cannot prevent, so only the presentation (banner, sound,
          // shake, commentary) remains.
          const excuse = pickRemandExcuse();
          s.remandBanner = {
            active: true,
            reason: excuse,
            timer: 0,
            duration: 1.9,
          };
          s.shakeTrauma = Math.min(1, s.shakeTrauma + 0.5);
          soundEngine.playRemandEvent();
          setCommentary('remand_event');
          floatingTextsRef.current.spawn(
            sizeRef.current.width / 2,
            topSafeRef.current + 120,
            '差し戻し事件！',
            '#B91C1C',
            'コンボは無事！'
          );
          pushHudIfChanged();
        } else {
          s.directorPass = {
            active: true,
            progress: 0,
            duration: 1.35 + Math.random() * 0.45,
            direction: Math.random() < 0.5 ? 1 : -1,
          };
          soundEngine.playDirectorPass();
          setCommentary('director_pass');
          pushHudIfChanged();
          return;
        }
      }

      // Update Manager's Hand disruption
      const hand = s.managerHand;
      if (hand.active) {
        if (hand.phase === 'in') {
          hand.progress = Math.min(1, hand.progress + dt * 4.2);
          if (hand.progress >= 1) {
            hand.phase = 'hold';
            hand.timer = 0;
          }
        } else if (hand.phase === 'hold') {
          hand.timer += dt;
          if (hand.timer >= hand.holdDuration) {
            hand.phase = 'out';
          }
        } else {
          hand.progress = Math.max(0, hand.progress - dt * 3.8);
          if (hand.progress <= 0) {
            hand.active = false;
          }
        }

        if (s.activeDoc && hand.mode === 'shift') {
          s.activeDoc.shiftX = hand.targetShiftX * hand.progress;
          s.activeDoc.shiftY = hand.targetShiftY * hand.progress;
        }
      }

      // Update active document
      const doc = s.activeDoc;
      if (!doc) {
        s.spawnDelay -= dt;
        if (s.spawnDelay <= 0) {
          spawnDocument();
        }
      } else if (doc.resolved) {
        doc.resolvedTimer += dt;
        if (doc.resolvedTimer >= 0.32) {
          s.activeDoc = null;
          s.spawnDelay = 0.08;
        }
      } else {
        doc.elapsed += dt;
        doc.cycleProgress = (doc.cycleProgress + dt * doc.cycleSpeed) % 1;

        if (doc.elapsed >= doc.duration) {
          const timeoutRes = resolveDocumentTimeout(doc.kind, s.combo);
          s.combo = timeoutRes.nextCombo;
          doc.resolved = true;
          doc.resolvedOutcome = timeoutRes.outcome;
          doc.resolvedTimer = 0;

          const rect = lastDocRectRef.current;
          const cx = rect ? rect.x + rect.w / 2 : sizeRef.current.width / 2;
          const cy = rect ? rect.y + rect.h / 2 : sizeRef.current.height / 2;

          if (timeoutRes.outcome === 'reverse_safe') {
            soundEngine.playSafePass();
            floatingTextsRef.current.spawn(cx, cy - 16, 'やり過ごし成功！', '#0F766E', 'セーフ・コンボ維持');
            setCommentary('reverse_safe');
          } else {
            soundEngine.playTimeout();
            floatingTextsRef.current.spawn(cx, cy - 16, '時間切れ差し戻し', '#64748B', 'コンボ途切れ');
            setCommentary('timeout');
          }
        }
      }

      pushHudIfChanged();
    };

    const renderFrame = (ts: number) => {
      const rawDt = Math.max(0, (ts - lastTs) / 1000);
      lastTs = ts;
      const dt = Math.min(rawDt, 0.05);
      ambientTime += dt;

      const currentPhase = phaseRef.current;
      if (currentPhase === 'playing') {
        stepSimulation(dt);
      }

      const { width, height, dpr } = sizeRef.current;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Apply decaying trauma camera shake
      const s = simRef.current;
      if (currentPhase === 'playing' && s.shakeTrauma > 0.005) {
        const mag = s.shakeTrauma * s.shakeTrauma * 12;
        const sx = (Math.random() - 0.5) * 2 * mag;
        const sy = (Math.random() - 0.5) * 2 * mag;
        ctx.translate(sx, sy);
      }

      const topSafe = currentPhase === 'title' ? 24 : topSafeRef.current;
      drawOfficeDesk(ctx, width, height, ambientTime, topSafe);

      if (currentPhase !== 'title' && s.activeDoc) {
        const docRect = computeDocumentRect(width, height, topSafe, s.activeDoc);
        lastDocRectRef.current = docRect;
        drawDocument(ctx, docRect, s.activeDoc, ambientTime, isLowInkLevel(s.ink));

        // Manager's Hand draws over the document to obscure or shove it
        drawManagerHand(ctx, docRect, s.managerHand, width);

        // Wooden boss hanko stamper slam animation
        if (s.hankoSlamTimer > 0) {
          const t = s.hankoSlamTimer / 0.22;
          // Fast slam down, smooth lift up
          const slam = t > 0.55 ? 1 : t / 0.55;
          drawBossHankoStamper(ctx, s.hankoTargetX, s.hankoTargetY, slam);
        }
      } else {
        lastDocRectRef.current = null;
      }

      // Particles and floating score pops
      particlesRef.current.draw(ctx);
      floatingTextsRef.current.draw(ctx);

      // Director passing walks right in front of the entire desk
      if (currentPhase !== 'title' && s.directorPass.active) {
        drawDirectorPass(ctx, width, height, s.directorPass);
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.unlock();

    const bounds = canvas.getBoundingClientRect();
    const x = e.clientX - bounds.left;
    const y = e.clientY - bounds.top;

    // Check if tap landed directly on the document (with forgiving 18px mobile touch margin)
    const rect = lastDocRectRef.current;
    if (!rect) return;
    const pad = 18;
    const insideDoc =
      x >= rect.x - pad &&
      x <= rect.x + rect.w + pad &&
      y >= rect.y - pad &&
      y <= rect.y + rect.h + pad;

    if (insideDoc) {
      executeStamp(x, y);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="desk-canvas"
      aria-label="決裁デスクと書類（書類をタップして押印）"
      onPointerDown={handlePointerDown}
      className="pixel-canvas block h-full w-full cursor-pointer select-none"
    />
  );
});
