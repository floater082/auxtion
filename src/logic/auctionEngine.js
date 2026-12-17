import { buildLotAppraisalData, rollLotStatus } from '../data/appraisalClues.js'
import { ITEMS } from '../data/items.js'

export const CURRENCY_SYMBOL = '₦'
export const MAX_DAYS = 14
export const INITIAL_CASH = 10000
export const TARGET_CASH = 500000
export const ITEMS_PER_NIGHT = 3
export const MIN_BID_INCREMENT = 100

// 낮 사전 대비 비용 (녹스 단위)
export const LOOKOUT_COST = 1200
export const BROKER_NOTE_COST = 500

/**
 * 현재 최고가(currentBid) 구간별 동적 호가 단위 및 3개 증액 버튼 구성 반환
 * - currentBid < 10,000: +100 / +500 / +1,000 (최소 호가 단위 100)
 * - 10,000 <= currentBid < 50,000: +500 / +2,000 / +5,000 (최소 호가 단위 500)
 * - 50,000 <= currentBid < 150,000: +2,000 / +5,000 / +10,000 (최소 호가 단위 1,000)
 * - currentBid >= 150,000: +5,000 / +15,000 / +30,000 (최소 호가 단위 5,000)
 */
export function getBidStepConfig(currentBid = 0) {
  if (currentBid >= 150000) {
    return {
      minIncrement: 5000,
      quickSteps: [5000, 15000, 30000],
      jumpThreshold: 30000,
    }
  }
  if (currentBid >= 50000) {
    return {
      minIncrement: 1000,
      quickSteps: [2000, 5000, 10000],
      jumpThreshold: 10000,
    }
  }
  if (currentBid >= 10000) {
    return {
      minIncrement: 500,
      quickSteps: [500, 2000, 5000],
      jumpThreshold: 5000,
    }
  }
  return {
    minIncrement: 100,
    quickSteps: [100, 500, 1000],
    jumpThreshold: 1000,
  }
}

/**
 * 임의의 예정 입찰가(targetBid)를 현재 최고가(currentBid)의 최소 입찰가 및 호가 단위에 맞게 올림 보정한다.
 * - cash >= minBid 인 경우 보정 결과가 cash 를 초과하지 않도록 상한선을 적용
 * - cash < minBid 인 경우 minBid 그대로 반환
 */
export function normalizeBidAmount(targetBid, currentBid = 0, cash = Infinity) {
  const { minIncrement } = getBidStepConfig(currentBid)
  const minBid = currentBid + minIncrement
  const safeTarget =
    Number.isFinite(targetBid) && targetBid > minBid ? targetBid : minBid
  const offset = safeTarget - minBid
  const aligned = minBid + Math.ceil(offset / minIncrement) * minIncrement

  if (Number.isFinite(cash)) {
    if (cash < minBid) {
      return minBid
    }
    if (aligned > cash) {
      return cash
    }
  }
  return aligned
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function roundToStep(value, step) {
  return Math.max(step, Math.round(value / step) * step)
}

function roundTo100(value) {
  return Math.round(value / 100) * 100
}

/**
 * 기준가(basePrice)의 55% ~ 70% 수준으로 실제 경매 시작가를 산출
 */
function rollStartingPrice(basePrice) {
  const mult = 0.55 + Math.random() * 0.15
  const raw = basePrice * mult
  const { minIncrement } = getBidStepConfig(raw)
  return roundToStep(raw, minIncrement)
}

/**
 * 일차별 우선 출품 티어 순서 결정
 * - DAY 1 ~ 3: 주로 Tier 1 출품 (DAY 2~3에 Tier 2 초반 일부 섞임 가능)
 * - DAY 4 ~ 7: 주로 Tier 2 출품
 * - DAY 8 ~ 11: 주로 Tier 3 출품
 * - DAY 12 ~ 14: 주로 Tier 4 출품
 */
function getDayTierPriority(day) {
  if (day <= 3) {
    return [1, 2, 3, 4]
  }
  if (day <= 7) {
    return [2, 1, 3, 4]
  }
  if (day <= 11) {
    return [3, 2, 4, 1]
  }
  return [4, 3, 2, 1]
}

/**
 * 현재 날짜와 보유 자금에 어울리는 하룻밤 출품작 3개를 선정한다.
 * - 한 판(14일, 총 42출품 < 52종) 동안 이미 출품된 물품은 중복 등장하지 않음
 * - 일차별 티어 풀을 우선 적용하되, DAY 2~3에는 Tier 2 초반 품목이 일부 섞일 수 있음
 * - 각 출품작의 실제 경매 시작가는 basePrice의 55~70% 수준으로 산출
 */
export function selectNightItems(day, cash, usedItemIds = []) {
  const usedSet = new Set(usedItemIds)
  const freshAll = ITEMS.filter((item) => !usedSet.has(item.id))
  const tierOrder = getDayTierPriority(day)
  const primaryTier = tierOrder[0]

  // 우선 티어의 미출품 물품 풀 구성
  let primaryCandidates = shuffle(
    freshAll.filter((item) => item.tier === primaryTier),
  )

  // DAY 2 ~ 3: Tier 1 위주에 Tier 2 초반(저가대) 1~2종을 후보에 섞어 자연스러운 성장감 부여
  if (day >= 2 && day <= 3) {
    const earlyTier2 = shuffle(
      freshAll.filter((item) => item.tier === 2 && item.basePrice <= 25000),
    ).slice(0, 2)
    primaryCandidates = [...primaryCandidates, ...earlyTier2]
  }

  // 우선 티어가 3개 미만으로 남았을 경우, 인접 티어의 미출품 물품으로 중복 없이 보충
  const orderedCandidates = [...primaryCandidates]
  const seenIds = new Set(orderedCandidates.map((i) => i.id))

  for (const tier of tierOrder.slice(1)) {
    const extras = shuffle(
      freshAll.filter((item) => item.tier === tier && !seenIds.has(item.id)),
    )
    for (const item of extras) {
      orderedCandidates.push(item)
      seenIds.add(item.id)
    }
  }

  // 안전장치: 만약 52종 전체가 모두 소진된 극단 상황에만 전체 풀에서 보충
  if (orderedCandidates.length < ITEMS_PER_NIGHT) {
    for (const item of shuffle(ITEMS)) {
      if (!seenIds.has(item.id)) {
        orderedCandidates.push(item)
        seenIds.add(item.id)
      }
    }
  }

  const picked = []
  const pickedIds = new Set()

  const addItem = (item) => {
    if (!item || pickedIds.has(item.id)) return false
    picked.push(item)
    pickedIds.add(item.id)
    return true
  }

  // 1) 초반 자금으로 접근 가능한 우선 티어 물품 1개 우선 확보
  const affordablePrimary = orderedCandidates.find(
    (item) =>
      item.tier === primaryTier &&
      item.basePrice * 0.65 <= Math.max(cash, INITIAL_CASH),
  )
  const firstPrimary = orderedCandidates.find(
    (item) => item.tier === primaryTier,
  )
  addItem(affordablePrimary || firstPrimary || orderedCandidates[0])

  // 2) 남은 2개 슬롯을 티어 우선순위에 따라 중복 없이 채워 총 3개 선정
  for (const item of orderedCandidates) {
    if (picked.length >= ITEMS_PER_NIGHT) break
    addItem(item)
  }

  // 3) 매 경매 출품 시마다 각 물품의 진품/위작/장물 여부를 동적으로 랜덤 판정
  //    (비위작 진품 계열 약 68%, 위작 약 32% — Day 1에 3개 전부 위작이 나오는 극단 상황만 방지)
  const rolledStatuses = picked.map(() => rollLotStatus(day))
  if (day === 1 && rolledStatuses.every((st) => st === 'fake')) {
    rolledStatuses[0] = 'genuine'
  }

  const enrichedLots = picked.map((item, idx) => {
    const rolledStatus = rolledStatuses[idx]
    const { appraisalNotes, controlDescription } = buildLotAppraisalData(
      item,
      rolledStatus,
    )
    return {
      ...item,
      status: rolledStatus,
      appraisalNotes,
      appraiserDescription: controlDescription,
      startingPrice: rollStartingPrice(item.basePrice),
      appraisalValue: item.basePrice,
    }
  })

  return shuffle(enrichedLots).map((item, idx) => ({
    ...item,
    lotKey: `day-${day}-lot-${idx + 1}-${item.id}`,
  }))
}

/**
 * 기본 판매가 계산 (진품 장물 / 위작)
 * - 진품('genuine'): 기준가의 1.15 ~ 1.25배
 * - 위작('fake'): 거래 불가 (₦0)
 */
export function calculateSalePrice(item) {
  if (item.status === 'fake') {
    return 0
  }
  const base = item.basePrice ?? item.appraisalValue
  const genuineMultiplier = 1.15 + Math.random() * 0.1
  return roundTo100(base * genuineMultiplier)
}

/**
 * 어젯밤 플레이어가 낙찰받은 물품들을 정산한다.
 */
export function settleWonItems(wonItems) {
  const settledItems = wonItems.map((entry) => {
    const salePrice = calculateSalePrice(entry.item)
    const netProfit = salePrice - entry.paidPrice
    return {
      ...entry,
      salePrice,
      netProfit,
    }
  })

  const totalPaid = settledItems.reduce((sum, e) => sum + e.paidPrice, 0)
  const totalSale = settledItems.reduce((sum, e) => sum + e.salePrice, 0)
  const totalNetProfit = settledItems.reduce((sum, e) => sum + e.netProfit, 0)

  return {
    items: settledItems,
    totalPaid,
    totalSale,
    totalNetProfit,
  }
}

export function getItemRiskLabel(riskLevel) {
  return riskLevel === 'dangerous' ? '위험 장물' : '장물'
}

export function getItemStatusLabel(status, riskLevel = 'normal') {
  if (status === 'fake') return '위작'
  return getItemRiskLabel(riskLevel)
}

export function getItemSizeLabel(size) {
  return size === 'large' ? '대형' : '소형'
}

export function formatMoney(amount) {
  const safe = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(Math.round(safe))
  const formatted = `${CURRENCY_SYMBOL}${abs.toLocaleString('en-US')}`
  return safe < 0 ? `-${formatted}` : formatted
}

export function formatSignedMoney(amount) {
  const safe = Number.isFinite(amount) ? amount : 0
  if (safe > 0) return `+${formatMoney(safe)}`
  if (safe < 0) return formatMoney(safe)
  return `${CURRENCY_SYMBOL}0`
}
