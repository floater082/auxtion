/**
 * 100% HTML/CSS + 인라인 픽셀 SVG 기반 한국 길거리 일수대출 찌라시 명함 컴포넌트
 * (외부 이미지 파일 미사용, "티어" 단어 및 금액 표 절대 미포함)
 */

const FLYER_ITEMS = [
  '자영업자대출',
  '신용불량가능',
  '온라인가능',
  '비밀절대보장',
  '보증금대납가능',
]

function PixelSmileyIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pixel-art ${className}`}
    >
      {/* 검은 외곽선 */}
      <rect x="3" y="0" width="6" height="1" fill="#141010" />
      <rect x="1" y="1" width="2" height="1" fill="#141010" />
      <rect x="9" y="1" width="2" height="1" fill="#141010" />
      <rect x="0" y="3" width="1" height="6" fill="#141010" />
      <rect x="11" y="3" width="1" height="6" fill="#141010" />
      <rect x="1" y="9" width="2" height="1" fill="#141010" />
      <rect x="9" y="9" width="2" height="1" fill="#141010" />
      <rect x="3" y="11" width="6" height="1" fill="#141010" />
      <rect x="1" y="2" width="1" height="1" fill="#141010" />
      <rect x="10" y="2" width="1" height="1" fill="#141010" />
      <rect x="1" y="10" width="2" height="1" fill="#141010" />
      <rect x="9" y="10" width="2" height="1" fill="#141010" />
      {/* 노란 얼굴 */}
      <rect x="3" y="1" width="6" height="10" fill="#FFE600" />
      <rect x="2" y="2" width="8" height="8" fill="#FFE600" />
      <rect x="1" y="3" width="10" height="6" fill="#FFE600" />
      {/* 눈 */}
      <rect x="3" y="4" width="2" height="2" fill="#141010" />
      <rect x="7" y="4" width="2" height="2" fill="#141010" />
      {/* 웃는 입 */}
      <rect x="3" y="7" width="1" height="1" fill="#141010" />
      <rect x="8" y="7" width="1" height="1" fill="#141010" />
      <rect x="4" y="8" width="4" height="1" fill="#141010" />
    </svg>
  )
}

function PixelHeartIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pixel-art shrink-0 ${className}`}
    >
      <rect x="1" y="0" width="2" height="1" fill="#FFE600" />
      <rect x="4" y="0" width="2" height="1" fill="#FFE600" />
      <rect x="0" y="1" width="7" height="2" fill="#FFE600" />
      <rect x="1" y="3" width="5" height="1" fill="#FFE600" />
      <rect x="2" y="4" width="3" height="1" fill="#FFE600" />
      <rect x="3" y="5" width="1" height="1" fill="#FFE600" />
    </svg>
  )
}

/**
 * variant: 'full' (확대 모달용 고밀도) | 'mini' (책상 위 entering / docked 초소형)
 */
export default function IlsuLoanCard({ variant = 'full', className = '' }) {
  if (variant === 'mini') {
    return (
      <div
        style={{ aspectRatio: '1.62 / 1' }}
        className={`relative w-full select-none border-2 border-[#141010] bg-[#D61C1C] p-[3px] shadow-[2px_3px_0_rgba(13,14,18,0.85)] ${className}`}
      >
        <div className="relative flex h-full w-full flex-col items-center justify-between border border-dashed border-[#FFE600] px-[3px] py-[2px]">
          <div className="flex w-full items-center justify-between">
            <span className="inline-block h-[4px] w-[42%] bg-[#FFE600]" />
            <PixelSmileyIcon className="h-[8px] w-[8px]" />
          </div>
          <div
            style={{ fontSize: 'clamp(5px, 0.72cqw, 9px)' }}
            className="ilsu-outline-sm font-bold leading-none tracking-tight text-[#FFE600]"
          >
            당일대출
          </div>
          <div
            style={{ fontSize: 'clamp(4.5px, 0.58cqw, 7.5px)' }}
            className="w-full bg-[#141010] py-[1px] text-center font-bold leading-none text-[#FFE600]"
          >
            ☎ 0444
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        aspectRatio: '1.62 / 1',
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(0,0,0,0.06) 0px, rgba(0,0,0,0.06) 2px, transparent 2px, transparent 4px)',
      }}
      className={`relative w-full max-w-[440px] select-none border-[4px] border-[#141010] bg-[#D61C1C] p-2 shadow-[8px_8px_0_rgba(13,14,18,0.9)] ${className}`}
    >
      {/* 노란색 점선/실선 이중 레트로 테두리 */}
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden border-[3px] border-dashed border-[#FFE600] p-3.5 shadow-[inset_0_0_0_2px_#141010] sm:p-4">
        {/* 좌측 상단 사선 배지: 100% 당일대출 */}
        <div
          style={{ transform: 'rotate(-11deg)' }}
          className="absolute top-2.5 left-2 border-2 border-[#141010] bg-[#FFE600] px-2 py-0.5 text-[10px] font-bold tracking-tight text-[#141010] shadow-[2px_2px_0_#141010] sm:text-[11px]"
        >
          100% 당일대출
        </div>

        {/* 우측 상단 노란 픽셀 스마일 아이콘 */}
        <div className="absolute top-2.5 right-3">
          <PixelSmileyIcon className="h-9 w-9 sm:h-11 sm:w-11" />
        </div>

        {/* 중앙 대형 제목: 당일대출 */}
        <div className="mt-5 text-center sm:mt-6">
          <h2 className="ilsu-outline-lg text-3xl font-bold tracking-[0.08em] text-[#FFE600] sm:text-4xl">
            당일대출
          </h2>
        </div>

        {/* 중단 항목: 작은 노란 하트 기호 포함 2열 배치 */}
        <div className="mx-auto my-2 grid w-[92%] grid-cols-2 gap-x-3 gap-y-1 border-y-2 border-dashed border-[#FFE600]/80 py-2">
          {FLYER_ITEMS.map((label) => (
            <div
              key={label}
              className="ilsu-outline-sm flex items-center gap-1.5 text-[11px] font-bold text-[#FFF7CC] sm:text-xs"
            >
              <PixelHeartIcon className="h-2.5 w-3" />
              <span className="truncate">{label}</span>
            </div>
          ))}
        </div>

        {/* 하단 강조 전화번호 및 상담 문구 */}
        <div className="flex items-center justify-between gap-2 border-2 border-[#141010] bg-[#141010] px-3 py-1.5">
          <span className="text-lg font-bold tracking-[0.14em] text-[#FFE600] sm:text-xl">
            ☎ 0444
          </span>
          <span className="text-[11px] font-bold text-[#FFF7CC] sm:text-xs">
            [24시 친절상담]
          </span>
        </div>
      </div>
    </div>
  )
}
