import { Pause, Volume2, VolumeX } from 'lucide-react';
import { MAX_DEMERITS } from '../game/rules';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRefillInk: () => void;
}

function DemeritSocket({ filled, index }: { filled: boolean; index: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
      aria-label={`始末書${index + 1}枚目: ${filled ? '発行済み' : 'なし'}`}
    >
      {/* Document silhouette */}
      <rect
        x="3"
        y="2"
        width="18"
        height="20"
        rx="1"
        fill={filled ? '#FEE2E2' : '#1E293B'}
        stroke={filled ? '#DC2626' : '#64748B'}
        strokeWidth="2"
      />
      {filled ? (
        <>
          <circle cx="12" cy="12" r="5.5" fill="none" stroke="#DC2626" strokeWidth="2" />
          <line x1="9" y1="9" x2="15" y2="15" stroke="#DC2626" strokeWidth="2" />
          <line x1="15" y1="9" x2="9" y2="15" stroke="#DC2626" strokeWidth="2" />
        </>
      ) : (
        <>
          <line x1="7" y1="8" x2="17" y2="8" stroke="#475569" strokeWidth="1.5" />
          <line x1="7" y1="12" x2="17" y2="12" stroke="#475569" strokeWidth="1.5" />
          <line x1="7" y1="16" x2="13" y2="16" stroke="#475569" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRefillInk,
}: GameHudProps) {
  const isTimeCritical = hud.timeLeft <= 10;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top HUD Bar + Live Commentary Ticker */}
      <div className="pointer-events-auto w-full border-b-2 border-[#17201C] bg-[#1E272B] text-[#F8FAFC] shadow-[0_3px_0_rgba(0,0,0,0.3)]">
        {/* Row 1: Core Metrics (Score, Combo, Time, 始末書) + Utility Controls */}
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="grid flex-1 grid-cols-4 items-center gap-1.5 sm:gap-3">
            {/* Score */}
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold tracking-wider text-[#94A3B8]">
                スコア
              </span>
              <span
                data-testid="hud-score"
                className="text-base font-black leading-tight text-white tabular-nums sm:text-xl"
              >
                {hud.score.toLocaleString('ja-JP')}
              </span>
            </div>

            {/* Combo */}
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold tracking-wider text-[#94A3B8]">
                コンボ
              </span>
              <span
                data-testid="hud-combo"
                className={`text-base font-black leading-tight tabular-nums sm:text-xl ${
                  hud.combo >= 5
                    ? 'text-[#FACC15]'
                    : hud.combo >= 1
                      ? 'text-[#FDBA74]'
                      : 'text-[#CBD5E1]'
                }`}
              >
                {hud.combo}
              </span>
            </div>

            {/* Time Remaining */}
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold tracking-wider text-[#94A3B8]">
                残り時間
              </span>
              <span
                data-testid="hud-time"
                className={`text-base font-black leading-tight tabular-nums sm:text-xl ${
                  isTimeCritical ? 'text-[#F87171]' : 'text-[#5EEAD4]'
                }`}
              >
                {hud.timeLeft}秒
              </span>
            </div>

            {/* Demerits (始末書 0/3) */}
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold tracking-wider text-[#94A3B8]">
                始末書 {hud.demerits}/{MAX_DEMERITS}
              </span>
              <div
                data-testid="hud-demerits"
                className="mt-0.5 flex items-center gap-1"
              >
                {Array.from({ length: MAX_DEMERITS }).map((_, idx) => (
                  <DemeritSocket key={idx} index={idx} filled={idx < hud.demerits} />
                ))}
              </div>
            </div>
          </div>

          {/* Utility Icon Buttons (Mute & Pause) */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートする'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-10 w-10 items-center justify-center border border-[#475569] bg-[#2B373D] text-[#E2E8F0] transition-colors hover:bg-[#38464E] active:scale-95"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="一時停止"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-10 w-10 items-center justify-center border border-[#475569] bg-[#2B373D] text-[#E2E8F0] transition-colors hover:bg-[#38464E] active:scale-95"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Live Commentary Bar (実況欄) — fixed 2-line box so layout never jumps */}
        <div className="border-t border-[#334149] bg-[#141B1E] px-3 py-1.5 sm:px-4">
          <div className="mx-auto flex max-w-4xl items-start gap-2">
            <span className="mt-0.5 shrink-0 bg-[#C8281E] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-white">
              実況
            </span>
            <p
              data-testid="hud-commentary"
              className="line-clamp-2 min-h-[2.4em] text-xs font-medium leading-[1.35] text-[#E2E8F0] sm:text-sm"
            >
              {hud.commentary}
            </p>
          </div>
        </div>
      </div>

      {/* Remand Event Alert Toast (non-blocking, center-top below HUD) */}
      {hud.remandReason && (
        <div className="mx-auto mt-2 w-[calc(100%-2rem)] max-w-sm border-2 border-[#7F1D1D] bg-[#FEF2F2] px-3.5 py-2 text-center shadow-[4px_4px_0_rgba(127,29,29,0.45)]">
          <div className="text-xs font-black text-[#B91C1C]">
            差し戻し事件発生！コンボ強制リセット
          </div>
          <div className="mt-0.5 text-xs font-semibold text-[#1F2937]">
            理由：{hud.remandReason}
          </div>
        </div>
      )}

      {/* Bottom Desk Zone: Dedicated Ink Refill Button (朱肉補充) in natural thumb reach */}
      <div className="mx-auto flex w-full max-w-4xl items-end justify-between px-3 pb-3 sm:px-5 sm:pb-4">
        {/* Quiet inline operational cue on left */}
        <div className="hidden text-xs font-semibold text-[#D6E2DC] sm:block">
          書類を直接クリック / Spaceキーで押印
        </div>

        {/* Dedicated Ink Pad Refill Button */}
        <button
          type="button"
          data-testid="ink-refill-btn"
          aria-label={`インク補充（現在${hud.ink}%）`}
          onClick={(e) => {
            e.currentTarget.blur();
            onRefillInk();
          }}
          className={`pointer-events-auto ml-auto flex min-h-[56px] items-center gap-2.5 border-2 px-3.5 py-2 shadow-[4px_4px_0_rgba(15,24,20,0.55)] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
            hud.isLowInk
              ? 'animate-ink-warn border-[#FACC15] bg-[#991B1B] text-white'
              : 'border-[#1A2024] bg-[#2C363C] text-[#F8FAFC] hover:bg-[#36424A]'
          }`}
        >
          {/* Pixel-styled inline SVG Vermilion Ink Pad (朱肉) */}
          <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true">
            <rect x="2" y="6" width="28" height="22" fill="#18181B" />
            <rect x="4" y="8" width="24" height="18" fill="#3F3F46" />
            <rect
              x="6"
              y="10"
              width="20"
              height="14"
              fill={hud.isLowInk ? '#9F4A44' : '#C8281E'}
            />
            <rect
              x="8"
              y="12"
              width="8"
              height="4"
              fill={hud.isLowInk ? '#B86963' : '#EF4444'}
            />
          </svg>

          <div className="flex flex-col items-start text-left">
            <span className="whitespace-nowrap text-xs font-black leading-tight sm:text-sm">
              {hud.isLowInk ? 'インク補充！' : 'インク補充'}
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <div className="h-2 w-16 bg-[#111827] p-[1px]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${hud.ink}%`,
                    backgroundColor: hud.isLowInk ? '#FACC15' : '#EF4444',
                  }}
                />
              </div>
              <span
                data-testid="hud-ink"
                className="text-[11px] font-bold tabular-nums"
              >
                {hud.ink}%
              </span>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
