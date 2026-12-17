// 보이지 않는 내부 경찰 단속 판정 시스템
// 주의: 이 모듈의 수치·확률은 UI에 절대 노출하지 않는다.

export const LOOKOUT_WARNING_LEAD_MS = 6000
export const MIN_RAID_FINE = 1500
export const RAID_FINE_RATE = 0.15

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

export function createInitialRaidProfile() {
  return {
    heat: 0.03,
    highValueStreak: 0,
  }
}

export const LOW_RAID_RISK_THRESHOLD = 0.18

/**
 * 밤 경매 중 플레이어가 물품을 낙찰받았을 때 내부 단속 확률 누적 갱신
 * - 위험 장물 낙찰 시 상승
 * - 고가 물품 연속 낙찰 시 완만하게 추가 상승
 */
export function updateRaidAfterWin(profile, { item, paidPrice }) {
  let nextHeat = profile.heat
  let nextStreak = profile.highValueStreak

  if (item.status === 'genuine' && item.riskLevel === 'dangerous') {
    nextHeat += 0.14
    nextStreak += 1
  } else if (paidPrice >= 12000 || item.tier >= 3) {
    nextStreak += 1
    nextHeat += 0.03 + Math.min(0.05, nextStreak * 0.015)
  } else {
    nextHeat += 0.01
  }

  return {
    heat: clamp(nextHeat, 0.02, 0.84),
    highValueStreak: nextStreak,
  }
}

/**
 * 위험 장물(riskLevel === 'dangerous')을 브로커에게 처분했을 때 내부 단속 확률 크게 상승
 */
export function updateRaidAfterStolenPublicSale(profile) {
  return {
    heat: clamp(profile.heat + 0.26, 0.02, 0.85),
    highValueStreak: profile.highValueStreak + 1,
  }
}

/**
 * 하룻밤 종료 시 내부 단속 확률 조정
 * - 단속을 겪은 날: 상당 부분 완화
 * - 망꾼으로 무사 도주한 날: 일부 완화
 * - 조용히 넘어간 날(낙찰 0건): 일부 완화
 * - 일반 진행: 날짜가 지날수록 완만하게 상승
 */
export function updateRaidAfterNight(
  profile,
  { wasRaided = false, escaped = false, wonCount = 0, day = 1 },
) {
  let nextHeat = profile.heat
  let nextStreak = profile.highValueStreak

  if (wasRaided) {
    nextHeat = Math.max(0.04, nextHeat * 0.32)
    nextStreak = 0
  } else if (escaped) {
    nextHeat = Math.max(0.08, nextHeat - 0.14)
    nextStreak = Math.max(0, nextStreak - 1)
  } else if (wonCount === 0) {
    nextHeat = Math.max(0.03, nextHeat - 0.09)
    nextStreak = 0
  } else {
    nextHeat += day >= 8 ? 0.035 : 0.02
  }

  return {
    heat: clamp(nextHeat, 0.02, 0.84),
    highValueStreak: nextStreak,
  }
}

/**
 * 브로커 쪽지 생성 등에서 내부적으로만 참조하는 유효 단속 위험 지수 (0.0 ~ 0.85)
 */
export function getEffectiveNightRaidRisk(profile, day) {
  if (day <= 1) return 0
  return clamp(profile.heat + (day - 1) * 0.012, 0, 0.85)
}

/**
 * 밤 경매 2번째(lotIndex === 1) 또는 3번째(lotIndex === 2) 물품 진입 시
 * 단속 발동 여부를 내부적으로 판정한다.
 * 발동이 결정되면 { triggerDelayMs, warningLeadMs }를 반환하고, 아니면 null을 반환.
 */
export function rollRaidForLot({
  raidProfile,
  day,
  lotIndex,
  alreadyTriggeredTonight = false,
}) {
  if (alreadyTriggeredTonight || day <= 1 || lotIndex < 1) {
    return null
  }

  const effectiveRisk = getEffectiveNightRaidRisk(raidProfile, day)
  // 단속 위험 '낮음' 구간(정보원 안전 멘트 기준, < 0.18)에서는 경찰 단속 절대 미발동
  if (effectiveRisk < LOW_RAID_RISK_THRESHOLD) {
    return null
  }

  const lotMultiplier = lotIndex === 1 ? 0.4 : 0.5
  const lotChance = clamp(effectiveRisk * lotMultiplier, 0, 0.58)

  if (Math.random() >= lotChance) {
    return null
  }

  return {
    triggerDelayMs: randomInt(2200, 4800),
    warningLeadMs: LOOKOUT_WARNING_LEAD_MS,
  }
}

/**
 * 경찰 단속 시 벌금 계산: 보유 자금의 15% (최소 ₦1,500)
 */
export function calculateRaidFine(currentCash) {
  const percentFine = Math.round((Math.max(0, currentCash) * RAID_FINE_RATE) / 100) * 100
  return Math.max(MIN_RAID_FINE, percentFine)
}
