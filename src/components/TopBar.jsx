import { MAX_DAYS, TARGET_CASH } from '../logic/auctionEngine.js'
import { formatDebtDueLabel } from '../logic/loanSystem.js'
import {
  ICON_EYE,
  ICON_SPEAKER_OFF,
  ICON_SPEAKER_ON,
  OPERA_PALETTE,
  PALETTE,
} from '../sprites/pixelArt.js'
import { NoxMoney } from './NoxIcon.jsx'
import PixelSprite from './PixelSprite.jsx'

export default function TopBar({
  day,
  phase,
  studyView = 'main',
  isFinalDawn = false,
  cash,
  loanState = null,
  hasLookout = false,
  lookoutWarning = false,
  isMuted = false,
  onToggleMute,
  onCashBadgeClick,
}) {
  const phaseLabel =
    phase === 'night'
      ? '밤 · 경매'
      : phase === 'day'
        ? isFinalDawn
          ? studyView === 'garage'
            ? '새벽 · 비밀 창고'
            : '새벽 · 서재'
          : studyView === 'garage'
            ? '낮 · 비밀 창고'
            : '낮 · 서재'
        : phase === 'raid'
          ? '경찰 단속'
          : '지하 암시장'

  const isLowCash = cash <= 2000

  const eyeColorMap = lookoutWarning
    ? { C: OPERA_PALETTE.sirenRed, N: OPERA_PALETTE.dark0 }
    : { C: OPERA_PALETTE.jade, N: OPERA_PALETTE.dark0 }

  return (
    <header className="relative z-30 shrink-0 border-b-2 border-[#C99D4E]/75 bg-[#0D0E12]/90 px-3 py-1.5 sm:px-5">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        {/* 좌측: [DAY X/14] 낮 · 서재 (또는 밤 · 경매) */}
        <div className="flex items-center gap-2">
          <span className="border-2 border-[#C99D4E] bg-[#15171F] px-2 py-0.5 text-xs font-bold tracking-wider text-[#F2DC9B]">
            DAY {day}/{MAX_DAYS}
          </span>
          <span className="text-[11px] text-[#EAE3D2]/80">{phaseLabel}</span>
        </div>

        {/* 우측: 목표 ₦500,000, [자금 ₦XX,XXX], [부채 배지], 망꾼 눈 아이콘, 음소거 아이콘 */}
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden text-[11px] text-[#B8B0A0] sm:inline">
            목표 <NoxMoney amount={TARGET_CASH} />
          </span>

          <div
            onClick={onCashBadgeClick}
            className="flex items-baseline gap-1.5 border-2 border-[#C99D4E]/80 bg-[#15171F] px-2.5 py-0.5 select-none"
          >
            <span className="text-[10px] text-[#B8B0A0]">자금</span>
            <span
              className={`text-xs font-bold sm:text-sm ${
                isLowCash ? 'text-[#C94A4A]' : 'text-[#F2DC9B]'
              }`}
            >
              <NoxMoney amount={cash} />
            </span>
          </div>

          {loanState?.status === 'active' && loanState.principal > 0 && (
            <div
              title="사채 원금 및 상환 만기"
              className="flex items-baseline gap-1.5 border-2 border-[#C94A4A] bg-[#3D1419] px-2 py-0.5 text-[11px] font-bold text-[#F2DC9B] select-none"
            >
              <span className="text-[#EAE3D2]">
                부채 <NoxMoney amount={loanState.principal} />
              </span>
              <span className="text-[#FFE600]">
                · {formatDebtDueLabel(day, loanState.dueDay)}
              </span>
            </div>
          )}

          {hasLookout && (
            <span
              title={lookoutWarning ? '망꾼 경고 발동 중' : '망꾼 배치 완료'}
              className={`inline-flex items-center justify-center border-2 bg-[#15171F] p-0.5 ${
                lookoutWarning
                  ? 'animate-lookout-shake border-[#C94A4A]'
                  : 'border-[#4E8C7D]'
              }`}
            >
              <PixelSprite
                grid={ICON_EYE}
                colorMap={eyeColorMap}
                scale={2}
                label={lookoutWarning ? '망꾼 경고' : '망꾼 활성'}
              />
            </span>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? '소리 켜기' : '음소거'}
            aria-label={isMuted ? '소리 켜기' : '음소거'}
            className="pixel-btn inline-flex cursor-pointer items-center justify-center border-2 border-[#C99D4E]/80 bg-[#15171F] p-0.5 hover:border-[#F2DC9B]"
          >
            <PixelSprite
              grid={isMuted ? ICON_SPEAKER_OFF : ICON_SPEAKER_ON}
              colorMap={PALETTE}
              scale={2}
            />
          </button>
        </div>
      </div>
    </header>
  )
}
