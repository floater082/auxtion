import { PALETTE } from '../sprites/pixelArt.js'

/**
 * 16x16 / 12x12 픽셀 배열을 정수 배율 SVG로 선명하게 렌더링하는 공용 컴포넌트
 * 외부 이미지 파일 없이 crispEdges + pixelated로 확대
 */
export default function PixelSprite({
  grid,
  colorMap = PALETTE,
  scale = 3,
  className = '',
  label,
}) {
  const height = grid.length
  const width = grid[0]?.length || 0

  return (
    <svg
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={`pixel-art block shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {grid.map((row, y) =>
        row.split('').map((cell, x) => {
          if (cell === '.' || cell === ' ') return null
          const fill = colorMap[cell]
          if (!fill) return null
          return (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={fill}
            />
          )
        }),
      )}
    </svg>
  )
}
