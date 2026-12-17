// 낮 서재 시장 시세, 흑백 조간신문 기사(6개 카테고리 12종 시황 + 잡담/경찰 단신 + 도난 기사), 비밀 수집가 매입 로직
import { ITEM_THEFT_REPORTS } from '../data/theftReports.js'

export const MAX_CABINET_SLOTS = 6
export const MAX_WALL_SLOTS = 2
export const MAX_GARAGE_SLOTS = 2
export const GARAGE_UNLOCK_COST = 12000

export const MARKET_CATEGORIES = [
  {
    id: 'fine_art',
    name: '세계 회화·조각',
    shortName: '세계 회화·조각',
    illustration: 'painting',
  },
  {
    id: 'korean_art',
    name: '한국 미술·고미술',
    shortName: '한국 고미술',
    illustration: 'pottery',
  },
  {
    id: 'historical_doc',
    name: '역사 문서·고서적',
    shortName: '희귀 고서적',
    illustration: 'book',
  },
  {
    id: 'luxury_watch_gem',
    name: '명품 시계·보석',
    shortName: '명품 시계·보석',
    illustration: 'watch',
  },
  {
    id: 'ancient_fossil',
    name: '고대 유물·화석',
    shortName: '고대 유물·화석',
    illustration: 'statue',
  },
  {
    id: 'pop_classic_car',
    name: '대중문화·클래식카',
    shortName: '클래식카·컬처',
    illustration: 'crown',
  },
]

const CATEGORY_MAP = Object.fromEntries(
  MARKET_CATEGORIES.map((c) => [c.id, c]),
)

// 비밀 수집가(전화기 3350) 전용 8개 카테고리 (조간신문 6개 MARKET_CATEGORIES 와 완전히 독립)
export const COLLECTOR_CATEGORIES = [
  '미술품',
  '조각품',
  '명품',
  '보석',
  '화석',
  '유물',
  '대중문화·스포츠·클래식카',
  '역사적 문서',
]

export function getItemCollectorCategory(item) {
  if (
    item?.collectorCategory &&
    COLLECTOR_CATEGORIES.includes(item.collectorCategory)
  ) {
    return item.collectorCategory
  }
  return '미술품'
}

export function getItemCategoryId(item) {
  if (item?.category && CATEGORY_MAP[item.category]) {
    return item.category
  }
  return 'fine_art'
}

export function getCategoryName(categoryId) {
  return CATEGORY_MAP[categoryId]?.name || '골동품'
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function roundTo100(value) {
  return Math.round(value / 100) * 100
}

// === 급등 기사 풀 (6개 카테고리 각 1종, 문단 1 + 문단 2 분리 배치) ===
const SURGE_COPY = {
  fine_art: {
    title: '서양 거장 회화·조각 매수 과열 — 사교계 쟁탈전',
    body1:
      '유럽과 뉴욕의 거물 수집가들이 인상파 명화와 현대 조각 매물을 닥치는 대로 사들이며 시장이 달아올랐다.',
    body2:
      '검증된 세계 회화와 조각 작품은 매물이 나오자마자 부르는 값에 거래되는 강세장이 이어지고 있다.',
  },
  korean_art: {
    title: '한국 고미술·근현대 명화 열풍 — 소장 경쟁 치열',
    body1:
      '조선 백자 달항아리와 거장들의 점화·산수화를 찾는 국내외 재력가들이 시장에 대거 몰려들었다.',
    body2:
      '상태 좋은 한국 미술품과 고도자기는 녹스 현찰을 쥔 중개인들이 줄을 서서 기다리는 귀한 몸이 됐다.',
  },
  historical_doc: {
    title: '희귀 초판본·역사 문서 품귀 — 비밀 서고 매수 폭주',
    body1:
      '고대 필사본과 근대 초판 고서적을 안전 자산으로 사들이려는 학자와 자산가들의 문의가 빗발치고 있다.',
    body2:
      '역사적 가치가 뚜렷한 문서와 고서적은 거래가가 연일 최고치를 새로 쓰며 뜨거운 호황을 맞았다.',
  },
  luxury_watch_gem: {
    title: '명품 시계·희귀 보석 시세 급등 — 귀족 가문 매집',
    body1:
      '컴플리케이션 시계와 팬시 컬러 다이아몬드 등 휴대 가능한 최상급 보석류에 막대한 녹스 자금이 몰렸다.',
    body2:
      '제네바와 홍콩 중개인들 사이에서 희귀 시계와 왕실 보석에 높은 웃돈이 붙는 강세가 당분간 계속될 전망이다.',
  },
  ancient_fossil: {
    title: '고대 유물·공룡 화석 인기 폭등 — 사립 박물관 경쟁',
    body1:
      '대형 공룡 골격 화석과 상나라 청동기 같은 고대 유물을 전시하려는 사립 재단들이 앞다퉈 매수에 나섰다.',
    body2:
      '보존 상태가 뛰어난 자연사 화석과 고대 유물 분야에 전례 없는 매수세가 집중되고 있다.',
  },
  pop_classic_car: {
    title: '전설의 클래식카·실착 컬렉션 열기 — 수집가 총집결',
    body1:
      '희귀 빈티지 스포츠카와 영화·스포츠 전설의 실착 소장품을 노리는 신흥 부호들이 시장에 뛰어들었다.',
    body2:
      '대중문화 상징물과 클래식카 매물이 나오기 무섭게 높은 호가로 팔려나가며 시장의 주목을 한몸에 받고 있다.',
  },
}

// === 급락 기사 풀 (6개 카테고리 각 1종, 우측 세로 칼럼용) ===
const CRASH_COPY = {
  fine_art: {
    title: '서양 명화 위작 파문 — 거래 빙하기 도래',
    body: '유명 거장의 서명을 정교하게 베낀 가짜 그림이 대량 적발되며 구매자들이 지갑을 굳게 닫았다. 당분간 세계 회화·조각 거래는 극심한 침체를 겪을 전망이다.',
  },
  korean_art: {
    title: '고미술 창고 물량 대거 방출 — 시세 급락',
    body: '오래된 지방 수장고가 정리되며 도자기와 한국화 매물이 한꺼번에 쏟아졌다. 공급 과잉 여파로 한국 미술품 전반의 시세가 크게 꺾인 상태다.',
  },
  historical_doc: {
    title: '고서적 훼손 논란 확산 — 매수 심리 위축',
    body: '습기에 상한 필사본과 낱장 복원본이 연이어 발견되면서 역사 문서와 희귀 고서적에 대한 시장의 관심이 차갑게 식어 버렸다.',
  },
  luxury_watch_gem: {
    title: '몰락 가문 유산 경매 여파 — 보석·시계 약세',
    body: '귀족 가문의 보석함과 명품 시계 컬렉션이 시장에 대거 풀리면서 한동안 시계와 다이아몬드류의 몸값이 맥을 못 추고 있다.',
  },
  ancient_fossil: {
    title: '화석 출처 분쟁 장기화 — 거래 급랭',
    body: '자연사 화석과 고대 유물의 반출 서류를 둘러싼 법적 공방이 번지며 투자자들이 발을 빼고 있다. 급매물이 쌓이며 가격이 뚝 떨어졌다.',
  },
  pop_classic_car: {
    title: '클래식카·컬처 소장품 과열 진정 — 가격 하락',
    body: '한동안 치솟던 빈티지 차량과 대중문화 기념품의 투기 열기가 급격히 식었다. 되팔려는 매물이 몰리며 거래가가 크게 내려앉았다.',
  },
}

// === 좌측 하단 뒷골목 잡담 단신 4종 (70% 확률) ===
const ALLEY_GOSSIP_POOL = [
  '[단신] 구시가지 시계탑 태엽 느슨해져 3분 지연 — 수리공 다음 주 도착 예정.',
  '[단신] 부둣가 짙은 해무 사흘째 지속 — 야간 화물선 입항 일정 줄줄이 연기.',
  '[단신] 오페라 극장 인근 가로등 교체 공사 — 밤거리 통행객 발길 뜸해져.',
  '[단신] 중앙 광장 낡은 분수대 동파 수리 완료 — 주말부터 정상 가동 예정.',
]

// === 좌측 하단 경찰 수사·검문·단속 동향 단신 10종 (30% 확률) ===
const POLICE_GOSSIP_POOL = [
  '[경찰] 구시가지 외곽 주요 교차로에 심야 불시 검문소 2곳 추가 설치.',
  '[경찰] 강력계·문화재 전담반, 항만 창고 일대 미신고 골동품 반입 일제 점검 착수.',
  '[경찰] 최근 해외 고가 미술품 도난 사건 잇따르며 인터폴 공조 요청 급증.',
  '[경찰] 오페라 극장 주변 사복 순찰 인력 증원 — 야간 출입 차량 번호판 집중 채증.',
  '[경찰] 시경 특임대, 불법 지하 경매 첩보 입수 후 야간 대기 태세 격상.',
  '[경찰] 고가 장물 밀매 중개상 3명 참고인 소환 — 암시장 자금 흐름 추적 확대.',
  '[경찰] 세관 및 해경 합동으로 야간 소형 선박 화물 검색 기준 대폭 강화.',
  '[경찰] 중앙서, 최근 분실 신고된 희귀 유물 목록을 관내 전당포·화랑에 긴급 배포.',
  '[경찰] 지하 창고·폐극장 일대 무허가 심야 집회 제보 접수 — 내사 진행 중.',
  '[경찰] 시경 수사본부, 사설 경호업체 및 해외 피해자 측과 도난품 추적 정보 공유 개시.',
]

const COLLECTOR_NAMES = ['수집가 이씨', '백작 부인', '고미술상 한씨', '비밀 의뢰인 K']

/**
 * 매일 아침 숨겨진 6개 카테고리별 시세 배율, 비밀 수집가 의뢰, 흑백 조간신문 기사를 생성한다.
 * - 하단 단신(gossip): 30% 경찰 동향 단신 / 70% 뒷골목 잡담 단신
 * - 우측 하단 도난 기사(theftArticle): 40% 확률로 당일 밤 출품작 중 1종의 원소유자 도난 사건 기사 게재 (진위와 무관)
 */
export function generateDailyMarket(day, inventory = [], upcomingNightItems = []) {
  const ordered = shuffle(MARKET_CATEGORIES)
  const surgeCat = ordered[0]
  const crashCat = ordered[1]
  const riseCat = ordered[2]
  const flatCat1 = ordered[3]
  const flatCat2 = ordered[4]
  const flatCat3 = ordered[5]

  const multipliers = {
    [surgeCat.id]: 1.3 + Math.random() * 0.15, // 1.30 ~ 1.45
    [crashCat.id]: 0.65 + Math.random() * 0.1, // 0.65 ~ 0.75
    [riseCat.id]: 1.15,
    [flatCat1.id]: 1.0,
    [flatCat2.id]: 1.0,
    [flatCat3.id]: 1.0,
  }

  // 비밀 수집가 희망 카테고리 (8개 COLLECTOR_CATEGORIES 중 선정, 전화 3350 통화 전까지 비공개)
  // - 보유 중인 비위작 물품이 있으면 40% 확률로 보유 카테고리 중 1개, 60% 확률로 미보유 카테고리 중 1개를 추첨
  // - 보유 중인 비위작 물품이 없거나 8개 카테고리를 모두 보유 중이면 8개 카테고리 중 완전 랜덤 추첨
  const sellableOwned = inventory.filter((e) => e?.item && e.item.status !== 'fake')
  const ownedCategories = [
    ...new Set(sellableOwned.map((e) => getItemCollectorCategory(e.item))),
  ]
  const unownedCategories = COLLECTOR_CATEGORIES.filter(
    (cat) => !ownedCategories.includes(cat),
  )

  let collectorCategoryName
  if (ownedCategories.length > 0 && unownedCategories.length > 0) {
    if (Math.random() < 0.4) {
      collectorCategoryName = pickRandom(ownedCategories)
    } else {
      collectorCategoryName = pickRandom(unownedCategories)
    }
  } else {
    collectorCategoryName = pickRandom(COLLECTOR_CATEGORIES)
  }

  const collectorName = COLLECTOR_NAMES[(day - 1) % COLLECTOR_NAMES.length]
  const collectorRequest = {
    collectorCategory: collectorCategoryName,
    categoryName: collectorCategoryName,
    shortName: collectorCategoryName,
    collectorName,
    contacted: false,
    fulfilled: false,
  }

  // 하단 단신: 30% 경찰 단신 / 70% 기존 뒷골목 잡담 단신
  const gossip =
    Math.random() < 0.3
      ? pickRandom(POLICE_GOSSIP_POOL)
      : ALLEY_GOSSIP_POOL[
          (day - 1 + Math.floor(Math.random() * 2)) % ALLEY_GOSSIP_POOL.length
        ]

  // 우측 하단 도난 기사: 40% 확률로 당일 밤 출품작 중 1종 무작위 선택 (진위와 무관)
  let theftArticle = null
  if (
    Array.isArray(upcomingNightItems) &&
    upcomingNightItems.length > 0 &&
    Math.random() < 0.4
  ) {
    const pickedLot = pickRandom(upcomingNightItems)
    theftArticle = ITEM_THEFT_REPORTS[pickedLot?.id] || null
  }

  const newspaper = {
    day,
    headline: {
      categoryId: surgeCat.id,
      illustration: surgeCat.illustration,
      title: SURGE_COPY[surgeCat.id].title,
      body1: SURGE_COPY[surgeCat.id].body1,
      body2: SURGE_COPY[surgeCat.id].body2,
    },
    sideArticle: {
      categoryId: crashCat.id,
      title: CRASH_COPY[crashCat.id].title,
      body: CRASH_COPY[crashCat.id].body,
    },
    gossip,
    theftArticle,
  }

  return {
    multipliers,
    surgeCategoryId: surgeCat.id,
    crashCategoryId: crashCat.id,
    riseCategoryId: riseCat.id,
    collectorRequest,
    theftArticle,
    newspaper,
  }
}

/**
 * 브로커 판매가 계산 (판매 전에는 비공개, 판매 시 오늘의 숨겨진 카테고리 시세 반영)
 * - 위작('fake'): ₦0
 * - 진품 장물('genuine'): 기준가 × 1.65 × 오늘의 카테고리 배율
 */
export function calculateGeneralMarketSale(item, dailyMarket) {
  if (item.status === 'fake') {
    return 0
  }
  const base = item.basePrice ?? item.appraisalValue
  const catId = getItemCategoryId(item)
  const mult = dailyMarket?.multipliers?.[catId] ?? 1.0
  return roundTo100(base * 1.65 * mult)
}

/**
 * 비밀 수집가 매입 제시가 계산 (퍼센트 표기 없이 구체적인 녹스 금액만 표시)
 * - 위작('fake'): 매입 불가 (null)
 * - 진품 장물('genuine'): 기준가 × 2.25
 */
export function calculateCollectorOffer(item) {
  if (!item || item.status === 'fake') {
    return null
  }
  const base = item.basePrice ?? item.appraisalValue
  return roundTo100(base * 2.25)
}

/**
 * 14일 밤 경매 종료 후 남은 물품 최종 자동 청산가
 */
export function calculateFinalLiquidationPrice(item, dailyMarket) {
  if (item.status === 'fake') return 0
  return calculateGeneralMarketSale(item, dailyMarket)
}
