import { useEffect, useRef } from 'react'
import { MAX_DAYS } from '../logic/auctionEngine.js'
import {
  drawDetailedItem32,
  px,
  shouldDither,
} from '../sprites/operaCanvasSprites.js'
import DaySceneFrame from './DaySceneFrame.jsx'

/**
 * 밤 오페라 경매장 무대 물품(drawDetailedItem32)과 완전히 같은 도트 실루엣을
 * 신문 인쇄 느낌의 1비트 흑백 모노톤(크림 종이 바탕 + #181818 먹색 도트 명암)으로 변환 렌더링
 */
function NewspaperItemWoodcut({ spriteType }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false

    const W = 40
    const H = 40
    // 크림 종이 바탕(#E6DFD0)
    px(ctx, 0, 0, W, H, '#E6DFD0')

    // 은은한 신문 판화 배경 해칭
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (y > 28 && shouldDither(x, y, 0.25)) {
          px(ctx, x, y, 1, 1, '#4A4A4A')
        }
      }
    }

    // 밤 경매장 이젤 위와 완전히 동일한 32x32 픽셀 스프라이트 추출
    const src = document.createElement('canvas')
    src.width = 32
    src.height = 32
    const sctx = src.getContext('2d')
    sctx.imageSmoothingEnabled = false
    drawDetailedItem32(
      sctx,
      {
        spriteType: spriteType || 'pottery',
        spritePalette: { P: 'G', S: 'N', A: 'C', H: 'I' },
      },
      0,
      0,
    )

    const data = sctx.getImageData(0, 0, 32, 32).data
    const ox = 4
    const oy = 4

    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const idx = (y * 32 + x) * 4
        if (data[idx + 3] < 10) continue
        const luma =
          (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) /
          255

        // 1비트 흑백 바이어 디더링 (#181818 먹색 도트 vs #E6DFD0 종이 바탕)
        if (luma < 0.26) {
          px(ctx, ox + x, oy + y, 1, 1, '#181818')
        } else if (luma < 0.62) {
          const inkStrength = 1 - (luma - 0.26) / 0.42
          px(
            ctx,
            ox + x,
            oy + y,
            1,
            1,
            shouldDither(x, y, inkStrength) ? '#181818' : '#E6DFD0',
          )
        } else {
          px(ctx, ox + x, oy + y, 1, 1, '#E6DFD0')
        }
      }
    }
  }, [spriteType])

  return (
    <canvas
      ref={canvasRef}
      width={40}
      height={40}
      className="pixel-art h-full w-full object-contain"
      aria-label="신문 흑백 품목 삽화"
    />
  )
}

export default function DayNewspaperView({
  day,
  isFinalDawn = false,
  newspaper,
  onClose,
}) {
  if (!newspaper) return null

  return (
    <DaySceneFrame bgSrc="./assets/day_newspaper.png" isFinalDawn={isFinalDawn}>
      {/* 1. 상단 장식 테두리 제호 칸 */}
      <div
        style={{
          left: '22.5%',
          top: '15.2%',
          width: '55.0%',
          height: '10.5%',
          fontSize: 'clamp(14px, 2.75cqw, 36px)',
        }}
        className="pointer-events-none absolute z-10 flex items-center justify-center overflow-hidden font-bold tracking-[0.18em] text-[#181818]"
      >
        지하 시장 조간신문
      </div>

      {/* 2. 제호 아래 두 가로선 사이 얇은 띠 */}
      <div
        style={{
          left: '19.8%',
          top: '29.5%',
          width: '60.4%',
          height: '3.3%',
          fontSize: 'clamp(8px, 0.92cqw, 12px)',
        }}
        className="pointer-events-none absolute z-10 flex items-center justify-between overflow-hidden px-[0.8cqw] text-[#4A4A4A]"
      >
        <span>시황 속보판</span>
        <span className="font-bold text-[#181818]">
          DAY {day} / {MAX_DAYS} — 어둠의 경제 소식
        </span>
        <span>구시가지 발행</span>
      </div>

      {/* 3. 좌측 상단 이중 테두리 사각 삽화 프레임 내부 (밤 무대와 동일 스프라이트 1비트 흑백화) */}
      <div
        style={{
          left: '20.6%',
          top: '37.5%',
          width: '12.0%',
          height: '20.5%',
        }}
        className="pointer-events-none absolute z-10 flex items-center justify-center overflow-hidden p-[0.35cqw]"
      >
        <NewspaperItemWoodcut spriteType={newspaper.headline.illustration} />
      </div>

      {/* 4-A. 좌측 메인 급등 기사 — 삽화 프레임 오른쪽 영역 (헤드라인 + 첫 번째 문단) */}
      <div
        style={{
          left: '34.8%',
          top: '35.8%',
          width: '25.2%',
          height: '24.5%',
        }}
        className="pointer-events-none absolute z-10 flex flex-col justify-start overflow-hidden break-keep"
      >
        <h3
          style={{ fontSize: 'clamp(10px, 1.3cqw, 17px)' }}
          className="font-bold leading-snug text-[#181818]"
        >
          {newspaper.headline.title}
        </h3>
        <p
          style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
          className="mt-[0.55cqw] leading-relaxed text-[#4A4A4A]"
        >
          {newspaper.headline.body1}
        </p>
      </div>

      {/* 4-B. 좌측 메인 급등 기사 — 삽화 아래~가로 구분선 위 (두 번째 문단) */}
      <div
        style={{
          left: '19.8%',
          top: '61.5%',
          width: '40.2%',
          height: '13.0%',
        }}
        className="pointer-events-none absolute z-10 flex items-center overflow-hidden break-keep"
      >
        <p
          style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
          className="leading-relaxed text-[#181818]"
        >
          {newspaper.headline.body2}
        </p>
      </div>

      {/* 5. 좌측 하단 가로 구분선 아래 단신 영역 (게임 힌트 없는 잡담 단신 1건) */}
      <div
        style={{
          left: '19.8%',
          top: '77.2%',
          width: '40.2%',
          height: '11.5%',
        }}
        className="pointer-events-none absolute z-10 flex items-center overflow-hidden break-keep"
      >
        <p
          style={{ fontSize: 'clamp(9px, 0.98cqw, 13px)' }}
          className="leading-snug text-[#4A4A4A]"
        >
          {newspaper.gossip}
        </p>
      </div>

      {/* 6. 우측 세로 구분선 오른쪽 좁은 칼럼 (상단 급락 시세 기사 + 하단 40% 원소유자 도난 기사) */}
      <div
        style={{
          left: '63.0%',
          top: '35.8%',
          width: '17.5%',
          height: '53.0%',
        }}
        className="pointer-events-none absolute z-10 flex flex-col justify-start overflow-hidden break-keep"
      >
        <div className="shrink-0">
          <h4
            style={{
              fontSize: newspaper.theftArticle
                ? 'clamp(9px, 1.02cqw, 13.5px)'
                : 'clamp(10px, 1.15cqw, 15px)',
            }}
            className="border-b border-[#4A4A4A] pb-[0.35cqw] font-bold leading-snug text-[#181818]"
          >
            {newspaper.sideArticle.title}
          </h4>
          <p
            style={{
              fontSize: newspaper.theftArticle
                ? 'clamp(8px, 0.85cqw, 11.2px)'
                : 'clamp(9px, 0.96cqw, 12.5px)',
            }}
            className="mt-[0.45cqw] leading-snug text-[#4A4A4A]"
          >
            {newspaper.sideArticle.body}
          </p>
        </div>

        {/* 우측 하단 사건 단신: dailyMarket.theftArticle 존재 시에만 얇은 가로 구분선과 함께 렌더링 */}
        {newspaper.theftArticle && (
          <div className="mt-[0.65cqw] min-h-0 flex-1 overflow-hidden border-t border-[#4A4A4A] pt-[0.55cqw]">
            <h5
              style={{ fontSize: 'clamp(8.5px, 0.96cqw, 12.5px)' }}
              className="font-bold leading-snug text-[#181818]"
            >
              {newspaper.theftArticle.title}
            </h5>
            <p
              style={{ fontSize: 'clamp(7.8px, 0.82cqw, 10.8px)' }}
              className="mt-[0.35cqw] leading-snug text-[#4A4A4A]"
            >
              {newspaper.theftArticle.body}
            </p>
          </div>
        )}
      </div>

      {/* 7. 하단 나무 여백 [신문 덮기] 버튼 */}
      <button
        type="button"
        onClick={onClose}
        style={{
          left: '43.0%',
          top: '92.0%',
          width: '14.0%',
          height: '6.5%',
          fontSize: 'clamp(10px, 1.15cqw, 15px)',
        }}
        className="pixel-btn absolute z-20 flex cursor-pointer items-center justify-center border-2 border-[#C99D4E] bg-[#0D0E12] font-bold text-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
      >
        신문 덮기
      </button>
    </DaySceneFrame>
  )
}
