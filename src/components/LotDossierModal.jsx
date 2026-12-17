import { useEffect } from 'react'
import { ITEM_DOSSIERS } from '../data/itemDossiers.js'
import { ITEMS_PER_NIGHT } from '../logic/auctionEngine.js'
import { getCategoryName } from '../logic/dayMarket.js'
import ItemArtwork from './ItemArtwork.jsx'
import { NoxMoney } from './NoxIcon.jsx'

// 사진 앨범용 검은 삼각 코너 장식 4개 (직각 픽셀 느낌 SVG)
function PhotoAlbumCorners() {
  const cornerBase = 'pointer-events-none absolute z-20 h-3.5 w-3.5 text-[#1C1814]'
  return (
    <>
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`${cornerBase} top-0 left-0`}
      >
        <polygon points="0,0 8,0 0,8" fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`${cornerBase} top-0 right-0`}
      >
        <polygon points="0,0 8,0 8,8" fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`${cornerBase} bottom-0 left-0`}
      >
        <polygon points="0,0 0,8 8,8" fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`${cornerBase} right-0 bottom-0`}
      >
        <polygon points="8,0 8,8 0,8" fill="currentColor" />
      </svg>
    </>
  )
}

// 붉은 봉랍 픽셀 인장 아이콘 (경매 시작 버튼 포인트)
function RedWaxSealIcon() {
  return (
    <svg
      viewBox="0 0 12 12"
      width="16"
      height="16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pixel-art shrink-0"
    >
      <rect x="3" y="1" width="6" height="10" fill="#6E1819" />
      <rect x="1" y="3" width="10" height="6" fill="#6E1819" />
      <rect x="2" y="2" width="8" height="8" fill="#9E2A2B" />
      <rect x="3" y="3" width="6" height="6" fill="#B8353B" />
      <rect x="4" y="4" width="2" height="2" fill="#F3EAD8" />
      <rect x="5" y="6" width="3" height="1" fill="#6E1819" />
      <rect x="6" y="7" width="1" height="2" fill="#6E1819" />
    </svg>
  )
}

/**
 * 각 출품작(LOT 1/3 ~ 3/3) 경매 시작 직전에 표시되는 세로 A4 출품 서류 모달
 * - 모달이 떠 있는 동안 8초 카운트다운과 AI 입찰은 완전 대기
 * - [경매 시작] 클릭 시 종이 넘기는 효과음과 함께 닫히며 실시간 경매 개시
 */
export default function LotDossierModal({
  item,
  lotIndex = 0,
  hasAppraiser = false,
  isPeekMode = false,
  liveCurrentBid = null,
  liveRemainingMs = null,
  onStartAuction,
  onClosePeek,
}) {
  useEffect(() => {
    if (!isPeekMode) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClosePeek?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPeekMode, onClosePeek])

  if (!item) return null

  const dossierRecord = ITEM_DOSSIERS[item.id] || {}
  const subtitle = dossierRecord.subtitle || item.subtitle || ''
  const dossierText = dossierRecord.dossier || item.dossier || item.description
  const categoryLabel = getCategoryName(item.category)
  const storageLoc = item.storageLocation || (item.size === 'large' ? 'garage' : 'showcase')
  const isLarge = storageLoc === 'garage'
  const isWall = storageLoc === 'wall'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lot-dossier-title"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.72)' }}
      onClick={() => {
        if (isPeekMode) {
          onClosePeek?.()
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
    >
      {/* 실시간 경매 중 서류 다시 보기 오버레이: 상단 우측 실시간 최고가·남은 시간 표시 */}
      {isPeekMode && liveCurrentBid !== null && liveRemainingMs !== null && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed top-4 right-4 z-[60] flex items-center gap-2 border-2 border-[#C99D4E] bg-[#0D0E12]/95 px-3 py-1.5 text-[11px] font-bold text-[#F0CE86] shadow-[4px_4px_0_rgba(13,14,18,0.85)] sm:text-xs"
        >
          <span className="text-[#E8DFC8]/75">현재가</span>
          <NoxMoney amount={liveCurrentBid} />
          <span className="text-[#8F6B32]">·</span>
          <span
            className={
              liveRemainingMs <= 2000 ? 'text-[#C94A4A]' : 'text-[#F0CE86]'
            }
          >
            {(liveRemainingMs / 1000).toFixed(1)}s
          </span>
        </div>
      )}

      {/* 세로 A4 (1 : 1.414) 낡은 양피지 출품 서류 시트 (높이 약 86%) */}
      <article
        onClick={(e) => e.stopPropagation()}
        style={{
          height: 'min(86vh, calc((100vw - 24px) * 1.414))',
          aspectRatio: '1 / 1.414',
          backgroundImage:
            'radial-gradient(ellipse at center, #F7EFE0 0%, #F3EAD8 62%, #E5D7BC 100%)',
        }}
        className="relative flex flex-col border-[3px] border-[#3B2A1E] bg-[#F3EAD8] p-2 text-[#1C1814] shadow-[8px_8px_0_rgba(13,14,18,0.85)]"
      >
        {/* 짙은 갈색 이중 내부 테두리 프레임 */}
        <div className="flex h-full w-full flex-col border-2 border-[#5A4A3A] px-4 py-3 sm:px-6 sm:py-4">
          {/* 1. 상단 헤더 구역 (높이 약 11%) */}
          <header className="flex h-[11%] shrink-0 flex-col justify-between pb-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-[0.16em] text-[#1C1814] sm:text-xs">
                  LOT {lotIndex + 1} / {ITEMS_PER_NIGHT}
                </div>
                <div className="mt-0.5 truncate text-[10px] font-bold text-[#5A4A3A] sm:text-[11px]">
                  {categoryLabel}
                </div>
              </div>

              <span
                className={`shrink-0 border-2 px-2 py-1 text-[10px] font-bold tracking-wide sm:text-[11px] ${
                  isLarge
                    ? 'border-[#9E2A2B] bg-[#9E2A2B]/12 text-[#9E2A2B]'
                    : isWall
                      ? 'border-[#5A4A3A] bg-[#5A4A3A]/12 text-[#3B2A1E]'
                      : 'border-[#1C1814] bg-[#1C1814]/5 text-[#1C1814]'
                }`}
              >
                {isLarge
                  ? '[대형 · 비밀 창고]'
                  : isWall
                    ? '[벽면 · 서재 벽면]'
                    : '[소형 · 진열장]'}
              </span>
            </div>

            {/* 하단 얇은 이중 실선 구분선 */}
            <div className="mt-1 border-t-2 border-[#1C1814] pt-[2px]">
              <div className="border-t border-[#5A4A3A]" />
            </div>
          </header>

          {/* 2. 제목 및 제원 구역 (높이 약 11%) */}
          <section className="flex h-[12%] shrink-0 flex-col items-center justify-center px-1 text-center">
            <h2
              id="lot-dossier-title"
              className="line-clamp-2 break-keep text-sm font-bold leading-snug text-[#1C1814] sm:text-base"
            >
              {item.name}
            </h2>
            {subtitle && (
              <p className="mt-1 max-w-full truncate text-[10px] text-[#5A4A3A] sm:text-[11px]">
                {subtitle}
              </p>
            )}
          </section>

          {/* 3. 물품 사진 프레임 구역 (높이 약 25%) */}
          <section className="flex h-[25%] shrink-0 items-center justify-center py-1">
            <div className="relative flex h-full w-[82%] items-center justify-center border-2 border-[#3B2A1E] bg-[#211A14] p-2.5 shadow-[inset_0_0_0_2px_#E6D9BE]">
              <PhotoAlbumCorners />
              <div className="flex h-full w-full items-center justify-center p-1">
                <ItemArtwork item={item} objectPosition="center" />
              </div>
            </div>
          </section>

          {/* 4. 상세 해설 본문 구역 (높이 약 38%) */}
          <section className="flex min-h-0 flex-1 flex-col pt-2.5 pb-2">
            <div className="mb-1.5 shrink-0 border-b border-dashed border-[#5A4A3A]/60 pb-1 text-center text-[11px] font-bold tracking-wider text-[#5A4A3A]">
              [설명]
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-1.5 sm:px-2">
              <p
                style={{ lineHeight: 1.65 }}
                className="break-keep text-[11px] text-[#1C1814] sm:text-xs"
              >
                {dossierText}
              </p>

              {/* 전화기에서 감정사를 섭외한 상태일 때만 현장 감정 소견(연대·규격·출처) 표시 */}
              {hasAppraiser &&
                Array.isArray(item.appraisalNotes) &&
                item.appraisalNotes.length > 0 && (
                  <div className="mt-2.5 border border-[#5A4A3A]/75 bg-[#EAE0C8]/75 px-2.5 py-2">
                    <div className="mb-1 text-[10px] font-bold tracking-wider text-[#3B2A1E]">
                      ■ 현장 감정 소견 (연대 · 규격 · 출처)
                    </div>
                    <ul className="space-y-1">
                      {item.appraisalNotes.map((note) => (
                        <li
                          key={note.label}
                          style={{ lineHeight: 1.5 }}
                          className="break-keep text-[10px] text-[#1C1814] sm:text-[11px]"
                        >
                          <span className="mr-1 font-bold text-[#5A4A3A]">
                            [{note.label}]
                          </span>
                          <span>{note.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          </section>

          {/* 5. 하단 경매 진입 구역 (높이 약 13%) */}
          <footer className="flex h-[13%] shrink-0 flex-col justify-end">
            <div className="mb-2 border-t border-[#5A4A3A] pt-[2px]">
              <div className="border-t-2 border-[#1C1814]" />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-[#5A4A3A]">
                  경매 시작가
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#1C1814] sm:text-base">
                  <NoxMoney amount={item.startingPrice} />
                </div>
              </div>

              {isPeekMode ? (
                <button
                  type="button"
                  onClick={onClosePeek}
                  className="pixel-btn inline-flex shrink-0 cursor-pointer items-center gap-2 border-2 border-[#3B2A1E] bg-[#3B2A1E] px-4 py-2 text-xs font-bold text-[#F3EAD8] shadow-[3px_3px_0_#1C1814] hover:bg-[#5A4A3A] sm:px-5 sm:py-2.5 sm:text-sm"
                >
                  <span>경매로 돌아가기</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartAuction}
                  className="pixel-btn inline-flex shrink-0 cursor-pointer items-center gap-2 border-2 border-[#3B2A1E] bg-[#9E2A2B] px-4 py-2 text-xs font-bold text-[#F3EAD8] shadow-[3px_3px_0_#1C1814] hover:bg-[#B8353B] sm:px-5 sm:py-2.5 sm:text-sm"
                >
                  <RedWaxSealIcon />
                  <span>경매 시작</span>
                </button>
              )}
            </div>
          </footer>
        </div>
      </article>
    </div>
  )
}
