// 밤 경매 출품 시마다 동적으로 판정되는 진품/위작 확률 및 A4 감정서 [현장 감정 소견] 생성기

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * 매 경매 출품작마다 진품(장물) / 위작 여부를 동적으로 랜덤 판정한다.
 * - 위작(fake): 24%
 * - 진품 장물(genuine): 76% (위험도는 물품 고유 riskLevel 'normal' | 'dangerous'로 구분)
 */
export function rollLotStatus() {
  return Math.random() < 0.24 ? 'fake' : 'genuine'
}

// 52종 전체 물품의 실제 재질·제작 방식·시대에 정확히 맞춘 16개 정밀 감정 프로파일
const APPRAISAL_PROFILE_BY_ID = {
  // 고전·근대 유화 (1920년 이전)
  item_01: 'classic_oil',
  item_02: 'classic_oil',
  item_05: 'classic_oil',
  item_06: 'classic_oil',
  item_12: 'classic_oil',
  item_13: 'classic_oil',
  item_15: 'classic_oil',
  // 근현대 유화 (1930~1970년대)
  item_04: 'modern_oil',
  item_07: 'modern_oil',
  item_09: 'modern_oil',
  item_14: 'modern_oil',
  item_16: 'modern_oil',
  item_17: 'modern_oil',
  item_18: 'modern_oil',
  item_19: 'modern_oil',
  // 현대 실크스크린·아크릴
  item_03: 'modern_acrylic_print',
  item_11: 'modern_acrylic_print',
  // 판지 파스텔화
  item_10: 'pastel_paper',
  // 조선 수묵·수묵담채화
  item_23: 'korean_ink',
  item_24: 'korean_ink',
  // 고려청자·조선백자
  item_20: 'ceramic',
  item_21: 'ceramic',
  item_22: 'ceramic',
  // 청동 조각·상나라 청동기
  item_08: 'bronze_work',
  item_45: 'bronze_work',
  // 고대 석회암 조각
  item_44: 'stone_sculpture',
  // 친필 노트·양피지 필사본
  item_25: 'manuscript',
  item_27: 'manuscript',
  item_28: 'manuscript',
  // 고서적 인쇄 초판·동판 도감
  item_26: 'printed_book',
  item_29: 'printed_book',
  item_30: 'printed_book',
  item_31: 'printed_book',
  item_32: 'printed_book',
  // 명품 시계·파베르제 오토마톤
  item_33: 'watch_clock',
  item_34: 'watch_clock',
  item_35: 'watch_clock',
  item_36: 'watch_clock',
  item_40: 'watch_clock',
  // 천연 보석·왕실 장신구
  item_37: 'gem_jewelry',
  item_38: 'gem_jewelry',
  item_39: 'gem_jewelry',
  // 공룡 화석
  item_41: 'fossil',
  item_42: 'fossil',
  item_43: 'fossil',
  // 클래식카
  item_47: 'classic_car',
  item_48: 'classic_car',
  // 실착 유니폼·영화 소품 구두
  item_49: 'memorabilia_wearable',
  item_50: 'memorabilia_wearable',
  item_51: 'memorabilia_wearable',
  // 우주 비행 금메달 / 빈티지 만화책
  item_46: 'space_medal',
  item_52: 'vintage_comic',
}

// 연도 정규식으로 잡히지 않거나 발굴 연도 등 오인이 생길 수 있는 품목의 정확한 시대 표기
const ERA_LABEL_OVERRIDE_BY_ID = {
  item_19: '1950년대 중반',
  item_20: '조선 18세기',
  item_21: '조선 18세기',
  item_22: '고려 12~13세기',
  item_23: '조선 19세기',
  item_24: '조선 18세기',
  item_28: '9~10세기경',
  item_39: '18세기 후반',
  item_41: '백악기 후기(약 6,700만 년 전)',
  item_42: '쥐라기 후기(약 1억 5,000만 년 전)',
  item_43: '백악기 후기(약 6,700만 년 전)',
  item_44: '기원전 3000년경',
  item_45: '기원전 13~11세기 상나라 후기',
}

function extractReferenceYear(item) {
  if (ERA_LABEL_OVERRIDE_BY_ID[item?.id]) {
    return null
  }
  const source = `${item?.subtitle || ''} ${item?.name || ''}`
  const match = source.match(/(1[2-9]\d{2}|20[0-2]\d)/)
  return match ? Number.parseInt(match[1], 10) : null
}

function getEraLabel(item, refYear) {
  if (ERA_LABEL_OVERRIDE_BY_ID[item?.id]) {
    return ERA_LABEL_OVERRIDE_BY_ID[item.id]
  }
  return refYear ? `${refYear}년경` : null
}

function formatDimValue(value) {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function buildOffsetDimensions(w, h) {
  const safeW = Math.max(0.5, Number(w) || 40)
  const safeH = Math.max(0.5, Number(h) || 50)
  const isSmall = safeW < 10 || safeH < 10

  const calcOffset = (val) => {
    const sign = Math.random() < 0.5 ? 1 : -1
    if (isSmall) {
      const delta = Math.max(0.2, Math.round(val * (0.18 + Math.random() * 0.12) * 10) / 10)
      const next = Math.max(0.3, Math.round((val + sign * delta) * 10) / 10)
      return next === val ? Math.round((val + 0.3) * 10) / 10 : next
    }
    const delta = Math.max(2, Math.round(val * (0.15 + Math.random() * 0.12)))
    const next = Math.max(2, Math.round(val + sign * delta))
    return next === Math.round(val) ? next + 2 : next
  }

  return {
    offW: calcOffset(safeW),
    offH: calcOffset(safeH),
  }
}

function getProfileMeta(profile) {
  switch (profile) {
    case 'fossil':
      return {
        yearFieldLabel: '지층·연대',
        specRefLabel: '공식 발굴 보고서 기준',
        specPrefix: '전장×전고',
        specSubject: '전장×전고가',
      }
    case 'gem_jewelry':
      return {
        yearFieldLabel: '감정·등급',
        specRefLabel: '공식 보석 감정서 기준',
        specPrefix: '실측 크기',
        specSubject: '실측 크기가',
      }
    case 'classic_car':
      return {
        yearFieldLabel: '연식·각인',
        specRefLabel: '공식 제원표 기준',
        specPrefix: '전장×전고',
        specSubject: '전장×전고가',
      }
    case 'watch_clock':
      return {
        yearFieldLabel: '연식·각인',
        specRefLabel: '공식 아카이브 기준',
        specPrefix: '실측 규격',
        specSubject: '실측 규격이',
      }
    case 'memorabilia_wearable':
    case 'space_medal':
    case 'vintage_comic':
      return {
        yearFieldLabel: '연대·표기',
        specRefLabel: '공식 아카이브 기준',
        specPrefix: '실측 규격',
        specSubject: '실측 규격이',
      }
    case 'ceramic':
    case 'bronze_work':
    case 'stone_sculpture':
      return {
        yearFieldLabel: '시대·양식',
        specRefLabel: '공식 도록 기준',
        specPrefix: '실측 규격',
        specSubject: '실측 규격이',
      }
    default:
      return {
        yearFieldLabel: '연대·서명',
        specRefLabel: '공식 도록 기준',
        specPrefix: '실측 규격',
        specSubject: '실측 규격이',
      }
  }
}

const GENUINE_YEAR_BY_PROFILE = {
  classic_oil: (era) =>
    `${era} 원작 제작 연대 및 고유 서명·붓질 필치가 공식 아카이브와 일치함.`,
  modern_oil: (era) =>
    `${era} 원작 제작 연대 및 작가 고유의 서명·뒷면 기록이 공식 도록과 일치함.`,
  modern_acrylic_print: (era) =>
    `${era} 원판 제작 연대 및 작가 고유 스탬프·서명이 공식 아카이브와 일치함.`,
  pastel_paper: (era) =>
    `${era} 원작 제작 시기 및 작가 고유의 파스텔 서명 필치가 공식 기록과 일치함.`,
  korean_ink: (era) =>
    `${era} 제작 양식 및 화제(畵題) 필체·낙관 인장이 공식 도록과 일치함.`,
  ceramic: (era) =>
    `${era} 가마 양식과 기형 비례, 굽 깎음 수법이 당대 정통 유물 기록과 일치함.`,
  bronze_work: (era) =>
    `${era ? `${era} ` : ''}주조 양식 및 공방 각인·명문 형태가 공식 학술 기록과 일치함.`,
  stone_sculpture: (era) =>
    `${era} 조각 양식과 표면 풍화 연대가 고대 근동 유물 아카이브와 일치함.`,
  manuscript: (era) =>
    `${era} 필사 서체와 당시 공증 인장·지질 연대가 공식 사료 기록과 일치함.`,
  printed_book: (era) =>
    `${era} 초판 간기(刊記)와 조판 양식, 판면 오류가 당대 원본 초판본과 일치함.`,
  watch_clock: (era) =>
    `${era} 제작 연식과 케이스·무브먼트 각인 서체가 본사 아카이브 기록과 일치함.`,
  gem_jewelry: (era) =>
    era
      ? `${era} 왕실 보석 세공 양식과 역사적 소장 기록이 공식 감정 아카이브와 일치함.`
      : '국제 보석 감정서 등록 중량·등급 및 고유 컷팅 프로파일이 공식 기록과 일치함.',
  fossil: (era) =>
    `${era} 지층 퇴적물 및 방사성 연대 측정 결과가 공식 발굴 보고서와 일치함.`,
  classic_car: (era) =>
    `${era} 출고 차대번호(섀시 넘버)와 엔진 매칭 넘버가 제조사 공식 기록과 일치함.`,
  memorabilia_wearable: (era) =>
    `${era} 제작 연대 및 당대 공식 라벨·실착 이력이 아카이브 사진 대조와 일치함.`,
  space_medal: (era) =>
    `${era} 임무 기념 주조 각인과 공식 발행 일련 기록이 우주항공 아카이브와 일치함.`,
  vintage_comic: (era) =>
    `${era} 초판 표지 판권·가격 표기 및 내부 광고 지면이 원본 발행 기록과 일치함.`,
}

const FAKE_YEAR_BY_PROFILE = {
  classic_oil: (era, futureYear) =>
    futureYear
      ? `제작 연대·서명 표기에서 원작 시기(${era})와 모순되는 ${futureYear}년경 후대 양식 및 덧칠 흔적이 발견됨.`
      : '서명 필압이 원작 거장의 습관과 어긋나며 후대 모사·보필 흔적이 관찰됨.',
  modern_oil: (era, futureYear) =>
    futureYear
      ? `서명 필치와 뒷면 라벨에서 원작 시기(${era})와 맞지 않는 ${futureYear}년경 후대 표기 양식이 발견됨.`
      : '서명 필압과 물감 적층 습관이 원작자의 진필 기록과 뚜렷하게 어긋남.',
  modern_acrylic_print: (era) =>
    `${era} 원판 스탬프 규격과 어긋나며 후대 디지털 제판·복제판 서명 패턴이 관찰됨.`,
  pastel_paper: (era) =>
    `${era} 원작의 파스텔 필압·서명 구도와 어긋나며 후대 모사 흔적이 확인됨.`,
  korean_ink: (era) =>
    `${era} 화제 필체와 낙관 인장의 전각 선폭이 원작 인보(印譜) 기록과 일치하지 않음.`,
  ceramic: (era) =>
    `${era} 관요·비색 기형 비례와 어긋나며 굽 안쪽 마감에서 후대 재현 가마 흔적이 확인됨.`,
  bronze_work: (era) =>
    `${era ? `${era} ` : ''}당대 주조 기법 및 각인 서체와 어긋나며 후대 복제 주형 흔적이 관찰됨.`,
  stone_sculpture: (era) =>
    `${era} 고대 조각 양식과 비례가 미묘하게 어긋나며 표면 연대 측정치도 지나치게 최근임.`,
  manuscript: (era) =>
    `${era} 필사 서체와 인장 양식에서 당대 서기관 습관과 어긋나는 후대 모사 흔적이 발견됨.`,
  printed_book: (era) =>
    `${era} 초판 특유의 식자·간기 배열과 어긋나며 후대 영인본·재판 조판 특징이 섞여 있음.`,
  watch_clock: (era) =>
    `${era} 출고 시리얼 각인의 깊이와 서체 간격이 공식 아카이브 기준과 미세하게 어긋남.`,
  gem_jewelry: () =>
    '등록된 공식 보석 감정서의 컷팅 각도·고유 내포물 지도와 실물 계측 결과가 일치하지 않음.',
  fossil: (era) =>
    `${era} 지층 연대와 맞지 않는 타 지질 시대 퇴적물이 섞여 있으며 골격 조합이 인위적임.`,
  classic_car: (era) =>
    `${era} 공식 출고 차대번호 각인 타각 깊이가 불균일하며 엔진 번호가 출고 장부와 불일치함.`,
  memorabilia_wearable: (era) =>
    `${era} 당대 제작 라벨의 직조 서체와 실착 사진 대조 위치가 공식 기록과 어긋남.`,
  space_medal: (era) =>
    `${era} 공식 발행 주조 각인의 테두리 선명도가 떨어지며 후대 복제 주화 특징이 관찰됨.`,
  vintage_comic: (era) =>
    `${era} 초판 판권 표기·인쇄 배열과 어긋나며 후대 복각판 특유의 재단 자국이 확인됨.`,
}

const FAKE_YEAR_SOFT_BY_PROFILE = {
  fossil: (era) =>
    `외관상 ${era} 표본 형태를 따르고 있으나 지층 퇴적물 정밀 연대 대조가 미완료됨.`,
  gem_jewelry: () =>
    '외관 광채는 기록과 유사하나 공식 보석 감정서 원본과의 정밀 대조가 미완료됨.',
  classic_car: (era) =>
    `외관상 ${era} 사양을 따르고 있으나 차대·엔진 각인의 정밀 대조가 미완료됨.`,
  watch_clock: (era) =>
    `외관상 ${era} 연식 모델과 유사하나 내부 일련번호의 본사 대조가 미완료됨.`,
  ceramic: (era) =>
    `외관상 ${era} 양식을 따르고 있으나 가마지 출토편과의 세부 대조가 미완료됨.`,
  bronze_work: (era) =>
    `외관상 ${era ? `${era} ` : ''}양식과 유사하나 각인·합금 기록의 정밀 대조가 미완료됨.`,
  stone_sculpture: (era) =>
    `외관상 ${era} 조각 양식과 유사하나 석재 풍화층 정밀 분석이 미완료됨.`,
  manuscript: (era) =>
    `외관상 ${era} 필사본 양식을 따르고 있으나 필체·인장 정밀 대조가 미완료됨.`,
  printed_book: (era) =>
    `외관상 ${era} 초판본 형태를 따르고 있으나 조판·간기 정밀 대조가 미완료됨.`,
  memorabilia_wearable: (era) =>
    `외관상 ${era} 실착품 사양과 유사하나 사진 아카이브 정밀 대조가 미완료됨.`,
  space_medal: (era) =>
    `외관상 ${era} 기념 메달과 유사하나 발행 각인 정밀 대조가 미완료됨.`,
  vintage_comic: (era) =>
    `외관상 ${era} 초판 표지와 유사하나 판권·지면 정밀 대조가 미완료됨.`,
  korean_ink: (era) =>
    `외관상 ${era} 화풍을 따르고 있으나 낙관·인장 정밀 대조가 미완료됨.`,
  default: (era) =>
    era
      ? `외관상 ${era} 양식을 따르고 있으나 세부 서명 필치의 정밀 대조가 미완료됨.`
      : '외관 양식은 원본과 유사하나 세부 서명·각인의 정밀 대조가 미완료됨.',
}

const GENUINE_MATERIAL_BY_PROFILE = {
  classic_oil: [
    '안료 층위와 자연 균열(크라켈뤼르)이 원작 제작 시기의 유화 물성과 완벽히 일치함.',
    '수제 캔버스·패널 지지체의 경년 노화도와 붓질 밀도가 원작 거장의 기법과 부합함.',
  ],
  modern_oil: [
    '유채 물감의 적층 밀도와 지지체 노화 상태가 원작 제작 시기의 화풍·재료와 정확히 일치함.',
    '안료 성분과 붓질·나이프 터치 흔적이 해당 시기 작가의 공방 재료 기록과 부합함.',
  ],
  modern_acrylic_print: [
    '안료·잉크의 발색 층위와 판면 압착 흔적이 원년 제작 공방의 재료 사양과 일치함.',
    '지지체 표면의 노화도와 색면 중첩 패턴이 공식 아카이브 실측 자료와 부합함.',
  ],
  pastel_paper: [
    '판지 지지체의 자연 황변과 파스텔 안료 입자의 고착 상태가 19세기 말 원작 물성과 일치함.',
    '분필형 파스텔 특유의 거친 결이 보존되어 있으며 후대 보필 없이 원형이 유지됨.',
  ],
  korean_ink: [
    '당대 한지·비단의 섬유 조직과 먹 농담의 번짐이 조선 시대 서화 물성과 완벽히 일치함.',
    '수묵·담채 안료의 경년 변화와 배접 흔적이 전통 장황 기법의 원형을 온전히 유지함.',
  ],
  ceramic: [
    '태토·유약의 미세 기포와 자연 빙열이 해당 시대 가마의 소성 특징과 정확히 일치함.',
    '굽 바닥의 모래 받침 흔적과 유약 발색에서 인위적 가공 없는 장기간 경년 변화가 확인됨.',
  ],
  bronze_work: [
    '표면 주조 결함과 자연 산화 파티나(녹청)가 당대 공방의 주조 방식과 정확히 일치함.',
    '청동 합금 성분 분석 결과 해당 시대의 전통 주석·구리 조성 비율로 확인됨.',
  ],
  stone_sculpture: [
    '석회암 표면의 미세 풍화층과 광물 침착 흔적이 수천 년간의 자연 경년 변화와 일치함.',
    '석재 성분과 전통 수공 정질 자국이 고대 메소포타미아 공방의 조각 기법과 부합함.',
  ],
  manuscript: [
    '양피지·수제 고지의 섬유 조직과 철담 잉크의 자연 산화도가 필사 연대와 일치함.',
    '깃펜 필압 흔적과 제본 실의 마모 상태가 당대 원본 필사본의 원형을 온전히 유지함.',
  ],
  printed_book: [
    '수제 면지의 섬유 조직과 활자·동판 압흔이 당대 인쇄 공방의 초판 사양과 일치함.',
    '초판 인쇄 잉크의 산화도와 제본 실의 마모 상태가 당대 원본의 원형을 온전히 유지함.',
  ],
  watch_clock: [
    '무브먼트 브리지 수공 피니싱과 케이스 각인이 본사·공방 아카이브 기록과 일치함.',
    '내부 부품 일련번호와 에나멜·귀금속 마감 모두 당대 원형 사양으로 확인됨.',
  ],
  gem_jewelry: [
    '내포물 구조와 굴절률, 컷팅 비율이 최상급 천연 원석 감정 기준에 완벽히 부합함.',
    '세팅 귀금속의 자연 마모 패턴과 원석 고유의 결정 특성이 선명하게 확인됨.',
  ],
  fossil: [
    '골격 표면의 광물화 밀도와 모암 퇴적층 성분이 발굴 지층 연대와 정확히 일치함.',
    '관절 접합부와 치아 법랑질의 천연 화석화 조직이 인위적 복원 없이 온전히 보존됨.',
  ],
  classic_car: [
    '수공 성형 알루미늄 차체 용접선과 엔진룸 부품 각인이 출고 당시 원형 사양과 일치함.',
    '섀시 프레임의 경년 금속 피로도와 오리지널 도장 하부층이 공식 출고 기록과 부합함.',
  ],
  memorabilia_wearable: [
    '원단·소재의 경년 마모도와 수공 봉제 실이 당대 제작 사양 및 실착 기록과 일치함.',
    '안감·라벨의 미세 사용감과 원년 제작 부자재가 복각품이 아닌 원본의 특징을 보임.',
  ],
  space_medal: [
    '18K 순금 합금 조성과 테두리 타각 압흔이 당대 NASA 공식 기념 메달 사양과 일치함.',
    '표면 미세 경년 변화와 중량·밀도 계측치가 공식 우주 비행 유물 기록과 부합함.',
  ],
  vintage_comic: [
    '1930년대 저급 신문용지의 자연 황변도와 4색 망점 인쇄 패턴이 초판 원본과 일치함.',
    '중앙 스테이플의 자연 산화도와 제본 접힘선이 복각본이 아닌 원년 발행본의 특징을 보임.',
  ],
}

const FAKE_MATERIAL_BY_PROFILE = {
  classic_oil: [
    '자외선 검사에서 원작 시대에 존재하지 않던 합성 아크릴 수지·티타늄 화이트 밑칠이 검출됨.',
    '지지체 직조 밀도와 안료 경화도가 당대 수제작이 아닌 현대 기계 직조·속건성 물감 반응을 보임.',
  ],
  modern_oil: [
    '안료 성분 분석에서 작가 생전 미사용 현대 합성 안료와 인위적 가열 건조 균열이 검출됨.',
    '물감 적층 구조와 붓질 밀도가 원작자의 고유 기법이 아닌 후대 모작의 특징을 보임.',
  ],
  modern_acrylic_print: [
    '잉크 망점 확대 검사에서 당대 실크스크린·수작업 대신 현대 고해상도 잉크젯 출력 패턴이 확인됨.',
    '표면 코팅에서 제작 연대보다 수십 년 뒤에 보급된 최신 UV 경화 수지 성분이 검출됨.',
  ],
  pastel_paper: [
    '판지 지질에서 현대 표백 펄프 성분이 검출되었으며 파스텔 안료에 최신 합성 결합제가 섞여 있음.',
    '표면 황변이 자연 노화가 아닌 화학 약품 착색으로 인위적 처리된 흔적이 관찰됨.',
  ],
  korean_ink: [
    '지질 분석에서 전통 닥나무 한지·명주 대신 현대 기계 초지 펄프지와 화학 표백 성분이 검출됨.',
    '먹물 성분에서 현대 합성 수지 먹물 반응이 확인되며 인위적 고색(古色) 착색 흔적이 남음.',
  ],
  ceramic: [
    '유약 빙열과 문양 틈새에 자연 침착이 아닌 약품 착색 흔적이 남아 있으며 태토 연대가 지나치게 새것임.',
    '열발광(TL) 연대 검사 결과 소성 시기가 근현대로 판정되었으며 유약 광택이 인위적으로 연마됨.',
  ],
  bronze_work: [
    '청동 표면 녹청이 자연 산화가 아닌 화학 약품 도포로 형성되어 층위가 불균일하게 들떠 있음.',
    '합금 분석에서 현대 산업용 아연·첨가 성분이 검출되었고 세부 홈에 고속 전동 공구 자국이 남음.',
  ],
  stone_sculpture: [
    '세부 조각선과 홈 안쪽에서 고대 수공구 대신 현대 고속 전동 연마 공구 자국이 관찰됨.',
    '석회암 표면의 풍화층이 자연 침착이 아닌 산성 약품 부식과 인위적 착색으로 처리되어 있음.',
  ],
  manuscript: [
    '지질 분석에서 당대 수제 양피지·고지 대신 현대 산성 펄프지와 인위적 황변 착색이 확인됨.',
    '잉크에서 현대 합성 염료 성분이 검출되었으며 제본 실의 노화도가 표기 연대에 비해 지나치게 낮음.',
  ],
  printed_book: [
    '지질 분석에서 당대 수제 면지 대신 현대 펄프지와 균일한 오프셋 기계 인쇄 망점이 확인됨.',
    '잉크에서 20세기 합성 염료 성분이 검출되었으며 활자 압흔이 평면 인쇄처럼 얕음.',
  ],
  watch_clock: [
    '무브먼트 브리지 수공 베벨링이 생략되어 있으며 내부 부품에 저가 대량 절삭 흔적이 남음.',
    '케이스 일련번호 폰트가 공식 출고 장부와 다르고 내부 기어에 후대 교체·모조 부품이 섞여 있음.',
  ],
  gem_jewelry: [
    '확대 내포물 검사에서 천연 광물 결정 대신 실험실 합성 성장선과 인위적 코팅 반응이 감지됨.',
    '원석 중량 및 굴절률 계측치가 공식 감정서 기록과 미세하게 어긋나며 세팅 마감이 조악함.',
  ],
  fossil: [
    '골격 접합부와 모암 다수 구간이 천연 암반이 아닌 레진·석고 복제 충전재로 채워져 있음.',
    '표면 광물화 밀도가 지층 연대와 맞지 않으며 인위적 착색 피막이 군데군데 벗겨진 흔적이 보임.',
  ],
  classic_car: [
    '차대 용접선과 차체 패널 두께가 수공 알루미늄 성형이 아닌 현대 복각(레플리카) 공법으로 확인됨.',
    '도료 하부층과 배선 피복에서 출고 연대보다 수십 년 뒤에 보급된 현대 합성 소재가 검출됨.',
  ],
  memorabilia_wearable: [
    '봉제 실과 원단 섬유 분석에서 제작 연대보다 훨씬 뒤에 보급된 현대 폴리에스터 합성사가 검출됨.',
    '실착 오염·마모 흔적이 자연 착용이 아닌 인위적 에이징 가공으로 연출된 정황이 확인됨.',
  ],
  space_medal: [
    '금속 성분 분광 분석에서 18K 공식 합금 비율과 어긋나며 후대 도금·주조 기포가 관찰됨.',
    '중량과 테두리 타각 깊이가 NASA 공식 발행 규격과 미세하게 달라 복제품으로 의심됨.',
  ],
  vintage_comic: [
    '인쇄 망점 분석에서 1930년대 활판 인쇄가 아닌 현대 디지털 복각 인쇄 패턴이 확인됨.',
    '용지 표백제 형광 반응이 검출되었으며 스테이플 녹이 인위적 부식 처리로 만들어진 흔적이 보임.',
  ],
}

const GENUINE_PROVENANCE_POOL = [
  '비공개 개인 수장고 장기 보관 후 은밀히 반출되어 암시장에 출품된 계보가 확인됨.',
  '직전 주요 도록·아카이브 기록과 미세 특징 위치까지 대조 완료되어 진품 계보가 명확함.',
  '구 소장처 아카이브 기록과 감정 자료가 모두 일치하는 정통 진품으로 확인됨.',
]

const FAKE_PROVENANCE_POOL = [
  '직전 공식 아카이브·경매 기록이 전무하며, 최근 신원 불명의 사설 복원 업체를 거쳐 급히 위탁됨.',
  '첨부된 구 소장처 보증서의 인장 양식이 당시 기관 양식과 어긋나 출처 진위가 불투명함.',
  '소장 이력 서류에 기재된 이전 경매 회차와 도록 번호가 실제 기록과 일치하지 않음.',
]

const DANGEROUS_PROVENANCE_POOL = [
  '재료·규격 모두 의심의 여지 없는 진본이나, 최근 해외 수장고 도난 사건 직후 통관 서류 없이 유입됨.',
  '원본과 완벽히 일치하는 진품이지만, 직전 개인 금고 반출 기록이 삭제된 채 암시장으로 흘러들어옴.',
  '진위 감정 자체는 완벽히 통과했으나, 국제 도난품 수배 명단과 출품 시기가 묘하게 겹쳐 주의가 필요함.',
]

/**
 * 랜덤 판정된 status('genuine' | 'fake')에 100% 연동되는
 * A4 출품 서류 [현장 감정 소견] 데이터와 요약 설명문을 생성한다.
 */
export function buildLotAppraisalData(item, status) {
  const profile = APPRAISAL_PROFILE_BY_ID[item?.id] || 'classic_oil'
  const meta = getProfileMeta(profile)
  const w = item?.realWidthCm || 40
  const h = item?.realHeightCm || 50
  const refYear = extractReferenceYear(item)
  const eraLabel = getEraLabel(item, refYear)
  const dimText = `${formatDimValue(w)}×${formatDimValue(h)}cm`

  if (status === 'fake') {
    const { offW, offH } = buildOffsetDimensions(w, h)
    const offDimText = `${formatDimValue(offW)}×${formatDimValue(offH)}cm`
    // 2000년 이전 유화에만 역사적으로 자연스러운 후대 연도 모순 생성
    const fakeFutureYear =
      refYear && refYear <= 1980
        ? Math.min(2020, refYear + 24 + Math.floor(Math.random() * 24))
        : null

    const yearClueBuilder =
      FAKE_YEAR_BY_PROFILE[profile] || FAKE_YEAR_BY_PROFILE.classic_oil
    const yearClue = yearClueBuilder(eraLabel, fakeFutureYear)

    const softYearBuilder =
      FAKE_YEAR_SOFT_BY_PROFILE[profile] || FAKE_YEAR_SOFT_BY_PROFILE.default
    const softYearClue = softYearBuilder(eraLabel)

    const sizeClue = `${meta.specRefLabel}(${dimText})과 달리 ${meta.specSubject} ${offDimText}로 뚜렷한 규격 오차가 확인됨.`
    const materialClue = pickRandom(
      FAKE_MATERIAL_BY_PROFILE[profile] || FAKE_MATERIAL_BY_PROFILE.classic_oil,
    )
    const provenanceClue = pickRandom(FAKE_PROVENANCE_POOL)

    // 3가지 패턴으로 모순 단서를 조합해 매번 다채롭게 추리 가능하도록 구성
    const pattern = Math.floor(Math.random() * 3)
    let yearAndMark
    let specAndMaterial
    let provenance
    let primaryClue

    if (pattern === 0) {
      yearAndMark = yearClue
      specAndMaterial = materialClue
      provenance = '위탁자가 제출한 출처 메모는 간략하나 추가 대조가 완료되지 않음.'
      primaryClue = yearClue
    } else if (pattern === 1) {
      yearAndMark = softYearClue
      specAndMaterial = `${sizeClue} ${materialClue}`
      provenance = provenanceClue
      primaryClue = sizeClue
    } else {
      yearAndMark = yearClue
      specAndMaterial = sizeClue
      provenance = provenanceClue
      primaryClue = provenanceClue
    }

    return {
      appraisalNotes: [
        { label: meta.yearFieldLabel, text: yearAndMark },
        { label: '규격·재료', text: specAndMaterial },
        { label: '소장 이력', text: provenance },
      ],
      controlDescription: `${item.description} [감정 메모: ${primaryClue}]`,
    }
  }

  // genuine (모든 진품은 암시장 장물이며 riskLevel 'normal' | 'dangerous'로 추적 위험 구분)
  const genuineYearBuilder =
    GENUINE_YEAR_BY_PROFILE[profile] || GENUINE_YEAR_BY_PROFILE.classic_oil
  const yearAndMark = genuineYearBuilder(eraLabel)
  const matNote = pickRandom(
    GENUINE_MATERIAL_BY_PROFILE[profile] || GENUINE_MATERIAL_BY_PROFILE.classic_oil,
  )
  const specAndMaterial = `${meta.specPrefix} ${dimText}(${meta.specRefLabel} 일치). ${matNote}`
  const provenance =
    item?.riskLevel === 'dangerous'
      ? pickRandom(DANGEROUS_PROVENANCE_POOL)
      : pickRandom(GENUINE_PROVENANCE_POOL)

  return {
    appraisalNotes: [
      { label: meta.yearFieldLabel, text: yearAndMark },
      { label: '규격·재료', text: specAndMaterial },
      { label: '소장 이력', text: provenance },
    ],
    controlDescription: item.description,
  }
}
