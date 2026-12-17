/**
 * 영수증 카드 하단 픽셀 톱니 모양 테두리 (클래식 오페라 팔레트)
 */
export default function PixelReceiptEdge({ fill = '#18171C', border = '#C99D4E' }) {
  const teeth = Array.from({ length: 28 }, (_, i) => i)

  return (
    <svg
      viewBox="0 0 224 10"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="pixel-art block h-2.5 w-full"
      aria-hidden="true"
    >
      {teeth.map((idx) => {
        const x = idx * 8
        return (
          <g key={idx}>
            <rect x={x} y={0} width={8} height={3} fill={fill} />
            <rect x={x + 1} y={3} width={6} height={3} fill={fill} />
            <rect x={x + 2} y={6} width={4} height={2} fill={fill} />
            <rect x={x} y={3} width={1} height={1} fill={border} fillOpacity="0.6" />
            <rect x={x + 7} y={3} width={1} height={1} fill={border} fillOpacity="0.6" />
            <rect x={x + 1} y={6} width={1} height={1} fill={border} fillOpacity="0.6" />
            <rect x={x + 6} y={6} width={1} height={1} fill={border} fillOpacity="0.6" />
            <rect x={x + 2} y={8} width={4} height={1} fill={border} fillOpacity="0.6" />
          </g>
        )
      })}
    </svg>
  )
}
