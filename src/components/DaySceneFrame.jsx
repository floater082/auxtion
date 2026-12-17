/**
 * 16:9 고정 비율 PNG 픽셀아트 배경 + 퍼센트(%) 좌표 오버레이 공용 컨테이너
 * container-type: inline-size (.day-stage-frame)로 해상도에 비례하는 cqw 폰트 스케일링 지원
 */
export default function DaySceneFrame({ bgSrc, isFinalDawn = false, children }) {
  return (
    <div className="flex flex-1 items-center justify-center overflow-hidden bg-[#0D0E12]">
      <div
        className="day-stage-frame relative aspect-video max-h-full max-w-full overflow-hidden"
        style={{
          width: 'min(100%, calc((100vh - 44px) * 16 / 9))',
        }}
      >
        <img
          src={bgSrc}
          alt=""
          draggable={false}
          style={
            isFinalDawn
              ? { filter: 'brightness(0.92) saturate(0.92)' }
              : undefined
          }
          className="pixel-art pointer-events-none block h-full w-full select-none object-fill"
        />
        {isFinalDawn && (
          <div
            aria-hidden="true"
            style={{ backgroundColor: 'rgba(38, 72, 130, 0.16)' }}
            className="pointer-events-none absolute inset-0 z-[17]"
          />
        )}
        {children}
      </div>
    </div>
  )
}
