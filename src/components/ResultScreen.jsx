import { useEffect, useState } from 'react'
import {
  MAX_DAYS,
  TARGET_CASH,
} from '../logic/auctionEngine.js'
import { playGameClearSound } from '../logic/sound.js'
import { NoxMoney } from './NoxIcon.jsx'
import PixelReceiptEdge from './PixelReceiptEdge.jsx'
import TransactionReceiptModal from './TransactionReceiptModal.jsx'

export default function ResultScreen({
  outcome,
  day,
  cash,
  stats,
  transactionLog = [],
  onRestart,
}) {
  const [showReceipt, setShowReceipt] = useState(false)
  const isClear = outcome === 'clear'
  const isBankrupt = outcome === 'bankrupt'
  const isDeath = outcome === 'death'

  useEffect(() => {
    if (isClear) {
      playGameClearSound()
    }
  }, [isClear])

  const statusLabel = isClear
    ? '클리어'
    : isDeath
      ? '사망 (게임 오버)'
      : isBankrupt
        ? '파산 (게임 오버)'
        : '목표 미달 (게임 오버)'

  const headline = isClear ? 'CLEAR' : 'GAME OVER'

  const subtitle = isClear
    ? '목표자금을 달성했습니다.'
    : isDeath
      ? '목숨을 잃었습니다.'
      : isBankrupt
        ? '모든 돈을 잃었습니다.'
        : '목표를 달성하지 못했습니다.'

  const safeStats = stats || {
    totalWonCount: 0,
    fakeBoughtCount: 0,
    stolenTradedCount: 0,
    escapeCount: 0,
    raidCaughtCount: 0,
  }

  const accentBorder = isClear ? 'border-[#4E8C7D]' : 'border-[#C94A4A]'
  const accentText = isClear ? 'text-[#4E8C7D]' : 'text-[#C94A4A]'

  const rows = [
    { label: '클리어 여부', value: statusLabel, valueClass: accentText },
    {
      label: '진행 일수',
      value: `${day} / ${MAX_DAYS}일`,
      valueClass: 'text-[#E8DFC8]',
    },
    {
      label: '목표 금액',
      value: <NoxMoney amount={TARGET_CASH} />,
      valueClass: 'text-[#E8DFC8]/75',
    },
    {
      label: '총 낙찰 횟수',
      value: `${safeStats.totalWonCount}회`,
      valueClass: 'text-[#E8DFC8]',
    },
    {
      label: '위작에 속은 횟수',
      value: `${safeStats.fakeBoughtCount}회`,
      valueClass:
        safeStats.fakeBoughtCount > 0 ? 'text-[#C94A4A]' : 'text-[#E8DFC8]',
    },
    {
      label: '위험 장물 거래 횟수',
      value: `${safeStats.stolenTradedCount ?? 0}회`,
      valueClass:
        (safeStats.stolenTradedCount ?? 0) > 0
          ? 'text-[#F0CE86]'
          : 'text-[#E8DFC8]',
    },
    {
      label: '단속 도주 성공 횟수',
      value: `${safeStats.escapeCount}회`,
      valueClass:
        safeStats.escapeCount > 0 ? 'text-[#4E8C7D]' : 'text-[#E8DFC8]',
    },
    {
      label: '단속 적발 횟수',
      value: `${safeStats.raidCaughtCount}회`,
      valueClass:
        safeStats.raidCaughtCount > 0 ? 'text-[#C94A4A]' : 'text-[#E8DFC8]',
    },
  ]

  return (
    <main className="relative z-20 flex h-screen w-screen items-center justify-center overflow-y-auto px-4 py-6 text-[#E8DFC8]">
      <div className="w-full max-w-md">
        <div>
          <div
            className={`border-2 border-b-0 bg-[#18171C]/95 p-6 shadow-[0_0_0_2px_#0D0E12] ${accentBorder}`}
          >
            <div className="border-b-2 border-dashed border-[#8F6B32]/50 pb-4 text-center">
              <h1
                className={`text-2xl font-bold tracking-[0.12em] sm:text-3xl ${
                  isClear ? 'text-[#4E8C7D]' : 'text-[#C94A4A]'
                }`}
              >
                {headline}
              </h1>
              {subtitle && (
                <p
                  className={`mt-1.5 text-xs font-bold ${
                    isClear ? 'text-[#FFFFFF]' : 'text-[#E8DFC8]/90'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>

            <div className="mt-4 border-2 border-[#36271E] bg-[#0D0E12] px-4 py-3 text-center">
              <div className="text-[11px] text-[#E8DFC8]/60">최종 자산</div>
              <div
                className={`mt-1 text-3xl font-bold ${
                  isClear ? 'text-[#F0CE86]' : 'text-[#C94A4A]'
                }`}
              >
                <NoxMoney amount={Math.max(0, cash)} />
              </div>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-dashed border-[#272226] pb-1.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[#E8DFC8]/70">{row.label}</dt>
                  <dd className={`font-bold ${row.valueClass}`}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <PixelReceiptEdge
            fill="#18171C"
            border={isClear ? '#4E8C7D' : '#C94A4A'}
          />
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn flex-1 cursor-pointer border-2 border-[#F0CE86] bg-[#C99D4E] py-3 text-sm font-bold text-[#0D0E12] hover:bg-[#F0CE86]"
          >
            다시 시작
          </button>
          <button
            type="button"
            onClick={() => setShowReceipt(true)}
            className="pixel-btn flex-1 cursor-pointer border-2 border-[#C99D4E] bg-[#36271E] py-3 text-sm font-bold text-[#F0CE86] hover:bg-[#5C4330]"
          >
            RECEIPT
          </button>
        </div>
      </div>

      {showReceipt && (
        <TransactionReceiptModal
          transactions={transactionLog}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </main>
  )
}
