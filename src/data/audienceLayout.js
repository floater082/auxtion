// 오페라 극장 480x270 1점 투시 객석 & 3층 발코니 익명 관중 입찰 좌석 매핑
// 각 좌석은 고유 번호 팻말(예: 72, 108, 241)과 캔버스 좌표를 가짐 (이름 없음)

export const AUDIENCE_BIDDER_SEATS = [
  // 좌측 3층 발코니 VIP (3석)
  { id: 'balcony-l-1', section: 'left-balcony', paddle: '12', x: 58, y: 122, scale: 0.78 },
  { id: 'balcony-l-2', section: 'left-balcony', paddle: '19', x: 46, y: 84, scale: 0.72 },
  { id: 'balcony-l-3', section: 'left-balcony', paddle: '24', x: 38, y: 48, scale: 0.68 },

  // 우측 3층 발코니 VIP (3석)
  { id: 'balcony-r-1', section: 'right-balcony', paddle: '31', x: 422, y: 122, scale: 0.78 },
  { id: 'balcony-r-2', section: 'right-balcony', paddle: '38', x: 434, y: 84, scale: 0.72 },
  { id: 'balcony-r-3', section: 'right-balcony', paddle: '45', x: 442, y: 48, scale: 0.68 },

  // 1층 객석 앞줄 (무대 가까이, Row 0)
  { id: 'floor-0-1', section: 'floor', paddle: '54', x: 118, y: 173, scale: 0.76 },
  { id: 'floor-0-2', section: 'floor', paddle: '67', x: 176, y: 172, scale: 0.76 },
  { id: 'floor-0-3', section: 'floor', paddle: '83', x: 240, y: 172, scale: 0.76 },
  { id: 'floor-0-4', section: 'floor', paddle: '91', x: 304, y: 172, scale: 0.76 },
  { id: 'floor-0-5', section: 'floor', paddle: '104', x: 362, y: 173, scale: 0.76 },

  // 1층 객석 중경 1 (Row 1)
  { id: 'floor-1-1', section: 'floor', paddle: '108', x: 96, y: 186, scale: 0.88 },
  { id: 'floor-1-2', section: 'floor', paddle: '117', x: 158, y: 185, scale: 0.88 },
  { id: 'floor-1-3', section: 'floor', paddle: '129', x: 214, y: 185, scale: 0.88 },
  { id: 'floor-1-4', section: 'floor', paddle: '142', x: 274, y: 185, scale: 0.88 },
  { id: 'floor-1-5', section: 'floor', paddle: '156', x: 334, y: 185, scale: 0.88 },
  { id: 'floor-1-6', section: 'floor', paddle: '168', x: 390, y: 186, scale: 0.88 },

  // 1층 객석 중경 2 (Row 2)
  { id: 'floor-2-1', section: 'floor', paddle: '72', x: 122, y: 202, scale: 1.0 },
  { id: 'floor-2-2', section: 'floor', paddle: '184', x: 194, y: 201, scale: 1.0 },
  { id: 'floor-2-3', section: 'floor', paddle: '241', x: 266, y: 201, scale: 1.0 },
  { id: 'floor-2-4', section: 'floor', paddle: '215', x: 342, y: 202, scale: 1.0 },

  // 1층 객석 전경 (Row 3 - 크게 보이는 앞쪽 입찰자)
  { id: 'floor-3-1', section: 'floor', paddle: '77', x: 74, y: 222, scale: 1.16 },
  { id: 'floor-3-2', section: 'floor', paddle: '199', x: 226, y: 220, scale: 1.16 },
  { id: 'floor-3-3', section: 'floor', paddle: '263', x: 382, y: 222, scale: 1.16 },
]

export const ALL_AUDIENCE_SEATS = AUDIENCE_BIDDER_SEATS

export const AUDIENCE_SEAT_MAP = Object.fromEntries(
  AUDIENCE_BIDDER_SEATS.map((seat) => [seat.id, seat]),
)
