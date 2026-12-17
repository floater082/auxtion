import { useEffect } from 'react'
import { NoxMoney } from './NoxIcon.jsx'
import PixelReceiptEdge from './PixelReceiptEdge.jsx'

/**
 * 게임 종료(클리어 / 파산 / 14일 목표 미달 / 사망) 화면에서 여는 거래 영수증 모달
 * - 오직 일차, 거래 구분(구매 / 판매·경로), 물품명, 실제 거래가(₦)만 시간순으로 출력
 * - 시작가, 기준가, 진품/위작 여부는 절대 노출하지 않음
 */
export default function TransactionReceiptModal({
  transactions = [],
  onClose,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-receipt-title"
      style={{ backgroundColor: 'rgba(6, 7, 11, 0.84)' }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 text-left text-[#E8DFC8]"
    >
      <div
        className="w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-2 border-b-0 border-[#C99D4E] bg-[#18171C] p-5 shadow-[0_0_0_2px_#0D0E12]">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#8F6B32]/60 pb-3">
            <div>
              <p className="text-[10px] tracking-[0.22em] text-[#C99D4E]">
                TRANSACTION RECEIPT
              </p>
              <h2
                id="transaction-receipt-title"
                className="mt-0.5 text-lg font-bold text-[#F0CE86]"
              >
                거래 영수증
              </h2>
            </div>
            <span className="border border-[#8F6B32] bg-[#0D0E12] px-2 py-0.5 text-[11px] font-bold text-[#E8DFC8]/85">
              총 {transactions.length}건
            </span>
          </div>

          <div className="mt-3 max-h-[55vh] overflow-y-auto pr-1">
            {transactions.length === 0 ? (
              <div className="border border-dashed border-[#36271E] bg-[#0D0E12] px-4 py-8 text-center text-xs text-[#B8B0A0]">
                기록된 거래 내역이 없습니다.
              </div>
            ) : (
              <ul className="space-y-2 text-xs">
                {transactions.map((tx) => {
                  const isBuy = tx.type === 'BUY'
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 border-b border-dashed border-[#272226] pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="font-bold text-[#C99D4E]">
                            DAY {tx.day}
                          </span>
                          <span
                            className={`border px-1.5 py-0.2 font-bold ${
                              isBuy
                                ? 'border-[#8F6B32] bg-[#272226] text-[#F0CE86]'
                                : 'border-[#4E8C7D] bg-[#0D0E12] text-[#4E8C7D]'
                            }`}
                          >
                            {isBuy ? '구매' : `판매 · ${tx.channel || '브로커'}`}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-bold text-[#E8DFC8]">
                          {tx.itemName}
                        </p>
                      </div>

                      <div
                        className={`shrink-0 text-right font-bold ${
                          isBuy ? 'text-[#E8DFC8]' : 'text-[#4E8C7D]'
                        }`}
                      >
                        {isBuy ? '-' : '+'}
                        <NoxMoney amount={tx.price} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn mt-4 w-full cursor-pointer border-2 border-[#C99D4E] bg-[#36271E] py-2 text-xs font-bold text-[#E8DFC8] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
          >
            닫기
          </button>
        </div>

        <PixelReceiptEdge fill="#18171C" border="#C99D4E" />
      </div>
    </div>
  )
}
