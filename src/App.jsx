import { useCallback, useEffect, useRef, useState } from 'react'
import { ITEMS } from './data/items.js'
import {
  CONTACT_BY_NUMBER,
  buildContactDialogue,
  generateDailyInformantTip,
} from './data/contacts.js'
import {
  BID_BUBBLE_DURATION_MS,
  GAVEL_DURATION_MS,
  NORMAL_ADVANCE_DELAY_MS,
  createCrowdBiddersForLot,
  getAuctioneerCommentary,
  getBidStepConfig,
  planNextCrowdBid,
  resolveRemainingCrowdAuction,
} from './logic/aiBidding.js'
import {
  INITIAL_CASH,
  MAX_DAYS,
  TARGET_CASH,
  formatMoney,
  formatSignedMoney,
  normalizeBidAmount,
  selectNightItems,
} from './logic/auctionEngine.js'
import {
  GARAGE_UNLOCK_COST,
  MAX_CABINET_SLOTS,
  MAX_GARAGE_SLOTS,
  MAX_WALL_SLOTS,
  calculateGeneralMarketSale,
  generateDailyMarket,
  getItemCollectorCategory,
} from './logic/dayMarket.js'
import {
  calculateRaidFine,
  createInitialRaidProfile,
  getEffectiveNightRaidRisk,
  rollRaidForLot,
  updateRaidAfterNight,
  updateRaidAfterStolenPublicSale,
  updateRaidAfterWin,
} from './logic/raidSystem.js'
import {
  calculateDailyInterest,
  createInitialLoanState,
  shouldOfferLoanCard,
} from './logic/loanSystem.js'
import {
  playCountdownTickSound,
  playCrowdBidSound,
  playEscapeSound,
  playGarageUnlockSound,
  playGavelStrikeSound,
  playJumpBidSound,
  playLookoutBeepSound,
  playObjectClickSound,
  playPaperRustleSound,
  playPhoneConnectSound,
  playPhoneDigitSound,
  playPhoneErrorSound,
  playPhonePickup,
  playPhoneRing,
  playPlayerBidSound,
  playPoliceSirenSound,
  playSaleCashSound,
  playWaxSealSound,
  setSoundMuted,
  stopCutsceneSounds,
  stopPhoneRing,
  stopPoliceSirenSound,
  unlockAudio,
} from './logic/sound.js'
import ControlPanel from './components/ControlPanel.jsx'
import DayCabinetView from './components/DayCabinetView.jsx'
import DayGarageView from './components/DayGarageView.jsx'
import DayInvitationView from './components/DayInvitationView.jsx'
import DayNewspaperView from './components/DayNewspaperView.jsx'
import DayPhoneView from './components/DayPhoneView.jsx'
import DayStudyCanvas from './components/DayStudyCanvas.jsx'
import EnforcerDeathCutscene from './components/EnforcerDeathCutscene.jsx'
import GarageUnlockModal from './components/GarageUnlockModal.jsx'
import LotDossierModal from './components/LotDossierModal.jsx'
import { NoxText } from './components/NoxIcon.jsx'
import OperaStageCanvas from './components/OperaStageCanvas.jsx'
import RaidResultScreen from './components/RaidResultScreen.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import StartScreen from './components/StartScreen.jsx'
import TopBar from './components/TopBar.jsx'

const RAID_CUTSCENE_MS = 2800
const RAID_TAKEDOWN_AT_MS = 1300
const TICK_INTERVAL_MS = 50
const CHEAT_BONUS_CASH = 10000000
const CHEAT_CLICK_WINDOW_MS = 2000
const CHEAT_CLICK_TARGET = 5
const CHEAT_TOAST_MS = 3200
const IS_DEV = import.meta.env.DEV
const PHONE_RING_CYCLE_MS = 2400
const PHONE_RING_ACTIVE_MS = 900
const PHONE_RING_FRAME_MS = 70
const PHONE_RING_SEQUENCE = [0, 1, 0, 2]
const PHONE_PRELOAD_ASSETS = [
  './assets/phone/study_base_no_handset.png',
  './assets/phone/study_handset_0.png',
  './assets/phone/study_handset_1.png',
  './assets/phone/study_handset_2.png',
  './assets/phone/phone_base_no_handset.png',
  './assets/phone/phone_handset_0.png',
  './assets/phone/phone_handset_1.png',
  './assets/phone/phone_handset_2.png',
]
const SAMPLE_DEV_TRANSACTIONS = [
  {
    id: 'dev-tx-1',
    day: 1,
    type: 'BUY',
    itemName: '액션 코믹스 1호 (1938년 초판)',
    price: 4200,
  },
  {
    id: 'dev-tx-2',
    day: 2,
    type: 'SELL',
    channel: '브로커',
    itemName: '액션 코믹스 1호 (1938년 초판)',
    price: 9900,
  },
  {
    id: 'dev-tx-3',
    day: 3,
    type: 'BUY',
    itemName: '조선 백자 대호 (달항아리)',
    price: 8500,
  },
  {
    id: 'dev-tx-4',
    day: 5,
    type: 'SELL',
    channel: '역거래',
    itemName: '조선 백자 대호 (달항아리)',
    price: 24800,
  },
]

function createInitialStats() {
  return {
    totalWonCount: 0,
    fakeBoughtCount: 0,
    stolenTradedCount: 0,
    escapeCount: 0,
    raidCaughtCount: 0,
  }
}

function createInitialLotState(item) {
  return {
    currentBid: item.startingPrice,
    highestBidder: null, // 'player' | seatId | null
    crowdBidders: createCrowdBiddersForLot(item),
    status: 'dossier', // 'dossier' | 'live' | 'sold' | 'raided'
    deadline: null,
    remainingMs: GAVEL_DURATION_MS,
    countdownVoiceStage: 'open', // 'open' | 'once' | 'twice'
    commentary: '출품 서류를 확인해 주십시오.',
    resolutionBanner: null,
    advanceDelayMs: NORMAL_ADVANCE_DELAY_MS,
  }
}

function getSoldBanner(winner, finalBid) {
  if (!winner) {
    return '유찰 — 입찰자 없음'
  }
  if (winner === 'player') {
    return `낙찰! (나 · ${formatMoney(finalBid)})`
  }
  return `낙찰! (익명 입찰자 · ${formatMoney(finalBid)})`
}

function App() {
  const [phase, setPhase] = useState('title') // 'title' | 'day' | 'night' | 'raid' | 'result'
  const [outcome, setOutcome] = useState(null) // 'clear' | 'bankrupt' | 'failed' | null
  const [day, setDay] = useState(1)
  const [cash, setCash] = useState(INITIAL_CASH)
  const [usedItemIds, setUsedItemIds] = useState([])
  const [nightItems, setNightItems] = useState([])
  const [upcomingNightItems, setUpcomingNightItems] = useState([])
  const [lotIndex, setLotIndex] = useState(0)
  const [lot, setLot] = useState(null)
  const [wonItemsTonight, setWonItemsTonight] = useState([])
  const [stats, setStats] = useState(createInitialStats)

  // 낮 서재(진열장 6칸 + 벽면 2칸) & 지하 비밀 창고(벙커 2칸) 상태
  const [inventory, setInventory] = useState([]) // 소형 진열장 6칸 [{ instanceId, item, paidPrice }]
  const [wallItems, setWallItems] = useState([null, null]) // 서재 벽면 2칸 [leftSlot0, rightSlot1]
  const [isGarageUnlocked, setIsGarageUnlocked] = useState(false)
  const [garageItems, setGarageItems] = useState([null, null]) // 대형 비밀 창고 2칸 [slot0, slot1]
  const [pendingLargeItems, setPendingLargeItems] = useState([]) // 창고 미개방 시 대형 물품 임시 대기열
  const [showGarageUnlockModal, setShowGarageUnlockModal] = useState(false)
  const [studyView, setStudyView] = useState('main') // 'main' | 'cabinet' | 'newspaper' | 'phone' | 'invitation' | 'garage'
  const [dailyMarket, setDailyMarket] = useState(null)
  const [dailyInformantTip, setDailyInformantTip] = useState(null)
  const [phoneCallLog, setPhoneCallLog] = useState({})
  const [studyNotice, setStudyNotice] = useState('조사할 사물을 선택하세요.')
  const [cabinetSaleMsg, setCabinetSaleMsg] = useState('')
  const [wallSaleMsg, setWallSaleMsg] = useState('')
  const [garageSaleMsg, setGarageSaleMsg] = useState('')
  const [invitationWarning, setInvitationWarning] = useState('')

  // 8비트 사운드 음소거 상태 & 망치 흔들림 트리거 키
  const [isMuted, setIsMuted] = useState(false)
  const [gavelShakeKey, setGavelShakeKey] = useState(0)

  // 망꾼·감정사 섭외 상태 (전화로 당일 고용, 다음 날 자동 초기화)
  const [hasLookout, setHasLookout] = useState(false)
  const [hasAppraiser, setHasAppraiser] = useState(false)

  // 고리대금(일수 대출) 상태 및 명함 4단계 애니메이션 ('hidden' | 'entering' | 'zoomed' | 'docked')
  const [loanState, setLoanState] = useState(createInitialLoanState)
  const [loanCardPhase, setLoanCardPhase] = useState('hidden')
  const [defaultWarningBanner, setDefaultWarningBanner] = useState('')
  const loanStateRef = useRef(createInitialLoanState())
  const loanCardSoundTimerRef = useRef(null)
  const loanCardZoomTimerRef = useRef(null)
  const defaultWarningTimerRef = useRef(null)

  // 원소유자 역거래 수신 전화 상태 & 위험 장물 거절 시 50% 사망 위협 상태
  const [incomingBuybackOffer, setIncomingBuybackOffer] = useState(null)
  const [ownerThreatState, setOwnerThreatState] = useState({
    active: false,
    refusalDay: null,
  })
  const ownerThreatStateRef = useRef({ active: false, refusalDay: null })

  // 14일차 마지막 판매용 새벽 서재 페이즈 및 미처분 확인 모달
  const [isFinalDawn, setIsFinalDawn] = useState(false)
  const [showDawnConfirmModal, setShowDawnConfirmModal] = useState(false)
  // 수신 전화 3프레임 수화기 진동 애니메이션 프레임 (0: 정지, 1: 좌기울임, 2: 우기울임)
  const [phoneRingFrame, setPhoneRingFrame] = useState(0)

  // 게임 전체 거래 영수증 로그 (구매 / 브로커·수집가·역거래 판매)
  const [transactionLog, setTransactionLog] = useState([])
  const txSeqRef = useRef(0)

  const appendTransaction = useCallback((entry) => {
    txSeqRef.current += 1
    setTransactionLog((prev) => [
      ...prev,
      {
        id: `tx-${txSeqRef.current}`,
        ...entry,
      },
    ])
  }, [])

  const setOwnerThreatSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(ownerThreatStateRef.current)
        : nextValue
    const safe = {
      active: Boolean(resolved?.active),
      refusalDay: resolved?.refusalDay ?? null,
    }
    ownerThreatStateRef.current = safe
    setOwnerThreatState(safe)
    return safe
  }, [])

  const clearBuybackIfMatches = useCallback((instanceId) => {
    if (!instanceId) return
    setIncomingBuybackOffer((prev) =>
      prev && prev.instanceId === instanceId ? null : prev,
    )
  }, [])

  const setLoanStateSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(loanStateRef.current)
        : nextValue
    loanStateRef.current = resolved
    setLoanState(resolved)
    return resolved
  }, [])

  const clearLoanCardTimers = useCallback(() => {
    if (loanCardSoundTimerRef.current) {
      window.clearTimeout(loanCardSoundTimerRef.current)
      loanCardSoundTimerRef.current = null
    }
    if (loanCardZoomTimerRef.current) {
      window.clearTimeout(loanCardZoomTimerRef.current)
      loanCardZoomTimerRef.current = null
    }
  }, [])

  // 보이지 않는 내부 경찰 단속 상태 (UI에 수치·확률·게이지 절대 미표시)
  const [raidProfile, setRaidProfile] = useState(createInitialRaidProfile)
  const [lookoutWarning, setLookoutWarning] = useState(false)
  const [raidTriggered, setRaidTriggered] = useState(false)
  const [raidStartedAt, setRaidStartedAt] = useState(null)
  const [raidSubPhase, setRaidSubPhase] = useState(null) // null | 'breach' | 'takedown'
  const [raidResult, setRaidResult] = useState(null)

  // 읽기 전용 예정 입찰가, 자동 상향 보정 점멸 키, 경고 문구, 실시간 서류 다시 보기 오버레이
  const [bidInput, setBidInput] = useState('')
  const [bidAutoBumpKey, setBidAutoBumpKey] = useState(0)
  const [warning, setWarning] = useState('')
  const [isDossierPeekOpen, setIsDossierPeekOpen] = useState(false)

  // 개발·테스트용 비밀 치트 코드 알림 및 입력 버퍼
  const [cheatToast, setCheatToast] = useState('')
  const cheatKeyBufRef = useRef('')
  const cheatKeyLastAtRef = useRef(0)
  const cheatCashClicksRef = useRef([])
  const cheatToastTimerRef = useRef(null)

  // 익명 관중 입찰 말풍선 & 팻말 상태
  const [activeBubbles, setActiveBubbles] = useState({})
  const bubbleTimersRef = useRef({})
  const bidKeyCounterRef = useRef(0)
  const itemInstanceSeqRef = useRef(0)
  const resolvedLotKeyRef = useRef(null)

  // 단속 타이머 & 최신 상태 동기화 ref (보관함·낙찰 배열 누락 방지)
  const raidRolledTonightRef = useRef(false)
  const raidScheduledTimerRef = useRef(null)
  const raidImpactTimerRef = useRef(null)
  const raidTakedownTimerRef = useRef(null)
  const raidPanicTimerRef = useRef(null)
  const inventoryRef = useRef([])
  const wallItemsRef = useRef([null, null])
  const wonItemsTonightRef = useRef([])
  const isGarageUnlockedRef = useRef(false)
  const garageItemsRef = useRef([null, null])
  const pendingLargeItemsRef = useRef([])

  const setInventorySync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(inventoryRef.current)
        : nextValue
    const safeList = Array.isArray(resolved) ? [...resolved] : []
    inventoryRef.current = safeList
    setInventory(safeList)
    return safeList
  }, [])

  const setWallItemsSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(wallItemsRef.current)
        : nextValue
    const safeSlots = [resolved?.[0] || null, resolved?.[1] || null]
    wallItemsRef.current = safeSlots
    setWallItems(safeSlots)
    return safeSlots
  }, [])

  const setGarageUnlockedSync = useCallback((nextBool) => {
    const val = Boolean(nextBool)
    isGarageUnlockedRef.current = val
    setIsGarageUnlocked(val)
    return val
  }, [])

  const setGarageItemsSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(garageItemsRef.current)
        : nextValue
    const safeSlots = [
      resolved?.[0] || null,
      resolved?.[1] || null,
    ]
    garageItemsRef.current = safeSlots
    setGarageItems(safeSlots)
    return safeSlots
  }, [])

  const setPendingLargeSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(pendingLargeItemsRef.current)
        : nextValue
    const safeList = Array.isArray(resolved) ? [...resolved] : []
    pendingLargeItemsRef.current = safeList
    setPendingLargeItems(safeList)
    return safeList
  }, [])

  const setWonItemsSync = useCallback((nextValue) => {
    const resolved =
      typeof nextValue === 'function'
        ? nextValue(wonItemsTonightRef.current)
        : nextValue
    const safeList = Array.isArray(resolved) ? [...resolved] : []
    wonItemsTonightRef.current = safeList
    setWonItemsTonight(safeList)
    return safeList
  }, [])

  const liveRefs = useRef({
    cash: INITIAL_CASH,
    day: 1,
    lot: null,
    lotIndex: 0,
    nightItems: [],
    wonItemsTonight: [],
    inventory: [],
    hasLookout: false,
    raidProfile: createInitialRaidProfile(),
    bidInput: '',
  })

  liveRefs.current = {
    cash,
    day,
    lot,
    lotIndex,
    nightItems,
    wonItemsTonight,
    inventory,
    hasLookout,
    raidProfile,
    bidInput,
  }

  // 첫 클릭/키 입력 시 브라우저 AudioContext 안전 활성화
  useEffect(() => {
    const handleFirstInteraction = () => {
      unlockAudio()
    }
    window.addEventListener('pointerdown', handleFirstInteraction, { once: true })
    window.addEventListener('keydown', handleFirstInteraction, { once: true })
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction)
      window.removeEventListener('keydown', handleFirstInteraction)
    }
  }, [])

  const handleToggleMute = useCallback(() => {
    unlockAudio()
    setIsMuted((prev) => {
      const next = !prev
      setSoundMuted(next)
      return next
    })
  }, [])

  const clearAllBubbles = useCallback(() => {
    Object.values(bubbleTimersRef.current).forEach((timerId) => {
      window.clearTimeout(timerId)
    })
    bubbleTimersRef.current = {}
    setActiveBubbles({})
  }, [])

  const clearRaidTimers = useCallback(() => {
    if (raidScheduledTimerRef.current) {
      window.clearTimeout(raidScheduledTimerRef.current)
      raidScheduledTimerRef.current = null
    }
    if (raidImpactTimerRef.current) {
      window.clearTimeout(raidImpactTimerRef.current)
      raidImpactTimerRef.current = null
    }
    if (raidTakedownTimerRef.current) {
      window.clearTimeout(raidTakedownTimerRef.current)
      raidTakedownTimerRef.current = null
    }
    if (raidPanicTimerRef.current) {
      window.clearTimeout(raidPanicTimerRef.current)
      raidPanicTimerRef.current = null
    }
    stopPoliceSirenSound()
  }, [])

  const showBidBubble = useCallback((seatId, amount) => {
    if (!seatId) return
    bidKeyCounterRef.current += 1
    const bidKey = bidKeyCounterRef.current

    if (bubbleTimersRef.current[seatId]) {
      window.clearTimeout(bubbleTimersRef.current[seatId])
    }

    setActiveBubbles((prev) => ({
      ...prev,
      [seatId]: { amount, bidKey, startedAt: performance.now() },
    }))

    bubbleTimersRef.current[seatId] = window.setTimeout(() => {
      setActiveBubbles((prev) => {
        if (!prev[seatId] || prev[seatId].bidKey !== bidKey) {
          return prev
        }
        const next = { ...prev }
        delete next[seatId]
        return next
      })
      delete bubbleTimersRef.current[seatId]
    }, BID_BUBBLE_DURATION_MS)
  }, [])

  // 개발 모드 전용 사망 컷신 단독 테스트 상태 (게임 진행·대출 상태와 완전 독립)
  const [isCutsceneTestOpen, setIsCutsceneTestOpen] = useState(false)
  const [cutsceneTestKey, setCutsceneTestKey] = useState(0)

  const triggerCutsceneTest = useCallback(() => {
    if (!IS_DEV) return
    unlockAudio()
    setIsCutsceneTestOpen(true)
    setCutsceneTestKey((prev) => prev + 1)
  }, [])

  const closeCutsceneTest = useCallback(() => {
    stopPoliceSirenSound()
    stopCutsceneSounds()
    setIsCutsceneTestOpen(false)
  }, [])

  // 개발 모드 F5: 14일 새벽 서재 바로가기
  const triggerDevFinalDawn = useCallback(() => {
    if (!IS_DEV) return
    unlockAudio()
    closeCutsceneTest()
    clearAllBubbles()
    clearRaidTimers()
    clearLoanCardTimers()
    stopPhoneRing()

    let nextInv = [...inventoryRef.current]
    if (
      nextInv.length === 0 &&
      !wallItemsRef.current.some(Boolean) &&
      !garageItemsRef.current.some(Boolean)
    ) {
      const sampleItem =
        ITEMS.find((i) => i.id === 'item_21') ||
        ITEMS.find((i) => (i.storageLocation || 'showcase') === 'showcase') ||
        ITEMS[0]
      itemInstanceSeqRef.current += 1
      nextInv = [
        {
          instanceId: `dev-dawn-${itemInstanceSeqRef.current}-${sampleItem.id}`,
          item: { ...sampleItem, status: 'genuine' },
          paidPrice:
            Math.round(((sampleItem.basePrice || 10000) * 0.7) / 100) * 100,
          acquiredDay: MAX_DAYS,
        },
      ]
      setInventorySync(nextInv)
    }

    const activeWall = wallItemsRef.current.filter(Boolean)
    const activeGarage = isGarageUnlockedRef.current
      ? garageItemsRef.current.filter(Boolean)
      : []
    const sellableOwned = [...nextInv, ...activeWall, ...activeGarage]

    setDay(MAX_DAYS)
    setCash((prev) => (prev <= 0 ? INITIAL_CASH : prev))
    setIsFinalDawn(true)
    setShowDawnConfirmModal(false)
    setDailyMarket(generateDailyMarket(MAX_DAYS, sellableOwned, []))
    setDailyInformantTip(null)
    setPhoneCallLog({})
    setHasLookout(false)
    setHasAppraiser(false)
    setLoanCardPhase('hidden')
    setIncomingBuybackOffer(null)
    setStudyView('main')
    setStudyNotice(
      '마지막 밤 경매가 종료되었습니다. 남은 물품을 직접 처분한 뒤 최종 정산을 진행하십시오.',
    )
    setPhase('day')
  }, [
    closeCutsceneTest,
    clearAllBubbles,
    clearRaidTimers,
    clearLoanCardTimers,
    setInventorySync,
  ])

  // 개발 모드 F6: 클리어 화면 바로가기
  const triggerDevClear = useCallback(() => {
    if (!IS_DEV) return
    unlockAudio()
    closeCutsceneTest()
    clearAllBubbles()
    clearRaidTimers()
    clearLoanCardTimers()
    stopPhoneRing()
    setTransactionLog((prev) =>
      prev.length > 0 ? prev : [...SAMPLE_DEV_TRANSACTIONS],
    )
    setDay(MAX_DAYS)
    setCash(550000)
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setIncomingBuybackOffer(null)
    setOutcome('clear')
    setPhase('result')
  }, [closeCutsceneTest, clearAllBubbles, clearRaidTimers, clearLoanCardTimers])

  // 개발 모드 F7: 파산 화면 바로가기
  const triggerDevBankrupt = useCallback(() => {
    if (!IS_DEV) return
    unlockAudio()
    closeCutsceneTest()
    clearAllBubbles()
    clearRaidTimers()
    clearLoanCardTimers()
    stopPhoneRing()
    setTransactionLog((prev) =>
      prev.length > 0 ? prev : [...SAMPLE_DEV_TRANSACTIONS],
    )
    setCash(0)
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setIncomingBuybackOffer(null)
    setOutcome('bankrupt')
    setPhase('result')
  }, [closeCutsceneTest, clearAllBubbles, clearRaidTimers, clearLoanCardTimers])

  // 개발 모드 F8: 역거래 조건 발동된 낮 서재 바로가기 (전화벨 즉시 울림)
  const triggerDevBuybackDay = useCallback(() => {
    if (!IS_DEV) return
    unlockAudio()
    closeCutsceneTest()
    clearAllBubbles()
    clearRaidTimers()
    clearLoanCardTimers()

    const targetDay = Math.max(day, 3)
    let nextInv = [...inventoryRef.current]
    let targetEntry = nextInv.find(
      (entry) =>
        entry?.item?.status === 'genuine' &&
        Number.isFinite(entry.acquiredDay) &&
        targetDay - entry.acquiredDay >= 2,
    )

    if (!targetEntry) {
      const sampleItem =
        ITEMS.find((i) => i.id === 'item_21') ||
        ITEMS.find((i) => (i.storageLocation || 'showcase') === 'showcase') ||
        ITEMS[0]
      itemInstanceSeqRef.current += 1
      targetEntry = {
        instanceId: `dev-buyback-${itemInstanceSeqRef.current}-${sampleItem.id}`,
        item: { ...sampleItem, status: 'genuine' },
        paidPrice: Math.round(((sampleItem.basePrice || 10000) * 0.7) / 100) * 100,
        acquiredDay: targetDay - 2,
      }
      nextInv = [targetEntry, ...nextInv].slice(0, MAX_CABINET_SLOTS)
      setInventorySync(nextInv)
    }

    const baseVal =
      targetEntry.item.basePrice ?? targetEntry.item.appraisalValue ?? 10000
    const nextBuyback = {
      instanceId: targetEntry.instanceId,
      storageType: 'cabinet',
      slotIndex: null,
      item: targetEntry.item,
      paidPrice: targetEntry.paidPrice,
      riskLevel: targetEntry.item.riskLevel || 'normal',
      offerPrice: Math.round((baseVal * 3.1) / 100) * 100,
      status: 'ringing',
    }

    if (!dailyMarket) {
      setDailyMarket(generateDailyMarket(targetDay, nextInv, []))
    }
    setDay(targetDay)
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setLoanCardPhase('hidden')
    setStudyView('main')
    setStudyNotice('조사할 사물을 선택하세요.')
    setIncomingBuybackOffer(nextBuyback)
    setPhase('day')
  }, [
    day,
    dailyMarket,
    closeCutsceneTest,
    clearAllBubbles,
    clearRaidTimers,
    clearLoanCardTimers,
    setInventorySync,
  ])

  // 개발 모드 F5(14일 새벽) / F6(클리어) / F7(파산) / F8(역거래 서재) / F9(사망 컷신) & ESC(컷신 테스트 종료) 단축키
  useEffect(() => {
    if (!IS_DEV) return undefined
    const handleDevTestKey = (event) => {
      if (event.key === 'F5') {
        event.preventDefault()
        triggerDevFinalDawn()
      } else if (event.key === 'F6') {
        event.preventDefault()
        triggerDevClear()
      } else if (event.key === 'F7') {
        event.preventDefault()
        triggerDevBankrupt()
      } else if (event.key === 'F8') {
        event.preventDefault()
        triggerDevBuybackDay()
      } else if (event.key === 'F9') {
        event.preventDefault()
        triggerCutsceneTest()
      } else if (event.key === 'Escape' && isCutsceneTestOpen) {
        event.preventDefault()
        closeCutsceneTest()
      }
    }
    window.addEventListener('keydown', handleDevTestKey)
    return () => window.removeEventListener('keydown', handleDevTestKey)
  }, [
    triggerDevFinalDawn,
    triggerDevClear,
    triggerDevBankrupt,
    triggerDevBuybackDay,
    triggerCutsceneTest,
    closeCutsceneTest,
    isCutsceneTestOpen,
  ])

  // 개발·테스트용 비밀 치트 발동 (+₦10,000,000 즉시 지급, 14일차 진행 연속성 유지)
  const triggerDevCheat = useCallback(() => {
    unlockAudio()
    playSaleCashSound(CHEAT_BONUS_CASH)
    setCash((prev) => prev + CHEAT_BONUS_CASH)
    setCheatToast(
      `테스트 치트 활성화: +${formatMoney(CHEAT_BONUS_CASH)} 지급되었습니다.`,
    )
    if (cheatToastTimerRef.current) {
      window.clearTimeout(cheatToastTimerRef.current)
    }
    cheatToastTimerRef.current = window.setTimeout(() => {
      setCheatToast('')
      cheatToastTimerRef.current = null
    }, CHEAT_TOAST_MS)
  }, [])

  // 1) 키보드 입력 방식: input/textarea 포커스가 없을 때 '7777' 연속 입력 시 발동
  useEffect(() => {
    if (phase !== 'day' && phase !== 'night' && phase !== 'raid') {
      cheatKeyBufRef.current = ''
      return undefined
    }

    const handleCheatKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const active = document.activeElement
      const tag = active?.tagName?.toUpperCase()
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        active?.isContentEditable
      ) {
        return
      }

      const now = performance.now()
      if (now - cheatKeyLastAtRef.current > 2500) {
        cheatKeyBufRef.current = ''
      }
      cheatKeyLastAtRef.current = now

      if (/^[0-9]$/.test(event.key)) {
        cheatKeyBufRef.current = (cheatKeyBufRef.current + event.key).slice(-4)
        if (cheatKeyBufRef.current === '7777') {
          cheatKeyBufRef.current = ''
          triggerDevCheat()
        }
      } else {
        cheatKeyBufRef.current = ''
      }
    }

    window.addEventListener('keydown', handleCheatKeyDown)
    return () => window.removeEventListener('keydown', handleCheatKeyDown)
  }, [phase, triggerDevCheat])

  // 수화기 진동 스프라이트 & 패치 이미지 초기 프리로드 (프레임 교체 시 깜빡임 방지)
  useEffect(() => {
    PHONE_PRELOAD_ASSETS.forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  // 낮 서재/전화기 화면에서 역거래 수신 전화(ringing) 2.4초 주기 벨소리 + 3프레임 수화기 진동 싱크
  // - 0.0초 ~ 0.9초: 70ms 간격으로 handset_0 -> handset_1 -> handset_0 -> handset_2 교체 + playPhoneRing()
  // - 0.9초 ~ 2.4초: handset_0 정지 대기
  // - 수화기 클릭(answered), 다른 페이즈 이동, 언마운트 시 즉시 타이머·오디오 정리
  useEffect(() => {
    const isRingingNow =
      phase === 'day' && incomingBuybackOffer?.status === 'ringing'

    if (!isRingingNow) {
      stopPhoneRing()
      setPhoneRingFrame(0)
      return undefined
    }

    let frameIntervalId = null
    let restTimeoutId = null

    const clearBurstTimers = () => {
      if (frameIntervalId !== null) {
        window.clearInterval(frameIntervalId)
        frameIntervalId = null
      }
      if (restTimeoutId !== null) {
        window.clearTimeout(restTimeoutId)
        restTimeoutId = null
      }
    }

    const startRingBurst = () => {
      clearBurstTimers()
      playPhoneRing()

      let stepIdx = 0
      setPhoneRingFrame(PHONE_RING_SEQUENCE[stepIdx])
      frameIntervalId = window.setInterval(() => {
        stepIdx = (stepIdx + 1) % PHONE_RING_SEQUENCE.length
        setPhoneRingFrame(PHONE_RING_SEQUENCE[stepIdx])
      }, PHONE_RING_FRAME_MS)

      restTimeoutId = window.setTimeout(() => {
        if (frameIntervalId !== null) {
          window.clearInterval(frameIntervalId)
          frameIntervalId = null
        }
        setPhoneRingFrame(0)
      }, PHONE_RING_ACTIVE_MS)
    }

    startRingBurst()
    const cycleIntervalId = window.setInterval(
      startRingBurst,
      PHONE_RING_CYCLE_MS,
    )

    return () => {
      window.clearInterval(cycleIntervalId)
      clearBurstTimers()
      stopPhoneRing()
      setPhoneRingFrame(0)
    }
  }, [phase, incomingBuybackOffer?.status])

  // 2) 화면 클릭(터치) 방식: 우측 상단 '자금 ₦...' 영역을 2초 이내 5회 연속 클릭 시 발동
  const handleCashBadgeClick = useCallback(() => {
    if (phase !== 'day' && phase !== 'night' && phase !== 'raid') return
    const now = performance.now()
    const recent = cheatCashClicksRef.current.filter(
      (ts) => now - ts <= CHEAT_CLICK_WINDOW_MS,
    )
    recent.push(now)
    if (recent.length >= CHEAT_CLICK_TARGET) {
      cheatCashClicksRef.current = []
      triggerDevCheat()
    } else {
      cheatCashClicksRef.current = recent
    }
  }, [phase, triggerDevCheat])

  useEffect(() => {
    return () => {
      clearAllBubbles()
      clearRaidTimers()
      clearLoanCardTimers()
      if (cheatToastTimerRef.current) {
        window.clearTimeout(cheatToastTimerRef.current)
      }
      if (defaultWarningTimerRef.current) {
        window.clearTimeout(defaultWarningTimerRef.current)
      }
    }
  }, [clearAllBubbles, clearRaidTimers, clearLoanCardTimers])

  // 경고 문구 자동 소멸 (2.5초)
  useEffect(() => {
    if (!warning) return undefined
    const timerId = window.setTimeout(() => setWarning(''), 2500)
    return () => window.clearTimeout(timerId)
  }, [warning])

  /**
   * 새로운 날의 낮 서재 진입 (통화 기록·시세·수집가 의뢰·망꾼 상태 전면 리셋)
   */
  const enterDayStudy = useCallback(
    ({
      targetDay,
      finalDawn = false,
      nextCash,
      nextInventory,
      nextWallItems = wallItemsRef.current,
      nextGarageItems = garageItemsRef.current,
      nextPendingLarge = pendingLargeItemsRef.current,
      nextProfile,
      currentUsedIds,
      boughtCountTonight = 0,
      noticeText = '조사할 사물을 선택하세요.',
    }) => {
      clearRaidTimers()
      clearAllBubbles()
      clearLoanCardTimers()

      const committedInventory = Array.isArray(nextInventory)
        ? nextInventory.filter((entry) => entry && entry.item)
        : []
      const committedWall = [nextWallItems?.[0] || null, nextWallItems?.[1] || null]
      const committedGarage = [
        nextGarageItems?.[0] || null,
        nextGarageItems?.[1] || null,
      ]
      const committedPending = Array.isArray(nextPendingLarge)
        ? nextPendingLarge.filter((entry) => entry && entry.item)
        : []
      const activeWallEntries = committedWall.filter(Boolean)
      const activeGarageEntries = committedGarage.filter(Boolean)

      // 사채 활성 상태(status === 'active')이면 낮 서재 진입 시 원금의 5% 이자 자동 차감 (14일 새벽에는 추가 이자 차감 없음)
      let effectiveCash = nextCash
      let effectiveNotice = noticeText
      const currentLoan = loanStateRef.current
      if (!finalDawn && currentLoan.status === 'active' && currentLoan.principal > 0) {
        const dailyInterest = calculateDailyInterest(currentLoan.principal)
        effectiveCash -= dailyInterest
        effectiveNotice = `사채 이자 ${formatMoney(dailyInterest)}가 자동 차감되었습니다. ${noticeText}`
      }

      // 자금이 ₦0 이하이고 팔 수 있는 보관 물품(진열장 + 서재 벽면 + 해금 수납 완료 창고)이 모두 없으면 즉시 파산
      if (
        effectiveCash <= 0 &&
        committedInventory.length === 0 &&
        activeWallEntries.length === 0 &&
        activeGarageEntries.length === 0
      ) {
        setDay(targetDay)
        setIsFinalDawn(false)
        setShowDawnConfirmModal(false)
        setCash(effectiveCash)
        setInventorySync([])
        setWallItemsSync([null, null])
        setGarageItemsSync([null, null])
        setPendingLargeSync([])
        setWonItemsSync([])
        setLoanCardPhase('hidden')
        setOutcome('bankrupt')
        setPhase('result')
        return
      }

      const nextUpcoming = finalDawn
        ? []
        : selectNightItems(
            targetDay,
            Math.max(effectiveCash, INITIAL_CASH),
            currentUsedIds,
          )
      const internalRisk = getEffectiveNightRaidRisk(nextProfile, targetDay)
      // 수집가 매입 의뢰 검색 대상: 진열장 + 서재 벽면 + 해금 수납 완료 창고 (pendingLargeItems 제외)
      const sellableOwned = isGarageUnlockedRef.current
        ? [...committedInventory, ...activeWallEntries, ...activeGarageEntries]
        : [...committedInventory, ...activeWallEntries]
      const nextMarket = generateDailyMarket(
        targetDay,
        sellableOwned,
        nextUpcoming,
      )
      const nextInformantTip = finalDawn
        ? null
        : generateDailyInformantTip(nextUpcoming, internalRisk)

      // 원소유자 역거래 수신 판정: 2일 이상 보유한 진품 장물(inventory / wallItems / garageItems) 중 45% 확률로 1건 수신
      const buybackCandidates = []
      committedInventory.forEach((entry) => {
        if (
          entry?.item?.status === 'genuine' &&
          Number.isFinite(entry.acquiredDay) &&
          targetDay - entry.acquiredDay >= 2
        ) {
          buybackCandidates.push({
            entry,
            storageType: 'cabinet',
            slotIndex: null,
          })
        }
      })
      committedWall.forEach((entry, idx) => {
        if (
          entry?.item?.status === 'genuine' &&
          Number.isFinite(entry.acquiredDay) &&
          targetDay - entry.acquiredDay >= 2
        ) {
          buybackCandidates.push({
            entry,
            storageType: 'wall',
            slotIndex: idx,
          })
        }
      })
      if (isGarageUnlockedRef.current) {
        committedGarage.forEach((entry, idx) => {
          if (
            entry?.item?.status === 'genuine' &&
            Number.isFinite(entry.acquiredDay) &&
            targetDay - entry.acquiredDay >= 2
          ) {
            buybackCandidates.push({
              entry,
              storageType: 'garage',
              slotIndex: idx,
            })
          }
        })
      }

      let nextBuybackOffer = null
      if (buybackCandidates.length > 0 && Math.random() < 0.45) {
        const picked =
          buybackCandidates[
            Math.floor(Math.random() * buybackCandidates.length)
          ]
        const baseVal =
          picked.entry.item.basePrice ?? picked.entry.item.appraisalValue ?? 0
        nextBuybackOffer = {
          instanceId: picked.entry.instanceId,
          storageType: picked.storageType,
          slotIndex: picked.slotIndex,
          item: picked.entry.item,
          paidPrice: picked.entry.paidPrice,
          riskLevel: picked.entry.item.riskLevel || 'normal',
          offerPrice: Math.round((baseVal * 3.1) / 100) * 100,
          status: 'ringing',
        }
      }
      setIncomingBuybackOffer(nextBuybackOffer)

      // 일수 명함 팝업 자동 등장 조건 판정:
      // 1) Day 2~10  2) 미대출·미제시  3) 직전 밤 낙찰 0건 & 판매 가능 보유 유물 0개  4) 현금 < 당일 밤 최소 1회 입찰 가능가
      const sellableInventoryCount = sellableOwned.filter(
        (entry) => entry?.item && entry.item.status !== 'fake',
      ).length

      if (
        !finalDawn &&
        shouldOfferLoanCard({
          day: targetDay,
          cash: effectiveCash,
          upcomingItems: nextUpcoming,
          loanState: currentLoan,
          boughtCountTonight,
          sellableInventoryCount,
        })
      ) {
        setLoanCardPhase('zoomed')
      } else {
        setLoanCardPhase('hidden')
      }

      setDay(targetDay)
      setIsFinalDawn(Boolean(finalDawn))
      setShowDawnConfirmModal(false)
      setCash(effectiveCash)
      setInventorySync(committedInventory)
      setWallItemsSync(committedWall)
      setGarageItemsSync(committedGarage)
      setPendingLargeSync(committedPending)
      setRaidProfile(nextProfile)
      setUpcomingNightItems(nextUpcoming)
      setDailyMarket(nextMarket)
      setDailyInformantTip(nextInformantTip)
      setPhoneCallLog({})
      setHasLookout(false)
      setHasAppraiser(false)
      setLookoutWarning(false)
      setRaidTriggered(false)
      setRaidStartedAt(null)
      setRaidSubPhase(null)
      setRaidResult(null)
      setWonItemsSync([])
      setShowGarageUnlockModal(false)
      setStudyView('main')
      setStudyNotice(effectiveNotice)
      setCabinetSaleMsg('')
      setWallSaleMsg('')
      setGarageSaleMsg('')
      setInvitationWarning('')
      setBidInput('')
      setWarning('')
      setPhase('day')
    },
    [
      clearAllBubbles,
      clearRaidTimers,
      clearLoanCardTimers,
      setInventorySync,
      setWallItemsSync,
      setGarageItemsSync,
      setPendingLargeSync,
      setWonItemsSync,
      setLoanStateSync,
    ],
  )

  /**
   * 14일차 새벽 서재 최종 마감: 남은 물품을 강제 자동 판매하지 않고 현재 보유 현금 기준으로 결과 화면 전환
   */
  const finalizeDawnSettlement = useCallback(() => {
    clearRaidTimers()
    clearAllBubbles()
    clearLoanCardTimers()
    stopPhoneRing()

    const finalCash = cash
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setIncomingBuybackOffer(null)
    setShowGarageUnlockModal(false)
    setHasLookout(false)
    setHasAppraiser(false)
    setLookoutWarning(false)
    setRaidTriggered(false)
    setRaidStartedAt(null)
    setRaidSubPhase(null)

    if (finalCash <= 0) {
      setOutcome('bankrupt')
    } else if (finalCash >= TARGET_CASH) {
      setOutcome('clear')
    } else {
      setOutcome('failed')
    }
    setPhase('result')
  }, [cash, clearAllBubbles, clearRaidTimers, clearLoanCardTimers])

  const handleRequestFinalizeDawn = useCallback(() => {
    unlockAudio()
    playObjectClickSound()

    const hasUnsoldSellable =
      inventoryRef.current.some((e) => e?.item && e.item.status !== 'fake') ||
      wallItemsRef.current.some((e) => e?.item && e.item.status !== 'fake') ||
      (isGarageUnlockedRef.current &&
        garageItemsRef.current.some(
          (e) => e?.item && e.item.status !== 'fake',
        )) ||
      (!isGarageUnlockedRef.current &&
        pendingLargeItemsRef.current.some(
          (e) => e?.item && e.item.status !== 'fake',
        ))

    if (hasUnsoldSellable) {
      setShowDawnConfirmModal(true)
      return
    }
    finalizeDawnSettlement()
  }, [finalizeDawnSettlement])

  /**
   * 밤 경매 종료 후 낙찰품 3단 보관 분기:
   * - storageLocation === 'showcase': 낮 서재 유리 진열장 6칸 보관 (초과분만 당일 일반 시세 즉시 정산)
   * - storageLocation === 'wall': 낮 서재 좌·우 벽면 2칸(0/1) 수납
   * - storageLocation === 'garage': 창고 해금 시 garageItems 빈 단상(0/1) 수납, 미해금 시 pendingLargeItems 임시 대기
   */
  const completeNightToNextDay = useCallback(
    ({
      updatedCash,
      updatedWon,
      updatedProfile,
      escaped = false,
    }) => {
      const currentInv = [...inventoryRef.current]
      const currentWall = [...wallItemsRef.current]
      const currentGarage = [...garageItemsRef.current]
      const currentPending = [...pendingLargeItemsRef.current]
      const validWon = (updatedWon || []).filter((entry) => entry && entry.item)

      const taggedWon = validWon.map((entry) => {
        itemInstanceSeqRef.current += 1
        return {
          instanceId: `inv-${day}-${itemInstanceSeqRef.current}-${entry.item.id}`,
          item: entry.item,
          paidPrice: entry.paidPrice,
          acquiredDay: day,
        }
      })

      // 상환 거부(defaulted) 다음 날 밤부터 매일 50% 확률로 해결사 사망 컷신 발동 (밤 경매 종료 -> 다음 날 전환 직전)
      const activeLoan = loanStateRef.current
      if (
        activeLoan.status === 'defaulted' &&
        activeLoan.refusalDay !== null &&
        day >= activeLoan.refusalDay + 1 &&
        Math.random() < 0.5
      ) {
        clearRaidTimers()
        clearAllBubbles()
        setPhase('enforcer_death')
        return
      }

      const isFinalNight = day >= MAX_DAYS

      const wonShowcase = taggedWon.filter(
        (entry) => (entry.item.storageLocation || 'showcase') === 'showcase',
      )
      const wonWall = taggedWon.filter(
        (entry) => entry.item.storageLocation === 'wall',
      )
      const wonGarage = taggedWon.filter(
        (entry) =>
          entry.item.storageLocation === 'garage' ||
          entry.item.size === 'large',
      )

      // 1) 진열장(showcase) -> 6칸
      const availableSmallSlots = Math.max(0, MAX_CABINET_SLOTS - currentInv.length)
      const keptSmall = wonShowcase.slice(0, availableSmallSlots)
      const overflowSmall = wonShowcase.slice(availableSmallSlots)

      // 2) 서재 벽면(wall) -> 좌/우 2칸 (0번, 1번)
      const nextWall = [currentWall[0] || null, currentWall[1] || null]
      let storedWallCount = 0
      for (const wallEntry of wonWall) {
        const emptyWallIdx = nextWall.findIndex((slot) => slot === null)
        if (emptyWallIdx >= 0) {
          nextWall[emptyWallIdx] = wallEntry
          storedWallCount += 1
        }
      }

      // 3) 비밀 창고(garage) -> 해금 여부에 따라 garageItems(0/1) 또는 pendingLargeItems로 분기
      const nextGarage = [currentGarage[0] || null, currentGarage[1] || null]
      const nextPending = [...currentPending]
      let storedLargeCount = 0
      let newlyPendingLargeCount = 0

      for (const largeEntry of wonGarage) {
        if (isGarageUnlockedRef.current) {
          const emptySlotIdx = nextGarage.findIndex((slot) => slot === null)
          if (emptySlotIdx >= 0) {
            nextGarage[emptySlotIdx] = largeEntry
            storedLargeCount += 1
          }
        } else if (
          nextGarage.filter(Boolean).length + nextPending.length <
          MAX_GARAGE_SLOTS
        ) {
          nextPending.push(largeEntry)
          newlyPendingLargeCount += 1
        }
      }

      let finalCash = updatedCash
      let nextProfile = updatedProfile
      let overflowTotalSale = 0
      let overflowStolenCount = 0

      for (const extra of overflowSmall) {
        const sale = calculateGeneralMarketSale(extra.item, dailyMarket)
        finalCash += sale
        overflowTotalSale += sale
        appendTransaction({
          day,
          type: 'SELL',
          channel: '브로커',
          itemName: extra.item.name,
          price: sale,
        })
        if (
          extra.item.status === 'genuine' &&
          extra.item.riskLevel === 'dangerous'
        ) {
          overflowStolenCount += 1
          nextProfile = updateRaidAfterStolenPublicSale(nextProfile)
        }
      }

      if (overflowStolenCount > 0) {
        setStats((prev) => ({
          ...prev,
          stolenTradedCount: prev.stolenTradedCount + overflowStolenCount,
        }))
      }

      const nextInventory = [...currentInv, ...keptSmall]
      const endOfNightProfile = updateRaidAfterNight(nextProfile, {
        wasRaided: false,
        escaped,
        wonCount: validWon.length,
        day,
      })

      let notice = '조사할 사물을 선택하세요.'
      if (!isGarageUnlockedRef.current && nextPending.length > 0) {
        notice = `비밀 창고를 개방해야 [${nextPending[0].item.name}] 을 수납할 수 있습니다.`
      } else if (escaped && overflowSmall.length > 0) {
        notice = `무사히 도주했습니다. 보관함 초과 ${overflowSmall.length}점은 브로커 시세 ${formatMoney(overflowTotalSale)}에 즉시 정산되었습니다.`
      } else if (escaped) {
        const totalKept = keptSmall.length + storedWallCount + storedLargeCount
        notice = `망꾼의 신호에 맞춰 안전하게 도주했습니다. 확보한 물품 ${totalKept}점을 보관했습니다.`
      } else if (overflowSmall.length > 0) {
        notice = `보관함이 가득 차 초과 물품 ${overflowSmall.length}점을 브로커 시세 ${formatMoney(overflowTotalSale)}에 즉시 정산했습니다.`
      } else if (storedLargeCount > 0 || storedWallCount > 0 || keptSmall.length > 0) {
        const parts = []
        if (keptSmall.length > 0) parts.push(`진열장 ${keptSmall.length}점`)
        if (storedWallCount > 0) parts.push(`서재 벽면 ${storedWallCount}점`)
        if (storedLargeCount > 0) parts.push(`비밀 창고 ${storedLargeCount}점`)
        notice = `어젯밤 낙찰받은 물품(${parts.join(', ')})을 수납했습니다. 신문과 전화기를 확인해 보십시오.`
      } else if (newlyPendingLargeCount > 0) {
        notice = `비밀 창고를 개방해야 [${nextPending[0].item.name}] 을 수납할 수 있습니다.`
      }

      enterDayStudy({
        targetDay: isFinalNight ? MAX_DAYS : day + 1,
        finalDawn: isFinalNight,
        nextCash: finalCash,
        nextInventory,
        nextWallItems: nextWall,
        nextGarageItems: nextGarage,
        nextPendingLarge: nextPending,
        nextProfile: endOfNightProfile,
        currentUsedIds: usedItemIds,
        boughtCountTonight: validWon.length,
        noticeText: isFinalNight
          ? '마지막 밤 경매가 종료되었습니다. 남은 물품을 직접 처분한 뒤 최종 정산을 진행하십시오.'
          : notice,
      })
    },
    [day, dailyMarket, usedItemIds, enterDayStudy, appendTransaction],
  )

  // 단속 실제 발동 처리: 2.8초 무대 제압 컷신 재생 + 복구된 8비트 단속 효과음 후 단속 결과 모달로 전환
  const executeRaidBurst = useCallback(() => {
    clearRaidTimers()
    clearAllBubbles()
    playPoliceSirenSound()

    const {
      cash: latestCash,
      day: latestDay,
      lot: latestLot,
      lotIndex: latestLotIndex,
      nightItems: latestItems,
      wonItemsTonight: latestWon,
      raidProfile: latestProfile,
    } = liveRefs.current

    let effectiveCash = latestCash
    let confiscated = [...wonItemsTonightRef.current]
    let extraWon = 0
    let extraFake = 0

    if (
      latestLot &&
      latestLot.status === 'sold' &&
      latestLot.highestBidder === 'player' &&
      latestItems[latestLotIndex]
    ) {
      const justWonItem = latestItems[latestLotIndex]
      effectiveCash -= latestLot.currentBid
      confiscated = [
        ...confiscated,
        {
          item: justWonItem,
          paidPrice: latestLot.currentBid,
        },
      ]
      extraWon = 1
      extraFake = justWonItem.status === 'fake' ? 1 : 0
      appendTransaction({
        day: latestDay,
        type: 'BUY',
        itemName: justWonItem.name,
        price: latestLot.currentBid,
      })
    }

    const fine = calculateRaidFine(effectiveCash)
    const afterRaidCash = effectiveCash - fine
    const nextProfile = updateRaidAfterNight(latestProfile, {
      wasRaided: true,
      wonCount: 0,
      day: latestDay,
    })

    setLookoutWarning(false)
    setRaidTriggered(true)
    setRaidStartedAt(performance.now())
    setRaidSubPhase('breach')
    setWarning('')
    setStats((prev) => ({
      ...prev,
      totalWonCount: prev.totalWonCount + extraWon,
      fakeBoughtCount: prev.fakeBoughtCount + extraFake,
      raidCaughtCount: prev.raidCaughtCount + 1,
    }))
    setLot((prev) =>
      prev
        ? {
            ...prev,
            status: 'raided',
            remainingMs: 0,
            commentary: getAuctioneerCommentary('raid'),
            resolutionBanner: '단속 발생!',
          }
        : prev,
    )

    // 1.3초 시점: 경찰 제압 완료 & 하단 대사창을 경찰 대사로 전환
    raidTakedownTimerRef.current = window.setTimeout(() => {
      setRaidSubPhase('takedown')
      setLot((prev) =>
        prev
          ? {
              ...prev,
              commentary: '전원 움직이지 마! 현장 압수한다!',
            }
          : prev,
      )
    }, RAID_TAKEDOWN_AT_MS)

    // 2.8초 시점: 단속 결과 모달로 자연스럽게 전환
    raidPanicTimerRef.current = window.setTimeout(() => {
      stopPoliceSirenSound()
      setCash(afterRaidCash)
      setRaidProfile(nextProfile)
      setWonItemsSync([])
      setHasLookout(false)
      setRaidTriggered(false)
      setRaidStartedAt(null)
      setRaidSubPhase(null)
      setRaidResult({
        confiscatedItems: confiscated,
        fine,
      })
      setPhase('raid')
    }, RAID_CUTSCENE_MS)
  }, [clearAllBubbles, clearRaidTimers])

  // 2번째 또는 3번째 물품 진입 시 보이지 않는 단속 발동 판정
  const scheduleRaidCheckForLot = useCallback(
    (profile, targetDay, targetLotIndex, lookoutActive) => {
      if (raidRolledTonightRef.current) return

      const rolled = rollRaidForLot({
        raidProfile: profile,
        day: targetDay,
        lotIndex: targetLotIndex,
        alreadyTriggeredTonight: raidRolledTonightRef.current,
      })

      if (!rolled) return

      raidRolledTonightRef.current = true
      raidScheduledTimerRef.current = window.setTimeout(() => {
        if (lookoutActive) {
          playLookoutBeepSound()
          setLookoutWarning(true)
          raidImpactTimerRef.current = window.setTimeout(() => {
            executeRaidBurst()
          }, rolled.warningLeadMs)
        } else {
          executeRaidBurst()
        }
      }, rolled.triggerDelayMs)
    },
    [executeRaidBurst],
  )

  const startNight = useCallback(
    (targetDay, currentCash, currentUsedIds, presetItems = null) => {
      const pickedItems =
        presetItems && presetItems.length > 0
          ? presetItems
          : selectNightItems(targetDay, currentCash, currentUsedIds)

      const nextUsedIds = [
        ...new Set([...currentUsedIds, ...pickedItems.map((i) => i.id)]),
      ]

      clearAllBubbles()
      clearRaidTimers()
      raidRolledTonightRef.current = false
      resolvedLotKeyRef.current = null

      setDay(targetDay)
      setUsedItemIds(nextUsedIds)
      setNightItems(pickedItems)
      setLotIndex(0)
      setWonItemsSync([])
      setRaidResult(null)
      setLookoutWarning(false)
      setRaidTriggered(false)
      setRaidStartedAt(null)
      setRaidSubPhase(null)
      setBidInput('')
      setWarning('')
      setGavelShakeKey(0)
      setLot(createInitialLotState(pickedItems[0]))
      setPhase('night')
    },
    [clearAllBubbles, clearRaidTimers],
  )

  // 타이틀에서 시작 -> 곧바로 DAY 1 밤 오페라 경매장으로 입장
  const handleStartGame = () => {
    unlockAudio()
    playObjectClickSound()
    const freshProfile = createInitialRaidProfile()
    setOutcome(null)
    setCash(INITIAL_CASH)
    setUsedItemIds([])
    setUpcomingNightItems([])
    setStats(createInitialStats())
    setInventorySync([])
    setWallItemsSync([null, null])
    setGarageUnlockedSync(false)
    setGarageItemsSync([null, null])
    setPendingLargeSync([])
    setShowGarageUnlockModal(false)
    setRaidProfile(freshProfile)
    setDailyMarket(generateDailyMarket(1, []))
    setDailyInformantTip(null)
    setPhoneCallLog({})
    setHasLookout(false)
    setHasAppraiser(false)
    clearLoanCardTimers()
    setLoanStateSync(createInitialLoanState())
    setLoanCardPhase('hidden')
    setDefaultWarningBanner('')
    setIncomingBuybackOffer(null)
    setOwnerThreatSync({ active: false, refusalDay: null })
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setTransactionLog([])
    txSeqRef.current = 0
    setStudyView('main')
    setStudyNotice('조사할 사물을 선택하세요.')
    setCabinetSaleMsg('')
    setWallSaleMsg('')
    setGarageSaleMsg('')
    setInvitationWarning('')
    startNight(1, INITIAL_CASH, [], null)
  }

  // === 낮 서재 & 비밀 창고 상호작용 핸들러 ===

  const handleSelectStudyObject = (objectId) => {
    unlockAudio()
    if (objectId === 'newspaper' || objectId === 'invitation') {
      playPaperRustleSound()
    } else {
      playObjectClickSound()
    }
    setCabinetSaleMsg('')
    setGarageSaleMsg('')
    setInvitationWarning('')
    setStudyView(objectId)
  }

  const handleClickGarageButton = () => {
    unlockAudio()
    playObjectClickSound()
    setGarageSaleMsg('')
    if (isGarageUnlocked) {
      setStudyView('garage')
    } else {
      setShowGarageUnlockModal(true)
    }
  }

  const handleUnlockGarage = () => {
    unlockAudio()
    if (isGarageUnlocked || cash < GARAGE_UNLOCK_COST) {
      playPhoneErrorSound()
      return
    }

    const nextCash = cash - GARAGE_UNLOCK_COST
    const nextGarage = [
      garageItemsRef.current[0] || null,
      garageItemsRef.current[1] || null,
    ]
    const waiting = [...pendingLargeItemsRef.current]
    const leftoverPending = []

    for (const entry of waiting) {
      const emptyIdx = nextGarage.findIndex((slot) => slot === null)
      if (emptyIdx >= 0) {
        nextGarage[emptyIdx] = entry
      } else {
        leftoverPending.push(entry)
      }
    }

    playGarageUnlockSound()
    setCash(nextCash)
    setGarageUnlockedSync(true)
    setGarageItemsSync(nextGarage)
    setPendingLargeSync(leftoverPending)
    setShowGarageUnlockModal(false)
    setStudyNotice('지하 비밀 창고를 개방했습니다.')
    setGarageSaleMsg(
      waiting.length > 0
        ? `비밀 창고를 개방하고 대기 중이던 대형 물품 ${waiting.length - leftoverPending.length}점을 단상에 수납했습니다.`
        : '지하 비밀 창고가 개방되었습니다. 대형 수집품을 최대 2점까지 보관할 수 있습니다.',
    )
    setStudyView('garage')
  }

  const handleBackToStudy = () => {
    unlockAudio()
    playObjectClickSound()
    setInvitationWarning('')
    setStudyView('main')
  }

  const handleSellGeneral = (instanceId) => {
    unlockAudio()
    const target = inventory.find((e) => e.instanceId === instanceId)
    if (!target) return

    const salePrice = calculateGeneralMarketSale(target.item, dailyMarket)
    const netProfit = salePrice - target.paidPrice
    const nextCash = cash + salePrice
    const nextInventory = setInventorySync((prev) =>
      prev.filter((e) => e.instanceId !== instanceId),
    )

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '브로커',
      itemName: target.item.name,
      price: salePrice,
    })

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setRaidProfile((prev) => updateRaidAfterStolenPublicSale(prev))
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
      setCabinetSaleMsg(
        `위험 장물을 브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 암시장에 소문이 퍼졌습니다.`,
      )
    } else if (target.item.status === 'fake') {
      setCabinetSaleMsg(
        `위작으로 판명되어 ${formatMoney(0)}에 처분했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    } else {
      setCabinetSaleMsg(
        `브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    }

    // 판매/처분 후 자금 ₦0 이하 & 진열장·벽면·비밀 창고 모두 빔 -> 즉시 파산
    const hasWallItems = wallItemsRef.current.some(Boolean)
    const hasGarageItems = garageItemsRef.current.some(Boolean)
    if (
      nextCash <= 0 &&
      nextInventory.length === 0 &&
      !hasWallItems &&
      !hasGarageItems
    ) {
      setOutcome('bankrupt')
      setPhase('result')
    }
  }

  const handleSellWallGeneral = (slotIndex) => {
    unlockAudio()
    const target = wallItemsRef.current[slotIndex]
    if (!target) return

    const salePrice = calculateGeneralMarketSale(target.item, dailyMarket)
    const netProfit = salePrice - target.paidPrice
    const nextCash = cash + salePrice
    const nextWall = setWallItemsSync((prev) => {
      const copy = [...prev]
      copy[slotIndex] = null
      return copy
    })

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '브로커',
      itemName: target.item.name,
      price: salePrice,
    })

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setRaidProfile((prev) => updateRaidAfterStolenPublicSale(prev))
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
      setWallSaleMsg(
        `벽면 위험 장물을 브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 암시장에 소문이 퍼졌습니다.`,
      )
    } else if (target.item.status === 'fake') {
      setWallSaleMsg(
        `위작으로 판명되어 ${formatMoney(0)}에 처분했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    } else {
      setWallSaleMsg(
        `벽면 작품을 브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    }

    if (
      nextCash <= 0 &&
      inventoryRef.current.length === 0 &&
      !nextWall.some(Boolean) &&
      !garageItemsRef.current.some(Boolean)
    ) {
      setOutcome('bankrupt')
      setPhase('result')
    }
  }

  const handleSellWallCollector = (slotIndex, offerPrice) => {
    unlockAudio()
    const target = wallItemsRef.current[slotIndex]
    if (!target || !dailyMarket?.collectorRequest) return
    if (dailyMarket.collectorRequest.fulfilled) return

    const netProfit = offerPrice - target.paidPrice
    const nextCash = cash + offerPrice
    setWallItemsSync((prev) => {
      const copy = [...prev]
      copy[slotIndex] = null
      return copy
    })

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '수집가',
      itemName: target.item.name,
      price: offerPrice,
    })
    setDailyMarket((prev) =>
      prev
        ? {
            ...prev,
            collectorRequest: {
              ...prev.collectorRequest,
              fulfilled: true,
            },
          }
        : prev,
    )

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
    }

    setWallSaleMsg(
      `${dailyMarket.collectorRequest.collectorName}에게 ${formatMoney(offerPrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 오늘 의뢰가 마감되었습니다.`,
    )
  }

  const handleSellGarageGeneral = (slotIndex) => {
    unlockAudio()
    const target = garageItemsRef.current[slotIndex]
    if (!target) return

    const salePrice = calculateGeneralMarketSale(target.item, dailyMarket)
    const netProfit = salePrice - target.paidPrice
    const nextCash = cash + salePrice
    const nextGarage = setGarageItemsSync((prev) => {
      const copy = [...prev]
      copy[slotIndex] = null
      return copy
    })

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '브로커',
      itemName: target.item.name,
      price: salePrice,
    })

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setRaidProfile((prev) => updateRaidAfterStolenPublicSale(prev))
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
      setGarageSaleMsg(
        `위험 장물을 브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 암시장에 소문이 퍼졌습니다.`,
      )
    } else if (target.item.status === 'fake') {
      setGarageSaleMsg(
        `위작으로 판명되어 ${formatMoney(0)}에 처분했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    } else {
      setGarageSaleMsg(
        `브로커에게 ${formatMoney(salePrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}).`,
      )
    }

    if (
      nextCash <= 0 &&
      inventoryRef.current.length === 0 &&
      !wallItemsRef.current.some(Boolean) &&
      !nextGarage.some(Boolean)
    ) {
      setOutcome('bankrupt')
      setPhase('result')
    }
  }

  const handleSellGarageCollector = (slotIndex, offerPrice) => {
    unlockAudio()
    const target = garageItemsRef.current[slotIndex]
    if (!target || !dailyMarket?.collectorRequest) return
    if (dailyMarket.collectorRequest.fulfilled) return

    const netProfit = offerPrice - target.paidPrice
    const nextCash = cash + offerPrice
    setGarageItemsSync((prev) => {
      const copy = [...prev]
      copy[slotIndex] = null
      return copy
    })

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '수집가',
      itemName: target.item.name,
      price: offerPrice,
    })
    setDailyMarket((prev) =>
      prev
        ? {
            ...prev,
            collectorRequest: {
              ...prev.collectorRequest,
              fulfilled: true,
            },
          }
        : prev,
    )

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
    }

    setGarageSaleMsg(
      `${dailyMarket.collectorRequest.collectorName}에게 ${formatMoney(offerPrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 오늘 의뢰가 마감되었습니다.`,
    )
  }

  const handleSellCollector = (instanceId, offerPrice) => {
    unlockAudio()
    const target = inventory.find((e) => e.instanceId === instanceId)
    if (!target || !dailyMarket?.collectorRequest) return
    if (dailyMarket.collectorRequest.fulfilled) return

    const netProfit = offerPrice - target.paidPrice
    const nextCash = cash + offerPrice
    const nextInventory = setInventorySync((prev) =>
      prev.filter((e) => e.instanceId !== instanceId),
    )

    playSaleCashSound(netProfit)
    setCash(nextCash)
    clearBuybackIfMatches(target.instanceId)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '수집가',
      itemName: target.item.name,
      price: offerPrice,
    })
    setDailyMarket((prev) =>
      prev
        ? {
            ...prev,
            collectorRequest: {
              ...prev.collectorRequest,
              fulfilled: true,
            },
          }
        : prev,
    )

    if (
      target.item.status === 'genuine' &&
      target.item.riskLevel === 'dangerous'
    ) {
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
    }

    setCabinetSaleMsg(
      `${dailyMarket.collectorRequest.collectorName}에게 ${formatMoney(offerPrice)}에 판매했습니다 (손익 ${formatSignedMoney(netProfit)}). 오늘 의뢰가 마감되었습니다.`,
    )
  }

  const handleDialNumber = useCallback(
    (numStr) => {
      unlockAudio()
      const contact = CONTACT_BY_NUMBER[numStr]
      if (!contact) {
        playPhoneErrorSound()
        return { ok: false, message: '연결되지 않는 번호입니다.' }
      }

      // 14일차 새벽 서재에서는 더 이상 밤 경매가 없으므로 망꾼·정보원·감정사 고용 차단 (자금 차감 없음)
      if (
        isFinalDawn &&
        (contact.id === 'lookout' ||
          contact.id === 'informant' ||
          contact.id === 'appraiser')
      ) {
        playPhoneErrorSound()
        return { ok: false, message: '더 이상 예정된 경매가 없습니다.' }
      }

      // 보유 중(진열장 + 서재 벽면 + 해금 수납 완료 창고)에 수집가 희망 카테고리 비위작 물품 존재 여부 확인
      const checkHasMatchingCollectorItem = (req) => {
        if (!req?.collectorCategory) return false
        const ownedSellable = [
          ...inventoryRef.current,
          ...wallItemsRef.current.filter(Boolean),
          ...(isGarageUnlockedRef.current
            ? garageItemsRef.current.filter(Boolean)
            : []),
        ]
        return ownedSellable.some(
          (entry) =>
            entry?.item &&
            entry.item.status !== 'fake' &&
            getItemCollectorCategory(entry.item) === req.collectorCategory,
        )
      }

      // 오늘 이미 통화한 번호 -> 추가 비용 없이 오늘 확보한 정보 대사 재생
      if (phoneCallLog[numStr]) {
        playPhoneConnectSound()
        // 수집가는 거래 마감 여부 및 현재 보유 물품 상태를 최신 대사로 반영
        const replayMsg =
          contact.id === 'collector' && dailyMarket?.collectorRequest
            ? buildContactDialogue(contact, {
                informantTip: dailyInformantTip,
                collectorRequest: dailyMarket.collectorRequest,
                hasMatchingCollectorItem: checkHasMatchingCollectorItem(
                  dailyMarket.collectorRequest,
                ),
              })
            : phoneCallLog[numStr]
        return {
          ok: true,
          contactId: contact.id,
          speaker: contact.person,
          message: replayMsg,
        }
      }

      // 비용 확인 (비용이 있을 때 보유 자금을 ₦0 이하로 떨어뜨리는 의뢰 방지)
      if (contact.cost > 0 && cash <= contact.cost) {
        playPhoneErrorSound()
        return {
          ok: false,
          message: `자금이 부족합니다. (${formatMoney(contact.cost)} 필요)`,
        }
      }

      if (contact.cost > 0) {
        setCash((prev) => prev - contact.cost)
      }

      if (contact.id === 'lookout') {
        setHasLookout(true)
      }

      if (contact.id === 'appraiser') {
        setHasAppraiser(true)
      }

      let updatedCollector = dailyMarket?.collectorRequest || null
      if (contact.id === 'collector' && dailyMarket?.collectorRequest) {
        updatedCollector = {
          ...dailyMarket.collectorRequest,
          contacted: true,
        }
        setDailyMarket((prev) =>
          prev
            ? {
                ...prev,
                collectorRequest: updatedCollector,
              }
            : prev,
        )
      }

      const message = buildContactDialogue(contact, {
        informantTip: dailyInformantTip,
        collectorRequest: updatedCollector,
        hasMatchingCollectorItem:
          contact.id === 'collector'
            ? checkHasMatchingCollectorItem(updatedCollector)
            : false,
      })

      setPhoneCallLog((prev) => ({
        ...prev,
        [numStr]: message,
      }))
      playPhoneConnectSound()

      return {
        ok: true,
        contactId: contact.id,
        speaker: contact.person,
        message,
      }
    },
    [phoneCallLog, cash, dailyMarket, dailyInformantTip, isFinalDawn],
  )

  // 사망 컷신 게임 오버 등에서 "다시 시작" 클릭 시 전체 상태 초기화 후 최초 타이틀 홈 화면으로 이동
  const handleReturnToTitle = useCallback(() => {
    unlockAudio()
    stopPoliceSirenSound()
    stopCutsceneSounds()
    stopPhoneRing()
    playObjectClickSound()
    clearAllBubbles()
    clearRaidTimers()
    clearLoanCardTimers()
    if (defaultWarningTimerRef.current) {
      window.clearTimeout(defaultWarningTimerRef.current)
      defaultWarningTimerRef.current = null
    }
    setOutcome(null)
    setDay(1)
    setCash(INITIAL_CASH)
    setUsedItemIds([])
    setNightItems([])
    setUpcomingNightItems([])
    setLotIndex(0)
    setLot(null)
    setStats(createInitialStats())
    setInventorySync([])
    setWallItemsSync([null, null])
    setGarageUnlockedSync(false)
    setGarageItemsSync([null, null])
    setPendingLargeSync([])
    setWonItemsSync([])
    setShowGarageUnlockModal(false)
    setRaidProfile(createInitialRaidProfile())
    setRaidResult(null)
    setLookoutWarning(false)
    setRaidTriggered(false)
    setRaidStartedAt(null)
    setRaidSubPhase(null)
    setDailyMarket(null)
    setDailyInformantTip(null)
    setPhoneCallLog({})
    setHasLookout(false)
    setHasAppraiser(false)
    setLoanStateSync(createInitialLoanState())
    setLoanCardPhase('hidden')
    setDefaultWarningBanner('')
    setIncomingBuybackOffer(null)
    setOwnerThreatSync({ active: false, refusalDay: null })
    setIsFinalDawn(false)
    setShowDawnConfirmModal(false)
    setTransactionLog([])
    txSeqRef.current = 0
    setStudyView('main')
    setStudyNotice('조사할 사물을 선택하세요.')
    setCabinetSaleMsg('')
    setWallSaleMsg('')
    setGarageSaleMsg('')
    setInvitationWarning('')
    setBidInput('')
    setWarning('')
    setPhase('title')
  }, [
    clearAllBubbles,
    clearRaidTimers,
    clearLoanCardTimers,
    setInventorySync,
    setWallItemsSync,
    setGarageUnlockedSync,
    setGarageItemsSync,
    setPendingLargeSync,
    setWonItemsSync,
    setLoanStateSync,
    setOwnerThreatSync,
  ])

  const handleLoanConnect = useCallback(() => {
    unlockAudio()
    playPhoneConnectSound()
  }, [])

  const handleLoanBlocked = useCallback(() => {
    unlockAudio()
    playPhoneErrorSound()
  }, [])

  const handleLoanAction = useCallback(
    (action, amount = 0) => {
      unlockAudio()
      if (action === 'borrow' && amount > 0) {
        playSaleCashSound(amount)
        setCash((prev) => prev + amount)
        setLoanStateSync((prev) => ({
          ...prev,
          loanUsed: true,
          contactAdded: true,
          cardDocked: false,
          status: 'active',
          principal: amount,
          borrowedDay: day,
          dueDay: day + 3,
        }))
        setLoanCardPhase('hidden')
        setStudyNotice(
          `사채 ${formatMoney(amount)}이 입금되었습니다. (3일 후 원금 전액 상환 · 매일 이자 5%)`,
        )
        return
      }

      if (action === 'repay') {
        const principal = loanStateRef.current.principal || 0
        if (cash < principal) {
          playPhoneErrorSound()
          return
        }
        playSaleCashSound(1)
        setCash((prev) => prev - principal)
        setLoanStateSync((prev) => ({
          ...prev,
          status: 'repaid',
          principal: 0,
        }))
        setStudyNotice('사채 원금 전액 상환이 완료되었습니다.')
        return
      }

      if (action === 'refuse') {
        playPhoneErrorSound()
        setLoanStateSync((prev) => ({
          ...prev,
          status: 'defaulted',
          refusalDay: day,
        }))
        setDefaultWarningBanner(
          '매일 50%의 확률로 목숨에 위협을 받게 됩니다.',
        )
        if (defaultWarningTimerRef.current) {
          window.clearTimeout(defaultWarningTimerRef.current)
        }
        defaultWarningTimerRef.current = window.setTimeout(() => {
          setDefaultWarningBanner('')
          defaultWarningTimerRef.current = null
        }, 3150)
      }
    },
    [day, cash, setLoanStateSync],
  )

  const handleCloseLoanCard = useCallback(() => {
    unlockAudio()
    playPaperRustleSound()
    setLoanStateSync((prev) => ({
      ...prev,
      hasOfferedCard: true,
      cardDocked: true,
    }))
    setLoanCardPhase('hidden')
  }, [setLoanStateSync])

  const handleOpenLoanCard = useCallback(() => {
    unlockAudio()
    playPaperRustleSound()
    setLoanCardPhase('zoomed')
  }, [])

  const handleAnswerBuyback = useCallback(() => {
    unlockAudio()
    stopPhoneRing()
    playPhonePickup()
    setIncomingBuybackOffer((prev) => {
      if (!prev || prev.status !== 'ringing') return prev
      return { ...prev, status: 'answered' }
    })
  }, [])

  const handleAcceptBuyback = useCallback(() => {
    unlockAudio()
    const offer = incomingBuybackOffer
    if (!offer || offer.status !== 'answered') return

    // 중복 판매 방지: 보관함에서 실제 존재 여부를 다시 검증한 뒤 정확히 제거
    let removed = false
    if (
      inventoryRef.current.some((e) => e?.instanceId === offer.instanceId)
    ) {
      setInventorySync((prev) =>
        prev.filter((e) => e.instanceId !== offer.instanceId),
      )
      removed = true
    } else if (
      wallItemsRef.current.some((e) => e?.instanceId === offer.instanceId)
    ) {
      setWallItemsSync((prev) =>
        prev.map((e) => (e?.instanceId === offer.instanceId ? null : e)),
      )
      removed = true
    } else if (
      garageItemsRef.current.some((e) => e?.instanceId === offer.instanceId)
    ) {
      setGarageItemsSync((prev) =>
        prev.map((e) => (e?.instanceId === offer.instanceId ? null : e)),
      )
      removed = true
    }

    if (!removed) {
      setIncomingBuybackOffer(null)
      return
    }

    const netProfit = offer.offerPrice - (offer.paidPrice || 0)
    playSaleCashSound(netProfit)
    setCash((prev) => prev + offer.offerPrice)
    appendTransaction({
      day,
      type: 'SELL',
      channel: '역거래',
      itemName: offer.item.name,
      price: offer.offerPrice,
    })
    if (offer.riskLevel === 'dangerous') {
      setStats((prev) => ({
        ...prev,
        stolenTradedCount: prev.stolenTradedCount + 1,
      }))
    }
    setIncomingBuybackOffer((prev) =>
      prev ? { ...prev, status: 'completed' } : null,
    )
    setStudyNotice(
      `원소유자 역거래로 [${offer.item.name}]을 ${formatMoney(offer.offerPrice)}에 넘겼습니다 (손익 ${formatSignedMoney(netProfit)}).`,
    )
  }, [
    day,
    incomingBuybackOffer,
    appendTransaction,
    setInventorySync,
    setWallItemsSync,
    setGarageItemsSync,
  ])

  const handleDeclineBuyback = useCallback(() => {
    unlockAudio()
    playPhoneErrorSound()
    const offer = incomingBuybackOffer
    if (!offer) return

    if (offer.riskLevel === 'dangerous') {
      setOwnerThreatSync({ active: true, refusalDay: day })
      setDefaultWarningBanner(
        '위험 장물 원소유자의 역거래를 거절했습니다. 내일 밤부터 신변이 극도로 위험합니다.',
      )
      if (defaultWarningTimerRef.current) {
        window.clearTimeout(defaultWarningTimerRef.current)
      }
      defaultWarningTimerRef.current = window.setTimeout(() => {
        setDefaultWarningBanner('')
        defaultWarningTimerRef.current = null
      }, 3100)
    }

    setIncomingBuybackOffer((prev) =>
      prev ? { ...prev, status: 'declined' } : null,
    )
  }, [incomingBuybackOffer, day, setOwnerThreatSync])

  const handleEnterNightFromInvitation = () => {
    unlockAudio()
    if (
      loanState.status === 'active' &&
      loanState.dueDay !== null &&
      day >= loanState.dueDay
    ) {
      playPhoneErrorSound()
      setInvitationWarning('사채업자에게 먼저 회신해야 합니다.')
      return
    }
    if (cash <= 0) {
      const hasSellable =
        inventory.some((e) => e.item.status !== 'fake') ||
        wallItems.some((e) => e && e.item.status !== 'fake') ||
        (isGarageUnlocked &&
          garageItems.some((e) => e && e.item.status !== 'fake'))
      if (!hasSellable) {
        setOutcome('bankrupt')
        setPhase('result')
        return
      }
      playPhoneErrorSound()
      setInvitationWarning(
        '경매에 참여할 자금이 없습니다. 진열장이나 비밀 창고에서 물품을 먼저 판매하십시오.',
      )
      return
    }

    // 위험 장물 원소유자 역거래 거절 다음 날부터 밤 경매 입장 시 매일 50% 확률로 사망 컷신 발동
    const activeThreat = ownerThreatStateRef.current
    if (
      activeThreat.active &&
      activeThreat.refusalDay !== null &&
      day >= activeThreat.refusalDay + 1 &&
      Math.random() < 0.5
    ) {
      clearRaidTimers()
      clearAllBubbles()
      setPhase('enforcer_death')
      return
    }

    playWaxSealSound()
    startNight(day, cash, usedItemIds, upcomingNightItems)
  }

  // === 밤 실시간 오페라 경매장 루프 (기존 로직 100% 유지) ===

  // 세로 A4 출품 서류 모달 [경매 시작] 클릭 시 종이 넘김 효과음과 함께 해당 물건의 실시간 8초 경매 개시
  const handleStartLotFromDossier = useCallback(() => {
    unlockAudio()
    playPaperRustleSound()
    const currentLot = liveRefs.current.lot
    if (!currentLot || currentLot.status !== 'dossier') return

    const initialMinBid = normalizeBidAmount(
      0,
      currentLot.currentBid,
      liveRefs.current.cash,
    )
    setBidInput(String(initialMinBid))
    setWarning('')

    setLot((prev) => {
      if (!prev || prev.status !== 'dossier') return prev
      return {
        ...prev,
        status: 'live',
        deadline: performance.now() + GAVEL_DURATION_MS,
        remainingMs: GAVEL_DURATION_MS,
        countdownVoiceStage: 'open',
        commentary: getAuctioneerCommentary('lot_open'),
      }
    })

    // 2번째 또는 3번째 물품: 서류를 닫고 경매가 실제로 시작되는 시점에 단속 판정 개시
    if (liveRefs.current.lotIndex >= 1) {
      scheduleRaidCheckForLot(
        liveRefs.current.raidProfile,
        liveRefs.current.day,
        liveRefs.current.lotIndex,
        liveRefs.current.hasLookout,
      )
    }
  }, [scheduleRaidCheckForLot])

  // 실시간 8.0초 낙찰 카운트다운, 경매사 멘트, 틱/망치 타격음 루프
  useEffect(() => {
    if (phase !== 'night' || !lot || lot.status !== 'live') {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      const currentLot = liveRefs.current.lot
      if (!currentLot || currentLot.status !== 'live') return

      const remaining = Math.max(0, currentLot.deadline - performance.now())

      if (remaining <= 0) {
        const hasWinner = Boolean(currentLot.highestBidder)
        // 플레이어 낙찰, AI 낙찰, 유찰 모두 나무 망치 3타 효과음 + 무대 흔들림 재생
        playGavelStrikeSound()
        setGavelShakeKey((prev) => prev + 1)
        const soldComment = getAuctioneerCommentary(
          hasWinner ? 'sold' : 'unsold',
          { amount: currentLot.currentBid },
        )
        setLot((prev) => {
          if (!prev || prev.status !== 'live') return prev
          return {
            ...prev,
            remainingMs: 0,
            status: 'sold',
            commentary: soldComment,
            resolutionBanner: getSoldBanner(prev.highestBidder, prev.currentBid),
            advanceDelayMs: NORMAL_ADVANCE_DELAY_MS,
          }
        })
        return
      }

      if (remaining <= 2000 && currentLot.countdownVoiceStage !== 'twice') {
        playCountdownTickSound(true)
        const twiceComment = getAuctioneerCommentary('countdown_twice', {
          amount: currentLot.currentBid,
          hasBidder: Boolean(currentLot.highestBidder),
        })
        setLot((prev) => {
          if (!prev || prev.status !== 'live') return prev
          return {
            ...prev,
            remainingMs: remaining,
            countdownVoiceStage: 'twice',
            commentary: twiceComment,
          }
        })
        return
      }

      if (
        remaining <= 4200 &&
        remaining > 2000 &&
        currentLot.countdownVoiceStage === 'open'
      ) {
        playCountdownTickSound(false)
        const onceComment = getAuctioneerCommentary('countdown_once', {
          amount: currentLot.currentBid,
          hasBidder: Boolean(currentLot.highestBidder),
        })
        setLot((prev) => {
          if (!prev || prev.status !== 'live') return prev
          return {
            ...prev,
            remainingMs: remaining,
            countdownVoiceStage: 'once',
            commentary: onceComment,
          }
        })
        return
      }

      setLot((prev) => {
        if (!prev || prev.status !== 'live') return prev
        return {
          ...prev,
          remainingMs: remaining,
        }
      })
    }, TICK_INTERVAL_MS)

    return () => window.clearInterval(intervalId)
  }, [phase, lot?.status, lot?.deadline])

  // 실시간 익명 관중 랜덤 입찰 스케줄러 (1.8초 ~ 5.2초 간격)
  useEffect(() => {
    if (phase !== 'night' || !lot || lot.status !== 'live') {
      return undefined
    }

    const planned = planNextCrowdBid(
      lot.crowdBidders,
      lot.currentBid,
      lot.highestBidder,
    )

    if (!planned) {
      return undefined
    }

    const timerId = window.setTimeout(() => {
      const currentLot = liveRefs.current.lot
      if (!currentLot || currentLot.status !== 'live') return
      if (planned.nextBid <= currentLot.currentBid) return

      const jumpAmount = planned.nextBid - currentLot.currentBid
      const { jumpThreshold } = getBidStepConfig(currentLot.currentBid)
      const isJump = jumpAmount >= jumpThreshold
      const commentary = getAuctioneerCommentary(
        isJump ? 'jump_bid' : 'normal_bid',
        {
          amount: planned.nextBid,
          section: planned.section,
          isPlayer: false,
        },
      )

      showBidBubble(planned.bidderId, planned.nextBid)
      if (isJump) {
        playJumpBidSound()
      } else {
        playCrowdBidSound()
      }

      setLot((prev) => {
        if (!prev || prev.status !== 'live') return prev
        if (planned.nextBid <= prev.currentBid) return prev
        return {
          ...prev,
          currentBid: planned.nextBid,
          highestBidder: planned.bidderId,
          deadline: performance.now() + GAVEL_DURATION_MS,
          remainingMs: GAVEL_DURATION_MS,
          countdownVoiceStage: 'open',
          commentary,
        }
      })

      const prevParsed = Number.parseInt(liveRefs.current.bidInput, 10)
      const nextAligned = normalizeBidAmount(
        prevParsed,
        planned.nextBid,
        liveRefs.current.cash,
      )
      setBidInput(String(nextAligned))
      if (!Number.isFinite(prevParsed) || nextAligned > prevParsed) {
        setBidAutoBumpKey((prev) => prev + 1)
      }
    }, planned.delayMs)

    return () => window.clearTimeout(timerId)
  }, [
    phase,
    lot?.status,
    lot?.currentBid,
    lot?.highestBidder,
    lot?.crowdBidders,
    showBidBubble,
  ])

  // 낙찰/유찰 후 2.0초 뒤 다음 물품 또는 다음 날 낮 서재(14일은 최종 결산)로 이동
  useEffect(() => {
    if (phase !== 'night' || !lot || lot.status !== 'sold') {
      return undefined
    }

    const currentItem = nightItems[lotIndex]
    const thisLotKey = currentItem?.lotKey || `day-${day}-idx-${lotIndex}`

    const timerId = window.setTimeout(() => {
      if (resolvedLotKeyRef.current === thisLotKey) return
      resolvedLotKeyRef.current = thisLotKey

      const playerWon = Boolean(currentItem && lot.highestBidder === 'player')
      const updatedCash = playerWon ? liveRefs.current.cash - lot.currentBid : liveRefs.current.cash
      const updatedWon = playerWon
        ? [...wonItemsTonightRef.current, { item: currentItem, paidPrice: lot.currentBid }]
        : [...wonItemsTonightRef.current]

      const updatedProfile = playerWon
        ? updateRaidAfterWin(liveRefs.current.raidProfile, {
            item: currentItem,
            paidPrice: lot.currentBid,
          })
        : liveRefs.current.raidProfile

      if (playerWon) {
        appendTransaction({
          day,
          type: 'BUY',
          itemName: currentItem.name,
          price: lot.currentBid,
        })
        setStats((prev) => ({
          ...prev,
          totalWonCount: prev.totalWonCount + 1,
          fakeBoughtCount:
            prev.fakeBoughtCount + (currentItem.status === 'fake' ? 1 : 0),
        }))
      }

      clearAllBubbles()
      setBidInput('')
      setWarning('')

      const hasMoreLots = lotIndex + 1 < nightItems.length
      if (hasMoreLots) {
        const nextIdx = lotIndex + 1
        setCash(updatedCash)
        setWonItemsSync(updatedWon)
        setRaidProfile(updatedProfile)
        setLotIndex(nextIdx)
        setLot(createInitialLotState(nightItems[nextIdx]))
        return
      }

      completeNightToNextDay({
        updatedCash,
        updatedWon,
        updatedProfile,
        escaped: false,
      })
    }, lot.advanceDelayMs)

    return () => window.clearTimeout(timerId)
  }, [
    phase,
    lot,
    nightItems,
    lotIndex,
    day,
    clearAllBubbles,
    setWonItemsSync,
    completeNightToNextDay,
    appendTransaction,
  ])

  // 경매가 live 상태를 벗어나거나(낙찰/유찰/단속/라운드 종료) 밤 페이즈가 끝나면 서류 다시 보기 오버레이 자동 닫기
  useEffect(() => {
    if (phase !== 'night' || !lot || lot.status !== 'live' || raidTriggered) {
      setIsDossierPeekOpen(false)
    }
  }, [phase, lot, raidTriggered])

  const handleOpenDossierPeek = useCallback(() => {
    if (phase !== 'night' || !lot || lot.status !== 'live' || raidTriggered) return
    unlockAudio()
    playPaperRustleSound()
    setIsDossierPeekOpen(true)
  }, [phase, lot, raidTriggered])

  const handleCloseDossierPeek = useCallback(() => {
    unlockAudio()
    playPaperRustleSound()
    setIsDossierPeekOpen(false)
  }, [])

  const handleResetBidInput = () => {
    if (!lot || lot.status !== 'live') return
    unlockAudio()
    const minBid = normalizeBidAmount(0, lot.currentBid, cash)
    setBidInput(String(minBid))
    if (warning) setWarning('')
  }

  const handleQuickAdd = (delta) => {
    if (!lot || lot.status !== 'live') return
    unlockAudio()
    const { minIncrement } = getBidStepConfig(lot.currentBid)
    const minBid = lot.currentBid + minIncrement
    const parsed = Number.parseInt(bidInput, 10)
    const base = Number.isFinite(parsed) ? Math.max(parsed, minBid) : minBid
    const nextBid = normalizeBidAmount(base + delta, lot.currentBid, cash)
    setBidInput(String(nextBid))
    if (warning) setWarning('')
  }

  const handleSubmitBid = () => {
    unlockAudio()
    if (phase !== 'night' || !lot || lot.status !== 'live') return

    // 보관 공간 한도 체크 (비밀 창고 2칸 / 서재 벽면 2칸)
    const activeLotItem = nightItems[lotIndex]
    if (
      activeLotItem?.storageLocation === 'garage' ||
      activeLotItem?.size === 'large'
    ) {
      const occupiedGarage = garageItemsRef.current.filter(Boolean).length
      const waitingPending = pendingLargeItemsRef.current.length
      const wonLargeTonight = wonItemsTonightRef.current.filter(
        (e) =>
          e?.item?.storageLocation === 'garage' || e?.item?.size === 'large',
      ).length
      if (occupiedGarage + waitingPending + wonLargeTonight >= MAX_GARAGE_SLOTS) {
        setWarning('비밀 창고(2칸)가 가득 차서 입찰할 수 없습니다.')
        return
      }
    } else if (activeLotItem?.storageLocation === 'wall') {
      const occupiedWall = wallItemsRef.current.filter(Boolean).length
      const wonWallTonight = wonItemsTonightRef.current.filter(
        (e) => e?.item?.storageLocation === 'wall',
      ).length
      if (occupiedWall + wonWallTonight >= MAX_WALL_SLOTS) {
        setWarning('서재 벽면(2칸)이 가득 차서 입찰할 수 없습니다.')
        return
      }
    }

    if (lot.highestBidder === 'player') {
      setWarning('이미 현재 최고 입찰자입니다.')
      return
    }

    const { minIncrement, jumpThreshold } = getBidStepConfig(lot.currentBid)
    const minBid = lot.currentBid + minIncrement

    if (cash < minBid) {
      setWarning(`보유 자금(${formatMoney(cash)})을 초과할 수 없습니다.`)
      return
    }

    const parsed = Number.parseInt(bidInput, 10)
    const effectiveBid = normalizeBidAmount(parsed, lot.currentBid, cash)

    const jumpAmount = effectiveBid - lot.currentBid
    if (jumpAmount >= jumpThreshold) {
      playJumpBidSound()
    } else {
      playPlayerBidSound()
    }

    setWarning('')
    const nextMinBid = normalizeBidAmount(0, effectiveBid, cash)
    setBidInput(String(nextMinBid))
    setLot((prev) => {
      if (!prev || prev.status !== 'live') return prev
      if (effectiveBid <= prev.currentBid) return prev
      const actualJump = effectiveBid - prev.currentBid
      const prevJumpThreshold = getBidStepConfig(prev.currentBid).jumpThreshold
      const commentary = getAuctioneerCommentary(
        actualJump >= prevJumpThreshold ? 'jump_bid' : 'normal_bid',
        { amount: effectiveBid, isPlayer: true },
      )
      return {
        ...prev,
        currentBid: effectiveBid,
        highestBidder: 'player',
        deadline: performance.now() + GAVEL_DURATION_MS,
        remainingMs: GAVEL_DURATION_MS,
        countdownVoiceStage: 'open',
        commentary,
      }
    })
  }

  const handleSkipLot = () => {
    unlockAudio()
    if (
      phase !== 'night' ||
      !lot ||
      lot.status !== 'live' ||
      lot.highestBidder === 'player' ||
      lookoutWarning
    ) {
      return
    }

    const result = resolveRemainingCrowdAuction(
      lot.crowdBidders,
      lot.currentBid,
      lot.highestBidder,
    )

    if (result.winnerId) {
      showBidBubble(result.winnerId, result.finalBid)
    }
    // 낙찰/유찰 모두 나무 망치 3타 효과음 + 2.0초 결과 연출 대기 후 다음 서류/정산으로 전환
    playGavelStrikeSound()
    setGavelShakeKey((prev) => prev + 1)

    setWarning('')
    setLot((prev) => {
      if (!prev || prev.status !== 'live') return prev
      return {
        ...prev,
        currentBid: result.finalBid,
        highestBidder: result.winnerId,
        remainingMs: 0,
        status: 'sold',
        commentary: getAuctioneerCommentary(
          result.winnerId ? 'sold' : 'unsold',
          { amount: result.finalBid },
        ),
        resolutionBanner: getSoldBanner(result.winnerId, result.finalBid),
        advanceDelayMs: NORMAL_ADVANCE_DELAY_MS,
      }
    })
  }

  // 망꾼 경고 중 [도주] 버튼 클릭 -> 오늘 밤 낙찰품을 모두 챙겨 다음 날 낮 서재 진열장으로 이동
  const handleEscape = () => {
    unlockAudio()
    if (phase !== 'night' || !lookoutWarning || raidTriggered) return

    clearRaidTimers()
    clearAllBubbles()
    playEscapeSound()

    let effectiveCash = liveRefs.current.cash
    let keptWonItems = [...wonItemsTonightRef.current]
    let effectiveProfile = liveRefs.current.raidProfile
    let extraWon = 0
    let extraFake = 0

    if (
      lot &&
      lot.status === 'sold' &&
      lot.highestBidder === 'player' &&
      nightItems[lotIndex]
    ) {
      const wonItem = nightItems[lotIndex]
      effectiveCash -= lot.currentBid
      keptWonItems = [
        ...keptWonItems,
        { item: wonItem, paidPrice: lot.currentBid },
      ]
      effectiveProfile = updateRaidAfterWin(effectiveProfile, {
        item: wonItem,
        paidPrice: lot.currentBid,
      })
      extraWon = 1
      extraFake = wonItem.status === 'fake' ? 1 : 0
      appendTransaction({
        day,
        type: 'BUY',
        itemName: wonItem.name,
        price: lot.currentBid,
      })
    }

    setStats((prev) => ({
      ...prev,
      totalWonCount: prev.totalWonCount + extraWon,
      fakeBoughtCount: prev.fakeBoughtCount + extraFake,
      escapeCount: prev.escapeCount + 1,
    }))

    completeNightToNextDay({
      updatedCash: effectiveCash,
      updatedWon: keptWonItems,
      updatedProfile: effectiveProfile,
      escaped: true,
    })
  }

  // 단속 결과 모달 -> 다음 날 낮 서재(또는 14일/파산 시 최종 결과) 이동
  const handleRaidContinue = () => {
    unlockAudio()
    playObjectClickSound()

    const currentInv = [...inventoryRef.current]
    const currentWallEntries = wallItemsRef.current.filter(Boolean)
    const currentGarageEntries = garageItemsRef.current.filter(Boolean)

    if (
      cash <= 0 &&
      currentInv.length === 0 &&
      currentWallEntries.length === 0 &&
      currentGarageEntries.length === 0
    ) {
      setOutcome('bankrupt')
      setPhase('result')
      return
    }

    const confiscatedCount = raidResult?.confiscatedItems?.length || 0
    const fineAmount = raidResult?.fine || 0
    const raidSummary = `어젯밤 경찰 단속으로 낙찰품 ${confiscatedCount}점이 압수되고 벌금 ${formatMoney(fineAmount)}이 차감되었습니다.`

    if (day >= MAX_DAYS) {
      enterDayStudy({
        targetDay: MAX_DAYS,
        finalDawn: true,
        nextCash: cash,
        nextInventory: currentInv,
        nextProfile: raidProfile,
        currentUsedIds: usedItemIds,
        noticeText: `${raidSummary} 남은 물품을 처분한 뒤 최종 정산을 진행하십시오.`,
      })
      return
    }

    enterDayStudy({
      targetDay: day + 1,
      nextCash: cash,
      nextInventory: currentInv,
      nextProfile: raidProfile,
      currentUsedIds: usedItemIds,
      noticeText: raidSummary,
    })
  }

  const currentItem = phase === 'night' ? nightItems[lotIndex] : null
  const showOperaBackdrop = phase !== 'day' && phase !== 'enforcer_death'
  const isOverlayScreen = phase !== 'night'
  const wallOccupiedCount = wallItems.filter(Boolean).length
  const garageOccupiedCount = garageItems.filter(Boolean).length
  const wonWallTonightCount = wonItemsTonight.filter(
    (e) => e?.item?.storageLocation === 'wall',
  ).length
  const wonLargeTonightCount = wonItemsTonight.filter(
    (e) => e?.item?.storageLocation === 'garage' || e?.item?.size === 'large',
  ).length
  const storageFullMessage = (() => {
    if (!currentItem) return null
    if (
      currentItem.storageLocation === 'garage' ||
      currentItem.size === 'large'
    ) {
      if (
        garageOccupiedCount + pendingLargeItems.length + wonLargeTonightCount >=
        MAX_GARAGE_SLOTS
      ) {
        return '비밀 창고(2칸)가 가득 차서 입찰할 수 없습니다.'
      }
    } else if (currentItem.storageLocation === 'wall') {
      if (wallOccupiedCount + wonWallTonightCount >= MAX_WALL_SLOTS) {
        return '서재 벽면(2칸)이 가득 차서 입찰할 수 없습니다.'
      }
    }
    return null
  })()

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0D0E12] text-[#EAE3D2]">
      {/* 밤 오페라 극장 480x270 픽셀 캔버스 (타이틀·밤 경매·단속·결과 배경) */}
      {showOperaBackdrop && (
        <OperaStageCanvas
          item={currentItem}
          lotIndex={lotIndex}
          currentBid={lot ? lot.currentBid : INITIAL_CASH}
          highestBidder={lot ? lot.highestBidder : null}
          remainingMs={lot ? lot.remainingMs : GAVEL_DURATION_MS}
          status={lot ? lot.status : 'live'}
          activeBubbles={phase === 'night' ? activeBubbles : {}}
          gavelShakeKey={gavelShakeKey}
          raidTriggered={raidTriggered}
          raidStartedAt={raidStartedAt}
          dimmed={isOverlayScreen}
        />
      )}

      {phase === 'title' && <StartScreen onStart={handleStartGame} />}

      {phase === 'result' && (
        <ResultScreen
          outcome={outcome}
          day={day}
          cash={cash}
          stats={stats}
          transactionLog={transactionLog}
          onRestart={handleReturnToTitle}
        />
      )}

      {phase === 'enforcer_death' && (
        <EnforcerDeathCutscene
          day={day}
          cash={cash}
          stats={stats}
          transactionLog={transactionLog}
          onRestart={handleReturnToTitle}
        />
      )}

      {phase === 'raid' && raidResult && (
        <div className="relative z-10 flex h-screen w-screen flex-col">
          <TopBar
            day={day}
            phase={phase}
            cash={Math.max(0, cash)}
            loanState={loanState}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onCashBadgeClick={handleCashBadgeClick}
          />
          <RaidResultScreen
            day={day}
            raidResult={raidResult}
            cash={cash}
            hasInventory={
              inventory.length > 0 ||
              wallOccupiedCount > 0 ||
              garageOccupiedCount > 0
            }
            onContinue={handleRaidContinue}
          />
        </div>
      )}

      {/* === 낮 · 서재 및 지하 비밀 창고 (14일 새벽 서재 포함) === */}
      {phase === 'day' && (
        <div className="relative z-10 flex h-screen w-screen flex-col">
          <TopBar
            day={day}
            phase={phase}
            studyView={studyView}
            isFinalDawn={isFinalDawn}
            cash={cash}
            loanState={loanState}
            hasLookout={hasLookout}
            lookoutWarning={false}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onCashBadgeClick={handleCashBadgeClick}
          />

          {studyView === 'main' && (
            <DayStudyCanvas
              day={day}
              isFinalDawn={isFinalDawn}
              inventory={inventory}
              wallItems={wallItems}
              dailyMarket={dailyMarket}
              collectorRequest={dailyMarket?.collectorRequest}
              notice={studyNotice}
              wallSaleMsg={wallSaleMsg}
              isGarageUnlocked={isGarageUnlocked}
              garageCount={garageOccupiedCount}
              pendingLargeItems={pendingLargeItems}
              loanState={loanState}
              loanCardPhase={loanCardPhase}
              incomingBuybackStatus={incomingBuybackOffer?.status || null}
              phoneRingFrame={phoneRingFrame}
              onSelectObject={handleSelectStudyObject}
              onSelectWallSound={playObjectClickSound}
              onSellWallGeneral={handleSellWallGeneral}
              onSellWallCollector={handleSellWallCollector}
              onClickGarage={handleClickGarageButton}
              onFinalizeDawn={handleRequestFinalizeDawn}
              onCloseLoanCard={handleCloseLoanCard}
              onOpenLoanCard={handleOpenLoanCard}
            />
          )}

          {studyView === 'cabinet' && (
            <DayCabinetView
              isFinalDawn={isFinalDawn}
              inventory={inventory}
              collectorRequest={dailyMarket?.collectorRequest}
              saleMessage={cabinetSaleMsg}
              onSelectSlotSound={playObjectClickSound}
              onSellGeneral={handleSellGeneral}
              onSellCollector={handleSellCollector}
              onBack={handleBackToStudy}
            />
          )}

          {studyView === 'garage' && (
            <DayGarageView
              isFinalDawn={isFinalDawn}
              garageItems={garageItems}
              dailyMarket={dailyMarket}
              collectorRequest={dailyMarket?.collectorRequest}
              saleMessage={garageSaleMsg}
              onSelectSlotSound={playObjectClickSound}
              onSellGeneral={handleSellGarageGeneral}
              onSellCollector={handleSellGarageCollector}
              onBackToStudy={handleBackToStudy}
            />
          )}

          {studyView === 'newspaper' && (
            <DayNewspaperView
              day={day}
              isFinalDawn={isFinalDawn}
              newspaper={dailyMarket?.newspaper}
              onClose={handleBackToStudy}
            />
          )}

          {studyView === 'phone' && (
            <DayPhoneView
              day={day}
              isFinalDawn={isFinalDawn}
              cash={cash}
              loanState={loanState}
              phoneCallLog={phoneCallLog}
              incomingBuybackOffer={incomingBuybackOffer}
              phoneRingFrame={phoneRingFrame}
              onAnswerBuyback={handleAnswerBuyback}
              onAcceptBuyback={handleAcceptBuyback}
              onDeclineBuyback={handleDeclineBuyback}
              onDigitPress={playPhoneDigitSound}
              onTabSwitchSound={playPaperRustleSound}
              onDialNumber={handleDialNumber}
              onLoanConnect={handleLoanConnect}
              onLoanBlocked={handleLoanBlocked}
              onLoanAction={handleLoanAction}
              onBack={handleBackToStudy}
            />
          )}

          {studyView === 'invitation' && (
            <DayInvitationView
              day={day}
              isFinalDawn={isFinalDawn}
              warning={invitationWarning}
              onEnterAuction={handleEnterNightFromInvitation}
              onFinalizeDawn={handleRequestFinalizeDawn}
              onBack={handleBackToStudy}
            />
          )}

          {/* 14일 새벽 최종 정산 전 미처분 물품 경고 확인 모달 */}
          {showDawnConfirmModal && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="최종 정산 확인"
              style={{ backgroundColor: 'rgba(6, 7, 11, 0.8)' }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="pixel-gold-frame w-full max-w-md bg-[#18171C] p-6 text-center text-[#EAE3D2] shadow-[6px_6px_0_#0D0E12]">
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#C99D4E]">
                  FINAL SETTLEMENT
                </p>
                <p className="mt-3 break-keep text-sm leading-relaxed text-[#EAE3D2]">
                  아직 처분하지 않은 물품이 남아 있습니다. 그대로 마감하시겠습니까?
                </p>
                <p className="mt-1.5 text-[11px] text-[#B8B0A0]">
                  남은 물품은 자동 판매되지 않으며, 현재 보유 현금으로 최종 정산됩니다.
                </p>
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playObjectClickSound()
                      setShowDawnConfirmModal(false)
                    }}
                    className="pixel-btn flex-1 cursor-pointer border-2 border-[#C99D4E] bg-[#36271E] py-2.5 text-xs font-bold text-[#EAE3D2] hover:bg-[#5C4330]"
                  >
                    돌아가기
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playObjectClickSound()
                      finalizeDawnSettlement()
                    }}
                    className="pixel-btn flex-1 cursor-pointer border-2 border-[#F2DC9B] bg-[#C94A4A] py-2.5 text-xs font-bold text-[#EAE3D2] hover:bg-[#EF4444]"
                  >
                    그대로 마감
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 지하 비밀 창고 개방 모달 */}
          {showGarageUnlockModal && !isGarageUnlocked && (
            <GarageUnlockModal
              cash={cash}
              pendingLargeItems={pendingLargeItems}
              onUnlock={handleUnlockGarage}
              onClose={() => {
                playObjectClickSound()
                setShowGarageUnlockModal(false)
              }}
            />
          )}
        </div>
      )}

      {/* === 밤 · 오페라 경매장 === */}
      {phase === 'night' && currentItem && lot && (
        <div className="relative z-10 flex h-screen w-screen flex-col justify-between">
          <TopBar
            day={day}
            phase={phase}
            cash={cash}
            loanState={loanState}
            hasLookout={hasLookout}
            lookoutWarning={lookoutWarning}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onCashBadgeClick={handleCashBadgeClick}
          />

          <div className="pointer-events-none relative flex flex-1 items-start justify-center pt-6 sm:pt-10">
            {/* 낙찰/유찰 종료 후 2.0초 대기 동안 무대 상단에 선명하게 표시되는 결과 배너 */}
            {lot.status === 'sold' && !raidTriggered && lot.resolutionBanner && (
              <div
                className={`pixel-gold-frame px-6 py-3 text-center shadow-[4px_4px_0_#0D0E12] ${
                  lot.highestBidder === 'player'
                    ? 'border-[#4E8C7D] bg-[#0D0E12]/94'
                    : lot.highestBidder
                      ? 'border-[#C99D4E] bg-[#0D0E12]/94'
                      : 'border-[#8F6B32] bg-[#18171C]/94'
                }`}
              >
                <div
                  className={`text-base font-bold tracking-wide sm:text-lg ${
                    lot.highestBidder === 'player'
                      ? 'text-[#4E8C7D]'
                      : lot.highestBidder
                        ? 'text-[#F0CE86]'
                        : 'text-[#E8DFC8]'
                  }`}
                >
                  <NoxText text={lot.resolutionBanner} />
                </div>
                <div className="mt-1 text-[11px] text-[#E8DFC8]/85">
                  “<NoxText text={lot.commentary} />”
                </div>
              </div>
            )}
          </div>

          <ControlPanel
            item={currentItem}
            currentBid={lot.currentBid}
            highestBidder={lot.highestBidder}
            remainingMs={lot.remainingMs}
            status={lot.status}
            commentary={lot.commentary}
            resolutionBanner={lot.resolutionBanner}
            bidInput={bidInput}
            bidAutoBumpKey={bidAutoBumpKey}
            warning={warning}
            lookoutWarning={lookoutWarning}
            raidTriggered={raidTriggered}
            raidSubPhase={raidSubPhase}
            storageFullMessage={storageFullMessage}
            hasAppraiser={hasAppraiser}
            onResetBidInput={handleResetBidInput}
            onOpenDossier={handleOpenDossierPeek}
            onQuickAdd={handleQuickAdd}
            onSubmitBid={handleSubmitBid}
            onSkipLot={handleSkipLot}
            onEscape={handleEscape}
          />

          {/* 각 물건(LOT 1/3 ~ 3/3) 경매 시작 직전 세로 A4 출품 서류 모달 */}
          {lot.status === 'dossier' && !raidTriggered && (
            <LotDossierModal
              item={currentItem}
              lotIndex={lotIndex}
              hasAppraiser={hasAppraiser}
              onStartAuction={handleStartLotFromDossier}
            />
          )}

          {/* 실시간 경매(status === 'live') 중 좌측 물품 정보 클릭 시 경매 상태를 유지한 채 띄우는 서류 오버레이 */}
          {lot.status === 'live' && isDossierPeekOpen && !raidTriggered && (
            <LotDossierModal
              item={currentItem}
              lotIndex={lotIndex}
              hasAppraiser={hasAppraiser}
              isPeekMode
              liveCurrentBid={lot.currentBid}
              liveRemainingMs={lot.remainingMs}
              onClosePeek={handleCloseDossierPeek}
            />
          )}
        </div>
      )}

      {/* 상환 거부 직후 반투명 붉은 경고 안내 (2.5초 유지 후 서서히 페이드아웃) */}
      {defaultWarningBanner && (
        <div
          role="alert"
          className="animate-default-warning pointer-events-none fixed top-14 left-1/2 z-[65] whitespace-nowrap border-2 border-[#EF4444] bg-[#3D1419]/88 px-6 py-2.5 text-xs font-bold text-[#FFE600] shadow-[4px_4px_0_#0D0E12] sm:text-sm"
        >
          {defaultWarningBanner}
        </div>
      )}

      {/* 개발 모드 전용 테스트 단축키 버튼 바 (F5 14일 새벽 / F6 클리어 / F7 파산 / F8 역거래 / F9 사망 컷신) */}
      {IS_DEV && !isCutsceneTestOpen && (
        <div className="fixed top-12 left-2 z-[75] flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={triggerDevFinalDawn}
            className="cursor-pointer border border-[#5B9DF9]/70 bg-[#0D0E12]/65 px-2 py-1 text-[10px] font-bold text-[#EAE3D2]/85 hover:border-[#5B9DF9] hover:bg-[#0D0E12]/95 hover:text-[#5B9DF9]"
          >
            [14일 새벽 (F5)]
          </button>
          <button
            type="button"
            onClick={triggerDevClear}
            className="cursor-pointer border border-[#4E8C7D]/70 bg-[#0D0E12]/65 px-2 py-1 text-[10px] font-bold text-[#EAE3D2]/85 hover:border-[#4E8C7D] hover:bg-[#0D0E12]/95 hover:text-[#4E8C7D]"
          >
            [클리어 (F6)]
          </button>
          <button
            type="button"
            onClick={triggerDevBankrupt}
            className="cursor-pointer border border-[#C94A4A]/70 bg-[#0D0E12]/65 px-2 py-1 text-[10px] font-bold text-[#EAE3D2]/85 hover:border-[#C94A4A] hover:bg-[#0D0E12]/95 hover:text-[#C94A4A]"
          >
            [파산 (F7)]
          </button>
          <button
            type="button"
            onClick={triggerDevBuybackDay}
            className="cursor-pointer border border-[#C99D4E]/60 bg-[#0D0E12]/65 px-2 py-1 text-[10px] font-bold text-[#F2DC9B]/85 hover:border-[#F2DC9B] hover:bg-[#0D0E12]/95 hover:text-[#F2DC9B]"
          >
            [역거래 (F8)]
          </button>
          <button
            type="button"
            onClick={triggerCutsceneTest}
            className="cursor-pointer border border-[#C99D4E]/60 bg-[#0D0E12]/65 px-2 py-1 text-[10px] font-bold text-[#F2DC9B]/85 hover:border-[#F2DC9B] hover:bg-[#0D0E12]/95 hover:text-[#F2DC9B]"
          >
            [컷신 테스트 (F9)]
          </button>
        </div>
      )}

      {IS_DEV && isCutsceneTestOpen && (
        <>
          <EnforcerDeathCutscene
            key={`dev-cutscene-${cutsceneTestKey}`}
            day={day}
            cash={cash}
            stats={stats}
            transactionLog={
              transactionLog.length > 0
                ? transactionLog
                : SAMPLE_DEV_TRANSACTIONS
            }
            onRestart={() => {
              closeCutsceneTest()
              handleReturnToTitle()
            }}
          />
          <div className="fixed top-3 right-3 z-[80] flex items-center gap-2">
            <button
              type="button"
              onClick={triggerCutsceneTest}
              className="cursor-pointer border border-[#C99D4E]/80 bg-[#0D0E12]/85 px-2.5 py-1 text-[11px] font-bold text-[#F2DC9B] hover:bg-[#C99D4E] hover:text-[#0D0E12]"
            >
              [다시 재생 (F9)]
            </button>
            <button
              type="button"
              onClick={closeCutsceneTest}
              className="cursor-pointer border border-[#C94A4A] bg-[#0D0E12]/85 px-2.5 py-1 text-[11px] font-bold text-[#EAE3D2] hover:bg-[#C94A4A]"
            >
              [테스트 종료 (ESC)]
            </button>
          </div>
        </>
      )}

      {/* 개발·테스트용 비밀 치트 활성화 알림 배너 (모든 화면 최상단 표시) */}
      {cheatToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-12 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap border-2 border-[#4E8C7D] bg-[#0D0E12]/95 px-5 py-2 text-xs font-bold text-[#F2DC9B] shadow-[3px_3px_0_#0D0E12]"
        >
          <NoxText text={cheatToast} />
        </div>
      )}
    </div>
  )
}

export default App
