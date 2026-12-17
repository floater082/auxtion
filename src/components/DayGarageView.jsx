import { useState } from 'react'
import { getItemStatusLabel } from '../logic/auctionEngine.js'
import {
  MAX_GARAGE_SLOTS,
  calculateCollectorOffer,
  getCategoryName,
  getItemCategoryId,
  getItemCollectorCategory,
} from '../logic/dayMarket.js'
import { getGarageItemBox } from '../logic/itemSizing.js'
import DaySceneFrame from './DaySceneFrame.jsx'
import ItemArtwork from './ItemArtwork.jsx'
import { NoxMoney, NoxText } from './NoxIcon.jsx'

// /assets/day_garage.png 좌·우 2개 콘크리트 전시 단상 실측 좌표
// 각 단상 윗면 중앙이 슬롯 하단에서 20% 위(화면 전체 y ≈ 65%)에 맞춰 대형 물품이 자연스럽게 안착
const GARAGE_SLOT_RECTS = [
  {
    slotIndex: 0,
    label: '좌측 대형 단상',
    style: { left: '3.5%', top: '34%', width: '33%', height: '39%' },
  },
  {
    slotIndex: 1,
    label: '우측 대형 단상',
    style: { left: '63.5%', top: '34%', width: '33%', height: '39%' },
  },
]

export default function DayGarageView({
  isFinalDawn = false,
  garageItems = [null, null],
  dailyMarket,
  collectorRequest,
  saleMessage,
  onSelectSlotSound,
  onSellGeneral,
  onSellCollector,
  onBackToStudy,
}) {
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [hoveredSlot, setHoveredSlot] = useState(null)

  const occupiedCount = garageItems.filter(Boolean).length
  const selectedEntry =
    selectedSlot !== null ? garageItems[selectedSlot] || null : null

  const selectedCategoryId = selectedEntry
    ? getItemCategoryId(selectedEntry.item)
    : null
  const selectedCategoryName = selectedCategoryId
    ? getCategoryName(selectedCategoryId)
    : ''

  // 비밀 수집가 매입 가능 여부 (오늘 통화 완료 + 미마감 + 위작 아님 + 수집가 8개 카테고리 일치)
  const collectorOffer = (() => {
    if (!selectedEntry || !collectorRequest) return null
    if (!collectorRequest.contacted || collectorRequest.fulfilled) return null
    if (selectedEntry.item.status === 'fake') return null
    if (
      getItemCollectorCategory(selectedEntry.item) !==
      collectorRequest.collectorCategory
    ) {
      return null
    }
    return calculateCollectorOffer(selectedEntry.item)
  })()

  const handleSelectSlot = (slotIdx) => {
    const entry = garageItems[slotIdx]
    if (!entry) return
    onSelectSlotSound()
    setSelectedSlot(slotIdx)
  }

  return (
    <DaySceneFrame bgSrc="./assets/day_garage.png" isFinalDawn={isFinalDawn}>
      {/* 화면 왼쪽 가장자리 중앙 높이: ◀ 서재로 복귀 버튼 */}
      <button
        type="button"
        onClick={onBackToStudy}
        style={{
          left: '1.6%',
          top: '46%',
          transform: 'translateY(-50%)',
          fontSize: 'clamp(10px, 1.15cqw, 15px)',
        }}
        className="pixel-btn absolute z-30 flex cursor-pointer items-center gap-[0.4cqw] whitespace-nowrap border-2 border-[#C99D4E] bg-[#0D0E12]/92 px-[0.9cqw] py-[0.55cqw] font-bold text-[#F2DC9B] shadow-[3px_3px_0_#0D0E12] hover:border-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
      >
        <span>◀</span>
        <span>서재로</span>
      </button>

      {/* 좌측(슬롯 0) · 우측(슬롯 1) 콘크리트 전시 단상 클릭 영역 */}
      {GARAGE_SLOT_RECTS.map(({ slotIndex, label, style }) => {
        const entry = garageItems[slotIndex] || null
        const isSelected = Boolean(entry && selectedSlot === slotIndex)
        const isHovered = hoveredSlot === slotIndex
        const status = entry?.item?.status
        const riskLevel = entry?.item?.riskLevel
        const badgeStyle =
          status === 'fake'
            ? 'border-[#C94A4A] text-[#C94A4A]'
            : riskLevel === 'dangerous'
              ? 'border-[#E3BE72] text-[#E3BE72]'
              : 'border-[#4E8C7D] text-[#4E8C7D]'

        return (
          <button
            key={`garage-slot-${slotIndex}`}
            type="button"
            aria-label={entry ? `${label}: ${entry.item.name}` : `${label} (비어 있음)`}
            onMouseEnter={() => setHoveredSlot(slotIndex)}
            onMouseLeave={() => setHoveredSlot(null)}
            onClick={() => handleSelectSlot(slotIndex)}
            style={style}
            className={`absolute z-20 overflow-visible bg-transparent text-left transition-colors ${
              entry ? 'cursor-pointer' : 'cursor-default'
            } ${
              isSelected
                ? 'border-2 border-[#F2DC9B] bg-[#F2DC9B]/8 shadow-[0_0_0_2px_rgba(13,14,18,0.65)]'
                : entry && isHovered
                  ? 'border-2 border-[#C99D4E]/80 bg-[#F2DC9B]/5'
                  : 'border-2 border-transparent'
            }`}
          >
            {entry ? (
              <>
                {/* 좌측 상단 단상 라벨 + 우측 상단 감정 배지 */}
                <span
                  style={{ fontSize: 'clamp(8px, 0.9cqw, 12px)' }}
                  className="pointer-events-none absolute top-[3%] left-[3%] z-20 border border-[#6E5438] bg-[#0D0E12]/88 px-[0.45cqw] py-[0.15cqw] font-bold text-[#F2DC9B]"
                >
                  [대형]
                </span>

                <span
                  style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
                  className={`pointer-events-none absolute top-[3%] right-[3%] z-20 border bg-[#0D0E12]/90 px-[0.55cqw] py-[0.15cqw] font-bold leading-none ${badgeStyle}`}
                >
                  [{getItemStatusLabel(status, riskLevel)}]
                </span>

                {/* 콘크리트 단상 윗면 중앙(bottom: 20%)에 대형 6종 4단계 체급 적용 (티라노 머리·꼬리 잘림 방지를 위해 overflow: visible) */}
                {(() => {
                  const box = getGarageItemBox(entry.item)
                  return (
                    <div
                      style={{
                        left: '50%',
                        bottom: `${box.bottomPct}%`,
                        width: `${box.widthPct}%`,
                        height: `${box.heightPct}%`,
                        maxHeight: `${box.maxHeightPct}%`,
                        transform: 'translateX(-50%)',
                        overflow: 'visible',
                      }}
                      className="pointer-events-none absolute z-10 flex items-end justify-center overflow-visible"
                    >
                      <ItemArtwork
                        item={entry.item}
                        objectPosition="bottom"
                        className="max-h-full max-w-full"
                      />
                    </div>
                  )
                })()}

                {/* 단상 앞쪽 이름표 (기본 화면 가격/시세 미표시 — 물품명만 깔끔하게 중앙 표기) */}
                <div
                  style={{
                    bottom: '2%',
                    fontSize: 'clamp(9px, 1.0cqw, 13.5px)',
                  }}
                  className="pointer-events-none absolute inset-x-[4%] z-20 flex items-center justify-center border border-[#C99D4E]/75 bg-[#0D0E12]/90 px-[0.6cqw] py-[0.2cqw]"
                >
                  <span className="min-w-0 truncate font-bold text-[#EAE3D2]">
                    {entry.item.name}
                  </span>
                </div>
              </>
            ) : (
              /* 비어 있는 단상: 배경을 가리지 않고 호버 시 은은한 안내 툴팁만 표시 */
              isHovered && (
                <div
                  style={{
                    left: '50%',
                    top: '56%',
                    transform: 'translate(-50%, -50%)',
                    fontSize: 'clamp(9px, 1.05cqw, 14px)',
                  }}
                  className="pointer-events-none absolute z-20 whitespace-nowrap border-2 border-[#C99D4E]/75 bg-[#0D0E12]/90 px-[0.8cqw] py-[0.3cqw] text-[#EAE3D2]/90 shadow-[2px_2px_0_#0D0E12]"
                >
                  비어 있는 대형 전시 단상
                </div>
              )
            )}
          </button>
        )
      })}

      {/* 하단 바 우측 끝 작은 별 마크 가림 (#0D0E12) */}
      <div
        aria-hidden="true"
        style={{ left: '93.8%', top: '89.8%', width: '3.4%', height: '7.0%' }}
        className="pointer-events-none absolute z-20 bg-[#0D0E12]"
      />

      {/* 하단 금빛 테두리 검은색 프레임 내부 영역 */}
      <div
        style={{
          left: '3.5%',
          top: '89.8%',
          width: '93.0%',
          height: '7.0%',
        }}
        className="absolute z-30 flex items-center justify-between gap-[1cqw] overflow-hidden bg-[#0D0E12] px-[1.1cqw]"
      >
        {selectedEntry ? (
          <>
            {/* 좌측: 물품명, 카테고리, 상태 배지, 낙찰가 (오늘 시세 판매가·등락률은 진열장/벽면과 동일하게 숨김) */}
            <div className="flex h-full min-w-0 flex-1 flex-col justify-center overflow-hidden">
              <div
                style={{ fontSize: 'clamp(9px, 1.05cqw, 14px)' }}
                className="flex items-center gap-[0.55cqw] overflow-hidden whitespace-nowrap"
              >
                <span className="truncate font-bold text-[#F2DC9B]">
                  {selectedEntry.item.name}
                </span>
                <span className="shrink-0 text-[#B8B0A0]">
                  · {selectedCategoryName}
                </span>
                <span
                  className={`shrink-0 font-bold ${
                    selectedEntry.item.status === 'fake'
                      ? 'text-[#C94A4A]'
                      : selectedEntry.item.riskLevel === 'dangerous'
                        ? 'text-[#E3BE72]'
                        : 'text-[#4E8C7D]'
                  }`}
                >
                  [
                  {getItemStatusLabel(
                    selectedEntry.item.status,
                    selectedEntry.item.riskLevel,
                  )}
                  ]
                </span>
                {selectedEntry.item.status === 'genuine' &&
                  selectedEntry.item.riskLevel === 'dangerous' && (
                    <span
                      style={{ fontSize: 'clamp(7.5px, 0.8cqw, 10.5px)' }}
                      className="shrink-0 border border-[#C94A4A] bg-[#3D1419] px-[0.3cqw] font-bold text-[#EAE3D2]"
                    >
                      단속 위험
                    </span>
                  )}
              </div>

              <div
                style={{ fontSize: 'clamp(8.5px, 0.96cqw, 13px)' }}
                className="mt-[0.12cqw] flex items-center gap-[0.8cqw] overflow-hidden whitespace-nowrap text-[#EAE3D2]"
              >
                <span className="text-[#B8B0A0]">
                  낙찰가:{' '}
                  <strong className="text-[#EAE3D2]">
                    <NoxMoney amount={selectedEntry.paidPrice} />
                  </strong>
                </span>
              </div>
            </div>

            {/* 우측: [브로커 판매], (활성 시) [수집가 판매], [선택 해제] */}
            <div
              style={{ fontSize: 'clamp(8.5px, 0.95cqw, 12.5px)' }}
              className="flex h-full shrink-0 items-center justify-end gap-[0.5cqw] py-[0.25cqw]"
            >
              <button
                type="button"
                onClick={() => {
                  onSellGeneral(selectedSlot)
                  setSelectedSlot(null)
                }}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#F2DC9B] bg-[#C99D4E] px-[0.75cqw] font-bold text-[#0D0E12] hover:bg-[#F2DC9B]"
              >
                {selectedEntry.item.status === 'fake'
                  ? '위작 처분'
                  : '브로커 판매'}
              </button>

              {collectorOffer !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onSellCollector(selectedSlot, collectorOffer)
                    setSelectedSlot(null)
                  }}
                  className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#4E8C7D] bg-[#4E8C7D] px-[0.75cqw] font-bold text-[#0D0E12] hover:border-[#EAE3D2] hover:bg-[#EAE3D2]"
                >
                  수집가 판매 (<NoxMoney amount={collectorOffer} />)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onSelectSlotSound()
                  setSelectedSlot(null)
                }}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#6E5438] bg-[#2A1F18] px-[0.7cqw] font-bold text-[#EAE3D2] hover:border-[#C99D4E]"
              >
                선택 해제
              </button>
            </div>
          </>
        ) : (
          <div
            style={{ fontSize: 'clamp(9.5px, 1.15cqw, 15px)' }}
            className="flex w-full items-center justify-between gap-[1cqw] overflow-hidden text-[#EAE3D2]"
          >
            <span className="min-w-0 truncate">
              <NoxText
                text={
                  saleMessage ||
                  `보관 중인 대형 수집품을 클릭하여 정보를 확인하거나 판매할 수 있습니다. (현재 ${occupiedCount} / ${MAX_GARAGE_SLOTS})`
                }
              />
            </span>
            <span className="shrink-0 font-bold text-[#F2DC9B]">
              비밀 창고 {occupiedCount}/{MAX_GARAGE_SLOTS}
            </span>
          </div>
        )}
      </div>
    </DaySceneFrame>
  )
}
