import { useState } from 'react'
import { getItemStatusLabel } from '../logic/auctionEngine.js'
import {
  calculateCollectorOffer,
  getCategoryName,
  getItemCategoryId,
  getItemCollectorCategory,
} from '../logic/dayMarket.js'
import { getShowcaseSlotPercent } from '../logic/itemSizing.js'
import DaySceneFrame from './DaySceneFrame.jsx'
import IlsuLoanCard from './IlsuLoanCard.jsx'
import ItemArtwork from './ItemArtwork.jsx'
import { NoxMoney, NoxText } from './NoxIcon.jsx'

// /assets/day_study.png 실측 사물 클릭 좌표
const STUDY_HOTSPOTS = [
  {
    id: 'cabinet',
    label: '[진열장]',
    style: { left: '32%', top: '5%', width: '36%', height: '51%' },
    tagPos: { left: '50%', top: '8.5%' },
  },
  {
    id: 'newspaper',
    label: '[조간신문]',
    style: { left: '14%', top: '62.5%', width: '22%', height: '18%' },
    tagPos: { left: '25%', top: '59%' },
  },
  {
    id: 'phone',
    label: '[전화기 & 명함]',
    style: { left: '38%', top: '56%', width: '31.5%', height: '23%' },
    tagPos: { left: '53.7%', top: '53%' },
  },
  {
    id: 'invitation',
    label: '[경매 초대장]',
    style: { left: '70%', top: '69%', width: '13%', height: '11.5%' },
    tagPos: { left: '76.5%', top: '65.5%' },
  },
]

// 서재 중앙 유리 진열장 내부 6칸 정밀 좌표 (좌열 중심 42.5%, 우열 중심 57.5%)
const MINI_CABINET_SLOTS = [
  { left: '36.2%', top: '13.5%', width: '12.6%', height: '12.0%' },
  { left: '51.2%', top: '13.5%', width: '12.6%', height: '12.0%' },
  { left: '36.2%', top: '27.5%', width: '12.6%', height: '12.0%' },
  { left: '51.2%', top: '27.5%', width: '12.6%', height: '12.0%' },
  { left: '36.2%', top: '41.5%', width: '12.6%', height: '12.0%' },
  { left: '51.2%', top: '41.5%', width: '12.6%', height: '12.0%' },
]

// 커튼과 우측 황동 스탠드에 가려지지 않은 좌·우 나무 벽 패널 노출 영역(clip-path)
// 마우스가 커튼·스탠드 위에 있을 때는 벽면 작품 호버/클릭이 작동하지 않도록 정밀 마스킹
const WALL_EXPOSED_MASKS = [
  {
    slotIndex: 0,
    label: '좌측 벽면 작품',
    clipPath:
      'polygon(17.0% 0%, 31.2% 0%, 31.2% 56%, 8.4% 56%, 7.4% 50%, 10.6% 40%, 13.3% 30%, 15.6% 20%, 16.5% 10%)',
    tagPos: { left: '23.2%', top: '10.5%' },
  },
  {
    slotIndex: 1,
    label: '우측 벽면 작품',
    clipPath:
      'polygon(68.8% 0%, 83.0% 0%, 83.8% 10%, 84.5% 20%, 86.2% 30%, 86.5% 35%, 77.2% 38%, 74.4% 42%, 72.3% 46%, 72.3% 56%, 68.8% 56%)',
    tagPos: { left: '76.8%', top: '10.5%' },
  },
]

// 실물 크기(cm) 비례 계산: 102cm(item_03 메릴린) = 가로 12.8% / 세로 22.76% (16:9 보정)
// 안쪽 모서리를 중앙 진열장 옆(x=30.5% / x=69.5%)에 고정하고 바깥쪽(커튼 방향)으로 비례 확장
function getWallArtworkBoxStyle(item, slotIndex) {
  const realW = item?.realWidthCm || 102
  const realH = item?.realHeightCm || 102
  const widthPct = (realW / 102) * 12.8
  const heightPct = (realH / 102) * 22.76
  const topPct = Math.max(4, 32 - heightPct / 2)

  if (slotIndex === 0) {
    return {
      right: '69.5%',
      top: `${topPct.toFixed(2)}%`,
      width: `${widthPct.toFixed(2)}%`,
      height: `${heightPct.toFixed(2)}%`,
    }
  }

  return {
    left: '69.5%',
    top: `${topPct.toFixed(2)}%`,
    width: `${widthPct.toFixed(2)}%`,
    height: `${heightPct.toFixed(2)}%`,
  }
}

function SmallLockIcon() {
  return (
    <svg
      viewBox="0 0 10 12"
      width="11"
      height="13"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pixel-art shrink-0"
    >
      <rect x="3" y="0" width="4" height="1" fill="currentColor" />
      <rect x="2" y="1" width="1" height="4" fill="currentColor" />
      <rect x="7" y="1" width="1" height="4" fill="currentColor" />
      <rect x="1" y="5" width="8" height="7" fill="currentColor" />
      <rect x="4" y="7" width="2" height="3" fill="#0D0E12" />
    </svg>
  )
}

// 서재 중앙 전화기 수화기 제거 패치(clip-path) 및 3프레임 수화기 안착 좌표 (2720x1530 기준)
const STUDY_PHONE_PATCH_CLIP = 'inset(55% 40% 22% 37%)'
const STUDY_HANDSET_STYLE = {
  left: '37.4%',
  top: '49.2%',
  width: '24.8%',
  zIndex: 16,
}

export default function DayStudyCanvas({
  day = 1,
  isFinalDawn = false,
  inventory = [],
  wallItems = [null, null],
  dailyMarket,
  collectorRequest,
  notice,
  wallSaleMsg = '',
  isGarageUnlocked = false,
  garageCount = 0,
  pendingLargeItems = [],
  loanState = null,
  loanCardPhase = 'hidden',
  incomingBuybackStatus = null,
  phoneRingFrame = 0,
  onSelectObject,
  onSelectWallSound,
  onSellWallGeneral,
  onSellWallCollector,
  onClickGarage,
  onFinalizeDawn,
  onCloseLoanCard,
  onOpenLoanCard,
}) {
  const isPhoneRinging = incomingBuybackStatus === 'ringing'
  const isPhoneAnswered = incomingBuybackStatus === 'answered'
  const [hoveredId, setHoveredId] = useState(null)
  const [hoveredWallSlot, setHoveredWallSlot] = useState(null)
  const [selectedWallSlot, setSelectedWallSlot] = useState(null)
  const [hoveredLoanCard, setHoveredLoanCard] = useState(false)

  const showDockedLoanCard =
    Boolean(loanState?.cardDocked) &&
    !loanState?.loanUsed &&
    day <= 10

  const rawHoveredSpot = STUDY_HOTSPOTS.find((s) => s.id === hoveredId)
  const hoveredSpot =
    rawHoveredSpot && isFinalDawn && rawHoveredSpot.id === 'invitation'
      ? { ...rawHoveredSpot, label: '[최종 정산]' }
      : rawHoveredSpot
  const selectedWallEntry =
    selectedWallSlot !== null ? wallItems[selectedWallSlot] || null : null

  const wallCatId = selectedWallEntry
    ? getItemCategoryId(selectedWallEntry.item)
    : null
  const wallCatName = wallCatId ? getCategoryName(wallCatId) : ''

  const wallCollectorOffer = (() => {
    if (!selectedWallEntry || !collectorRequest) return null
    if (!collectorRequest.contacted || collectorRequest.fulfilled) return null
    if (selectedWallEntry.item.status === 'fake') return null
    if (
      getItemCollectorCategory(selectedWallEntry.item) !==
      collectorRequest.collectorCategory
    ) {
      return null
    }
    return calculateCollectorOffer(selectedWallEntry.item)
  })()

  const pendingNotice =
    !isGarageUnlocked && pendingLargeItems.length > 0
      ? `비밀 창고를 개방해야 [${pendingLargeItems[0].item.name}] 을 수납할 수 있습니다.`
      : null

  return (
    <DaySceneFrame bgSrc="./assets/day_study.png" isFinalDawn={isFinalDawn}>
      {/* 1) 서재 중앙 유리 진열장 내부 6칸 (실측 realMaxCm 기반 slotPercent 비율, 받침대 코드 제거) */}
      {MINI_CABINET_SLOTS.map((slotStyle, idx) => {
        const entry = inventory[idx]
        if (!entry || !entry.item) return null
        const slotPct = getShowcaseSlotPercent(entry.item)
        return (
          <div
            key={entry.instanceId}
            style={slotStyle}
            className="pointer-events-none absolute z-10"
          >
            <div
              style={{
                left: '6%',
                width: '88%',
                bottom: '14%',
                height: '82%',
              }}
              className="absolute flex items-end justify-center"
            >
              <div
                style={{
                  width: `${slotPct.toFixed(2)}%`,
                  height: `${slotPct.toFixed(2)}%`,
                }}
                className="flex items-end justify-center"
              >
                <ItemArtwork item={entry.item} objectPosition="bottom" />
              </div>
            </div>
          </div>
        )
      })}

      {/* 2) 좌·우 벽면 대형 회화 전시 레이어 (z-12: 실물 cm 비례, 호버/선택 금색 테두리도 커튼 z-15 뒤로 자연스럽게 가려짐) */}
      {[0, 1].map((slotIdx) => {
        const entry = wallItems[slotIdx]
        if (!entry || !entry.item) return null
        const boxStyle = getWallArtworkBoxStyle(entry.item, slotIdx)
        const isSel = selectedWallSlot === slotIdx
        const isHov = hoveredWallSlot === slotIdx
        return (
          <div
            key={entry.instanceId}
            style={boxStyle}
            className={`pointer-events-none absolute z-12 flex items-center justify-center drop-shadow-[3px_4px_0_rgba(13,14,18,0.65)] transition-colors ${
              isSel || isHov
                ? 'border-2 border-[#F2DC9B] shadow-[0_0_0_2px_rgba(13,14,18,0.7)]'
                : 'border-2 border-transparent'
            }`}
          >
            <ItemArtwork item={entry.item} objectPosition="center" />
          </div>
        )
      })}

      {/* 3) 전경 가림 레이어 (zIndex: 15 — 좌·우 붉은 커튼, 우측 황동 스탠드, 책상 전경이 벽면 그림과 금색 테두리 위로 겹침) */}
      <img
        src="./assets/day_study_fg.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{ zIndex: 15 }}
        className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
      />

      {/* 3-2) 찌라시가 책상에 놓인 상태(day_study_red.png): 하단 책상 영역(60% 아래)만 클리핑해 day_study_fg.png 위에 덮어씌움 */}
      {showDockedLoanCard && (
        <img
          src="./assets/day_study_red.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ zIndex: 16, clipPath: 'inset(60% 0 0 0)' }}
          className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
        />
      )}

      {/* 3-3) 수신 전화 울림/통화 중: 중앙 전화기 영역만 clip-path로 잘라 수화기 없는 받침대 패치 오버레이 */}
      {(isPhoneRinging || isPhoneAnswered) && (
        <img
          src="./assets/phone/study_base_no_handset.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ zIndex: 16, clipPath: STUDY_PHONE_PATCH_CLIP }}
          className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
        />
      )}

      {/* 3-4) 수신 전화 울림 중(ringing): 3프레임 픽셀 수화기 진동 스프라이트 (3장 동시 마운트 후 visibility 전환으로 70ms 깜빡임·재요청 원천 차단) */}
      {isPhoneRinging &&
        [0, 1, 2].map((frame) => (
          <img
            key={`study-handset-${frame}`}
            src={`./assets/phone/study_handset_${frame}.png`}
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{
              ...STUDY_HANDSET_STYLE,
              visibility: phoneRingFrame === frame ? 'visible' : 'hidden',
            }}
            className="pixel-art pointer-events-none absolute select-none"
          />
        ))}

      {/* 4) 벽면 작품 투명 클릭/호버 히트박스 (z-20: 실제 그림 크기와 동일하되 커튼·스탠드 바깥 노출 영역만 마스킹) */}
      {WALL_EXPOSED_MASKS.map((mask) => {
        const entry = wallItems[mask.slotIndex]
        if (!entry || !entry.item) return null
        const boxStyle = getWallArtworkBoxStyle(entry.item, mask.slotIndex)
        return (
          <div
            key={`wall-hit-mask-${mask.slotIndex}`}
            style={{ clipPath: mask.clipPath }}
            className="pointer-events-none absolute inset-0 z-20"
          >
            <button
              type="button"
              aria-label={`${mask.label}: ${entry.item.name}`}
              onMouseEnter={() => setHoveredWallSlot(mask.slotIndex)}
              onMouseLeave={() => setHoveredWallSlot(null)}
              onClick={() => {
                onSelectWallSound?.()
                setSelectedWallSlot(mask.slotIndex)
              }}
              style={boxStyle}
              className="pointer-events-auto absolute cursor-pointer border-0 bg-transparent"
            />
          </div>
        )
      })}

      {/* 5) 기존 4개 사물 투명 클릭 영역 (z-20) */}
      {STUDY_HOTSPOTS.map((spot) => {
        const isHovered = hoveredId === spot.id
        return (
          <button
            key={spot.id}
            type="button"
            aria-label={spot.label}
            onMouseEnter={() => setHoveredId(spot.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => {
              setSelectedWallSlot(null)
              onSelectObject(spot.id)
            }}
            style={spot.style}
            className={`absolute z-20 cursor-pointer bg-transparent transition-colors ${
              isHovered
                ? 'border-2 border-[#F2DC9B] bg-[#F2DC9B]/10 shadow-[0_0_0_2px_rgba(13,14,18,0.65)]'
                : 'border-2 border-transparent'
            }`}
          />
        )
      })}

      {/* 5-2) day_study_red.png 배경에 그려진 찌라시 위 투명 클릭 영역 (대출 완료 또는 Day 11 이상 시 제거) */}
      {showDockedLoanCard && (
        <button
          type="button"
          aria-label="찌라시 자세히 보기"
          onMouseEnter={() => setHoveredLoanCard(true)}
          onMouseLeave={() => setHoveredLoanCard(false)}
          onClick={() => {
            setSelectedWallSlot(null)
            onOpenLoanCard?.()
          }}
          style={{
            left: '83.0%',
            top: '74.2%',
            width: '7.1%',
            height: '6.1%',
            zIndex: 25,
          }}
          className={`absolute cursor-pointer bg-transparent transition-colors ${
            hoveredLoanCard
              ? 'border-2 border-[#FFE600] bg-[#FFE600]/10 shadow-[0_0_0_2px_rgba(13,14,18,0.75)]'
              : 'border-2 border-transparent'
          }`}
        />
      )}

      {!hoveredSpot && hoveredLoanCard && showDockedLoanCard && (
        <div
          style={{
            left: '86.5%',
            top: '71.0%',
            fontSize: 'clamp(9px, 1.05cqw, 14px)',
          }}
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border-2 border-[#FFE600] bg-[#0D0E12]/95 px-[0.7cqw] py-[0.2cqw] font-bold text-[#FFE600] shadow-[2px_2px_0_#0D0E12]"
        >
          [찌라시]
        </div>
      )}

      {/* 찌라시 팝업 광고 모달(zoomed): 우측 상단 X 닫기 버튼만 배치 */}
      {loanCardPhase === 'zoomed' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="찌라시 확인"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.74)' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-[440px]">
            <button
              type="button"
              aria-label="찌라시 닫기"
              onClick={onCloseLoanCard}
              className="pixel-btn absolute -top-3.5 -right-3.5 z-20 flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-[#FFE600] bg-[#141010] text-sm font-bold text-[#FFE600] shadow-[3px_3px_0_#0D0E12] hover:bg-[#FFE600] hover:text-[#141010]"
            >
              X
            </button>
            <IlsuLoanCard variant="full" />
          </div>
        </div>
      )}

      {/* 호버된 사물 또는 벽면 작품 픽셀 이름표 (z-30) */}
      {hoveredSpot && (
        <div
          style={{
            left: hoveredSpot.tagPos.left,
            top: hoveredSpot.tagPos.top,
            fontSize: 'clamp(10px, 1.25cqw, 16px)',
          }}
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border-2 border-[#C99D4E] bg-[#0D0E12]/95 px-[0.8cqw] py-[0.25cqw] font-bold text-[#F2DC9B] shadow-[2px_2px_0_#0D0E12]"
        >
          {hoveredSpot.label}
        </div>
      )}

      {!hoveredSpot &&
        hoveredWallSlot !== null &&
        wallItems[hoveredWallSlot]?.item && (
          <div
            style={{
              left: WALL_EXPOSED_MASKS[hoveredWallSlot].tagPos.left,
              top: WALL_EXPOSED_MASKS[hoveredWallSlot].tagPos.top,
              fontSize: 'clamp(9px, 1.05cqw, 14px)',
            }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap border-2 border-[#C99D4E] bg-[#0D0E12]/95 px-[0.7cqw] py-[0.2cqw] font-bold text-[#F2DC9B] shadow-[2px_2px_0_#0D0E12]"
          >
            [{wallItems[hoveredWallSlot].item.name}]
          </div>
        )}

      {/* 우측 붉은 커튼 가장자리 중앙 높이: ▶ 비밀 창고 이동/개방 버튼 (z-30: 커튼·그림보다 항상 상단) */}
      <button
        type="button"
        onClick={() => {
          setSelectedWallSlot(null)
          onClickGarage()
        }}
        style={{
          right: '1.6%',
          top: '46%',
          transform: 'translateY(-50%)',
          fontSize: 'clamp(9.5px, 1.1cqw, 14.5px)',
        }}
        className={`pixel-btn absolute z-30 flex cursor-pointer flex-col items-end gap-[0.25cqw] whitespace-nowrap border-2 bg-[#0D0E12]/92 px-[0.85cqw] py-[0.55cqw] font-bold shadow-[3px_3px_0_#0D0E12] transition-colors ${
          !isGarageUnlocked && pendingLargeItems.length > 0
            ? 'border-[#C94A4A] text-[#F2DC9B] hover:border-[#F2DC9B] hover:bg-[#3D1419]'
            : 'border-[#C99D4E] text-[#F2DC9B] hover:border-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]'
        }`}
      >
        {!isGarageUnlocked && pendingLargeItems.length > 0 && (
          <span
            style={{ fontSize: 'clamp(8px, 0.85cqw, 11px)' }}
            className="animate-pulse absolute -top-[0.65cqw] -left-[0.55cqw] border border-[#F2DC9B] bg-[#C94A4A] px-[0.4cqw] py-[0.08cqw] font-bold leading-tight text-[#EAE3D2]"
          >
            ! {pendingLargeItems.length}
          </span>
        )}

        <span className="flex items-center gap-[0.35cqw]">
          {!isGarageUnlocked && <SmallLockIcon />}
          <span>▶ 비밀 창고</span>
        </span>
        <span
          style={{ fontSize: 'clamp(8px, 0.82cqw, 10.5px)' }}
          className={isGarageUnlocked ? 'text-[#4E8C7D]' : 'text-[#C94A4A]'}
        >
          {isGarageUnlocked ? `보관 ${garageCount}/2` : '[잠김]'}
        </span>
      </button>

      {/* 하단 바 우측 끝 작은 별 마크 가림 (#0D0E12) */}
      <div
        aria-hidden="true"
        style={{ left: '93.8%', top: '89.8%', width: '3.4%', height: '7.0%' }}
        className="pointer-events-none absolute z-20 bg-[#0D0E12]"
      />

      {/* 하단 금빛 테두리 바 내부 (z-30: 벽면 작품 선택 시 시세·판매 패널 / 미선택 시 서재 안내창) */}
      <div
        style={{
          left: '3.5%',
          top: '89.8%',
          width: '93.0%',
          height: '7.0%',
        }}
        className="absolute z-30 flex items-center justify-between gap-[1cqw] overflow-hidden bg-[#0D0E12] px-[1.1cqw] text-[#EAE3D2]"
      >
        {selectedWallEntry ? (
          <>
            <div className="flex h-full min-w-0 flex-1 flex-col justify-center overflow-hidden">
              <div
                style={{ fontSize: 'clamp(9px, 1.05cqw, 14px)' }}
                className="flex items-center gap-[0.5cqw] overflow-hidden whitespace-nowrap"
              >
                <span className="truncate font-bold text-[#F2DC9B]">
                  {selectedWallEntry.item.name}
                </span>
                <span className="shrink-0 text-[#B8B0A0]">
                  · {wallCatName}
                </span>
                <span
                  className={`shrink-0 font-bold ${
                    selectedWallEntry.item.status === 'fake'
                      ? 'text-[#C94A4A]'
                      : selectedWallEntry.item.riskLevel === 'dangerous'
                        ? 'text-[#E3BE72]'
                        : 'text-[#4E8C7D]'
                  }`}
                >
                  [
                  {getItemStatusLabel(
                    selectedWallEntry.item.status,
                    selectedWallEntry.item.riskLevel,
                  )}
                  ]
                </span>
                {selectedWallEntry.item.status === 'genuine' &&
                  selectedWallEntry.item.riskLevel === 'dangerous' && (
                    <span
                      style={{ fontSize: 'clamp(7.5px, 0.8cqw, 10.5px)' }}
                      className="shrink-0 border border-[#C94A4A] bg-[#3D1419] px-[0.3cqw] font-bold text-[#EAE3D2]"
                    >
                      단속 위험
                    </span>
                  )}
              </div>

              <div
                style={{ fontSize: 'clamp(8.5px, 0.95cqw, 13px)' }}
                className="mt-[0.1cqw] flex items-center gap-[0.75cqw] overflow-hidden whitespace-nowrap"
              >
                <span className="text-[#B8B0A0]">
                  낙찰가:{' '}
                  <strong className="text-[#EAE3D2]">
                    <NoxMoney amount={selectedWallEntry.paidPrice} />
                  </strong>
                </span>
              </div>
            </div>

            <div
              style={{ fontSize: 'clamp(8.5px, 0.95cqw, 12.5px)' }}
              className="flex h-full shrink-0 items-center justify-end gap-[0.5cqw] py-[0.25cqw]"
            >
              <button
                type="button"
                onClick={() => {
                  onSellWallGeneral?.(selectedWallSlot)
                  setSelectedWallSlot(null)
                }}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#F2DC9B] bg-[#C99D4E] px-[0.75cqw] font-bold text-[#0D0E12] hover:bg-[#F2DC9B]"
              >
                {selectedWallEntry.item.status === 'fake'
                  ? '위작 처분'
                  : '브로커 판매'}
              </button>

              {wallCollectorOffer !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onSellWallCollector?.(selectedWallSlot, wallCollectorOffer)
                    setSelectedWallSlot(null)
                  }}
                  className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#4E8C7D] bg-[#4E8C7D] px-[0.75cqw] font-bold text-[#0D0E12] hover:border-[#EAE3D2] hover:bg-[#EAE3D2]"
                >
                  수집가 판매 (<NoxMoney amount={wallCollectorOffer} />)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onSelectWallSound?.()
                  setSelectedWallSlot(null)
                }}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#6E5438] bg-[#2A1F18] px-[0.7cqw] font-bold text-[#EAE3D2] hover:border-[#C99D4E]"
              >
                선택 해제
              </button>
            </div>
          </>
        ) : (
          <div
            style={{ fontSize: 'clamp(10px, 1.3cqw, 17px)' }}
            className="flex w-full items-center justify-between gap-[1.5cqw] overflow-hidden"
          >
            <div className="min-w-0 truncate">
              {hoveredSpot ? (
                `${hoveredSpot.label}을(를) 클릭하여 확인합니다.`
              ) : hoveredLoanCard && showDockedLoanCard ? (
                '[찌라시]를 클릭하여 확인합니다.'
              ) : hoveredWallSlot !== null &&
                wallItems[hoveredWallSlot]?.item ? (
                `벽면 작품 [${wallItems[hoveredWallSlot].item.name}]을(를) 클릭하여 확인합니다.`
              ) : pendingNotice ? (
                <span className="font-bold text-[#F2DC9B]">
                  <NoxText text={pendingNotice} />
                </span>
              ) : (
                <NoxText
                  text={wallSaleMsg || notice || '조사할 사물을 선택하세요.'}
                />
              )}
            </div>
            <div className="flex shrink-0 items-center gap-[0.8cqw]">
              <div className="font-bold text-[#F2DC9B]">
                보관함 {inventory.length}/6
                {wallItems.filter(Boolean).length > 0
                  ? ` · 벽면 ${wallItems.filter(Boolean).length}/2`
                  : ''}
              </div>
              {isFinalDawn && (
                <button
                  type="button"
                  onClick={onFinalizeDawn}
                  style={{ fontSize: 'clamp(9px, 1.05cqw, 14px)' }}
                  className="pixel-btn cursor-pointer whitespace-nowrap border-2 border-[#F2DC9B] bg-[#C99D4E] px-[0.9cqw] py-[0.22cqw] font-bold text-[#0D0E12] hover:bg-[#F2DC9B]"
                >
                  최종 정산하기
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </DaySceneFrame>
  )
}
