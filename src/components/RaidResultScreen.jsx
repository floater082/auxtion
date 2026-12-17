import { NoxMoney } from './NoxIcon.jsx'

export default function RaidResultScreen({
  day,
  raidResult,
  cash,
  hasInventory = false,
  onContinue,
}) {
  const isBankrupt = cash <= 0 && !hasInventory

  return (
    <main className="relative z-20 flex flex-1 items-center justify-center px-4 py-6 text-[#E8DFC8]">
      <div className="pixel-gold-frame w-full max-w-lg border-[#C94A4A] bg-[#18171C]/95 p-6">
        <span className="inline-block border-2 border-[#C94A4A] bg-[#3D1419] px-2.5 py-0.5 text-xs font-bold text-[#F0CE86]">
          POLICE RAID · DAY {day}
        </span>

        <h2 className="mt-3 text-xl font-bold text-[#E8DFC8]">
          경찰 단속에 적발되었습니다
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#E8DFC8]/75">
          출입구가 봉쇄되어 오늘 밤 낙찰받은 물품을 전부 압수당하고 현장 벌금이
          부과되었습니다.
        </p>

        <div className="mt-4 border-2 border-[#36271E] bg-[#0D0E12]/90 p-3.5">
          <div className="flex items-center justify-between text-xs text-[#E8DFC8]/70">
            <span className="font-bold">압수된 물품</span>
            <span>{raidResult.confiscatedItems.length}점</span>
          </div>

          {raidResult.confiscatedItems.length === 0 ? (
            <p className="mt-2 text-xs text-[#E8DFC8]/50">
              압수된 물품은 없습니다.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {raidResult.confiscatedItems.map((entry) => (
                <li
                  key={entry.item.lotKey || entry.item.id}
                  className="flex items-center justify-between border-b border-dashed border-[#272226] pb-1.5 text-xs last:border-b-0 last:pb-0"
                >
                  <span className="text-[#E8DFC8]">{entry.item.name}</span>
                  <span className="font-bold text-[#C94A4A]">
                    압수 (-<NoxMoney amount={entry.paidPrice} />)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="border-2 border-[#36271E] bg-[#0D0E12]/90 p-3">
            <div className="text-[11px] text-[#E8DFC8]/55">차감 벌금</div>
            <div className="mt-1 text-base font-bold text-[#C94A4A]">
              -<NoxMoney amount={raidResult.fine} />
            </div>
          </div>

          <div className="border-2 border-[#36271E] bg-[#0D0E12]/90 p-3">
            <div className="text-[11px] text-[#E8DFC8]/55">남은 자금</div>
            <div
              className={`mt-1 text-base font-bold ${
                isBankrupt ? 'text-[#C94A4A]' : 'text-[#F0CE86]'
              }`}
            >
              <NoxMoney amount={Math.max(0, cash)} />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="pixel-btn mt-5 w-full cursor-pointer border-2 border-[#F0CE86] bg-[#C99D4E] py-3 text-sm font-bold text-[#0D0E12] hover:bg-[#F0CE86]"
        >
          {isBankrupt ? '최종 결과 확인' : '낮 서재로 이동'}
        </button>
      </div>
    </main>
  )
}
