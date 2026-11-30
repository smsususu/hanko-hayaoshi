import { buildXShareUrl } from '../game/rules';
import type { RunResult } from '../game/types';

interface ResultModalProps {
  result: RunResult;
  onRetry: () => void;
  onBackToTitle: () => void;
}

export function ResultModal({ result, onRetry, onBackToTitle }: ResultModalProps) {
  const isDemotion = result.endReason === 'demotion';
  const comment = isDemotion ? result.rank.demotionComment : result.rank.comment;
  const shareUrl = buildXShareUrl({
    score: result.score,
    rankTitle: result.rank.title,
    maxCombo: result.maxCombo,
    endReason: result.endReason,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/80 px-4 py-4"
    >
      <div className="w-full max-w-md border-2 border-[#1E293B] bg-[#FAF8F2] px-5 py-5 shadow-[6px_6px_0_rgba(0,0,0,0.5)] sm:px-7 sm:py-6">
        {/* Header Verdict */}
        <div className="border-b-2 border-[#1E293B] pb-3 text-center">
          <div className="text-xs font-bold tracking-widest text-[#64748B]">
            {isDemotion ? '懲戒辞令通知書' : '人事査定報告書'}
          </div>
          <h2
            id="result-title"
            className={`mt-1 text-2xl font-black tracking-tight sm:text-3xl ${
              isDemotion ? 'text-[#B91C1C]' : 'text-[#141A1F]'
            }`}
          >
            {isDemotion ? '左遷エンド（始末書3枚）' : '定時退社・業務完了'}
          </h2>
        </div>

        {/* Promotion Rank Stamp Box */}
        <div className="mt-4 flex items-center justify-between border border-[#D5D1C5] bg-white px-4 py-3">
          <div>
            <div className="text-xs font-semibold text-[#64748B]">
              出世ランク査定
              {result.isNewRecord && (
                <span className="ml-2 font-black text-[#C8281E]">新記録更新！</span>
              )}
            </div>
            <div
              data-testid="result-rank"
              className="mt-0.5 text-2xl font-black text-[#C8281E] sm:text-3xl"
            >
              {result.rank.title}
            </div>
          </div>

          {/* Vermilion Rank Seal */}
          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill="#FFF5F5" stroke="#C8281E" strokeWidth="3.5" />
            <circle cx="32" cy="32" r="23" fill="none" stroke="#C8281E" strokeWidth="1" />
            <text
              x="32"
              y="37"
              textAnchor="middle"
              fill="#C8281E"
              fontSize="16"
              fontWeight="900"
            >
              {isDemotion ? '左遷' : '昇進'}
            </text>
          </svg>
        </div>

        {/* Deadpan One-line Corporate Comment */}
        <p className="mt-3 text-xs font-medium leading-relaxed text-[#334155] sm:text-sm">
          {comment}
        </p>

        {/* Core 4 Stats Grid (Score, Max Combo, Total Stamps, Accuracy) */}
        <dl className="mt-4 grid grid-cols-2 gap-2.5 border-y border-[#D5D1C5] py-3">
          <div className="flex flex-col">
            <dt className="text-[11px] font-semibold text-[#64748B]">最終スコア</dt>
            <dd
              data-testid="result-score"
              className="text-xl font-black text-[#141A1F] tabular-nums"
            >
              {result.score.toLocaleString('ja-JP')}点
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[11px] font-semibold text-[#64748B]">最大コンボ</dt>
            <dd
              data-testid="result-max-combo"
              className="text-xl font-black text-[#141A1F] tabular-nums"
            >
              {result.maxCombo}連続
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[11px] font-semibold text-[#64748B]">押印総数</dt>
            <dd
              data-testid="result-stamps"
              className="text-lg font-bold text-[#1E293B] tabular-nums"
            >
              {result.totalStamps}回
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-[11px] font-semibold text-[#64748B]">正確率</dt>
            <dd
              data-testid="result-accuracy"
              className="text-lg font-bold text-[#1E293B] tabular-nums"
            >
              {result.accuracy}%
            </dd>
          </div>
        </dl>

        {/* Actions: Retry + Share on X + Title */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="min-h-[46px] w-full border-2 border-[#7F1D1D] bg-[#C8281E] px-5 py-2.5 text-sm font-black tracking-wide text-white shadow-[3px_3px_0_#7F1D1D] transition-transform hover:bg-[#B32219] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            もう一度業務に挑戦
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              data-testid="x-share-link"
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-center border-2 border-[#0F172A] bg-[#0F172A] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1E293B] sm:text-sm"
            >
              Xで結果を共有
            </a>
            <button
              type="button"
              onClick={onBackToTitle}
              className="min-h-[44px] border border-[#94A3B8] bg-white px-3 py-2 text-xs font-bold text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:text-sm"
            >
              タイトルへ戻る
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
