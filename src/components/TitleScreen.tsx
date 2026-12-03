import type { HighScoreRecord } from '../game/types';

interface TitleScreenProps {
  highScore: HighScoreRecord | null;
  onStart: () => void;
}

export function TitleScreen({ highScore, onStart }: TitleScreenProps) {
  return (
    <main className="fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-5 sm:py-8">
      {/* Top quiet corporate ledger header */}
      <div className="flex w-full max-w-md items-center justify-between text-xs font-semibold tracking-wide text-[#D7E0DC]">
        <span>総務部 決裁査定システム</span>
        <span className="tabular-nums">制限時間 90秒 ・ 始末書3枚で左遷</span>
      </div>

      {/* Central Hero Plaque — serious Japanese corporate approval dossier aesthetic */}
      <section className="flex w-full max-w-md flex-col items-center rounded-sm border-2 border-[#1F272B] bg-[#FAF8F2] px-5 py-6 shadow-[6px_6px_0_rgba(15,24,20,0.45)] sm:px-7 sm:py-7">
        {/* Custom Inline SVG Hanko Emblem & Title Lockup */}
        <div className="flex flex-col items-center text-center">
          <svg
            viewBox="0 0 88 88"
            className="mb-3 h-16 w-16 sm:h-20 sm:w-20"
            aria-hidden="true"
          >
            {/* Outer hanko vermilion ring */}
            <circle cx="44" cy="44" r="40" fill="#FFF7F6" stroke="#C8281E" strokeWidth="5" />
            <circle cx="44" cy="44" r="33" fill="none" stroke="#C8281E" strokeWidth="1.5" />
            {/* Horizontal corporate stamp dividers */}
            <line x1="13" y1="30" x2="75" y2="30" stroke="#C8281E" strokeWidth="2" />
            <line x1="13" y1="58" x2="75" y2="58" stroke="#C8281E" strokeWidth="2" />
            <text
              x="44"
              y="24"
              textAnchor="middle"
              fill="#C8281E"
              fontSize="12"
              fontWeight="800"
            >
              専決
            </text>
            <text
              x="44"
              y="50"
              textAnchor="middle"
              fill="#C8281E"
              fontSize="21"
              fontWeight="900"
            >
              承認
            </text>
            <text
              x="44"
              y="72"
              textAnchor="middle"
              fill="#C8281E"
              fontSize="11"
              fontWeight="800"
            >
              上司印
            </text>
          </svg>

          <h1 className="text-balance text-2xl font-black tracking-tight text-[#141A1F] sm:text-3xl">
            上司のハンコ早押し
          </h1>
          <p className="mt-1.5 text-xs font-medium text-[#4A5560] sm:text-sm">
            光る瞬間に書類へ直接タップ。理不尽な妨害を捌き、出世を掴め。
          </p>
        </div>

        {/* High Score & Rank Readout (clean ledger strip, zero pills) */}
        <div
          data-testid="title-highscore"
          className="mt-4 flex w-full items-center justify-between border-y border-[#D5D1C5] py-2.5 text-sm"
        >
          <span className="font-semibold text-[#475569]">最高査定記録</span>
          {highScore ? (
            <div className="flex items-baseline gap-2 font-bold text-[#141A1F] tabular-nums">
              <span className="text-base text-[#C8281E]">{highScore.bestRankTitle}</span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                /
              </span>
              <span className="text-base">{highScore.bestScore.toLocaleString('ja-JP')}点</span>
            </div>
          ) : (
            <span className="text-xs font-medium text-[#64748B]">未査定（初出社）</span>
          )}
        </div>

        {/* 3-Step How to Play */}
        <ol className="mt-4 w-full space-y-2 text-left text-xs leading-relaxed text-[#263038] sm:text-sm">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-[#1E293B] text-[11px] font-bold text-white tabular-nums">
              1
            </span>
            <span>
              <strong>押印欄が光る瞬間</strong>に書類そのものをタップして承認印を押す。連続成功でコンボ倍率が上昇。早すぎ・遅すぎは<strong>ズレ印</strong>になり、コンボが途切れる。
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-[#C8281E] text-[11px] font-bold text-white tabular-nums">
              2
            </span>
            <span>
              <strong>裏向き書類（白紙の裏面）は押さずに見送る</strong>。押さずにいれば時間切れで自動的に流れ、コンボは維持される（押すと始末書+1、3枚で左遷）。赤の至急書類は高得点＆コンボ+3。
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-[#B45309] text-[11px] font-bold text-white tabular-nums">
              3
            </span>
            <span>
              朱肉が薄くなると得点半減。右下の<strong>インク補充</strong>で回復しよう。課長の手は書類を隠す・ずらすだけ（判定は光のタイミング基準）。部長通過中は全てが止まり、制限時間も進まないので焦らなくてよい。
            </span>
          </li>
        </ol>

        {/* Primary Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="mt-5 flex min-h-[48px] w-full items-center justify-center border-2 border-[#7F1D1D] bg-[#C8281E] px-6 py-3 text-base font-black tracking-wider text-white shadow-[3px_3px_0_#7F1D1D] transition-transform hover:bg-[#B32219] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8281E]"
        >
          業務開始
        </button>
      </section>

      {/* Flat borderless bottom control hint */}
      <p className="text-center text-xs font-medium text-[#C9D5CF]">
        書類タップ / Space で押印 · 朱肉ボタンでインク補充 · P で一時停止
      </p>
    </main>
  );
}
