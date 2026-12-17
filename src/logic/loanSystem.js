import { getBidStepConfig } from './auctionEngine.js'

export const LOAN_DAILY_INTEREST_RATE = 0.05
export const LOAN_TERM_DAYS = 3

export function createInitialLoanState() {
  return {
    hasOfferedCard: false,
    cardDocked: false,
    loanUsed: false,
    contactAdded: false,
    status: 'none', // 'none' | 'active' | 'repaid' | 'defaulted'
    principal: 0,
    borrowedDay: null,
    dueDay: null, // borrowedDay + 3
    refusalDay: null,
  }
}

/**
 * 일차별 사채 대출 한도 (녹스)
 * - Day 2~3: 10,000
 * - Day 4~7: 30,000
 * - Day 8~10: 70,000
 * - Day 1 및 Day 11~14: 0 (대출 불가)
 */
export function getLoanLimitForDay(day) {
  if (day >= 2 && day <= 3) return 10000
  if (day >= 4 && day <= 7) return 30000
  if (day >= 8 && day <= 10) return 70000
  return 0
}

/**
 * 일일 이자 계산 (원금의 5%, 반올림)
 */
export function calculateDailyInterest(principal) {
  const safe = Math.max(0, Number(principal) || 0)
  return Math.round(safe * LOAN_DAILY_INTEREST_RATE)
}

/**
 * 당일 밤 출품 예정 아이템 3개 중 최소 1회 입찰 가능 금액(startingPrice + minIncrement) 산출
 */
export function getMinNightBidCost(upcomingItems = []) {
  if (!Array.isArray(upcomingItems) || upcomingItems.length === 0) {
    return Infinity
  }
  return Math.min(
    ...upcomingItems.map((item) => {
      const start = Number(item?.startingPrice) || 0
      const { minIncrement } = getBidStepConfig(start)
      return start + minIncrement
    }),
  )
}

/**
 * 일수 명함 팝업 자동 등장 조건 판정 (물건 구매 직후 오작동 방지)
 * 1) day >= 2 && day <= 10
 * 2) !loanState.loanUsed && !loanState.hasOfferedCard
 * 3) 직전 밤 경매 낙찰 0건(boughtCountTonight === 0) 및 현재 판매 가능한 보유 유물 재고 0개
 * 4) 현재 보유 현금이 당일 밤 출품 예정 아이템들의 최소 1회 입찰 가능 금액보다 적을 때
 */
export function shouldOfferLoanCard({
  day,
  cash,
  upcomingItems = [],
  loanState,
  boughtCountTonight = 0,
  sellableInventoryCount = 0,
}) {
  if (!loanState) return false
  if (day < 2 || day > 10) return false
  if (loanState.loanUsed || loanState.hasOfferedCard) return false
  if (boughtCountTonight > 0 || sellableInventoryCount > 0) return false
  if (!Array.isArray(upcomingItems) || upcomingItems.length === 0) return false
  return cash < getMinNightBidCost(upcomingItems)
}

/**
 * 상단 HUD 부채 배지용 만기 디데이 문자열 ('D-2', 'D-1', 'D-DAY')
 */
export function formatDebtDueLabel(day, dueDay) {
  if (!Number.isFinite(dueDay)) return 'D-DAY'
  const remain = dueDay - day
  if (remain <= 0) return 'D-DAY'
  return `D-${remain}`
}
