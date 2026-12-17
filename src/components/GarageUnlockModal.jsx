import { GARAGE_UNLOCK_COST } from '../logic/dayMarket.js'
import { NoxMoney } from './NoxIcon.jsx'

function CornerStuds() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 bg-[#F2DC9B]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#F2DC9B]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#F2DC9B]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 bg-[#F2DC9B]"
      />
    </>
  )
}

function PixelLockIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 10 12"
      width="16"
      height="19"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pixel-art shrink-0 ${className}`}
    >
      <rect x="3" y="0" width="4" height="1" fill="currentColor" />
      <rect x="2" y="1" width="1" height="4" fill="currentColor" />
      <rect x="7" y="1" width="1" height="4" fill="currentColor" />
      <rect x="1" y="5" width="8" height="7" fill="currentColor" />
      <rect x="4" y="7" width="2" height="2" fill="#0D0E12" />
      <rect x="4" y="9" width="2" height="2" fill="#0D0E12" />
    </svg>
  )
}

/**
 * 지하 비밀 창고(벙커) 개방 모달
 * - 개방 비용 ₦12,000, 현재 보유 자금, 대기 중인 대형 물품 목록 표시
 * - 자금 부족 시 개방 버튼 비활성화 및 "자금이 부족합니다." 표시
 */
export default function GarageUnlockModal({
  cash,
  pendingLargeItems = [],
  onUnlock,
  onClose,
}) {
  const canAfford = cash >= GARAGE_UNLOCK_COST

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="garage-unlock-title"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.74)' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="pixel-gold-frame relative w-full max-w-md bg-[#15171F] p-6 text-[#EAE3D2]"
        onClick={(e) => e.stopPropagation()}
      >
        <CornerStuds />

        <div className="flex items-center justify-between border-b-2 border-[#36271E] pb-3">
          <div className="flex items-center gap-2.5">
            <PixelLockIcon className="text-[#F2DC9B]" />
            <div>
              <p className="text-[10px] tracking-[0.2em] text-[#C99D4E]">
                UNDERGROUND BUNKER
              </p>
              <h2
                id="garage-unlock-title"
                className="text-base font-bold text-[#F2DC9B]"
              >
                지하 비밀 창고 개방
              </h2>
            </div>
          </div>
          <span className="border-2 border-[#C94A4A] bg-[#3D1419] px-2 py-0.5 text-[10px] font-bold text-[#EAE3D2]">
            잠김
          </span>
        </div>

        <p className="mt-4 break-keep text-xs leading-relaxed text-[#EAE3D2]/85">
          대형 조각상, 공룡 화석, 클래식카 등 일반 진열장에 들어가지 않는{' '}
          <strong className="text-[#F2DC9B]">[대형]</strong> 수집품을 최대{' '}
          <strong className="text-[#F2DC9B]">2점</strong>까지 수납하고 시세에
          맞춰 거래할 수 있는 지하 콘크리트 벙커입니다.
        </p>

        {/* 비용 및 보유 자금 */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="border-2 border-[#36271E] bg-[#0D0E12] p-3">
            <div className="text-[10px] text-[#B8B0A0]">개방 비용</div>
            <div className="mt-1 text-sm font-bold text-[#F2DC9B]">
              <NoxMoney amount={GARAGE_UNLOCK_COST} />
            </div>
          </div>

          <div className="border-2 border-[#36271E] bg-[#0D0E12] p-3">
            <div className="text-[10px] text-[#B8B0A0]">현재 보유 자금</div>
            <div
              className={`mt-1 text-sm font-bold ${
                canAfford ? 'text-[#4E8C7D]' : 'text-[#C94A4A]'
              }`}
            >
              <NoxMoney amount={cash} />
            </div>
          </div>
        </div>

        {/* 대기 중인 대형 물품 목록 */}
        {pendingLargeItems.length > 0 && (
          <div className="mt-4 border-2 border-[#C94A4A]/80 bg-[#3D1419]/45 p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#F2DC9B]">
              <span>수납 대기 중인 대형 물품</span>
              <span>{pendingLargeItems.length}점</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs">
              {pendingLargeItems.map((entry) => (
                <li
                  key={entry.instanceId}
                  className="flex items-center justify-between gap-2 border-b border-dashed border-[#6E5438]/50 pb-1 last:border-b-0 last:pb-0"
                >
                  <span className="min-w-0 truncate text-[#EAE3D2]">
                    {entry.item.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-[#E3BE72]">
                    낙찰가 <NoxMoney amount={entry.paidPrice} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-[#EAE3D2]/75">
              개방 즉시 대기 중인 물품이 비밀 창고 단상에 자동으로 수납됩니다.
            </p>
          </div>
        )}

        {!canAfford && (
          <p className="mt-3 text-center text-xs font-bold text-[#C94A4A]">
            자금이 부족합니다.
          </p>
        )}

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            disabled={!canAfford}
            onClick={onUnlock}
            className="pixel-btn flex-1 cursor-pointer border-2 border-[#F2DC9B] bg-[#C99D4E] px-4 py-2.5 text-xs font-bold text-[#0D0E12] hover:bg-[#F2DC9B] disabled:cursor-not-allowed disabled:border-[#4A3728] disabled:bg-[#272226] disabled:text-[#B8B0A0]/40"
          >
            <NoxMoney amount={GARAGE_UNLOCK_COST} /> 지불하고 개방
          </button>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn cursor-pointer border-2 border-[#6E5438] bg-[#2A1F18] px-5 py-2.5 text-xs font-bold text-[#EAE3D2] hover:border-[#C99D4E]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
