// 브로커 쪽지 생성 데이터 및 템플릿
// 그날 밤 실제 출품될 3개 물품 데이터와 내부 단속 위험 상태를 참조해 정확한 힌트 1가지를 제공

const LOT_ORDINALS = ['첫 번째', '두 번째', '세 번째']

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * 오늘 밤 실제 출품될 3개 물품과 내부 단속 위험 상태를 기반으로 정확한 브로커 쪽지 1장을 생성한다.
 * (단속 확률 숫자나 위험도 등급은 절대 노출하지 않고 분위기·정황 문구로만 전달)
 */
export function generateBrokerNote(upcomingItems, internalRaidRisk) {
  const candidates = []

  // 1) 내부 단속 위험이 높을 때 경찰 동향 제보 (높은 우선순위)
  if (internalRaidRisk >= 0.28) {
    candidates.push({
      weight: internalRaidRisk >= 0.45 ? 4 : 2.5,
      category: '순찰 동향',
      text: pickRandom([
        '오늘 밤 극장 앞 골목 순찰이 유독 잦다는 소문이 도네. 망꾼 없이 버티긴 위험할 거야.',
        '관할 형사들이 이 구역 출입구 쪽을 유심히 훑고 지나갔어. 오늘 밤은 발 뺄 준비를 해두게.',
        '정보원 말로는 오늘 밤 단속반이 이 근처에 대기 중이라더군. 욕심부리지 않는 편이 좋아.',
      ]),
    })
  } else if (internalRaidRisk <= 0.1) {
    candidates.push({
      weight: 0.9,
      category: '순찰 동향',
      text: pickRandom([
        '오늘 밤은 관할 서쪽이 한산하군. 골목 쪽 분위기는 꽤 조용한 편이야.',
        '경찰 쪽 움직임은 아직 잠잠해 보여. 오늘 밤은 물건 감정에 집중해도 괜찮겠어.',
      ]),
    })
  }

  // 2) 위작 제보 (정확한 순번 안내)
  upcomingItems.forEach((item, index) => {
    if (item.status === 'fake') {
      const ordinal = LOT_ORDINALS[index]
      candidates.push({
        weight: 2.2,
        category: '감정 제보',
        text: pickRandom([
          `${ordinal} 물품은 정교한 위작이라는 제보가 들어왔어. 출처 설명을 다시 살펴보게.`,
          `감정사 하나가 슬쩍 귀띔해 줬는데, 오늘 밤 ${ordinal} 출품작은 가짜라더군. 손대지 마.`,
          `${ordinal}로 올라올 물건은 최근 공방에서 찍어낸 위작이야. 객석이 띄워도 속지 말게.`,
        ]),
      })
    }
  })

  // 3) 장물 제보 (정확한 순번 안내)
  upcomingItems.forEach((item, index) => {
    if (item.status === 'stolen') {
      const ordinal = LOT_ORDINALS[index]
      candidates.push({
        weight: 2.4,
        category: '출처 제보',
        text: pickRandom([
          `${ordinal} 물품은 최근 도난당한 장물이다. 되팔면 엄청난 값이 나오겠지만 경찰이 쫓고 있어.`,
          `오늘 밤 ${ordinal} 출품작은 장물이야. 크게 벌 수 있지만 낙찰받는 순간 시선이 쏠릴 걸세.`,
          `${ordinal}로 나오는 물건은 손이 뜨거운 장물이군. 수익은 배로 남지만 뒤탈을 각오해야 해.`,
        ]),
      })
    }
  })

  // 4) 진품 제보 (정확한 순번 안내)
  upcomingItems.forEach((item, index) => {
    if (item.status === 'genuine') {
      const ordinal = LOT_ORDINALS[index]
      candidates.push({
        weight: 1.5,
        category: '감정 제보',
        text: pickRandom([
          `${ordinal} 물품은 출처가 확실한 진품이야. 적당한 선에서 잡으면 쏠쏠하게 남길 수 있네.`,
          `오늘 밤 ${ordinal} 출품작은 진짜배기야. 객석 경쟁이 붙기 전에 타이밍을 잘 보게.`,
        ]),
      })
    }
  })

  if (candidates.length === 0) {
    return {
      category: '브로커 쪽지',
      text: '오늘 밤 출품작들은 하나같이 사연이 깊어 보이군. 객석 반응을 끝까지 지켜보게.',
    }
  }

  const totalWeight = candidates.reduce((sum, entry) => sum + entry.weight, 0)
  let roll = Math.random() * totalWeight
  for (const entry of candidates) {
    roll -= entry.weight
    if (roll <= 0) {
      return { category: entry.category, text: entry.text }
    }
  }
  const fallback = candidates[0]
  return { category: fallback.category, text: fallback.text }
}
