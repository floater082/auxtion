// 낮 서재 전화기 & 명함 연락처 4종 (day_phone.png 4개 탭에 정확히 정합)

export const PHONE_CONTACTS = [
  {
    id: 'lookout',
    number: '1042',
    tabLabel: '망꾼',
    title: '망꾼 명함',
    person: '골목 망꾼 박씨',
    cost: 1200,
    summary: '오늘 밤 경매장 입구 감시 및 단속 직전 도주 신호',
  },
  {
    id: 'informant',
    number: '4820',
    tabLabel: '정보원',
    title: '정보원 명함',
    person: '뒷골목 정보원 김 형사',
    cost: 500,
    summary: '오늘 밤 단속 동향 또는 출품작 비밀 제보 1건 입수',
  },
  {
    id: 'collector',
    number: '3350',
    tabLabel: '수집가',
    title: '수집가 명함',
    person: '오늘의 비밀 수집가',
    cost: 0,
    summary: '오늘 고가에 매입할 특정 품목 확인 (진열장 수집가 판매 활성화)',
  },
  {
    id: 'appraiser',
    number: '7910',
    tabLabel: '감정사',
    title: '감정사 명함',
    person: '수석 감정사 오 선생',
    cost: 5000,
    summary: '오늘 밤 경매 출품 서류에 현장 감정 소견(연대·규격·출처) 첨부',
  },
]

export const CONTACT_BY_NUMBER = Object.fromEntries(
  PHONE_CONTACTS.map((c) => [c.number, c]),
)

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * 매일 아침 정보원(4820)의 오늘 제보 1건을 미리 생성해 그날 동안 고정한다.
 * 아래 4가지 유형 중 실제 출품작 데이터와 100% 일치하는 유효 유형에서 랜덤 선택:
 * 1) 경찰 순찰/단속 위험 동향 (높음/보통/낮음, 수치/% 절대 금지)
 * 2) N번째 출품작 [위작] 제보 (실제 위작이 존재할 때만)
 * 3) N번째 출품작 [장물] 제보 (실제 장물이 존재할 때만)
 * 4) N번째 출품작 [진품] 제보 (실제 진품이 존재할 때만)
 */
export function generateDailyInformantTip(upcomingItems = [], internalRaidRisk = 0) {
  const candidates = []

  // 유형 1: 경찰 순찰/단속 위험 동향 (수치/% 절대 미표시)
  let patrolDialogue
  if (internalRaidRisk >= 0.42) {
    patrolDialogue =
      '“목소리 낮추쇼. 오늘 밤 오페라 극장 뒷골목에 사복 형사들이 쫙 깔렸소. 망꾼 없이 들어갔다간 그대로 덮칠 분위기니 각오 단단히 하쇼.”'
  } else if (internalRaidRisk >= 0.18) {
    patrolDialogue =
      '“요즘 구시가지 야간 순찰이 슬슬 잦아지고 있소. 위험 장물만 무리하게 건드리지 않으면 당장 큰일은 없겠지만 방심하진 마쇼.”'
  } else {
    patrolDialogue =
      '“오늘 밤 경찰 쪽은 조용하오. 부둣가 밀수 사건 쪽으로 인력이 다 빠졌으니 극장 근처는 당분간 잠잠할 거요.”'
  }
  candidates.push({ type: 'patrol', text: patrolDialogue })

  // 유형 2: 위작 제보 (실제 출품작 중 위작이 존재할 때만)
  const fakeIndices = upcomingItems
    .map((item, idx) => (item.status === 'fake' ? idx + 1 : null))
    .filter((n) => n !== null)
  if (fakeIndices.length > 0) {
    const n = pickRandom(fakeIndices)
    candidates.push({
      type: 'fake',
      lotNumber: n,
      text: pickRandom([
        `“오늘 밤 ${n}번째로 올라오는 물건, 겉만 번지르르한 위작이오. 어제 뒷골목 화방에서 갓 빼온 가짜니 절대 입찰하지 마쇼.”`,
        `“경매장 창고 쪽에서 들은 얘긴데, ${n}번째 출품작은 서명부터 감쪽같이 베낀 위작이라더군. 괜히 돈 날리지 마쇼.”`,
      ]),
    })
  }

  // 유형 3: 위험 장물 제보 (실제 출품작 중 riskLevel === 'dangerous' 품목이 존재할 때만)
  const dangerousIndices = upcomingItems
    .map((item, idx) => (item.riskLevel === 'dangerous' ? idx + 1 : null))
    .filter((n) => n !== null)
  if (dangerousIndices.length > 0) {
    const n = pickRandom(dangerousIndices)
    candidates.push({
      type: 'dangerous',
      lotNumber: n,
      text: pickRandom([
        `“오늘 밤 ${n}번째 물건은 위험 장물이오. 원소유자 쪽에서 사설 추적대까지 풀었다더군. 브로커에게 넘기거나 원소유자 전화를 거절하면 큰 화를 입을 거요.”`,
        `“${n}번째 출품작 주인이 보통 인물이 아니오. 낙찰받더라도 단속 눈길이 쏠릴 위험 장물이니 처분 경로를 신중히 고르쇼.”`,
      ]),
    })
  }

  // 유형 4: 진품 장물 제보 (실제 출품작 중 진품이 존재할 때만)
  const genuineIndices = upcomingItems
    .map((item, idx) => (item.status === 'genuine' ? idx + 1 : null))
    .filter((n) => n !== null)
  if (genuineIndices.length > 0) {
    const n = pickRandom(genuineIndices)
    candidates.push({
      type: 'genuine',
      lotNumber: n,
      text: pickRandom([
        `“확실한 제보요. 오늘 밤 ${n}번째 출품작은 감정사도 혀를 내두른 확실한 진품이오. 자금 여유가 된다면 놓치지 않는 게 좋을 거요.”`,
        `“${n}번째 물건 출처를 캐봤는데, 위작이 아니라 실제 소장처에서 빠져나온 진짜 물건이 맞소. 헛소문에 흔들리지 말고 잡아보쇼.”`,
      ]),
    })
  }

  return pickRandom(candidates)
}

/**
 * 3명 연락처 통화 성공 시 상대방 대사 반환
 */
export function buildContactDialogue(
  contact,
  {
    informantTip = null,
    collectorRequest = null,
    hasMatchingCollectorItem = false,
  },
) {
  if (contact.id === 'lookout') {
    return '“알겠습니다. 오늘 밤 오페라 극장 입구를 지키고 있겠습니다. 경찰이 접근하면 즉시 신호를 보내죠.”'
  }

  if (contact.id === 'informant') {
    return (
      informantTip?.text ||
      '“오늘 밤 경찰 쪽은 조용하오. 부둣가 밀수 사건 쪽으로 인력이 다 빠졌으니 극장 근처는 당분간 잠잠할 거요.”'
    )
  }

  if (contact.id === 'collector') {
    if (!collectorRequest) {
      return '“오늘은 따로 찾는 물건이 없소.”'
    }
    if (collectorRequest.fulfilled) {
      return `“아까 거래는 만족스러웠소. 오늘 [${collectorRequest.categoryName}] 매입은 이것으로 마감하겠소.”`
    }
    if (!hasMatchingCollectorItem) {
      return `“${collectorRequest.collectorName}요. 오늘 상태 좋은 [${collectorRequest.categoryName}] 품목을 찾고 있소만, 현재 보유 중인 [${collectorRequest.categoryName}] 물품이 없군. 아쉽지만 오늘은 여기서 통화를 마치겠소.”`
    }
    return `“${collectorRequest.collectorName}요. 오늘 상태 좋은 [${collectorRequest.categoryName}] 품목을 찾고 있소. 위작만 아니라면 어떤 출처든 안전하게 후한 값에 사들이지. 진열장, 서재 벽면, 비밀 창고에서 판매해 주시오.”`
  }

  if (contact.id === 'appraiser') {
    return '“좋소. 오늘 밤 경매에 올라오는 물품들의 연대, 규격, 출처를 꼼꼼히 살펴 출품 서류에 현장 감정 소견을 적어 두겠소.”'
  }

  return '“...”'
}

/**
 * 원소유자 역거래 수신 전화 통화 연결 시 하단 대사창 제안 멘트
 */
export function buildBuybackDialogue(offer, formattedOfferPrice) {
  if (!offer?.item) return '“...”'
  return `“귀하가 [${offer.item.name}]을 보관 중인 사실을 파악했소. 소란 없이 돌려주면 ${formattedOfferPrice}을 즉시 지급하겠소. 거래에 응하겠소?”`
}

/**
 * 원소유자 역거래 수락/거절 직후 하단 대사창 마무리 멘트
 */
export function buildBuybackResultDialogue(offer, accepted, formattedOfferPrice) {
  if (accepted) {
    return `“거래가 성사되었소. 약조한 ${formattedOfferPrice}을 즉시 송금했소. 이 통화는 없었던 일로 하겠소.”`
  }
  if (offer?.riskLevel === 'dangerous') {
    return '“현명하지 못한 선택이군. 곧 우리 쪽 사람을 보내 직접 회수하도록 하지.”'
  }
  return '“알겠소. 더 이상 연락하지 않겠소.”'
}
