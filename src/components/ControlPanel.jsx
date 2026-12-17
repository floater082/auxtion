import { useEffect, useState } from 'react'
import {
  getAuctioneerStatus,
  getBidStepConfig,
} from '../logic/aiBidding.js'
import { getItemSizeLabel } from '../logic/auctionEngine.js'
import { NoxMoney, NoxText } from './NoxIcon.jsx'

function CornerStuds() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
    </>
  )
}

export default function ControlPanel({
  item,
  currentBid,
  highestBidder,
  remainingMs,
  status,
  commentary,
  resolutionBanner,
  bidInput,
  bidAutoBumpKey = 0,
  warning,
  lookoutWarning = false,
  raidTriggered = false,
  raidSubPhase = null,
  storageFullMessage = null,
  hasAppraiser = false,
  onResetBidInput,
  onOpenDossier,
  onQuickAdd,
  onSubmitBid,
  onSkipLot,
  onEscape,
}) {
  const [isAutoBumped, setIsAutoBumped] = useState(false)

  useEffect(() => {
    if (!bidAutoBumpKey) return undefined
    setIsAutoBumped(true)
    const timerId = window.setTimeout(() => {
      setIsAutoBumped(false)
    }, 200)
    return () => window.clearTimeout(timerId)
  }, [bidAutoBumpKey])

  const isLive = status === 'live'
  const isStorageFull = Boolean(storageFullMessage)
  const canBidNow = isLive && !isStorageFull
  const { minIncrement, quickSteps } = getBidStepConfig(currentBid)
  const minBid = currentBid + minIncrement
  const parsedBid = Number.parseInt(bidInput, 10)
  const displayBid = Number.isFinite(parsedBid) && parsedBid > 0 ? parsedBid : minBid
  const canReset = canBidNow && displayBid > minBid

  useEffect(() => {
    if (!canReset) return undefined
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const active = document.activeElement
      const tag = active?.tagName?.toUpperCase()
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        active?.isContentEditable
      ) {
        return
      }
      if (
        event.key === 'Backspace' ||
        event.key === 'r' ||
        event.key === 'R'
      ) {
        event.preventDefault()
        onResetBidInput?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canReset, onResetBidInput])
  const isLeading = highestBidder === 'player'
  const auctioneer = getAuctioneerStatus(remainingMs, status, highestBidder)
  const isPoliceTakedown = raidTriggered && raidSubPhase === 'takedown'
  const isLargeItem =
    item?.storageLocation === 'garage' || item?.size === 'large'
  const isWallItem = item?.storageLocation === 'wall'
  const sizeBadgeLabel = isLargeItem
    ? '대형'
    : isWallItem
      ? '벽면'
      : getItemSizeLabel(item.size)

  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (!canBidNow) return
    onSubmitBid()
  }

  const phaseBadgeClass =
    auctioneer.phase === 'raid' || auctioneer.phase === 'twice'
      ? 'border-[#C94A4A] text-[#C94A4A]'
      : auctioneer.phase === 'sold'
        ? 'border-[#4E8C7D] text-[#4E8C7D]'
        : auctioneer.phase === 'once'
          ? 'border-[#F0CE86] text-[#F0CE86]'
          : 'border-[#8F6B32] text-[#E8DFC8]'

  const leaderText =
    highestBidder === 'player'
      ? '내 최고가'
      : highestBidder
        ? '익명 선두'
        : '입찰 대기'

  return (
    <div className="relative z-20 shrink-0 px-3 pb-3 sm:px-5 sm:pb-4">
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5">
        {/* 망꾼 경고 배너 (초 숫자 절대 미표시) */}
        {lookoutWarning && !raidTriggered && (
          <div className="pixel-dialogue-frame flex flex-wrap items-center justify-between gap-3 border-[#C94A4A] bg-[#3D1419]/95 px-5 py-2.5 text-xs font-bold text-[#E8DFC8]">
            <span className="text-[#F0CE86]">
              망꾼 신호: 입구에 경찰이 접근 중입니다
            </span>
            <span className="text-[11px] text-[#E8DFC8]/90">
              붉은 [도주] 버튼으로 안전하게 빠져나가십시오
            </span>
          </div>
        )}

        {/* 무대 아래쪽 1줄 경매 진행자 / 경찰 제압 대사창 (약 1.8배 넉넉한 높이·여백, 글씨·2px 테두리 유지) */}
        <div
          className={`pixel-dialogue-frame flex min-h-[54px] items-center justify-between gap-4 px-5 py-3.5 text-xs ${
            isPoliceTakedown
              ? 'border-[#C94A4A] bg-[#3D1419]/95 text-[#E8DFC8]'
              : raidTriggered
                ? 'border-[#C94A4A] bg-[#18171C]/95 text-[#F0CE86]'
                : 'bg-[#0D0E12]/92 text-[#E8DFC8]'
          }`}
        >
          <div className="min-w-0 truncate">
            {isPoliceTakedown ? (
              <>
                <span className="mr-2 font-bold text-[#C94A4A]">경찰:</span>
                <span className="font-bold text-[#E8DFC8]">
                  &quot;전원 움직이지 마! 현장 압수한다!&quot;
                </span>
              </>
            ) : (
              <>
                <span className="mr-2.5 text-[11px] font-bold text-[#C99D4E]">
                  경매사
                </span>
                <span className={raidTriggered ? 'font-bold text-[#E8DFC8]' : ''}>
                  “<NoxText text={commentary} />”
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span
              className={`border-2 px-2.5 py-1 text-[11px] font-bold ${
                highestBidder === 'player'
                  ? 'border-[#4E8C7D] text-[#4E8C7D]'
                  : 'border-[#8F6B32]/60 text-[#E8DFC8]/75'
              }`}
            >
              {leaderText}
            </span>
            <span
              className={`border-2 bg-[#18171C] px-2.5 py-1 text-[11px] font-bold ${phaseBadgeClass}`}
            >
              <NoxText text={resolutionBanner || auctioneer.text} />
            </span>
            <span className="w-10 text-right text-[11px] text-[#F0CE86]">
              {isLive ? `${(remainingMs / 1000).toFixed(1)}s` : '0.0s'}
            </span>
          </div>
        </div>

        {/* 하단 물품·입찰 조작 패널 (약 1.8배 넉넉한 여백·입력창·버튼 크기, 글씨 크기 및 2px 테두리 유지) */}
        <footer className="pixel-wood-frame px-5 py-5 sm:px-7 sm:py-6">
          <CornerStuds />

          <form
            onSubmit={handleFormSubmit}
            className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-5"
          >
            {/* 좌측: 출품 물품명 + [소형]/[대형] 태그 + 시작가 + 1줄 출처 설명 (실시간 경매 중 클릭 시 서류 다시 보기) */}
            <div
              role={isLive ? 'button' : undefined}
              tabIndex={isLive ? 0 : undefined}
              onClick={() => {
                if (!isLive) return
                onOpenDossier?.()
              }}
              onKeyDown={(e) => {
                if (!isLive) return
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onOpenDossier?.()
                }
              }}
              title={isLive ? '클릭하여 출품 서류를 다시 확인합니다.' : undefined}
              className={`-m-1.5 min-w-0 border border-transparent p-1.5 transition-colors lg:max-w-sm lg:flex-1 ${
                isLive
                  ? 'cursor-pointer hover:border-[#D4AF37]/80 hover:bg-[#1B1712]'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    isLargeItem
                      ? 'border-[#F0CE86] bg-[#36271E] text-[#F0CE86]'
                      : isWallItem
                        ? 'border-[#C99D4E] bg-[#2A1F18] text-[#F0CE86]'
                        : 'border-[#8F6B32]/70 bg-[#18171C] text-[#E8DFC8]/80'
                  }`}
                >
                  [{sizeBadgeLabel}]
                </span>
                <h2 className="min-w-0 truncate text-sm font-bold text-[#F0CE86]">
                  {item.name}
                </h2>
                <span className="shrink-0 text-[11px] text-[#E8DFC8]/60">
                  시작 <NoxMoney amount={item.startingPrice} />
                </span>
                {isLive && (
                  <span className="ml-auto shrink-0 border border-[#8F6B32]/80 bg-[#18171C] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#D4AF37]">
                    [서류 보기]
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#E8DFC8]/85">
                {hasAppraiser && item.appraiserDescription
                  ? item.appraiserDescription
                  : item.description}
              </p>
            </div>

            {/* 중앙: 읽기 전용 예정 입찰가 표시창 + 동적 구간 증액 버튼 + 최소 입찰가/경고 */}
            <div className="flex flex-col gap-2 lg:w-auto">
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  aria-label="예정 입찰가"
                  className={`flex h-12 w-44 select-none items-center justify-between gap-1.5 border-2 bg-[#0D0E12] px-2.5 text-xs font-bold transition-colors duration-150 sm:w-52 sm:px-3 ${
                    canBidNow ? '' : 'opacity-45'
                  } ${
                    isAutoBumped
                      ? 'border-[#FFF3B0] text-[#FFF3B0]'
                      : 'border-[#8F6B32] text-[#E8DFC8]'
                  }`}
                >
                  <span className="min-w-0 truncate">
                    <NoxMoney amount={displayBid} />
                  </span>
                  <button
                    type="button"
                    disabled={!canReset}
                    onClick={() => onResetBidInput?.()}
                    title="최소 입찰가로 초기화 (Backspace / R)"
                    className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold leading-none transition-colors ${
                      canReset
                        ? 'cursor-pointer border-[#C99D4E] bg-[#1D1916] text-[#F0CE86] hover:border-[#F0CE86] hover:bg-[#2A2218]'
                        : 'cursor-not-allowed border-[#8F6B32]/50 bg-[#141316] text-[#E8DFC8]/60 opacity-35'
                    }`}
                  >
                    초기화
                  </button>
                </div>

                {quickSteps.map((step) => (
                  <button
                    key={step}
                    type="button"
                    disabled={!canBidNow}
                    onClick={() => onQuickAdd(step)}
                    className="pixel-btn h-12 min-w-[78px] cursor-pointer whitespace-nowrap border-2 border-[#8F6B32] bg-[#272226] px-3.5 py-3 text-[11px] font-bold text-[#E8DFC8] hover:border-[#F0CE86] hover:text-[#F0CE86] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    +<NoxMoney amount={step} />
                  </button>
                ))}
              </div>

              <div className="flex min-h-4 flex-wrap items-center justify-between gap-3 text-[11px]">
                {isStorageFull ? (
                  <span className="font-bold text-[#C94A4A]">
                    {storageFullMessage}
                  </span>
                ) : (
                  <>
                    <span className="text-[#E8DFC8]/65">
                      최소 입찰가:{' '}
                      <strong className="text-[#F0CE86]">
                        <NoxMoney amount={minBid} />
                      </strong>
                    </span>
                    {warning && (
                      <span className="font-bold text-[#C94A4A]">
                        <NoxText text={warning} />
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* 우측: [입찰], [넘기기], 망꾼 경고 시 크림슨 [도주] */}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="submit"
                disabled={!canBidNow}
                className="pixel-btn h-12 min-w-[116px] flex-1 cursor-pointer border-2 border-[#F0CE86] bg-[#C99D4E] px-7 py-3 text-xs font-bold text-[#0D0E12] hover:bg-[#F0CE86] disabled:cursor-not-allowed disabled:border-[#272226] disabled:bg-[#272226] disabled:text-[#E8DFC8]/35 lg:flex-none"
              >
                입찰
              </button>

              <button
                type="button"
                disabled={!isLive || isLeading || lookoutWarning}
                onClick={onSkipLot}
                title={
                  lookoutWarning
                    ? '단속 접근 중에는 [도주] 버튼으로 이탈하십시오.'
                    : isLeading
                      ? '현재 최고 입찰자이므로 넘길 수 없습니다.'
                      : '이번 물품 입찰을 포기하고 빠르게 다음 물품으로 이동합니다.'
                }
                className="pixel-btn h-12 min-w-[104px] flex-1 cursor-pointer border-2 border-[#5C4330] bg-[#18171C] px-6 py-3 text-xs font-bold text-[#E8DFC8] hover:border-[#C99D4E] disabled:cursor-not-allowed disabled:border-[#272226] disabled:text-[#E8DFC8]/30 lg:flex-none"
              >
                넘기기
              </button>

              {lookoutWarning && (
                <button
                  type="button"
                  disabled={status === 'raided'}
                  onClick={onEscape}
                  className="pixel-btn animate-escape-pulse h-12 min-w-[110px] flex-1 cursor-pointer border-2 border-[#F0CE86] bg-[#C94A4A] px-7 py-3 text-xs font-bold text-[#E8DFC8] hover:bg-[#B8353B] disabled:cursor-not-allowed disabled:opacity-45 lg:flex-none"
                >
                  도주
                </button>
              )}
            </div>
          </form>
        </footer>
      </div>
    </div>
  )
}
