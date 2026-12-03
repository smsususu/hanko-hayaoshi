import { useCallback, useEffect, useRef, useState } from 'react';
import { DeskCanvas, type DeskCanvasHandle } from './components/DeskCanvas';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { TitleScreen } from './components/TitleScreen';
import { trackEvent } from './analytics';
import { soundEngine } from './game/audio';
import { pickCommentary } from './game/commentary';
import { GAME_DURATION_SEC, INK_MAX } from './game/rules';
import { loadHighScore } from './game/storage';
import type { GamePhase, HighScoreRecord, HudSnapshot, RunResult } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  timeLeft: GAME_DURATION_SEC,
  demerits: 0,
  ink: INK_MAX,
  isLowInk: false,
  commentary: pickCommentary('start'),
  commentaryId: 0,
  directorPassing: false,
  remandReason: null,
  activeDocLabel: '待機中',
};

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [result, setResult] = useState<RunResult | null>(null);
  const [highScore, setHighScore] = useState<HighScoreRecord | null>(() => loadHighScore());
  const [muted, setMuted] = useState<boolean>(false);

  const canvasHandleRef = useRef<DeskCanvasHandle | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    trackEvent('game_start', { game: 'hanko-hayaoshi' });
    setResult(null);
    setPhase('playing');
    canvasHandleRef.current?.startNewRun();
  }, []);

  const handleGameOver = useCallback((runResult: RunResult) => {
    trackEvent(runResult.endReason === 'timeup' ? 'game_clear' : 'game_over', {
      game: 'hanko-hayaoshi',
      score: runResult.score,
      max_combo: runResult.maxCombo,
    });
    document.body.dataset.state = 'gameover';
    setResult(runResult);
    setHighScore(loadHighScore());
    setPhase('gameover');
  }, []);

  const handleBackToTitle = useCallback(() => {
    document.body.dataset.state = 'title';
    setHighScore(loadHighScore());
    setResult(null);
    setPhase('title');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      document.body.dataset.state = 'paused';
      setPhase('paused');
    }
  }, []);

  const handleResume = useCallback(() => {
    if (phaseRef.current === 'paused') {
      document.body.dataset.state = 'playing';
      setPhase('playing');
    }
  }, []);

  const handleRefillInk = useCallback(() => {
    canvasHandleRef.current?.refillInk();
  }, []);

  // Support ?autostart=1 query parameter to launch straight into gameplay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const id = window.setTimeout(() => {
        handleStart();
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [handleStart]);

  // Unified keyboard shortcuts (Enter/Space on Title, Space stamp & R/I ink in Playing, P/Esc Pause, M Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const current = phaseRef.current;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (current === 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handlePause();
        } else if (e.key === ' ') {
          e.preventDefault();
          canvasHandleRef.current?.triggerStampFromKey();
        } else if (e.key === 'i' || e.key === 'I' || e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRefillInk();
        }
        return;
      }

      if (current === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handleResume();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, handlePause, handleResume, handleToggleMute, handleRefillInk]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#25312C]">
      {/* Isolated full-viewport pixel-art office desk canvas */}
      <DeskCanvas
        ref={canvasHandleRef}
        phase={phase}
        topSafePx={104}
        onHudUpdate={setHud}
        onGameOver={handleGameOver}
      />

      {phase === 'title' && (
        <TitleScreen highScore={highScore} onStart={handleStart} />
      )}

      {(phase === 'playing' || phase === 'paused' || phase === 'gameover') && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRefillInk={handleRefillInk}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handleStart}
          onBackToTitle={handleBackToTitle}
        />
      )}

      {phase === 'gameover' && result && (
        <ResultModal
          result={result}
          onRetry={handleStart}
          onBackToTitle={handleBackToTitle}
        />
      )}
    </div>
  );
}
