import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PHONE_CONTACTS,
  buildBuybackDialogue,
  buildBuybackResultDialogue,
} from '../data/contacts.js'
import {
  formatMoney,
  getItemRiskLabel,
} from '../logic/auctionEngine.js'
import { formatDebtDueLabel, getLoanLimitForDay } from '../logic/loanSystem.js'
import DaySceneFrame from './DaySceneFrame.jsx'
import { NoxMoney, NoxText } from './NoxIcon.jsx'

// /assets/day_phone.png(4탭) 및 /assets/day_phone_five.png(5탭) 상단 튀어나온 탭 실측 좌표 (2720x1530 기준)
const PHONE_TAB_STYLES = [
  { left: '7.8%', top: '25.5%', width: '6.6%', height: '4.3%' },
  { left: '15.0%', top: '25.5%', width: '6.5%', height: '4.3%' },
  { left: '22.1%', top: '25.5%', width: '6.4%', height: '4.3%' },
  { left: '29.1%', top: '25.5%', width: '6.4%', height: '4.3%' },
  { left: '36.1%', top: '25.5%', width: '6.6%', height: '4.3%' },
]

// /assets/day_phone.png 및 /assets/day_phone_five.png 수화기(다이얼 위쪽) 실측 좌표 (2720x1530 기준)
const HANDSET_HOTSPOT_STYLE = {
  left: '54.0%',
  top: '12.8%',
  width: '41.3%',
  height: '23.8%',
}

// 전화기 확대 화면 오른쪽 전화기 수화기 제거 패치(clip-path) 및 3프레임 수화기 안착 좌표 (2720x1530 기준)
const PHONE_PATCH_CLIP = 'inset(8% 2% 12% 46.5%)'
const PHONE_HANDSET_STYLE = {
  left: '46.4%',
  top: '-4.0%',
  width: '56.4%',
  zIndex: 16,
}

const LOAN_SHARK_CARD = {
  id: 'loanshark',
  number: '0444',
  tabLabel: '사채업자',
  title: '사채업자 명함',
  person: '일수 대출 사무소',
  cost: 0,
  summary: '사채 원금 상환 및 만기 회신 전용 직통 번호 (키패드 1/2 ARS)',
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
const CONNECT_REVEAL_DELAY_MS = 720

export default function DayPhoneView({
  day = 1,
  isFinalDawn = false,
  cash = 0,
  loanState = null,
  phoneCallLog,
  incomingBuybackOffer = null,
  phoneRingFrame = 0,
  onAnswerBuyback,
  onAcceptBuyback,
  onDeclineBuyback,
  onDigitPress,
  onTabSwitchSound,
  onDialNumber,
  onLoanConnect,
  onLoanBlocked,
  onLoanAction,
  onBack,
}) {
  const digitsRef = useRef('')
  const pressTimerRef = useRef(null)
  const connectTimerRef = useRef(null)

  const [activeTabIndex, setActiveTabIndex] = useState(0)
  const [digits, setDigits] = useState('')
  const [pressedKey, setPressedKey] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isCallActive, setIsCallActive] = useState(false)
  // 사채업자 0444 실제 키패드 ARS 단계: null | 'loan_1' | 'loan_2' | 'loan_3' | 'due_1' | 'due_2' | 'due_3'
  const [arsStep, setArsStep] = useState(null)
  const [dialogue, setDialogue] = useState({
    speaker: '안내',
    text: '왼쪽 명함의 4자리 번호를 전화기 버튼이나 키보드로 입력하십시오.',
    isError: false,
  })

  const isBuybackRinging = incomingBuybackOffer?.status === 'ringing'
  const isBuybackAnswered = incomingBuybackOffer?.status === 'answered'

  const showLoanTab = Boolean(loanState?.loanUsed)
  const visibleContacts = showLoanTab
    ? [...PHONE_CONTACTS, LOAN_SHARK_CARD]
    : PHONE_CONTACTS
  const activeContact =
    visibleContacts[activeTabIndex] || visibleContacts[0]
  const isDueToday =
    loanState?.status === 'active' &&
    loanState?.dueDay !== null &&
    day >= loanState.dueDay

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current)
      if (connectTimerRef.current) window.clearTimeout(connectTimerRef.current)
    }
  }, [])

  const flashKey = useCallback((key) => {
    setPressedKey(key)
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current)
    pressTimerRef.current = window.setTimeout(() => {
      setPressedKey(null)
    }, 100)
  }, [])

  const startLoanArsCall = useCallback(() => {
    if (isConnecting || isBuybackRinging || isBuybackAnswered) return
    digitsRef.current = ''
    setArsStep(null)

    // 강제 상환 실행 후(defaulted) 재통화 즉시 차단
    if (loanState?.status === 'defaulted') {
      setDigits('')
      setIsCallActive(false)
      onLoanBlocked?.()
      setDialogue({
        speaker: '전화기',
        text: '전화 연결이 되지 않습니다.',
        isError: true,
      })
      return
    }

    setDigits('0444')
    onLoanConnect?.()
    setIsConnecting(true)
    setDialogue({
      speaker: '전화기',
      text: '[0444] 통화 연결 중...',
      isError: false,
    })

    if (connectTimerRef.current) {
      window.clearTimeout(connectTimerRef.current)
    }
    connectTimerRef.current = window.setTimeout(() => {
      setIsConnecting(false)
      setDigits('')
      const status = loanState?.status || 'none'

      if (status === 'repaid') {
        setIsCallActive(false)
        setDialogue({
          speaker: '사채업자',
          text: '“기존 대출은 이미 전액 상환되었습니다.”',
          isError: false,
        })
        return
      }

      if (status === 'active') {
        if (loanState?.dueDay !== null && day < loanState.dueDay) {
          const remain = loanState.dueDay - day
          setIsCallActive(false)
          setDialogue({
            speaker: '사채업자',
            text: `“상환 기한까지 D-${remain}일 남았습니다.”`,
            isError: false,
          })
          return
        }

        const msg = `원금 ${formatMoney(loanState.principal)} 상환 기한입니다. 전액 상환하시려면 1번, 상환을 거부하시려면 2번을 누르십시오.`
        setIsCallActive(true)
        setArsStep('due_1')
        setDialogue({
          speaker: '사채업자',
          text: `“${msg}”`,
          isError: false,
        })
        return
      }

      // status === 'none': 대출 신청 3단계 ARS
      const limit = getLoanLimitForDay(day)
      if (day >= 11 || loanState?.loanUsed || limit <= 0) {
        setIsCallActive(false)
        setDialogue({
          speaker: '사채업자',
          text: '“현재 대출 접수 기간이 종료되었습니다.”',
          isError: false,
        })
        return
      }

      const step1Msg = `긴급 자금 안내입니다. 현재 한도 ${formatMoney(limit)} 대출을 원하시면 1번, 통화를 종료하시려면 2번을 누르십시오.`
      setIsCallActive(true)
      setArsStep('loan_1')
      setDialogue({
        speaker: '사채업자',
        text: `“${step1Msg}”`,
        isError: false,
      })
    }, CONNECT_REVEAL_DELAY_MS)
  }, [
    isConnecting,
    isBuybackRinging,
    isBuybackAnswered,
    onLoanConnect,
    onLoanBlocked,
    loanState,
    day,
  ])

  const handleArsKeypad = useCallback(
    (key) => {
      if (key !== '1' && key !== '2') return
      const limit = getLoanLimitForDay(day)

      if (arsStep === 'loan_1') {
        if (key === '1') {
          const msg =
            '원금의 5%가 매일 아침 이자로 자동 차감되며, 3일 후 원금 전액을 상환해야 합니다. 조건에 동의하시면 1번, 취소하시려면 2번을 누르십시오.'
          setArsStep('loan_2')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        } else {
          setArsStep(null)
          setIsCallActive(false)
          setDialogue({
            speaker: '사채업자',
            text: '“통화를 종료합니다.”',
            isError: false,
          })
        }
        return
      }

      if (arsStep === 'loan_2') {
        if (key === '1') {
          const msg =
            '기한 내 미상환 시 발생하는 모든 신변의 불이익은 본인 책임입니다. 자금을 즉시 수령하시려면 1번, 취소하시려면 2번을 누르십시오.'
          setArsStep('loan_3')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        } else {
          setArsStep(null)
          setIsCallActive(false)
          setDialogue({
            speaker: '사채업자',
            text: '“대출 신청이 취소되었습니다.”',
            isError: false,
          })
        }
        return
      }

      if (arsStep === 'loan_3') {
        setArsStep(null)
        setIsCallActive(false)
        if (key === '1') {
          onLoanAction?.('borrow', limit)
          setDialogue({
            speaker: '사채업자',
            text: `“${formatMoney(limit)} 입금이 완료되었습니다. 3일 뒤 상환 기한을 잊지 마십시오.”`,
            isError: false,
          })
        } else {
          setDialogue({
            speaker: '사채업자',
            text: '“대출 신청이 취소되었습니다.”',
            isError: false,
          })
        }
        return
      }

      if (arsStep === 'due_1') {
        if (key === '1') {
          setArsStep(null)
          setIsCallActive(false)
          if (cash >= (loanState?.principal || 0)) {
            onLoanAction?.('repay')
            setDialogue({
              speaker: '사채업자',
              text: '“상환이 완료되었습니다.”',
              isError: false,
            })
          } else {
            setDialogue({
              speaker: '사채업자',
              text: '“잔액이 부족합니다. 물품을 처분한 뒤 다시 연락하십시오.”',
              isError: false,
            })
          }
        } else {
          const msg =
            '정말 거부하시겠습니까? 거부하시려면 2번, 이전으로 돌아가시려면 1번을 누르십시오.'
          setArsStep('due_2')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        }
        return
      }

      if (arsStep === 'due_2') {
        if (key === '1') {
          const msg = `원금 ${formatMoney(loanState?.principal || 0)} 상환 기한입니다. 전액 상환하시려면 1번, 상환을 거부하시려면 2번을 누르십시오.`
          setArsStep('due_1')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        } else {
          const msg =
            '거부하면 강제 상환 절차가 실행됩니다. 그래도 거부하시겠습니까? 거부하시려면 2번, 이전으로 돌아가시려면 1번을 누르십시오.'
          setArsStep('due_3')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        }
        return
      }

      if (arsStep === 'due_3') {
        if (key === '1') {
          const msg =
            '정말 거부하시겠습니까? 거부하시려면 2번, 이전으로 돌아가시려면 1번을 누르십시오.'
          setArsStep('due_2')
          setDialogue({ speaker: '사채업자', text: `“${msg}”`, isError: false })
        } else {
          setArsStep(null)
          setIsCallActive(false)
          onLoanAction?.('refuse')
          setDialogue({
            speaker: '사채업자',
            text: '“강제 상환 절차가 실행됩니다.”',
            isError: false,
          })
        }
      }
    },
    [arsStep, day, cash, loanState, onLoanAction],
  )

  const triggerKey = useCallback(
    (key) => {
      if (isConnecting || isBuybackRinging || isBuybackAnswered) return
      onDigitPress(key)
      flashKey(key)

      if (key === '*') {
        digitsRef.current = ''
        setDigits('')
        setArsStep(null)
        setIsCallActive(false)
        setDialogue({
          speaker: '안내',
          text: '입력 번호를 초기화했습니다. 4자리 번호를 눌러 주십시오.',
          isError: false,
        })
        return
      }

      // 0444 ARS 통화 중이면 실제 전화기 숫자 키패드 1, 2 입력으로 단계 진행
      if (arsStep !== null) {
        handleArsKeypad(key)
        return
      }

      if (key === '#' || !/^[0-9]$/.test(key)) return
      if (digitsRef.current.length >= 4) return

      const next = digitsRef.current + key

      if (next.length === 4) {
        if (next === '0444') {
          startLoanArsCall()
          return
        }

        digitsRef.current = ''
        setDigits(next)

        const result = onDialNumber(next)
        if (result.ok) {
          const matchedIdx = PHONE_CONTACTS.findIndex(
            (c) => c.id === result.contactId,
          )
          if (matchedIdx >= 0) {
            setActiveTabIndex(matchedIdx)
          }
          setIsConnecting(true)
          setDialogue({
            speaker: '전화기',
            text: `[${next}] 통화 연결 중...`,
            isError: false,
          })

          if (connectTimerRef.current) {
            window.clearTimeout(connectTimerRef.current)
          }
          connectTimerRef.current = window.setTimeout(() => {
            setIsConnecting(false)
            setIsCallActive(true)
            setDigits('')
            setDialogue({
              speaker: result.speaker,
              text: result.message,
              isError: false,
            })
          }, CONNECT_REVEAL_DELAY_MS)
        } else {
          setIsCallActive(false)
          setDigits('')
          setDialogue({
            speaker: '전화기',
            text: result.message,
            isError: true,
          })
        }
        return
      }

      digitsRef.current = next
      setDigits(next)
    },
    [
      isConnecting,
      isBuybackRinging,
      isBuybackAnswered,
      onDigitPress,
      flashKey,
      arsStep,
      handleArsKeypad,
      startLoanArsCall,
      onDialNumber,
    ],
  )

  // 키보드 숫자(0~9), Backspace, * 입력 지원
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        incomingBuybackOffer?.status === 'ringing' ||
        incomingBuybackOffer?.status === 'answered'
      ) {
        return
      }
      if (event.key >= '0' && event.key <= '9') {
        event.preventDefault()
        triggerKey(event.key)
      } else if (event.key === 'Backspace') {
        event.preventDefault()
        if (isConnecting) return
        onDigitPress('*')
        const trimmed = digitsRef.current.slice(0, -1)
        digitsRef.current = trimmed
        setDigits(trimmed)
      } else if (event.key === '*' || event.key === 'Escape') {
        event.preventDefault()
        triggerKey('*')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerKey, isConnecting, onDigitPress, incomingBuybackOffer])

  const handleHangUp = () => {
    if (connectTimerRef.current) window.clearTimeout(connectTimerRef.current)
    setIsConnecting(false)
    setIsCallActive(false)
    setArsStep(null)
    digitsRef.current = ''
    setDigits('')
    onTabSwitchSound()
    setDialogue({
      speaker: '안내',
      text: '수화기를 내려놓았습니다. 다른 연락처로 걸거나 뒤로가기를 누르십시오.',
      isError: false,
    })
  }

  const handleAcceptBuybackClick = () => {
    if (!incomingBuybackOffer) return
    const formattedPrice = formatMoney(incomingBuybackOffer.offerPrice)
    setDialogue({
      speaker: '원소유자',
      text: buildBuybackResultDialogue(incomingBuybackOffer, true, formattedPrice),
      isError: false,
    })
    onAcceptBuyback?.()
  }

  const handleDeclineBuybackClick = () => {
    if (!incomingBuybackOffer) return
    const formattedPrice = formatMoney(incomingBuybackOffer.offerPrice)
    setDialogue({
      speaker: '원소유자',
      text: buildBuybackResultDialogue(incomingBuybackOffer, false, formattedPrice),
      isError: false,
    })
    onDeclineBuyback?.()
  }

  // 모든 전화(정보원·감정사·망꾼·수집가·사채업자·원소유자)의 단일 공용 하단 대사
  const displayedDialogue = isBuybackRinging
    ? {
        speaker: '수신 전화',
        text: '익명의 회선에서 전화가 울리고 있습니다. 전화기 위 수화기를 클릭해 받으십시오.',
        isError: false,
      }
    : isBuybackAnswered && incomingBuybackOffer
      ? {
          speaker: `원소유자 [${getItemRiskLabel(incomingBuybackOffer.riskLevel)}]`,
          text: buildBuybackDialogue(
            incomingBuybackOffer,
            formatMoney(incomingBuybackOffer.offerPrice),
          ),
          isError: false,
        }
      : dialogue

  return (
    <DaySceneFrame
      bgSrc={
        showLoanTab
          ? './assets/day_phone_five.png'
          : './assets/day_phone.png'
      }
      isFinalDawn={isFinalDawn}
    >
      {/* 수신 전화 울림 중(ringing)에만 오른쪽 전화기(코일 선 + 수화기) 영역을 clip-path로 잘라 수화기 없는 받침대 패치 표시 */}
      {isBuybackRinging && (
        <img
          src="./assets/phone/phone_base_no_handset.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ zIndex: 15, clipPath: PHONE_PATCH_CLIP }}
          className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
        />
      )}

      {/* 수신 전화 울림 중(ringing)에만 3프레임 수화기 진동 스프라이트 표시 (통화 연결 시 패치와 함께 숨겨 기본 정지 배경 노출) */}
      {isBuybackRinging &&
        [0, 1, 2].map((frame) => (
          <img
            key={`phone-handset-${frame}`}
            src={`./assets/phone/phone_handset_${frame}.png`}
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{
              ...PHONE_HANDSET_STYLE,
              visibility: phoneRingFrame === frame ? 'visible' : 'hidden',
            }}
            className="pixel-art pointer-events-none absolute select-none"
          />
        ))}

      {/* 수신 전화 대기 중(ringing)일 때만 활성화되는 수화기 클릭 핫스팟 (평소 투명, 마우스 오버 시에만 테두리 표시) */}
      {isBuybackRinging && (
        <button
          type="button"
          aria-label="수화기 클릭하여 수신 전화 받기"
          onClick={() => onAnswerBuyback?.()}
          style={HANDSET_HOTSPOT_STYLE}
          className="absolute z-30 cursor-pointer border-2 border-transparent bg-transparent transition-colors hover:border-[#F2DC9B] hover:bg-[#F2DC9B]/10 hover:shadow-[0_0_0_2px_rgba(13,14,18,0.65)]"
        />
      )}

      {/* 왼쪽 명함 상단 4개(대출 완료 시 5개) 탭 (배경 PNG 종이 탭 위에 정확히 정렬, 사채업자 포함 전 연락처 동일 검정 잉크 스타일) */}
      {visibleContacts.map((contact, idx) => {
        const isSel = idx === activeTabIndex
        const isLoanTab = contact.id === 'loanshark'
        const isCalled = Boolean(phoneCallLog[contact.number])
        return (
          <button
            key={contact.id}
            type="button"
            onClick={() => {
              onTabSwitchSound()
              setActiveTabIndex(idx)
              if (isLoanTab && !isBuybackRinging && !isBuybackAnswered) {
                startLoanArsCall()
              }
            }}
            style={{
              ...PHONE_TAB_STYLES[idx],
              fontSize: 'clamp(8.5px, 1.0cqw, 13.5px)',
            }}
            className={`absolute z-20 flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap transition-colors ${
              isSel
                ? 'bg-[#F2DC9B]/35 font-bold text-[#2A1F18]'
                : 'bg-transparent font-normal text-[#2A1F18]/75 hover:bg-[#F2DC9B]/20 hover:text-[#2A1F18]'
            }`}
          >
            <span>{contact.tabLabel}</span>
            {isLoanTab && isDueToday && (
              <span className="ml-[0.2cqw] font-bold text-[#2A1F18]">!</span>
            )}
            {!isLoanTab && isCalled && (
              <span className="ml-[0.25cqw] text-[#4E8C7D]">●</span>
            )}
          </button>
        )
      })}

      {/* 왼쪽 명함 본문 영역 (종이 안쪽 여백 엄수) */}
      <div
        style={{
          left: '8.5%',
          top: '33.0%',
          width: '33.5%',
          height: '33.0%',
        }}
        className="pointer-events-none absolute z-10 flex flex-col justify-between overflow-hidden px-[0.8cqw] py-[0.5cqw] text-[#2A1F18]"
      >
        <div className="flex items-start justify-between gap-[0.6cqw] border-b border-[#2A1F18]/35 pb-[0.5cqw]">
          <div className="min-w-0">
            <h3
              style={{ fontSize: 'clamp(11px, 1.45cqw, 19px)' }}
              className="truncate font-bold text-[#181818]"
            >
              {activeContact.title}
            </h3>
            <p
              style={{ fontSize: 'clamp(9px, 1.05cqw, 14px)' }}
              className="truncate text-[#4A4A4A]"
            >
              {activeContact.person}
            </p>
          </div>
          {activeContact.id === 'loanshark' ? (
            <span
              style={{ fontSize: 'clamp(8px, 0.9cqw, 12px)' }}
              className={`shrink-0 border px-[0.4cqw] py-[0.1cqw] font-bold ${
                loanState?.status === 'repaid'
                  ? 'border-[#4E8C7D] text-[#4E8C7D]'
                  : 'border-[#2A1F18] text-[#181818]'
              }`}
            >
              {loanState?.status === 'defaulted'
                ? '강제 상환 대상'
                : loanState?.status === 'repaid'
                  ? '상환 완료'
                  : isDueToday
                    ? '상환 만기일'
                    : formatDebtDueLabel(day, loanState?.dueDay)}
            </span>
          ) : (
            phoneCallLog[activeContact.number] && (
              <span
                style={{ fontSize: 'clamp(8px, 0.9cqw, 12px)' }}
                className="shrink-0 border border-[#4E8C7D] px-[0.4cqw] py-[0.1cqw] font-bold text-[#4E8C7D]"
              >
                통화 완료
              </span>
            )
          )}
        </div>

        <div
          style={{ fontSize: 'clamp(10px, 1.15cqw, 15px)' }}
          className="space-y-[0.45cqw]"
        >
          <div className="flex items-center justify-between border-b border-dashed border-[#2A1F18]/25 pb-[0.3cqw]">
            <span className="text-[#4A4A4A]">전화번호</span>
            <span
              style={{ fontSize: 'clamp(12px, 1.55cqw, 20px)' }}
              className="font-bold tracking-[0.22em] text-[#181818]"
            >
              {activeContact.number}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-dashed border-[#2A1F18]/25 pb-[0.3cqw]">
            <span className="text-[#4A4A4A]">비용</span>
            <span className="font-bold text-[#181818]">
              {activeContact.cost === 0 ? (
                '무료'
              ) : (
                <NoxMoney amount={activeContact.cost} />
              )}
            </span>
          </div>
        </div>

        <p
          style={{ fontSize: 'clamp(9px, 1.02cqw, 13.5px)' }}
          className="break-keep leading-snug text-[#2A1F18]"
        >
          {activeContact.summary}
        </p>
      </div>

      {/* 오른쪽 전화기 번호 표시창 (빈 화면 / 입력 숫자만 순수 흰색 중앙 정렬) */}
      <div
        style={{
          left: '65.2%',
          top: '38.0%',
          width: '19.3%',
          height: '5.3%',
          fontSize: 'clamp(10px, 1.35cqw, 18px)',
        }}
        className="pointer-events-none absolute z-20 flex items-center justify-center overflow-hidden pl-[0.12em] font-bold tracking-[0.12em] text-[#FFFFFF]"
      >
        {digits}
      </div>

      {/* 오른쪽 전화기 3x4 투명 숫자 버튼 그리드 (배경 PNG 숫자 중복 렌더링 없음) */}
      <div
        style={{
          left: '68.8%',
          top: '46.2%',
          width: '12.4%',
          height: '26.0%',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(4, 1fr)',
          gap: '4% 6%',
        }}
        className="absolute z-20"
      >
        {KEYPAD_KEYS.map((key) => {
          const isPressed = pressedKey === key
          return (
            <button
              key={key}
              type="button"
              disabled={isConnecting || isBuybackRinging || isBuybackAnswered}
              aria-label={`전화기 버튼 ${key}`}
              onClick={() => triggerKey(key)}
              className={`cursor-pointer border transition-colors disabled:cursor-not-allowed ${
                isPressed
                  ? 'border-[#F2DC9B] bg-[#0D0E12]/55'
                  : 'border-transparent bg-transparent hover:border-[#F2DC9B]/80 hover:bg-[#F2DC9B]/10'
              }`}
            />
          )
        })}
      </div>

      {/* 하단 바 우측 끝 작은 별 마크 가림 (#0D0E12) */}
      <div
        aria-hidden="true"
        style={{ left: '93.8%', top: '89.8%', width: '3.4%', height: '7.0%' }}
        className="pointer-events-none absolute z-20 bg-[#0D0E12]"
      />

      {/* 하단 금빛 테두리 검은 바 내부 (전화기 전체 단일 공용 대사창: 좌 대사 + 우 버튼) */}
      <div
        style={{
          left: '3.5%',
          top: '89.8%',
          width: '93.0%',
          height: '7.0%',
        }}
        className="absolute z-30 flex items-center justify-between gap-[1cqw] overflow-hidden px-[1cqw]"
      >
        <div
          style={{ fontSize: 'clamp(8.5px, 0.95cqw, 12.5px)' }}
          className={`line-clamp-2 min-w-0 break-keep leading-tight ${
            isBuybackAnswered ? 'w-[68%]' : 'w-[72%]'
          }`}
        >
          <span
            className={`mr-[0.5cqw] font-bold ${
              displayedDialogue.isError ? 'text-[#C94A4A]' : 'text-[#F2DC9B]'
            }`}
          >
            {displayedDialogue.speaker}:
          </span>
          <span
            className={
              displayedDialogue.isError ? 'text-[#C94A4A]' : 'text-[#EAE3D2]'
            }
          >
            <NoxText text={displayedDialogue.text} />
          </span>
        </div>

        <div
          style={{ fontSize: 'clamp(9px, 1.0cqw, 13px)' }}
          className={`flex h-full items-center justify-end gap-[0.6cqw] py-[0.3cqw] ${
            isBuybackAnswered ? 'w-[32%]' : 'w-[28%]'
          }`}
        >
          {isBuybackAnswered ? (
            <>
              <button
                type="button"
                onClick={handleAcceptBuybackClick}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#4E8C7D] bg-[#4E8C7D] px-[0.85cqw] font-bold text-[#0D0E12] hover:bg-[#EAE3D2]"
              >
                역거래 수락
              </button>
              <button
                type="button"
                onClick={handleDeclineBuybackClick}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#C94A4A] bg-[#3D1419] px-[0.85cqw] font-bold text-[#EAE3D2] hover:bg-[#C94A4A]"
              >
                거절
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={
                  !isCallActive && !isConnecting && digits.length === 0
                }
                onClick={handleHangUp}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#6E5438] bg-[#2A1F18] px-[0.8cqw] font-bold text-[#EAE3D2] hover:border-[#C99D4E] disabled:cursor-not-allowed disabled:border-[#2A1F18] disabled:bg-[#15171F] disabled:text-[#B8B0A0]/35"
              >
                수화기 놓기
              </button>

              <button
                type="button"
                onClick={onBack}
                className="pixel-btn h-full cursor-pointer whitespace-nowrap border-2 border-[#C99D4E] bg-[#15171F] px-[0.9cqw] font-bold text-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
              >
                뒤로가기
              </button>
            </>
          )}
        </div>
      </div>
    </DaySceneFrame>
  )
}
