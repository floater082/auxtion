import { useState } from 'react'
import {
  getItemSizeLabel,
  getItemStatusLabel,
} from '../logic/auctionEngine.js'
import {
  calculateCollectorOffer,
  getItemCollectorCategory,
} from '../logic/dayMarket.js'
import { getShowcaseSlotPercent } from '../logic/itemSizing.js'
import DaySceneFrame from './DaySceneFrame.jsx'
import ItemArtwork from './ItemArtwork.jsx'
import { NoxMoney, NoxText } from './NoxIcon.jsx'

// /assets/day_display.png 유리 진열장 6칸 실측 좌표
const DISPLAY_SLOT_RECTS = [
  { left: '18%', top: '13%', width: '29%', height: '21%' },
  { left: '53%', top: '13%', width: '29%', height: '21%' },
  { left: '18%', top: '35%', width: '29%', height: '21%' },
  { left: '53%', top: '35%', width: '29%', height: '21%' },
  { left: '18%', top: '56.5%', width: '29%', height: '20.5%' },
  { left: '53%', top: '56.5%', width: '29%', height: '20.5%' },
]

export default function DayCabinetView({
  isFinalDawn = false,
  inventory = [],
  collectorRequest,
  saleMessage,
  onSelectSlotSound,
  onSellGeneral,
  onSellCollector,
  onBack,
}) {
  const [selectedId, setSelectedId] = useState(
    inventory[0]?.instanceId || null,
  )

  const selectedEntry =
    inventory.find((entry) => entry.instanceId === selectedId) || null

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

  const handleSelectSlot = (entry) => {
    if (!entry) return
    onSelectSlotSound()
    setSelectedId(entry.instanceId)
  }

  return (
    <DaySceneFrame bgSrc="./assets/day_display.png" isFinalDawn={isFinalDawn}>
      {/* 유리 진열장 6칸 오버레이 */}
      {DISPLAY_SLOT_RECTS.map((rect, idx) => {
        const entry = inventory[idx] || null
        const isSelected = Boolean(
          entry && selectedEntry?.instanceId === entry.instanceId,
        )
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
            key={`display-slot-${idx}`}
            type="button"
            disabled={!entry}
            onClick={() => handleSelectSlot(entry)}
            style={rect}
            className={`absolute z-10 overflow-hidden bg-transparent text-left transition-colors ${
              entry ? 'cursor-pointer' : 'cursor-default'
            } ${
              isSelected
                ? 'border-2 border-[#F2DC9B] bg-[#F2DC9B]/10'
                : entry
                  ? 'border-2 border-transparent hover:border-[#C99D4E]/80'
                  : 'border-2 border-transparent'
            }`}
          >
            {entry && (
              <>
                {/* 좌측 상단 모서리 [소형]/[대형] 크기 태그 */}
                <span
                  style={{ fontSize: 'clamp(8px, 0.9cqw, 12px)' }}
                  className={`absolute top-[4%] left-[3%] z-20 border bg-[#0D0E12]/90 px-[0.45cqw] py-[0.15cqw] font-bold leading-none ${
                    entry.item.size === 'large'
                      ? 'border-[#F2DC9B] text-[#F2DC9B]'
                      : 'border-[#6E5438] text-[#B8B0A0]'
                  }`}
                >
                  [{getItemSizeLabel(entry.item.size)}]
                </span>

                {/* 우측 상단 모서리 감정 배지 */}
                <span
                  style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
                  className={`absolute top-[4%] right-[3%] z-20 border bg-[#0D0E12]/90 px-[0.55cqw] py-[0.15cqw] font-bold leading-none ${badgeStyle}`}
                >
                  [{getItemStatusLabel(status, riskLevel)}]
                </span>

                {/* 선반 바닥(bottom: 29%) 기준 영역 안에 실측 realMaxCm 기반 slotPercent로 원본 스프라이트만 직접 안착 (코드 받침대 제거) */}
                <div
                  style={{
                    left: '4%',
                    width: '92%',
                    bottom: '29%',
                    height: '67%',
                  }}
                  className="pointer-events-none absolute z-10 flex items-end justify-center"
                >
                  {(() => {
                    const slotPct = getShowcaseSlotPercent(entry.item)
                    return (
                      <div
                        style={{
                          width: `${slotPct.toFixed(2)}%`,
                          height: `${slotPct.toFixed(2)}%`,
                        }}
                        className="flex items-end justify-center"
                      >
                        <ItemArtwork item={entry.item} objectPosition="bottom" />
                      </div>
                    )
                  })()}
                </div>

                {/* 칸 하단 선반 라인 위 반투명 어두운 띠 (bottom 0%~26%) — 물품명 & 낙찰가 1줄 */}
                <div
                  style={{
                    bottom: '0%',
                    height: '26%',
                    fontSize: 'clamp(9px, 1.05cqw, 14px)',
                  }}
                  className="absolute inset-x-0 flex items-center justify-between gap-[0.6cqw] bg-[#0D0E12]/85 px-[0.7cqw]"
                >
                  <span className="min-w-0 truncate font-bold text-[#EAE3D2]">
                    {entry.item.name}
                  </span>
                  <span className="shrink-0 font-bold text-[#E3BE72]">
                    낙찰가 <NoxMoney amount={entry.paidPrice} />
                  </span>
                </div>
              </>
            )}
          </button>
        )
      })}

      {/* 하단 금빛 테두리 패널 내부 — 불투명 #0D0E12로 배경 빈 네모 2개 완전 가림 */}
      <div
        style={{
          left: '13.5%',
          top: '86.2%',
          width: '73.0%',
          height: '12.2%',
        }}
        className="absolute z-20 flex items-center justify-between gap-[1.2cqw] overflow-hidden bg-[#0D0E12] px-[1.2cqw] py-[0.4cqw]"
      >
        {/* 좌측(55%): 선택 물품 상세 또는 안내/판매 결과 */}
        <div className="flex h-full w-[55%] min-w-0 flex-col justify-center overflow-hidden">
          {selectedEntry ? (
            <>
              <div
                style={{ fontSize: 'clamp(10px, 1.15cqw, 15px)' }}
                className="flex items-center gap-[0.5cqw] overflow-hidden whitespace-nowrap"
              >
                <span
                  style={{ fontSize: 'clamp(8px, 0.85cqw, 11px)' }}
                  className={`shrink-0 border px-[0.3cqw] py-[0.05cqw] font-bold leading-none ${
                    selectedEntry.item.size === 'large'
                      ? 'border-[#F2DC9B] text-[#F2DC9B]'
                      : 'border-[#6E5438] text-[#B8B0A0]'
                  }`}
                >
                  [{getItemSizeLabel(selectedEntry.item.size)}]
                </span>
                <span className="truncate font-bold text-[#F2DC9B]">
                  {selectedEntry.item.name}
                </span>
                <span className="shrink-0 text-[#B8B0A0]">
                  낙찰가 <NoxMoney amount={selectedEntry.paidPrice} />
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
                      style={{ fontSize: 'clamp(8px, 0.85cqw, 11px)' }}
                      className="shrink-0 border border-[#C94A4A] bg-[#3D1419] px-[0.35cqw] py-[0.05cqw] font-bold text-[#EAE3D2]"
                    >
                      단속 위험
                    </span>
                  )}
              </div>
              <p
                style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
                className="mt-[0.2cqw] truncate text-[#B8B0A0]"
              >
                {selectedEntry.item.description}
              </p>
            </>
          ) : (
            <div
              style={{ fontSize: 'clamp(10px, 1.15cqw, 15px)' }}
              className="truncate text-[#EAE3D2]"
            >
              <NoxText
                text={saleMessage || '확인하거나 판매할 물품을 선택하세요.'}
              />
            </div>
          )}
        </div>

        {/* 우측(45%): 버튼 4개 */}
        <div
          style={{ fontSize: 'clamp(9px, 0.98cqw, 13px)' }}
          className="flex h-full w-[45%] items-center justify-end gap-[0.55cqw]"
        >
          <button
            type="button"
            disabled={!selectedEntry}
            onClick={() =>
              selectedEntry && onSellGeneral(selectedEntry.instanceId)
            }
            className="pixel-btn h-[72%] cursor-pointer whitespace-nowrap border-2 border-[#F2DC9B] bg-[#C99D4E] px-[0.7cqw] font-bold text-[#0D0E12] hover:bg-[#F2DC9B] disabled:cursor-not-allowed disabled:border-[#4A3728] disabled:bg-[#15171F] disabled:text-[#B8B0A0]/35"
          >
            {selectedEntry?.item?.status === 'fake'
              ? '위작 처분'
              : '브로커 판매'}
          </button>

          <button
            type="button"
            disabled={collectorOffer === null}
            onClick={() =>
              selectedEntry &&
              collectorOffer !== null &&
              onSellCollector(selectedEntry.instanceId, collectorOffer)
            }
            className={`pixel-btn h-[72%] whitespace-nowrap border-2 px-[0.7cqw] font-bold ${
              collectorOffer !== null
                ? 'cursor-pointer border-[#4E8C7D] bg-[#4E8C7D] text-[#0D0E12] hover:border-[#EAE3D2] hover:bg-[#EAE3D2]'
                : 'cursor-not-allowed border-[#4A3728] bg-[#15171F] text-[#B8B0A0]/35'
            }`}
          >
            {collectorOffer !== null ? (
              <>
                수집가 판매 (<NoxMoney amount={collectorOffer} />)
              </>
            ) : (
              '수집가 판매'
            )}
          </button>

          <button
            type="button"
            disabled={!selectedEntry}
            onClick={() => {
              onSelectSlotSound()
              setSelectedId(null)
            }}
            className="pixel-btn h-[72%] cursor-pointer whitespace-nowrap border-2 border-[#6E5438] bg-[#2A1F18] px-[0.65cqw] font-bold text-[#EAE3D2] hover:border-[#C99D4E] disabled:cursor-not-allowed disabled:border-[#4A3728] disabled:bg-[#15171F] disabled:text-[#B8B0A0]/35"
          >
            보관하기
          </button>

          <button
            type="button"
            onClick={onBack}
            className="pixel-btn h-[72%] cursor-pointer whitespace-nowrap border-2 border-[#C99D4E] bg-[#15171F] px-[0.7cqw] font-bold text-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
          >
            뒤로가기
          </button>
        </div>
      </div>
    </DaySceneFrame>
  )
}
