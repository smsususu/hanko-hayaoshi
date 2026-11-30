interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onBackToTitle }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/75 px-4"
    >
      <div className="w-full max-w-xs border-2 border-[#1E293B] bg-[#FAF8F2] p-6 shadow-[6px_6px_0_rgba(0,0,0,0.45)]">
        <h2
          id="pause-title"
          className="border-b border-[#D5D1C5] pb-3 text-center text-xl font-black text-[#141A1F]"
        >
          一時離席（休憩中）
        </h2>
        <p className="mt-3 text-center text-xs font-medium text-[#475569]">
          決裁タイマーは停止しています。
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] w-full border-2 border-[#7F1D1D] bg-[#C8281E] px-4 py-2.5 text-sm font-black text-white shadow-[2px_2px_0_#7F1D1D] hover:bg-[#B32219] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            業務を再開する
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full border border-[#334155] bg-white px-4 py-2.5 text-sm font-bold text-[#1E293B] hover:bg-[#F1F5F9]"
          >
            最初からやり直す
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="min-h-[44px] w-full border border-[#CBD5E1] bg-[#F1EFE7] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#E7E3D7]"
          >
            タイトルへ戻る
          </button>
        </div>
      </div>
    </div>
  );
}
