import { ALL_AUDIENCE_SEATS } from '../data/audienceLayout.js'
import { formatMoney, getBidStepConfig } from './auctionEngine.js'

export const GAVEL_DURATION_MS = 8000
export const NORMAL_ADVANCE_DELAY_MS = 2000
export const MIN_BID_INCREMENT = 100
export const BID_BUBBLE_DURATION_MS = 1400
export const JUMP_BID_THRESHOLD = 1000

export { getBidStepConfig }

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function roundToStep(value, step) {
  return Math.max(step, Math.round(value / step) * step)
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * 물품마다 익명 관중 중 일부에게 숨겨진 최대 예산과 관심도를 랜덤 배정한다.
 * - 진품·장물: 대체로 여러 관중이 기준가 부근까지 활발히 경쟁 (가끔 조용한 예외 발생)
 * - 위작: 대체로 초반에 빠르게 식지만, 가끔 눈치 없이 비싸게 부르는 관중이 섞임
 */
export function createCrowdBiddersForLot(item) {
  const shuffledSeats = shuffle(ALL_AUDIENCE_SEATS)
  const bidders = []
  let cursor = 0
  const baseValue = item.basePrice ?? item.appraisalValue
  const startStep = getBidStepConfig(item.startingPrice).minIncrement

  const addBidder = (maxBudget, interest, aggressiveness) => {
    if (cursor >= shuffledSeats.length) return
    const seat = shuffledSeats[cursor]
    cursor += 1
    const budgetStep = getBidStepConfig(maxBudget).minIncrement
    bidders.push({
      id: seat.id,
      section: seat.section,
      maxBudget: Math.max(
        item.startingPrice + startStep,
        roundToStep(maxBudget, budgetStep),
      ),
      interest,
      aggressiveness,
    })
  }

  const isValuable = item.status === 'genuine'

  if (isValuable) {
    // 14% 확률로 예외적으로 객석이 조용한 '숨은 횡재' 케이스
    const isQuietException = Math.random() < 0.14

    if (isQuietException) {
      const fewCount = randomInt(2, 3)
      for (let i = 0; i < fewCount; i += 1) {
        addBidder(
          baseValue * randomBetween(0.62, 0.78),
          randomBetween(0.4, 0.7),
          randomBetween(0.25, 0.5),
        )
      }
      return bidders
    }

    // 일반 진품·장물: 활발한 경쟁
    const casualCount = randomInt(2, 4)
    for (let i = 0; i < casualCount; i += 1) {
      addBidder(
        baseValue * randomBetween(0.7, 0.86),
        randomBetween(0.45, 0.8),
        randomBetween(0.25, 0.55),
      )
    }

    const seriousCount = randomInt(2, 3)
    for (let i = 0; i < seriousCount; i += 1) {
      addBidder(
        baseValue * randomBetween(0.8, 0.96),
        randomBetween(0.7, 1.0),
        randomBetween(0.45, 0.82),
      )
    }

    // 위험 장물은 암시장 큰손이 붙어 경쟁이 조금 더 뜨거울 수 있음
    const whaleChance = item.riskLevel === 'dangerous' ? 0.55 : 0.42
    if (Math.random() < whaleChance) {
      addBidder(
        baseValue * randomBetween(0.94, 1.08),
        randomBetween(0.75, 1.0),
        randomBetween(0.6, 0.92),
      )
    }
  } else {
    // 위작: 대부분 초반에 빠르게 빠짐
    const earlyCount = randomInt(2, 4)
    for (let i = 0; i < earlyCount; i += 1) {
      addBidder(
        item.startingPrice * randomBetween(1.08, 1.32),
        randomBetween(0.35, 0.68),
        randomBetween(0.2, 0.5),
      )
    }

    // 예외(36%): 눈치 없이 위작을 높게 부르는 관중 1~2명이 섞여 100% 확신 불가
    if (Math.random() < 0.36) {
      const cluelessCount = Math.random() < 0.25 ? 2 : 1
      for (let i = 0; i < cluelessCount; i += 1) {
        addBidder(
          baseValue * randomBetween(0.85, 1.1),
          randomBetween(0.65, 0.95),
          randomBetween(0.55, 0.9),
        )
      }
    }
  }

  return bidders
}

function chooseNaturalIncrement(room, currentBid, aggressiveness) {
  const { minIncrement, quickSteps } = getBidStepConfig(currentBid)
  const [stepLow, stepMid, stepHigh] = quickSteps

  const candidateMap = new Map()
  const addStep = (step, weight) => {
    if (step < minIncrement || room < step) return
    candidateMap.set(step, (candidateMap.get(step) || 0) + weight)
  }

  addStep(minIncrement, room < stepMid ? 6 : 2.5)
  addStep(stepLow, room < stepMid ? 5 : 3)
  if (minIncrement * 2 < stepMid) {
    addStep(minIncrement * 2, 3.5)
  }
  addStep(stepMid, room >= stepHigh ? 5 : 3)
  if (room >= stepHigh && (aggressiveness > 0.55 || room >= stepHigh * 2.5)) {
    addStep(stepHigh, room >= stepHigh * 3 ? 3.5 : 1.6)
  }

  const weighted = Array.from(candidateMap.entries()).map(([step, weight]) => ({
    step,
    weight,
  }))
  if (weighted.length === 0) return minIncrement

  const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0)
  let roll = Math.random() * totalWeight
  for (const entry of weighted) {
    roll -= entry.weight
    if (roll <= 0) return entry.step
  }
  return minIncrement
}

/**
 * 현재 최고가 상태에서 다음으로 입찰할 익명 관중과 타이밍(1.8초 ~ 5.2초)을 계산한다.
 */
export function planNextCrowdBid(crowdBidders, currentBid, highestBidder) {
  const { minIncrement, quickSteps } = getBidStepConfig(currentBid)
  const eligible = crowdBidders.filter(
    (bidder) =>
      bidder.id !== highestBidder &&
      bidder.maxBudget >= currentBid + minIncrement,
  )

  if (eligible.length === 0) {
    return null
  }

  const scaleUnit = Math.max(1000, quickSteps[2])
  const weights = eligible.map((b) => {
    const headroomFactor = Math.min(1.8, (b.maxBudget - currentBid) / scaleUnit + 0.4)
    return b.interest * headroomFactor
  })
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)
  let pick = Math.random() * totalWeight
  let chosen = eligible[eligible.length - 1]
  for (let i = 0; i < eligible.length; i += 1) {
    pick -= weights[i]
    if (pick <= 0) {
      chosen = eligible[i]
      break
    }
  }

  const room = chosen.maxBudget - currentBid
  const increment = chooseNaturalIncrement(room, currentBid, chosen.aggressiveness)
  const nextBid = Math.min(chosen.maxBudget, currentBid + increment)

  // 완화된 실시간 입찰 간격 (1.8초 ~ 5.2초)
  let delayMs
  if (highestBidder === null) {
    delayMs = randomInt(1800, 3200)
  } else if (eligible.length >= 3 && Math.random() < 0.7) {
    delayMs = randomInt(1800, 3500)
  } else {
    const timingRoll = Math.random()
    if (timingRoll < 0.35) {
      // "한 번..." 구간(경과 3.8초 ~ 5.2초)에서 긴장감 있게 끼어듦
      delayMs = randomInt(3850, 5200)
    } else {
      delayMs = randomInt(1900, 3800)
    }
  }

  return {
    bidderId: chosen.id,
    section: chosen.section,
    nextBid,
    increment: nextBid - currentBid,
    delayMs: Math.max(1800, Math.min(5200, delayMs)),
  }
}

/**
 * 플레이어가 [이번 물품 넘기기]를 눌렀을 때 남은 AI 관중 경매 결과를 즉시 계산한다.
 */
export function resolveRemainingCrowdAuction(
  crowdBidders,
  currentBid,
  highestBidder,
) {
  let simBid = currentBid
  let simWinner = highestBidder
  let guard = 0

  while (guard < 80) {
    guard += 1
    const next = planNextCrowdBid(crowdBidders, simBid, simWinner)
    if (!next) break
    simBid = next.nextBid
    simWinner = next.bidderId
  }

  return {
    finalBid: simBid,
    winnerId: simWinner,
  }
}

/**
 * 남은 카운트다운 시간(ms)에 따른 경매사 카운트다운 구간 반환
 * - 8.0초 ~ 4.2초: 경매 진행 중
 * - 4.2초 ~ 2.0초: "한 번..."
 * - 2.0초 ~ 0.0초: "두 번..."
 * - 0.0초 도달(sold): "낙찰!" (입찰자 없으면 "유찰")
 */
export function getAuctioneerStatus(remainingMs, status, highestBidder) {
  if (status === 'dossier') {
    return { phase: 'open', text: '서류 확인 중' }
  }
  if (status === 'raided') {
    return { phase: 'raid', text: '단속 발생!' }
  }
  if (status === 'sold') {
    if (!highestBidder) {
      return { phase: 'unsold', text: '유찰' }
    }
    return { phase: 'sold', text: '낙찰!' }
  }

  if (remainingMs > 4200) {
    return { phase: 'open', text: '경매 진행 중' }
  }
  if (remainingMs > 2000) {
    return { phase: 'once', text: '한 번...' }
  }
  return { phase: 'twice', text: '두 번...' }
}

/**
 * 상황별 경매 진행자 실시간 1줄 대사 생성
 */
export function getAuctioneerCommentary(eventType, payload = {}) {
  const { amount = 0, section = 'floor', isPlayer = false } = payload
  const priceStr = formatMoney(amount)

  switch (eventType) {
    case 'lot_open':
      return pickRandom([
        '오늘의 다음 출품작입니다. 눈길을 끄는 물건이군요.',
        '조용히 해 주십시오. 새로운 출품작이 무대에 올랐습니다.',
        '출처가 예사롭지 않은 물건입니다. 안목 있는 분들의 호가를 기다리겠습니다.',
        '자, 이번 물품입니다. 시작가부터 천천히 살펴보시죠.',
      ])

    case 'jump_bid':
      return pickRandom([
        '오, 과감한 금액입니다! 객석이 술렁이는군요.',
        `단숨에 ${priceStr}! 강렬한 의지가 느껴지는 호가입니다.`,
        `대담한 점프 입찰, ${priceStr}! 이 가격을 넘길 분이 계실까요?`,
      ])

    case 'normal_bid': {
      if (isPlayer) {
        return pickRandom([
          `뒤편 좌석에서 ${priceStr} 나왔습니다. 더 높게 부르실 분 계십니까?`,
          `${priceStr} 접수되었습니다. 다른 분들은 어떻게 나오실까요?`,
          `좋습니다, ${priceStr}입니다. 다음 호가를 기다리겠습니다.`,
        ])
      }
      const seatHint =
        section === 'left-balcony' || section === 'right-balcony'
          ? '2층 발코니에서'
          : '객석에서'
      return pickRandom([
        `${seatHint} ${priceStr} 나왔습니다.`,
        `${priceStr}에 팻말이 올라왔습니다. 더 높게 부르실 분 계십니까?`,
        `호가가 ${priceStr}까지 올라갔습니다. 다음 제안은요?`,
        `${seatHint} ${priceStr}! 아직 끝나지 않았습니다.`,
      ])
    }

    case 'countdown_once':
      return payload.hasBidder
        ? pickRandom([
            `${priceStr}에 한 번...`,
            `${priceStr}, 더 없으시면 한 번...`,
          ])
        : `시작가 ${priceStr}에 첫 호가를 기다립니다... 한 번...`

    case 'countdown_twice':
      return payload.hasBidder
        ? pickRandom([
            '더 없으시면 두 번...',
            `${priceStr}에 두 번... 마지막 기회입니다.`,
          ])
        : '더 이상 입찰이 없으시면 두 번...'

    case 'sold':
      return pickRandom([
        '낙찰되었습니다!',
        `${priceStr}, 낙찰되었습니다!`,
      ])

    case 'unsold':
      return '관심이 없으신 모양이군요. 유찰 처리하겠습니다.'

    case 'raid':
      return '...잠시만요, 입구 쪽이 소란스럽습니다. 전원 흩어지십시오! 단속입니다!'

    default:
      return '경매가 진행 중입니다.'
  }
}
