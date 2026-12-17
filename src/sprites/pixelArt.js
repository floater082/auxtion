// 클래식 오페라 극장 픽셀 팔레트 및 상단 바 12x12 픽셀 아이콘 데이터

export const OPERA_PALETTE = {
  // 암부/그림자
  dark0: '#0D0E12',
  dark1: '#18171C',
  dark2: '#272226',
  // 벨벳 커튼/경고
  velvet0: '#3D1419',
  velvet1: '#6E1F26',
  velvet2: '#B8353B',
  // 원목/발코니 벽면
  wood0: '#36271E',
  wood1: '#5C4330',
  // 앤틱 골드/조명
  gold0: '#8F6B32',
  gold1: '#C99D4E',
  gold2: '#F0CE86',
  // 웜 아이보리/팻말/텍스트
  ivory: '#E8DFC8',
  // 안전/망꾼 포인트
  jade: '#4E8C7D',
  // 경찰 단속 사이렌 포인트
  sirenRed: '#C94A4A',
  sirenBlue: '#3A6EA5',
}

// 기존 아이템 스프라이트 토큰 호환 맵 (N, S, G, I, J, C)
export const PALETTE = {
  N: OPERA_PALETTE.dark0,
  S: OPERA_PALETTE.wood0,
  G: OPERA_PALETTE.gold1,
  I: OPERA_PALETTE.ivory,
  J: OPERA_PALETTE.jade,
  C: OPERA_PALETTE.velvet2,
}

// === 상단 바 12x12 픽셀 아이콘 (망꾼 눈, 스피커 ON/OFF) ===
export const ICON_EYE = [
  '............',
  '............',
  '...CCCCCC...',
  '..C......C..',
  '.C..CCCC..C.',
  'C..CCNNCC..C',
  'C..CCNNCC..C',
  '.C..CCCC..C.',
  '..C......C..',
  '...CCCCCC...',
  '............',
  '............',
]

export const ICON_SPEAKER_ON = [
  '............',
  '.....II.....',
  '....III..G..',
  '..IIIII...G.',
  '..IIIII.G.G.',
  '..IIIII.G.G.',
  '..IIIII.G.G.',
  '..IIIII...G.',
  '....III..G..',
  '.....II.....',
  '............',
  '............',
]

export const ICON_SPEAKER_OFF = [
  '............',
  '.....II.....',
  '....III.....',
  '..IIIII.C.C.',
  '..IIIII..C..',
  '..IIIII.C.C.',
  '..IIIII.....',
  '..IIIII.....',
  '....III.....',
  '.....II.....',
  '............',
  '............',
]
