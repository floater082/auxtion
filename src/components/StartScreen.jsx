import { useEffect, useState } from 'react'
import { INITIAL_CASH, MAX_DAYS, TARGET_CASH } from '../logic/auctionEngine.js'
import { NoxMoney } from './NoxIcon.jsx'

function CornerStuds() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 bg-[#F0CE86]"
      />
    </>
  )
}

export default function StartScreen({ onStart }) {
  const [showRules, setShowRules] = useState(false)

  useEffect(() => {
    if (!showRules) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowRules(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showRules])

  return (
    <main className="relative z-20 flex h-screen w-screen items-center justify-center px-4 py-6 text-[#E8DFC8]">
      {/* 오페라 극장 캔버스 위에 뜨는 금빛 이중 픽셀 테두리 타이틀 카드 */}
      <div className="pixel-gold-frame w-full max-w-md bg-[#18171C]/92 px-7 py-8 text-center">
        <CornerStuds />

        <p className="text-[11px] tracking-[0.28em] text-[#C99D4E]">
          UNDERGROUND AUCTION
        </p>
        <h1 className="mt-2.5 text-2xl font-bold tracking-wide text-[#F0CE86] sm:text-3xl">
          지하 암시장 경매장
        </h1>

        <div className="mx-auto mt-4 h-0.5 w-24 bg-[#8F6B32]" />

        {/* 타이틀 버튼 2개만 간결하게 배치 */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn flex-1 cursor-pointer border-2 border-[#F0CE86] bg-[#C99D4E] px-5 py-3 text-sm font-bold text-[#0D0E12] hover:bg-[#F0CE86]"
          >
            경매장 입장
          </button>

          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="pixel-btn flex-1 cursor-pointer border-2 border-[#C99D4E] bg-[#36271E] px-5 py-3 text-sm font-bold text-[#E8DFC8] hover:bg-[#5C4330]"
          >
            규칙 보기
          </button>
        </div>
      </div>

      {/* 규칙 보기 모달 */}
      {showRules && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E12]/80 px-4 py-4"
          onClick={() => setShowRules(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rules-modal-title"
        >
          <div
            className="pixel-gold-frame flex max-h-[88vh] w-full max-w-lg flex-col bg-[#18171C] p-6 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <CornerStuds />

            <div className="flex shrink-0 items-center justify-between border-b-2 border-[#36271E] pb-3">
              <h2
                id="rules-modal-title"
                className="text-base font-bold text-[#F0CE86]"
              >
                경매장 규칙
              </h2>
              <span className="text-[11px] text-[#C99D4E]">14 NIGHTS</span>
            </div>

            <ul className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 text-xs leading-relaxed text-[#E8DFC8]">
              <li className="border-l-2 border-[#C99D4E] pl-3">
                <strong className="text-[#F0CE86]">목표 및 최종 정산:</strong>{' '}
                {MAX_DAYS}일 동안 <NoxMoney amount={INITIAL_CASH} />(녹스)을{' '}
                <NoxMoney amount={TARGET_CASH} /> 이상으로 불리십시오. 보유
                현금이 <NoxMoney amount={0} /> 이하이고 처분할 물품도 없으면
                즉시 파산합니다. {MAX_DAYS}일차 밤 경매가 끝나면{' '}
                <strong className="text-[#F0CE86]">새벽 서재</strong>로 돌아와
                남은 물품을 직접 처분한 뒤 최종 정산으로 마감합니다.
              </li>
              <li className="border-l-2 border-[#8F6B32] pl-3">
                <strong className="text-[#E8DFC8]">
                  실시간 경매 · 장물과 위작:
                </strong>{' '}
                새 호가마다 8초 카운트다운이 초기화됩니다. 출품되는 진품은 모두{' '}
                <strong className="text-[#F0CE86]">장물</strong> 또는 거물
                소유의{' '}
                <strong className="text-[#C94A4A]">위험 장물</strong>이며,
                가짜 <strong className="text-[#C94A4A]">위작</strong>이 섞여
                있습니다(위작은 처분 시 값을 받지 못합니다). 낮에{' '}
                <strong>감정사</strong>를 섭외하면 출품 서류에 현장 감정 소견이
                첨부되고, <strong>정보원</strong>은 당일 경매나 경찰 동향에
                대한 제보를 전합니다.
              </li>
              <li className="border-l-2 border-[#C99D4E]/80 pl-3">
                <strong className="text-[#F0CE86]">익명 입찰자 동향:</strong>{' '}
                진품이 출품되면 객석의 여러 입찰자가 적극적으로 경쟁하며, 특히
                뒤가 구린 위험 장물일수록 큰손이 뛰어들어 호가 싸움이 더욱
                거세집니다. 반대로 위작일 때는 초반 몇 차례만 주고받다 금세
                열기가 식으며 입찰자들이 빠르게 손을 떼는 경향이 있습니다. 물론
                예외는 존재합니다. 진품인데도 유독 객석이 조용해 헐값에
                넘어가는 뜻밖의 횡재가 생기는가 하면, 위작인데도 눈치 없는
                입찰자가 섞여 끝까지 가격을 끌어올리는 함정도 종종 벌어집니다.
              </li>
              <li className="border-l-2 border-[#4E8C7D] pl-3">
                <strong className="text-[#4E8C7D]">
                  낮 서재 · 신문 · 3가지 판매 경로:
                </strong>{' '}
                흑백 조간신문에서 카테고리 시황, 경찰 동향 단신, 당일 출품작의
                도난 사건 기사를 읽으십시오. 진열장·서재 벽면·비밀 창고에
                보관한 물품은 <strong>브로커</strong>에게 시세대로 넘기거나,
                매일 특정 품목을 찾는 <strong>수집가</strong>에게 더 높은 값으로
                팔 수 있습니다. 진품을 이틀 이상 보관하면{' '}
                <strong>원소유자</strong>가 직접 전화를 걸어 가장 높은 값으로
                역거래를 제안하기도 합니다.
              </li>
              <li className="border-l-2 border-[#B8353B] pl-3">
                <strong className="text-[#C94A4A]">
                  위험 장물 · 경찰 단속 · 사채 리스크:
                </strong>{' '}
                위험 장물을 낙찰받거나 브로커에게 넘기면 경찰 단속 위험이
                커집니다. <strong>망꾼</strong>을 고용해 두면 단속 직전 도주
                신호를 받아 빠져나올 수 있습니다. 위험 장물 원소유자의 역거래를
                거절하거나, <strong>사채업자</strong>에게 빌린 돈(매일 이자
                차감·기한 내 원금 상환)의 상환을 거부하면 다음 날 밤부터 목숨을
                위협받게 됩니다.
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setShowRules(false)}
              className="pixel-btn mt-5 w-full shrink-0 cursor-pointer border-2 border-[#C99D4E] bg-[#36271E] py-2.5 text-xs font-bold text-[#E8DFC8] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
