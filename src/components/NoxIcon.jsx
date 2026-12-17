import { Fragment } from 'react'
import { CURRENCY_SYMBOL, formatMoney, formatSignedMoney } from '../logic/auctionEngine.js'

// 10x10 픽셀 그리드 기반 녹스(₦) 화폐 심볼 — Galmuri11 폰트 호환(깨짐/둥글어짐 방지)
const NOX_GRID = [
  '.11....11.',
  '.111...11.',
  '.1111..11.',
  '1111111111',
  '.11.11.11.',
  '.11..1111.',
  '1111111111',
  '.11...111.',
  '.11....11.',
  '.11....11.',
]

const NOX_RECTS = []
for (let y = 0; y < NOX_GRID.length; y += 1) {
  const row = NOX_GRID[y]
  let runStart = -1
  for (let x = 0; x <= row.length; x += 1) {
    const filled = x < row.length && row[x] === '1'
    if (filled && runStart === -1) {
      runStart = x
    } else if (!filled && runStart !== -1) {
      NOX_RECTS.push({ x: runStart, y, w: x - runStart, h: 1 })
      runStart = -1
    }
  }
}

export function NoxIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 10 10"
      width="0.92em"
      height="0.92em"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pixel-art inline-block shrink-0 align-[-0.1em] ${className}`}
    >
      {NOX_RECTS.map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}

/**
 * 금액을 10x10 픽셀 <NoxIcon /> + 천 단위 콤마 숫자로 선명하게 렌더링
 */
export function NoxMoney({ amount, signed = false, className = '' }) {
  const formatted = signed ? formatSignedMoney(amount) : formatMoney(amount)
  return <NoxText text={formatted} className={className} />
}

/**
 * 문자열 안의 모든 '₦' 기호를 10x10 픽셀 <NoxIcon />으로 자동 치환해 렌더링
 */
export function NoxText({ text, className = '' }) {
  if (text === null || text === undefined) return null
  const str = String(text)
  if (!str.includes(CURRENCY_SYMBOL)) {
    return className ? <span className={className}>{str}</span> : <>{str}</>
  }

  const parts = str.split(CURRENCY_SYMBOL)
  const content = parts.map((part, idx) => (
    <Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && <NoxIcon className="mr-[0.06em]" />}
    </Fragment>
  ))

  return className ? <span className={className}>{content}</span> : <>{content}</>
}

export default NoxIcon
