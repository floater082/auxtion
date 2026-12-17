// 지하 암시장 실제 세계 경매 기록 기반 52종 물품 데이터 (6개 시황 카테고리 · 8개 수집가 카테고리 · 4티어)
// basePrice: 실제 달러 가치의 1/1,000 수준으로 축척한 녹스(₦) 기준가
// startingPrice: 기준가의 55~70% 수준 (밤 경매 출품 시 동적 산출, 여기서는 기본값 제공)
// status: 기본값('genuine')이며, 실제 밤 경매 출품 시마다 진품/위작/장물 여부가 동적으로 랜덤 판정됨

import { ITEM_DOSSIERS } from './itemDossiers.js'

const RAW_ITEMS = [
  // =========================================================================
  // 1. 세계 회화 및 조각 (fine_art) — 15종
  // =========================================================================
  {
    id: 'item_01',
    name: '레오나르도 다 빈치 『살바토르 문디』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 450300,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'N', A: 'C', H: 'I' },
    description:
      '1500년경 호두나무 판에 그려진 구세주 초상. 오른손으로 축복을 내리고 왼손에 수정 구슬을 든 르네상스 최후의 걸작.',
  },
  {
    id: 'item_02',
    name: '구스타프 클림트 『엘리자베트 레더러의 초상』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 236400,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'S', A: 'I', H: 'G' },
    description:
      '1914~1916년 빈 후원가 가문의 딸을 동양풍 문양과 화려한 색채로 담아낸 클림트 후기 대형 초상화.',
  },
  {
    id: 'item_03',
    name: '앤디 워홀 『샷 세이지 블루 메릴린』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 195000,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'J', S: 'N', A: 'C', H: 'I' },
    description:
      '1964년 뉴욕 팩토리에서 실크스크린으로 제작된 팝아트 연작 중 한 점. 강렬한 색채 대비로 시대의 아이콘을 담아냈다.',
  },
  {
    id: 'item_04',
    name: '파블로 피카소 『알제의 여인들 (버전 O)』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 179400,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1955년 들라크루아에 대한 경의를 담아 완성한 15점 연작의 최종작. 입체주의 색채와 구도가 정점에 달한 대표작.',
  },
  {
    id: 'item_05',
    name: '아메데오 모딜리아니 『누워 있는 나부』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 170400,
    status: 'stolen',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'S', A: 'G', H: 'I' },
    description:
      '1917년 파리 전시 당시 큰 반향을 일으킨 관능적 나부 걸작. 따스한 색조와 우아한 곡선이 돋보이는 대표작.',
  },
  {
    id: 'item_06',
    name: '아메데오 모딜리아니 『왼쪽으로 누운 나부』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 157200,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'I', S: 'S', A: 'C', H: 'G' },
    description:
      '1917년 몽파르나스 화실에서 완성한 모딜리아니 최대 규모 나부 연작. 우아하고 긴 인체 비례가 시선을 사로잡는다.',
  },
  {
    id: 'item_07',
    name: '프랜시스 베이컨 『루치안 프로이트의 세 가지 습작』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 142400,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'S', A: 'C', H: 'I' },
    description:
      '1969년 동료 화가 프로이트를 강렬한 주황 배경과 뒤틀린 붓질로 포착한 삼면화. 20세기 구상회화의 정점.',
  },
  {
    id: 'item_08',
    name: '알베르토 자코메티 『손가락으로 가리키는 남자』',
    category: 'fine_art',
    tier: 4,
    size: 'large',
    basePrice: 141300,
    status: 'genuine',
    spriteType: 'statue',
    spritePalette: { P: 'S', S: 'N', A: 'G', H: 'I' },
    description:
      '1947년 하룻밤 만에 빚어낸 실물 크기 청동 조각. 극도로 가늘고 긴 형상에 전후 인간의 고독을 응축했다.',
  },
  {
    id: 'item_09',
    name: '파블로 피카소 『시계를 찬 여인』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 139400,
    status: 'stolen',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'N', A: 'J', H: 'I' },
    description:
      '1932년 뮤즈 마리 테레즈를 찬란한 색채와 관능적 곡선으로 포착한 피카소 전성기의 대표 초상화.',
  },
  {
    id: 'item_10',
    name: '에드바르 뭉크 『절규 (1895년 파스텔 버전)』',
    category: 'fine_art',
    tier: 4,
    size: 'small',
    basePrice: 119900,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1895년 뭉크가 판지 위에 강렬한 파스텔 선으로 완성한 표현주의 걸작. 붉은 노을 아래 극도의 불안을 포착했다.',
  },
  {
    id: 'item_11',
    name: '장 미셸 바스키아 『무제 (1982)』',
    category: 'fine_art',
    tier: 3,
    size: 'small',
    basePrice: 110500,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'J', S: 'N', A: 'C', H: 'G' },
    description:
      '1982년 21세의 바스키아가 폭발적인 오일스틱으로 그려낸 검은 해골 초상. 현대 미술사를 뒤흔든 상징적 명작.',
  },
  {
    id: 'item_12',
    name: '클로드 모네 『건초더미』',
    category: 'fine_art',
    tier: 3,
    size: 'small',
    basePrice: 110700,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'J', A: 'C', H: 'I' },
    description:
      '1890년 지베르니 들녘의 노을빛을 찬란한 분할 붓질로 포착한 인상주의 연작. 빛의 변화를 담은 불멸의 캔버스.',
  },
  {
    id: 'item_13',
    name: '구스타프 클림트 『꽃피는 초원』',
    category: 'fine_art',
    tier: 3,
    size: 'small',
    basePrice: 86900,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'J', S: 'S', A: 'G', H: 'I' },
    description:
      '1907년경 아터제 호숫가의 야생화를 모자이크처럼 화려하게 수놓은 클림트의 대표 풍경화.',
  },
  {
    id: 'item_14',
    name: '마크 로스코 『주황, 빨강, 노랑』',
    category: 'fine_art',
    tier: 3,
    size: 'small',
    basePrice: 86900,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'G', A: 'G', H: 'I' },
    description:
      '1961년 완성된 색면 추상의 정수로, 거대한 난색 띠가 관람자의 시야를 압도하며 깊은 명상적 울림을 자아낸다.',
  },
  {
    id: 'item_15',
    name: '빈센트 반 고흐 『파리 소설 더미와 유리잔 속 장미』',
    category: 'fine_art',
    tier: 3,
    size: 'small',
    basePrice: 62700,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'S', A: 'C', H: 'I' },
    description:
      '1887년 파리 시절 노란 표지의 프랑스 소설 더미와 장미를 두터운 마티에르로 그려낸 고흐의 정물화.',
  },

  // =========================================================================
  // 2. 한국 미술 및 고미술 (korean_art) — 9종
  // =========================================================================
  {
    id: 'item_16',
    name: '김환기 『우주 (05-IV-71 #200)』',
    category: 'korean_art',
    tier: 2,
    size: 'small',
    basePrice: 13200,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'J', S: 'N', A: 'I', H: 'G' },
    description:
      '1971년 뉴욕 아틀리에에서 완성한 유일한 두 폭 전면 점화. 푸른 소용돌이 속에 한국 추상미술의 정수를 담았다.',
  },
  {
    id: 'item_17',
    name: '김환기 『3-II-72 #220』',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 8500,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1972년 붉은빛과 푸른빛 점들이 삼각형 구도로 교차하는 전면 점화. 말년 김환기의 깊은 서정이 스며 있다.',
  },
  {
    id: 'item_18',
    name: '이중섭 『소』',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 4700,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'C', S: 'S', A: 'G', H: 'I' },
    description:
      '1950년대 거친 붓놀림으로 민족의 한과 강인한 생명력을 새겨 넣은 걸작. 붉은 황소의 눈빛이 화면을 뚫는다.',
  },
  {
    id: 'item_19',
    name: '박수근 『빨래터』',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 4500,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'I', S: 'S', A: 'G', H: 'I' },
    description:
      '1950년대 화강암 같은 두터운 마티에르로 냇가 여인들의 소박한 일상을 담아낸 박수근의 대표작.',
  },
  {
    id: 'item_20',
    name: '백자청화운룡문호',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 8400,
    status: 'stolen',
    spriteType: 'pottery',
    spritePalette: { P: 'I', S: 'N', A: 'J', H: 'I' },
    description:
      '조선 후기 왕실 분원 가마에서 구운 코발트빛 용문 항아리. 구름 사이로 승천하는 오조룡의 기세가 웅장하다.',
  },
  {
    id: 'item_21',
    name: '조선 백자 대호 (달항아리)',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 4600,
    status: 'genuine',
    spriteType: 'pottery',
    spritePalette: { P: 'I', S: 'S', A: 'I', H: 'G' },
    description:
      '18세기 순백의 유백색 태토를 좌우로 이어 붙여 빚은 달항아리. 은근한 비대칭 곡선이 조선 미학의 극치를 보여준다.',
  },
  {
    id: 'item_22',
    name: '청자상감운학문매병',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 6500,
    status: 'genuine',
    spriteType: 'pottery',
    spritePalette: { P: 'J', S: 'N', A: 'I', H: 'G' },
    description:
      '고려 전성기 비취빛 유약 위로 구름과 학을 흑백 상감으로 수놓은 매병. 풍만한 어깨선이 기품을 더한다.',
  },
  {
    id: 'item_23',
    name: '추사 김정희 『불이선란도』',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 7200,
    status: 'fake',
    spriteType: 'painting',
    spritePalette: { P: 'I', S: 'N', A: 'S', H: 'G' },
    description:
      '19세기 추사 김정희가 난초와 호방한 추사체 제발을 한 화폭에 조화롭게 담아낸 문인화 걸작.',
  },
  {
    id: 'item_24',
    name: '겸재 정선 『금강내산전도』',
    category: 'korean_art',
    tier: 1,
    size: 'small',
    basePrice: 7800,
    status: 'genuine',
    spriteType: 'painting',
    spritePalette: { P: 'J', S: 'S', A: 'G', H: 'I' },
    description:
      '조선 영조 대 진경산수화의 거장이 금강산 내산의 웅장한 봉우리들을 호방한 수직 준법으로 담아낸 산수화.',
  },

  // =========================================================================
  // 3. 역사 문서 및 희귀 고서적 (historical_doc) — 8종
  // =========================================================================
  {
    id: 'item_25',
    name: '레오나르도 다 빈치 『코덱스 레스터』',
    category: 'historical_doc',
    tier: 2,
    size: 'small',
    basePrice: 30800,
    status: 'genuine',
    spriteType: 'book',
    spritePalette: { P: 'S', S: 'N', A: 'G', H: 'I' },
    description:
      '1508년경 다 빈치가 거울 문자로 물의 흐름과 천문학을 기록한 72쪽 과학 수고본. 르네상스 지성의 원형.',
  },
  {
    id: 'item_26',
    name: '미국 헌법 초판본 (1787년)',
    category: 'historical_doc',
    tier: 3,
    size: 'small',
    basePrice: 43200,
    status: 'genuine',
    spriteType: 'book',
    spritePalette: { P: 'I', S: 'S', A: 'C', H: 'G' },
    description:
      '1787년 필라델피아 제헌의회 직후 인쇄된 공식 초판본 중 현존 극소수 사본. 근대 헌정사의 살아 있는 증언.',
  },
  {
    id: 'item_27',
    name: '마그나 카르타 (1297년 필사본)',
    category: 'historical_doc',
    tier: 2,
    size: 'small',
    basePrice: 21300,
    status: 'fake',
    spriteType: 'book',
    spritePalette: { P: 'G', S: 'S', A: 'C', H: 'I' },
    description:
      '1297년 에드워드 1세가 양피지에 필사해 반포한 대헌장 공식 사본. 근대 법치주의의 토대가 된 희귀 사료.',
  },
  {
    id: 'item_28',
    name: '코덱스 사순',
    category: 'historical_doc',
    tier: 2,
    size: 'small',
    basePrice: 38100,
    status: 'stolen',
    spriteType: 'book',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '서기 900년경 양피지에 필사된 현존 최고(最古)급 히브리어 성경 완본. 고대 필사 전통이 고스란히 살아 있다.',
  },
  {
    id: 'item_29',
    name: '셰익스피어 『퍼스트 폴리오 (1623년 초판본)』',
    category: 'historical_doc',
    tier: 1,
    size: 'small',
    basePrice: 9900,
    status: 'stolen',
    spriteType: 'book',
    spritePalette: { P: 'S', S: 'C', A: 'G', H: 'I' },
    description:
      '1623년 런던에서 간행된 셰익스피어 희곡 36편 합본 초판. 영문학사의 기틀을 세운 희귀 고서적.',
  },
  {
    id: 'item_30',
    name: '존 제임스 오듀본 『미국의 새들 (초판본)』',
    category: 'historical_doc',
    tier: 2,
    size: 'small',
    basePrice: 11500,
    status: 'genuine',
    spriteType: 'book',
    spritePalette: { P: 'J', S: 'S', A: 'G', H: 'I' },
    description:
      '1827~1838년 북미 조류 435종을 실물 크기 수채 동판화로 수록한 초대형 도감. 자연사 출판의 최고봉.',
  },
  {
    id: 'item_31',
    name: '구텐베르크 성경',
    category: 'historical_doc',
    tier: 1,
    size: 'small',
    basePrice: 9200,
    status: 'genuine',
    spriteType: 'book',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1455년 마인츠에서 서양 최초 금속활자로 인쇄된 42행 성경 영본. 선명한 흑잉크와 채식 머리글자가 온전하다.',
  },
  {
    id: 'item_32',
    name: '아이작 뉴턴 『프린키피아 (초판본)』',
    category: 'historical_doc',
    tier: 1,
    size: 'small',
    basePrice: 3700,
    status: 'fake',
    spriteType: 'book',
    spritePalette: { P: 'S', S: 'N', A: 'I', H: 'G' },
    description:
      '1687년 왕립학회 인가를 받아 라틴어로 간행된 자연철학의 수학적 원리 초판. 고전역학의 출발점이 된 명저.',
  },

  // =========================================================================
  // 4. 명품 시계 및 보석 (luxury_watch_gem) — 8종
  // =========================================================================
  {
    id: 'item_33',
    name: '파텍 필립 『그랜드마스터 차임 Ref. 6300A-010』',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 31000,
    status: 'genuine',
    spriteType: 'watch',
    spritePalette: { P: 'G', S: 'N', A: 'C', H: 'I' },
    description:
      '세계 유일의 스테인리스 스틸 양면 그랜드 컴플리케이션. 20가지 복잡 기능을 품은 현대 시계 제조의 정점.',
  },
  {
    id: 'item_34',
    name: '파텍 필립 『헨리 그레이브스 슈퍼컴플리케이션』',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 24000,
    status: 'stolen',
    spriteType: 'watch',
    spritePalette: { P: 'G', S: 'S', A: 'C', H: 'G' },
    description:
      '1933년 뉴욕 금융가를 위해 8년간 수제작한 24기능 황금 회중시계. 기계식 시계 공예의 신화로 꼽힌다.',
  },
  {
    id: 'item_35',
    name: '롤렉스 『폴 뉴먼 데이토나 Ref. 6239』',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 17800,
    status: 'genuine',
    spriteType: 'watch',
    spritePalette: { P: 'I', S: 'N', A: 'C', H: 'G' },
    description:
      '배우 폴 뉴먼이 실제 착용했던 전설의 이그조틱 다이얼 크로노그래프. 케이스백에 아내의 각인이 고스란히 남아 있다.',
  },
  {
    id: 'item_36',
    name: 'F.P. 주른 『투르비용 수스크립시옹 No. 13』',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 15000,
    status: 'fake',
    spriteType: 'watch',
    spritePalette: { P: 'G', S: 'S', A: 'J', H: 'I' },
    description:
      '1999년 독립 시계 거장 프랑수아 폴 주른이 소수 후원자를 위해 제작한 초기 예약판 투르비용 손목시계.',
  },
  {
    id: 'item_37',
    name: '핑크 스타 다이아몬드 (59.60캐럿)',
    category: 'luxury_watch_gem',
    tier: 3,
    size: 'small',
    basePrice: 71200,
    status: 'stolen',
    spriteType: 'jewel',
    spritePalette: { P: 'C', S: 'N', A: 'I', H: 'I' },
    description:
      'GIA 최고 등급 팬시 비비드 핑크 내부 무결점 다이아몬드. 압도적인 크기와 맑은 붉은 광채가 시선을 끈다.',
  },
  {
    id: 'item_38',
    name: '오펜하이머 블루 다이아몬드 (14.62캐럿)',
    category: 'luxury_watch_gem',
    tier: 3,
    size: 'small',
    basePrice: 57500,
    status: 'genuine',
    spriteType: 'jewel',
    spritePalette: { P: 'J', S: 'N', A: 'I', H: 'G' },
    description:
      '에메랄드 컷으로 다듬은 희대의 팬시 비비드 블루 다이아몬드. 깊은 바다빛 광채가 시선을 단번에 사로잡는다.',
  },
  {
    id: 'item_39',
    name: '마리 앙투아네트 진주 다이아몬드 펜던트',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 36200,
    status: 'genuine',
    spriteType: 'jewel',
    spritePalette: { P: 'I', S: 'S', A: 'G', H: 'I' },
    description:
      '프랑스 혁명 직전 국외로 반출된 왕비의 천연 대형 진주 펜던트. 리본형 다이아몬드 장식 아래 우아한 광택이 흐른다.',
  },
  {
    id: 'item_40',
    name: '파베르제 황실 달걀 『로스차일드 에그』',
    category: 'luxury_watch_gem',
    tier: 2,
    size: 'small',
    basePrice: 18500,
    status: 'fake',
    spriteType: 'crown',
    spritePalette: { P: 'G', S: 'C', A: 'I', H: 'G' },
    description:
      '1902년 파베르제 공방이 로스차일드 가문을 위해 제작한 황실 달걀 시계. 매시 정각 보석 수탉이 모습을 드러낸다.',
  },

  // =========================================================================
  // 5. 고대 유물 및 자연사 화석 (ancient_fossil) — 6종
  // =========================================================================
  {
    id: 'item_41',
    name: '티라노사우루스 화석 『거스 (Gus)』',
    category: 'ancient_fossil',
    tier: 3,
    size: 'large',
    basePrice: 50100,
    status: 'genuine',
    spriteType: 'statue',
    spritePalette: { P: 'I', S: 'S', A: 'G', H: 'I' },
    description:
      '북미 백악기 지층에서 발굴된 보존 상태 최상급 대형 육식공룡 골격. 압도적인 두개골과 치열이 온전히 살아 있다.',
  },
  {
    id: 'item_42',
    name: '스테고사우루스 화석 『에이팩스 (Apex)』',
    category: 'ancient_fossil',
    tier: 3,
    size: 'large',
    basePrice: 44600,
    status: 'stolen',
    spriteType: 'statue',
    spritePalette: { P: 'G', S: 'S', A: 'I', H: 'G' },
    description:
      '쥐라기 후기 초대형 초식공룡 완전체 화석. 등판의 거대한 골판과 꼬리 가시 구조가 놀라울 만큼 온전하다.',
  },
  {
    id: 'item_43',
    name: '티라노사우루스 화석 『스탠 (Stan)』',
    category: 'ancient_fossil',
    tier: 2,
    size: 'large',
    basePrice: 31800,
    status: 'genuine',
    spriteType: 'statue',
    spritePalette: { P: 'S', S: 'N', A: 'I', H: 'G' },
    description:
      '1987년 사우스다코타에서 발견된 길이 12m의 대표적 티라노사우루스 골격. 188개 원형 뼈대가 위용을 뽐낸다.',
  },
  {
    id: 'item_44',
    name: '메소포타미아 조각상 『게놀의 암사자』',
    category: 'ancient_fossil',
    tier: 3,
    size: 'small',
    basePrice: 57200,
    status: 'fake',
    spriteType: 'statue',
    spritePalette: { P: 'I', S: 'S', A: 'G', H: 'I' },
    description:
      '기원전 3000년 엘람 왕국에서 석회암으로 깎아 만든 암사자 조각상. 작은 크기에 고대 신화의 위엄을 응축했다.',
  },
  {
    id: 'item_45',
    name: '상나라 청동기 『청동 방준』',
    category: 'ancient_fossil',
    tier: 2,
    size: 'small',
    basePrice: 37200,
    status: 'stolen',
    spriteType: 'pottery',
    spritePalette: { P: 'J', S: 'S', A: 'G', H: 'I' },
    description:
      '3천 년 전 상나라 왕실 제례용 사각 청동 술항아리. 도철 문양과 묵직한 비취빛 녹청이 장엄한 기품을 뿜어낸다.',
  },
  {
    id: 'item_46',
    name: '아폴로 11호 달 착륙선 비행 금메달',
    category: 'ancient_fossil',
    tier: 1,
    size: 'small',
    basePrice: 2100,
    status: 'genuine',
    spriteType: 'crown',
    spritePalette: { P: 'G', S: 'N', A: 'I', H: 'G' },
    description:
      '1969년 인류 최초 달 착륙 임무에 실제 탑재되어 고요의 바다를 다녀온 순금 기념 메달. 우주사의 빛나는 증표.',
  },

  // =========================================================================
  // 6. 대중문화·스포츠·클래식카 (pop_classic_car) — 6종
  // =========================================================================
  {
    id: 'item_47',
    name: '메르세데스-벤츠 『300 SLR 울렌하우트 쿠페 (1955년형)』',
    category: 'pop_classic_car',
    tier: 4,
    size: 'large',
    basePrice: 135000,
    status: 'genuine',
    spriteType: 'sword',
    spritePalette: { P: 'I', S: 'N', A: 'C', H: 'G' },
    description:
      '전 세계 단 2대만 제작된 은빛 걸윙 도어 전설의 클래식카. 자동차 역사를 통틀어 가장 귀한 궁극의 수집품.',
  },
  {
    id: 'item_48',
    name: '페라리 『250 GTO (1962년형)』',
    category: 'pop_classic_car',
    tier: 3,
    size: 'large',
    basePrice: 48400,
    status: 'genuine',
    spriteType: 'sword',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1962년 마라넬로 공장에서 36대만 수제작된 붉은 V12 레이싱 쿠페. 모든 클래식카 수집가의 영원한 성배.',
  },
  {
    id: 'item_49',
    name: '영화 『오즈의 마법사』 도로시의 루비 구두',
    category: 'pop_classic_car',
    tier: 2,
    size: 'small',
    basePrice: 32500,
    status: 'stolen',
    spriteType: 'jewel',
    spritePalette: { P: 'C', S: 'N', A: 'G', H: 'I' },
    description:
      '1939년 영화 촬영 당시 주디 갈런드가 직접 신었던 붉은 스팽글 소품 구두. 할리우드 황금기의 상징적 수집품.',
  },
  {
    id: 'item_50',
    name: '베이브 루스 1932년 월드시리즈 실착 유니폼',
    category: 'pop_classic_car',
    tier: 2,
    size: 'small',
    basePrice: 24100,
    status: 'genuine',
    spriteType: 'crown',
    spritePalette: { P: 'I', S: 'N', A: 'J', H: 'G' },
    description:
      '전설의 예고 홈런 순간 베이브 루스가 입었던 뉴욕 양키스 원정 유니폼. 짙은 회색 플란넬에 야구사의 신화가 배어 있다.',
  },
  {
    id: 'item_51',
    name: '마이클 조던 1998년 NBA 파이널 실착 유니폼',
    category: 'pop_classic_car',
    tier: 2,
    size: 'small',
    basePrice: 10100,
    status: 'fake',
    spriteType: 'crown',
    spritePalette: { P: 'C', S: 'N', A: 'I', H: 'G' },
    description:
      '1998년 NBA 파이널 1차전 라스트 댄스 무대에서 마이클 조던이 실제 착용한 붉은 23번 시카고 불스 저지.',
  },
  {
    id: 'item_52',
    name: '액션 코믹스 1호 (1938년 초판)',
    category: 'pop_classic_car',
    tier: 1,
    size: 'small',
    basePrice: 6000,
    status: 'stolen',
    spriteType: 'book',
    spritePalette: { P: 'C', S: 'J', A: 'G', H: 'I' },
    description:
      '슈퍼맨이 처음 등장한 1938년 전설의 코믹스 초판본. 현대 팝컬처와 그래픽 노블 역사를 연 최상급 희귀본.',
  },
]

// 52종 물품별 무대 진열 장치(displayType) 매핑
// - easel (22종): item_01~07, item_09~19, item_23, item_24, item_50, item_51
// - velvet_dome (10종): item_33~40, item_46, item_49
// - pedestal (14종): item_20~22, item_25~32, item_44, item_45, item_52
// - turntable (6종, 창고 대형 6종 전체 통일): item_08, item_41~43, item_47, item_48
const DISPLAY_TYPE_BY_ID = {
  // easel (22)
  item_01: 'easel',
  item_02: 'easel',
  item_03: 'easel',
  item_04: 'easel',
  item_05: 'easel',
  item_06: 'easel',
  item_07: 'easel',
  item_09: 'easel',
  item_10: 'easel',
  item_11: 'easel',
  item_12: 'easel',
  item_13: 'easel',
  item_14: 'easel',
  item_15: 'easel',
  item_16: 'easel',
  item_17: 'easel',
  item_18: 'easel',
  item_19: 'easel',
  item_23: 'easel',
  item_24: 'easel',
  item_50: 'easel',
  item_51: 'easel',
  // velvet_dome (10)
  item_33: 'velvet_dome',
  item_34: 'velvet_dome',
  item_35: 'velvet_dome',
  item_36: 'velvet_dome',
  item_37: 'velvet_dome',
  item_38: 'velvet_dome',
  item_39: 'velvet_dome',
  item_40: 'velvet_dome',
  item_46: 'velvet_dome',
  item_49: 'velvet_dome',
  // pedestal (14)
  item_20: 'pedestal',
  item_21: 'pedestal',
  item_22: 'pedestal',
  item_25: 'pedestal',
  item_26: 'pedestal',
  item_27: 'pedestal',
  item_28: 'pedestal',
  item_29: 'pedestal',
  item_30: 'pedestal',
  item_31: 'pedestal',
  item_32: 'pedestal',
  item_44: 'pedestal',
  item_45: 'pedestal',
  item_52: 'pedestal',
  // turntable (6 — 대형 6종 전체 통일)
  item_08: 'turntable',
  item_41: 'turntable',
  item_42: 'turntable',
  item_43: 'turntable',
  item_47: 'turntable',
  item_48: 'turntable',
}

// 52종 물품별 보관 위치(storageLocation) 및 실제 물리 크기(cm) 매핑
// - wall (서재 벽면 · 14종): item_02, 03, 04, 06, 07, 09, 11, 13, 14, 16, 17, 24, 50, 51
// - garage (지하 비밀 창고 · 6종): item_08, 41, 42, 43, 47, 48
// - showcase (서재 유리 진열장 · 32종): 나머지 전 품목
const STORAGE_SPECS_BY_ID = {
  // wall (14종 — 정확한 실물 cm 제원)
  item_02: { storageLocation: 'wall', realWidthCm: 128, realHeightCm: 180 },
  item_03: { storageLocation: 'wall', realWidthCm: 102, realHeightCm: 102 },
  item_04: { storageLocation: 'wall', realWidthCm: 146, realHeightCm: 114 },
  item_06: { storageLocation: 'wall', realWidthCm: 147, realHeightCm: 90 },
  item_07: { storageLocation: 'wall', realWidthCm: 442, realHeightCm: 198 },
  item_09: { storageLocation: 'wall', realWidthCm: 97, realHeightCm: 130 },
  item_11: { storageLocation: 'wall', realWidthCm: 173, realHeightCm: 183 },
  item_13: { storageLocation: 'wall', realWidthCm: 110, realHeightCm: 110 },
  item_14: { storageLocation: 'wall', realWidthCm: 206, realHeightCm: 236 },
  item_16: { storageLocation: 'wall', realWidthCm: 254, realHeightCm: 254 },
  item_17: { storageLocation: 'wall', realWidthCm: 202, realHeightCm: 254 },
  item_24: { storageLocation: 'wall', realWidthCm: 94, realHeightCm: 131 },
  item_50: { storageLocation: 'wall', realWidthCm: 80, realHeightCm: 100 },
  item_51: { storageLocation: 'wall', realWidthCm: 85, realHeightCm: 110 },

  // garage (6종 — 대형 조각/공룡 화석/클래식카)
  item_08: { storageLocation: 'garage', realWidthCm: 98, realHeightCm: 180 },
  item_41: { storageLocation: 'garage', realWidthCm: 1200, realHeightCm: 400 },
  item_42: { storageLocation: 'garage', realWidthCm: 820, realHeightCm: 340 },
  item_43: { storageLocation: 'garage', realWidthCm: 1180, realHeightCm: 390 },
  item_47: { storageLocation: 'garage', realWidthCm: 440, realHeightCm: 126 },
  item_48: { storageLocation: 'garage', realWidthCm: 432, realHeightCm: 121 },

  // showcase (32종 — 소형 회화/도자기/고서적/시계/보석/소품 + 실측 realMaxCm)
  item_01: { storageLocation: 'showcase', realWidthCm: 45, realHeightCm: 65.6, realMaxCm: 65.6 },
  item_05: { storageLocation: 'showcase', realWidthCm: 92, realHeightCm: 60, realMaxCm: 92 },
  item_10: { storageLocation: 'showcase', realWidthCm: 59, realHeightCm: 79, realMaxCm: 79 },
  item_12: { storageLocation: 'showcase', realWidthCm: 92.6, realHeightCm: 73, realMaxCm: 92.6 },
  item_15: { storageLocation: 'showcase', realWidthCm: 93, realHeightCm: 73, realMaxCm: 93 },
  item_18: { storageLocation: 'showcase', realWidthCm: 49.5, realHeightCm: 32, realMaxCm: 49.5 },
  item_19: { storageLocation: 'showcase', realWidthCm: 72, realHeightCm: 37, realMaxCm: 72 },
  item_20: { storageLocation: 'showcase', realWidthCm: 42, realHeightCm: 52, realMaxCm: 52 },
  item_21: { storageLocation: 'showcase', realWidthCm: 42, realHeightCm: 45, realMaxCm: 45 },
  item_22: { storageLocation: 'showcase', realWidthCm: 25, realHeightCm: 42, realMaxCm: 42 },
  item_23: { storageLocation: 'showcase', realWidthCm: 31, realHeightCm: 55, realMaxCm: 55 },
  item_25: { storageLocation: 'showcase', realWidthCm: 22, realHeightCm: 29, realMaxCm: 29 },
  item_26: { storageLocation: 'showcase', realWidthCm: 24, realHeightCm: 40, realMaxCm: 40 },
  item_27: { storageLocation: 'showcase', realWidthCm: 42, realHeightCm: 50, realMaxCm: 50 },
  item_28: { storageLocation: 'showcase', realWidthCm: 30, realHeightCm: 33, realMaxCm: 33 },
  item_29: { storageLocation: 'showcase', realWidthCm: 21, realHeightCm: 33, realMaxCm: 33 },
  item_30: { storageLocation: 'showcase', realWidthCm: 68, realHeightCm: 99, realMaxCm: 99 },
  item_31: { storageLocation: 'showcase', realWidthCm: 29, realHeightCm: 42, realMaxCm: 42 },
  item_32: { storageLocation: 'showcase', realWidthCm: 20, realHeightCm: 25, realMaxCm: 25 },
  item_33: { storageLocation: 'showcase', realWidthCm: 15, realHeightCm: 15, realMaxCm: 15 },
  item_34: { storageLocation: 'showcase', realWidthCm: 7.4, realHeightCm: 7.4, realMaxCm: 7.4 },
  item_35: { storageLocation: 'showcase', realWidthCm: 15, realHeightCm: 15, realMaxCm: 15 },
  item_36: { storageLocation: 'showcase', realWidthCm: 15, realHeightCm: 15, realMaxCm: 15 },
  item_37: { storageLocation: 'showcase', realWidthCm: 2.7, realHeightCm: 2, realMaxCm: 2.7 },
  item_38: { storageLocation: 'showcase', realWidthCm: 1.6, realHeightCm: 1.4, realMaxCm: 1.6 },
  item_39: { storageLocation: 'showcase', realWidthCm: 10, realHeightCm: 16, realMaxCm: 16 },
  item_40: { storageLocation: 'showcase', realWidthCm: 17, realHeightCm: 27, realMaxCm: 27 },
  item_44: { storageLocation: 'showcase', realWidthCm: 5.6, realHeightCm: 8.3, realMaxCm: 8.3 },
  item_45: { storageLocation: 'showcase', realWidthCm: 40, realHeightCm: 48, realMaxCm: 48 },
  item_46: { storageLocation: 'showcase', realWidthCm: 3.8, realHeightCm: 3.8, realMaxCm: 3.8 },
  item_49: { storageLocation: 'showcase', realWidthCm: 23, realHeightCm: 12, realMaxCm: 23 },
  item_52: { storageLocation: 'showcase', realWidthCm: 19, realHeightCm: 26, realMaxCm: 26 },
}

// 52종 물품별 비밀 수집가(전화기 3350) 매칭 전용 8개 카테고리 매핑
// (조간신문 시황에 쓰이는 기존 6개 item.category 와는 완전히 독립적으로 동작)
// 1) 미술품 (20종)
// 2) 조각품 (2종)
// 3) 명품 (5종)
// 4) 보석 (3종)
// 5) 화석 (3종)
// 6) 유물 (4종)
// 7) 대중문화·스포츠·클래식카 (7종)
// 8) 역사적 문서 (8종)
const COLLECTOR_CATEGORY_BY_ID = {
  // 미술품 (20)
  item_01: '미술품',
  item_02: '미술품',
  item_03: '미술품',
  item_04: '미술품',
  item_05: '미술품',
  item_06: '미술품',
  item_07: '미술품',
  item_09: '미술품',
  item_10: '미술품',
  item_11: '미술품',
  item_12: '미술품',
  item_13: '미술품',
  item_14: '미술품',
  item_15: '미술품',
  item_16: '미술품',
  item_17: '미술품',
  item_18: '미술품',
  item_19: '미술품',
  item_23: '미술품',
  item_24: '미술품',
  // 조각품 (2)
  item_08: '조각품',
  item_44: '조각품',
  // 유물 (4)
  item_20: '유물',
  item_21: '유물',
  item_22: '유물',
  item_45: '유물',
  // 역사적 문서 (8)
  item_25: '역사적 문서',
  item_26: '역사적 문서',
  item_27: '역사적 문서',
  item_28: '역사적 문서',
  item_29: '역사적 문서',
  item_30: '역사적 문서',
  item_31: '역사적 문서',
  item_32: '역사적 문서',
  // 명품 (5)
  item_33: '명품',
  item_34: '명품',
  item_35: '명품',
  item_36: '명품',
  item_40: '명품',
  // 보석 (3)
  item_37: '보석',
  item_38: '보석',
  item_39: '보석',
  // 화석 (3)
  item_41: '화석',
  item_42: '화석',
  item_43: '화석',
  // 대중문화·스포츠·클래식카 (7)
  item_46: '대중문화·스포츠·클래식카',
  item_47: '대중문화·스포츠·클래식카',
  item_48: '대중문화·스포츠·클래식카',
  item_49: '대중문화·스포츠·클래식카',
  item_50: '대중문화·스포츠·클래식카',
  item_51: '대중문화·스포츠·클래식카',
  item_52: '대중문화·스포츠·클래식카',
}

// 52종 물품별 현실 소장자 기반 위험도 2단계 매핑 (전 품목 기본 장물 통합)
// - 'dangerous' ('위험 장물', 21종): 중동 왕실(아부다비·카타르 알 타니 등), 월가·글로벌 억만장자/재벌(스티브 코언, 켄 그리핀, 레온 블랙, 빌 게이츠, 로스차일드, 루벤스타인, 주대복, 마에자와, 레너드 로더, 일레인 윈, 류이첸, 하소 플라트너, 폴 앨런 재단, 오펜하이머 등), 연방 수사기관(FBI)·본사 극비 보안 개입 소장처
// - 'normal' ('장물', 31종): 일반 민간 수집가, 과거 귀족·유족 유산, 일반 재단·박물관 등
export const RISK_LEVEL_BY_ID = {
  item_01: 'dangerous', // 사우디·아부다비 왕실 비공개 소장
  item_02: 'dangerous', // 에스티 로더 억만장자 레너드 로더 소장
  item_03: 'normal', // 암만 재단·민간 컬렉션
  item_04: 'dangerous', // 카타르 왕실 하마드 빈 자심 소장
  item_05: 'dangerous', // 중국 억만장자 류이첸·롱 뮤지엄 소장
  item_06: 'normal', // 민간 수집가 계보
  item_07: 'dangerous', // 카지노 재벌 일레인 윈 소장
  item_08: 'dangerous', // 월가 헤지펀드 거물 스티브 코언 소장
  item_09: 'normal', // 에밀리 피셔 랜도 유산
  item_10: 'dangerous', // 월가 아폴로 공동 창업자 레온 블랙 소장
  item_11: 'dangerous', // 일본 억만장자 마에자와 유사쿠 소장
  item_12: 'dangerous', // SAP 공동 창업자 억만장자 하소 플라트너 소장
  item_13: 'dangerous', // 마이크로소프트 공동 창업자 폴 앨런 재단
  item_14: 'normal', // 데이비드 핀커스 유산
  item_15: 'normal', // 유럽·미주 민간 컬렉션
  item_16: 'normal', // 국내 기업·개인 컬렉션
  item_17: 'normal', // 국내 민간 컬렉션
  item_18: 'normal', // 국내 민간 수집가
  item_19: 'normal', // 국내 민간 수집가
  item_20: 'normal', // 해외·국내 고미술 컬렉션
  item_21: 'normal', // 민간 고미술 컬렉션
  item_22: 'normal', // 민간 고미술 컬렉션
  item_23: 'normal', // 손창근 컬렉션·박물관 기증 계열
  item_24: 'normal', // 국내 고미술 수장고
  item_25: 'dangerous', // 마이크로소프트 창업자 빌 게이츠 개인 소장
  item_26: 'dangerous', // 시타델 CEO 월가 억만장자 켄 그리핀 소장
  item_27: 'dangerous', // 칼라일 그룹 공동 창업자 데이비드 루벤스타인 소장
  item_28: 'normal', // 사순 가문·ANU 박물관 계보
  item_29: 'normal', // 밀스 칼리지·민간 희귀서 수집가
  item_30: 'normal', // 헤스케스 남작 가문·민간 수집가
  item_31: 'normal', // 대학·민간 희귀서 컬렉션
  item_32: 'normal', // 영미 희귀서 수집가
  item_33: 'normal', // 자선 경매 익명 민간 낙찰자
  item_34: 'dangerous', // 카타르 왕실 알 타니 가문 계보·극비 초고액 소장
  item_35: 'normal', // 폴 뉴먼 유족·민간 수집가
  item_36: 'normal', // 유럽 독립시계 민간 수집가
  item_37: 'dangerous', // 홍콩 주대복(저우다푸) 그룹 회장 소장
  item_38: 'dangerous', // 드비어스 다이아몬드 제국 오펜하이머 가문 계보
  item_39: 'normal', // 부르봉 파르마 구 귀족 가문 유산
  item_40: 'dangerous', // 유럽 금융 명문가 로스차일드 가문·러시아 올리가르히 계보
  item_41: 'normal', // 북미 민간 자연사 수집가
  item_42: 'dangerous', // 시타델 CEO 월가 억만장자 켄 그리핀 소장
  item_43: 'dangerous', // 아부다비 왕실 자연사박물관 측 소장
  item_44: 'normal', // 게놀 컬렉션·영국 민간 수집가
  item_45: 'normal', // 민간 고미술·지방 박물관 계보
  item_46: 'normal', // 닐 암스트롱 유족 유산
  item_47: 'dangerous', // 메르세데스-벤츠 본사 극비 매각 초억만장자 소장
  item_48: 'normal', // 클래식카 민간 수집가
  item_49: 'dangerous', // FBI 연방수사국 비밀 수사·전담 회수 관리 소장처
  item_50: 'normal', // 스포츠 기념품 민간 수집가
  item_51: 'normal', // 스포츠 기념품 민간 수집가
  item_52: 'normal', // 골든에이지 코믹스 민간 수집가
}

export function getRiskLabel(riskLevel) {
  return riskLevel === 'dangerous' ? '위험 장물' : '장물'
}

function roundDefaultStart(basePrice) {
  const raw = basePrice * 0.62
  if (basePrice >= 150000) return Math.round(raw / 5000) * 5000
  if (basePrice >= 50000) return Math.round(raw / 1000) * 1000
  if (basePrice >= 10000) return Math.round(raw / 500) * 500
  return Math.round(raw / 100) * 100
}

export const ITEMS = RAW_ITEMS.map((entry) => {
  const dossierEntry = ITEM_DOSSIERS[entry.id] || {}
  const storageSpec = STORAGE_SPECS_BY_ID[entry.id] || {
    storageLocation: 'showcase',
    realWidthCm: 40,
    realHeightCm: 50,
  }
  const imgPath = `./assets/items/${entry.id}.png`
  const realMaxCm =
    storageSpec.realMaxCm ??
    Math.max(storageSpec.realWidthCm || 0, storageSpec.realHeightCm || 0)
  const riskLevel = RISK_LEVEL_BY_ID[entry.id] || 'normal'
  return {
    ...entry,
    status: 'genuine',
    riskLevel,
    riskLabel: getRiskLabel(riskLevel),
    collectorCategory: COLLECTOR_CATEGORY_BY_ID[entry.id] || '미술품',
    displayType: DISPLAY_TYPE_BY_ID[entry.id] || 'pedestal',
    storageLocation: storageSpec.storageLocation,
    realWidthCm: storageSpec.realWidthCm,
    realHeightCm: storageSpec.realHeightCm,
    realMaxCm,
    imagePath: imgPath,
    image: imgPath,
    subtitle: dossierEntry.subtitle || '',
    dossier: dossierEntry.dossier || entry.description,
    appraisalValue: entry.basePrice,
    startingPrice: roundDefaultStart(entry.basePrice),
  }
})
