import { useState } from 'react'
import { ITEMS_PER_NIGHT, MAX_DAYS } from '../logic/auctionEngine.js'
import DaySceneFrame from './DaySceneFrame.jsx'

export default function DayInvitationView({
  day,
  isFinalDawn = false,
  warning,
  onEnterAuction,
  onFinalizeDawn,
  onBack,
}) {
  const [sealHovered, setSealHovered] = useState(false)
  const handlePrimaryAction = isFinalDawn ? onFinalizeDawn : onEnterAuction

  return (
    <DaySceneFrame bgSrc="./assets/day_invitation.png" isFinalDawn={isFinalDawn}>
      {/* 양피지 상단 여백 (위쪽 금빛 테두리 아래, 중앙 붉은 봉랍 도장 위) — 4줄 중앙 정렬 */}
      <div
        style={{
          left: '28.0%',
          top: '18.5%',
          width: '44.0%',
          height: '18.5%',
        }}
        className="pointer-events-none absolute z-10 flex flex-col items-center justify-center overflow-hidden text-center text-[#2A1F18]"
      >
        <h2
          style={{ fontSize: 'clamp(13px, 2.05cqw, 26px)' }}
          className="font-bold tracking-wider"
        >
          {isFinalDawn ? '14일차 최종 정산서' : '지하 암시장 경매 초대장'}
        </h2>
        <p
          style={{ fontSize: 'clamp(9px, 1.15cqw, 15px)' }}
          className="mt-[0.45cqw] font-bold leading-snug"
        >
          {isFinalDawn
            ? `DAY ${day} / ${MAX_DAYS} · 시각: 새벽`
            : `DAY ${day} / ${MAX_DAYS} · 시각: 자정 (00:00)`}
        </p>
        <p
          style={{ fontSize: 'clamp(9px, 1.1cqw, 14px)' }}
          className="leading-snug"
        >
          {isFinalDawn
            ? '모든 밤 경매 일정이 종료되었습니다'
            : '장소: 오페라 극장 지하 밀실'}
        </p>
        <p
          style={{ fontSize: 'clamp(9px, 1.1cqw, 14px)' }}
          className="leading-snug"
        >
          {isFinalDawn
            ? '현재 보유 현금 기준으로 최종 결산을 진행합니다'
            : `출품: 골동품 및 미술품 ${ITEMS_PER_NIGHT}점`}
        </p>
      </div>

      {/* 중앙 붉은 봉랍 도장 투명 클릭 영역 (호버 시 은은한 붉은/금빛 글로우) */}
      <button
        type="button"
        aria-label={
          isFinalDawn
            ? '붉은 봉랍 도장을 눌러 최종 정산하기'
            : '붉은 봉랍 도장을 눌러 경매장 입장'
        }
        title={
          isFinalDawn
            ? '최종 정산 진행하기'
            : '봉인을 풀고 오늘 밤 경매장 입장'
        }
        onMouseEnter={() => setSealHovered(true)}
        onMouseLeave={() => setSealHovered(false)}
        onClick={handlePrimaryAction}
        style={{
          left: '43.3%',
          top: '38.0%',
          width: '13.3%',
          height: '24.0%',
        }}
        className={`absolute z-20 cursor-pointer bg-transparent transition-all ${
          sealHovered
            ? 'bg-[#C94A4A]/15 shadow-[0_0_16px_rgba(242,220,155,0.55),inset_0_0_0_2px_rgba(242,220,155,0.85)]'
            : ''
        }`}
      />

      {/* 봉랍 아래 이미 그려진 금빛 사각 버튼 틀 (중복 테두리 없이 투명 버튼 + #2A1F18 텍스트) */}
      <button
        type="button"
        onMouseEnter={() => setSealHovered(true)}
        onMouseLeave={() => setSealHovered(false)}
        onClick={handlePrimaryAction}
        style={{
          left: '40.4%',
          top: '67.3%',
          width: '19.2%',
          height: '9.9%',
          fontSize: 'clamp(10px, 1.3cqw, 17px)',
        }}
        className={`absolute z-20 flex cursor-pointer items-center justify-center overflow-hidden font-bold text-[#2A1F18] transition-colors ${
          sealHovered ? 'bg-[#F2DC9B]/35' : 'bg-transparent hover:bg-[#F2DC9B]/25'
        }`}
      >
        {isFinalDawn ? '최종 정산하기' : '봉인을 풀고 입장'}
      </button>

      {/* 자금 부족 경고 (필요 시 봉인 버튼 아래 여백에 표시) */}
      {warning && (
        <div
          style={{
            left: '24%',
            top: '78.5%',
            width: '52%',
            fontSize: 'clamp(9px, 1.05cqw, 14px)',
          }}
          className="pointer-events-none absolute z-20 text-center font-bold text-[#C94A4A]"
        >
          {warning}
        </div>
      )}

      {/* 좌측 하단에 이미 그려진 금빛 버튼 틀 (중복 테두리 없이 투명 버튼 + #F2DC9B 텍스트) */}
      <button
        type="button"
        onClick={onBack}
        style={{
          left: '2.6%',
          top: '87.2%',
          width: '13.6%',
          height: '8.4%',
          fontSize: 'clamp(10px, 1.25cqw, 16px)',
        }}
        className="absolute z-20 flex cursor-pointer items-center justify-center overflow-hidden bg-transparent font-bold text-[#F2DC9B] transition-colors hover:bg-[#F2DC9B]/15"
      >
        뒤로가기
      </button>
    </DaySceneFrame>
  )
}
