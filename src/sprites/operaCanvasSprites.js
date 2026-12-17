import { OPERA_PALETTE } from './pixelArt.js'

const P = OPERA_PALETTE

// === 4x4 바이어(Bayer) 디더링 매트릭스 (스포트라이트·벽등·사이렌용) ===
export const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

export function shouldDither(x, y, intensity) {
  if (intensity <= 0) return false
  if (intensity >= 1) return true
  const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16
  return intensity > threshold
}

// === 선명한 3x5 픽셀 비트맵 폰트 (팻말 번호, LOT 라벨, 전광판용) ===
const FONT_3X5 = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  // 7x5 픽셀 녹스(₦) 글리프: 숫자(3x5)와 완전히 동일한 5px 높이·상하 기준선 + 뚜렷한 대각선(N) + 이중 가로줄(=)
  '₦': [
    '0110010',
    '1111111',
    '0101010',
    '1111111',
    '0100110',
  ],
  '$': ['010', '111', '110', '011', '111'],
  ',': ['00', '00', '00', '01', '10'],
  '.': ['000', '000', '000', '000', '010'],
  '/': ['001', '001', '010', '100', '100'],
  ':': ['000', '010', '000', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  '+': ['000', '010', '111', '010', '000'],
  '*': ['000', '101', '010', '101', '000'],
  '#': ['101', '111', '101', '111', '101'],
  '!': ['010', '010', '010', '000', '010'],
  ' ': ['00', '00', '00', '00', '00'],
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['111', '101', '101', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  P: ['111', '101', '111', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
}

export function measurePixelText(text, scale = 1) {
  const upper = String(text).toUpperCase()
  let width = 0
  for (let i = 0; i < upper.length; i += 1) {
    const glyph = FONT_3X5[upper[i]] || FONT_3X5[' ']
    width += glyph[0].length * scale
    if (i < upper.length - 1) width += scale
  }
  return width
}

export function drawPixelText(
  ctx,
  text,
  x,
  y,
  color = P.ivory,
  scale = 1,
  align = 'left',
) {
  const upper = String(text).toUpperCase()
  const totalWidth = measurePixelText(upper, scale)
  let cursorX = Math.round(x)
  if (align === 'center') cursorX = Math.round(x - totalWidth / 2)
  else if (align === 'right') cursorX = Math.round(x - totalWidth)
  const startY = Math.round(y)

  ctx.fillStyle = color
  for (let i = 0; i < upper.length; i += 1) {
    const glyph = FONT_3X5[upper[i]] || FONT_3X5[' ']
    const yOffset = glyph.length > 5 ? -Math.floor((glyph.length - 5) / 2) * scale : 0
    for (let gy = 0; gy < glyph.length; gy += 1) {
      const row = glyph[gy]
      for (let gx = 0; gx < row.length; gx += 1) {
        if (row[gx] === '1') {
          ctx.fillRect(
            cursorX + gx * scale,
            startY + yOffset + gy * scale,
            scale,
            scale,
          )
        }
      }
    }
    cursorX += (glyph[0].length + 1) * scale
  }
}

// === 픽셀 유틸리티 ===
export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function resolvePaletteColor(token, fallback) {
  switch (token) {
    case 'N':
      return P.dark0
    case 'S':
      return P.wood0
    case 'G':
      return P.gold1
    case 'I':
      return P.ivory
    case 'J':
      return P.jade
    case 'C':
      return P.velvet2
    default:
      return fallback
  }
}

/**
 * 32x32 밀도 높은 클래식 픽셀 아트 물품 렌더링 (무대 중앙 이젤 위 표시)
 * 8종 카테고리(painting, pottery, jewel, statue, watch, crown, book, sword)
 * + 각 물품 고유 팔레트 조합 반영
 * options.transparentBg === true 시 비-회화 물품의 어두운 사각 배경 보드를 생략
 */
export function drawDetailedItem32(ctx, item, x, y, options = {}) {
  const ox = Math.round(x)
  const oy = Math.round(y)
  const transparentBg = Boolean(options?.transparentBg)
  const pal = item?.spritePalette || {}
  const primary = resolvePaletteColor(pal.P, P.gold1)
  const secondary = resolvePaletteColor(pal.S, P.dark2)
  const accent = resolvePaletteColor(pal.A, P.velvet2)
  const hi = resolvePaletteColor(pal.H, P.gold2)
  const type = item?.spriteType || 'painting'

  if (type === 'painting') {
    // 화려한 금빛 바로크 액자 (32x32)
    px(ctx, ox, oy, 32, 32, P.dark0)
    px(ctx, ox + 1, oy + 1, 30, 30, P.gold0)
    px(ctx, ox + 2, oy + 2, 28, 28, P.gold1)
    px(ctx, ox + 3, oy + 3, 26, 26, P.wood0)
    // 모서리 금박 하이라이트
    px(ctx, ox + 1, oy + 1, 4, 2, P.gold2)
    px(ctx, ox + 27, oy + 1, 4, 2, P.gold2)
    px(ctx, ox + 1, oy + 29, 4, 2, P.gold2)
    px(ctx, ox + 27, oy + 29, 4, 2, P.gold2)
    // 캔버스 내부 풍경/인물 명화 묘사
    px(ctx, ox + 4, oy + 4, 24, 24, secondary)
    // 상단 하늘/배경 그라데이션 디더링
    for (let cy = 4; cy < 15; cy += 1) {
      for (let cx = 4; cx < 28; cx += 1) {
        if ((cx + cy) % 2 === 0 && cy < 11) {
          px(ctx, ox + cx, oy + cy, 1, 1, P.dark1)
        }
      }
    }
    // 달/빛 하이라이트
    px(ctx, ox + 20, oy + 7, 4, 4, P.gold2)
    px(ctx, ox + 21, oy + 8, 2, 2, P.ivory)
    // 산/건물 또는 초상 실루엣
    px(ctx, ox + 4, oy + 17, 24, 11, P.wood0)
    px(ctx, ox + 7, oy + 13, 8, 12, primary)
    px(ctx, ox + 9, oy + 11, 4, 3, hi)
    px(ctx, ox + 15, oy + 16, 10, 9, accent)
    px(ctx, ox + 17, oy + 14, 6, 4, primary)
    // 전경 물결/그림자 디테일
    px(ctx, ox + 6, oy + 23, 20, 2, P.dark1)
    px(ctx, ox + 9, oy + 25, 14, 1, P.gold1)
    return
  }

  // 비-회화 물품은 무대 이젤 등에서는 어두운 벨벳 전시 보드 배경을 깔고, 진열장(transparentBg)에서는 순수 스프라이트만 그림
  if (!transparentBg) {
    px(ctx, ox, oy, 32, 32, P.dark0)
    px(ctx, ox + 1, oy + 1, 30, 30, P.dark1)
    px(ctx, ox + 2, oy + 2, 28, 28, P.velvet0)
    // 외곽 미세 금테
    px(ctx, ox + 1, oy + 1, 30, 1, P.gold0)
    px(ctx, ox + 1, oy + 30, 30, 1, P.gold0)
    px(ctx, ox + 1, oy + 1, 1, 30, P.gold0)
    px(ctx, ox + 30, oy + 1, 1, 30, P.gold0)
  }

  if (type === 'pottery') {
    // 32x32 고려청자/백자/황금성배 도자기 실루엣
    px(ctx, ox + 11, oy + 5, 10, 2, P.dark0)
    px(ctx, ox + 12, oy + 6, 8, 2, primary)
    px(ctx, ox + 13, oy + 8, 6, 3, primary)
    px(ctx, ox + 10, oy + 11, 12, 3, primary)
    px(ctx, ox + 8, oy + 14, 16, 7, primary)
    px(ctx, ox + 10, oy + 21, 12, 4, primary)
    px(ctx, ox + 11, oy + 25, 10, 2, secondary)
    px(ctx, ox + 9, oy + 27, 14, 2, P.gold0)
    // 허리 문양 띠 & 광택 하이라이트
    px(ctx, ox + 9, oy + 16, 14, 3, accent)
    px(ctx, ox + 10, oy + 17, 12, 1, P.gold2)
    px(ctx, ox + 10, oy + 12, 2, 9, hi)
    px(ctx, ox + 11, oy + 13, 1, 6, P.ivory)
    // 그림자 측면
    px(ctx, ox + 21, oy + 14, 3, 7, P.dark1)
    px(ctx, ox + 19, oy + 21, 3, 4, P.dark1)
    return
  }

  if (type === 'jewel') {
    // 32x32 대형 보석 목걸이/반지/브로치
    // 금빛 사슬/고리
    px(ctx, ox + 9, oy + 5, 14, 1, P.gold1)
    px(ctx, ox + 8, oy + 6, 2, 5, P.gold0)
    px(ctx, ox + 22, oy + 6, 2, 5, P.gold0)
    // 다이아몬드 컷 보석 본체
    px(ctx, ox + 10, oy + 9, 12, 2, P.gold2)
    px(ctx, ox + 8, oy + 11, 16, 4, primary)
    px(ctx, ox + 7, oy + 14, 18, 3, primary)
    px(ctx, ox + 9, oy + 17, 14, 3, accent)
    px(ctx, ox + 11, oy + 20, 10, 3, accent)
    px(ctx, ox + 13, oy + 23, 6, 2, secondary)
    px(ctx, ox + 15, oy + 25, 2, 2, P.gold1)
    // 패싯 하이라이트
    px(ctx, ox + 10, oy + 12, 4, 3, hi)
    px(ctx, ox + 11, oy + 12, 2, 2, P.ivory)
    px(ctx, ox + 15, oy + 11, 2, 10, P.gold2)
    // 금 세공 테두리 점
    px(ctx, ox + 7, oy + 13, 1, 4, P.gold1)
    px(ctx, ox + 24, oy + 13, 1, 4, P.gold1)
    return
  }

  if (type === 'statue') {
    // 32x32 고전 조각상 / 천구의 / 체스 기물
    px(ctx, ox + 13, oy + 5, 6, 5, primary)
    px(ctx, ox + 14, oy + 6, 2, 3, hi)
    px(ctx, ox + 14, oy + 10, 4, 2, secondary)
    px(ctx, ox + 10, oy + 12, 12, 5, primary)
    px(ctx, ox + 11, oy + 17, 10, 5, primary)
    px(ctx, ox + 12, oy + 13, 2, 7, P.ivory)
    px(ctx, ox + 18, oy + 13, 3, 8, P.dark1)
    // 금빛 좌대 받침
    px(ctx, ox + 9, oy + 22, 14, 2, P.gold1)
    px(ctx, ox + 8, oy + 24, 16, 3, P.wood1)
    px(ctx, ox + 7, oy + 27, 18, 2, P.gold0)
    px(ctx, ox + 11, oy + 15, 10, 1, accent)
    return
  }

  if (type === 'watch') {
    // 32x32 클래식 금장 회중시계 / 나침반
    px(ctx, ox + 14, oy + 4, 4, 2, P.gold1)
    px(ctx, ox + 13, oy + 5, 1, 3, P.gold0)
    px(ctx, ox + 18, oy + 5, 1, 3, P.gold0)
    px(ctx, ox + 15, oy + 7, 2, 2, P.gold2)
    // 원형 시계 케이스
    px(ctx, ox + 10, oy + 9, 12, 18, primary)
    px(ctx, ox + 8, oy + 11, 16, 14, primary)
    px(ctx, ox + 7, oy + 13, 18, 10, primary)
    // 시계 문자판
    px(ctx, ox + 11, oy + 11, 10, 14, P.ivory)
    px(ctx, ox + 9, oy + 13, 14, 10, P.ivory)
    // 시침/분침 및 눈금
    px(ctx, ox + 15, oy + 12, 2, 6, P.dark0)
    px(ctx, ox + 16, oy + 17, 5, 2, accent)
    px(ctx, ox + 15, oy + 17, 2, 2, P.gold1)
    px(ctx, ox + 15, oy + 23, 2, 1, P.dark1)
    px(ctx, ox + 10, oy + 17, 1, 2, P.dark1)
    px(ctx, ox + 21, oy + 17, 1, 2, P.dark1)
    return
  }

  if (type === 'crown') {
    // 32x32 왕관 / 티아라 / 훈장
    px(ctx, ox + 6, oy + 22, 20, 4, P.gold0)
    px(ctx, ox + 7, oy + 20, 18, 3, primary)
    // 5개 왕관 뾰족 장식
    px(ctx, ox + 6, oy + 11, 3, 10, primary)
    px(ctx, ox + 11, oy + 13, 3, 8, primary)
    px(ctx, ox + 14, oy + 8, 4, 13, primary)
    px(ctx, ox + 18, oy + 13, 3, 8, primary)
    px(ctx, ox + 23, oy + 11, 3, 10, primary)
    // 왕관 꼭대기 보석 & 밴드 보석
    px(ctx, ox + 15, oy + 6, 2, 2, P.gold2)
    px(ctx, ox + 7, oy + 9, 2, 2, P.ivory)
    px(ctx, ox + 23, oy + 9, 2, 2, P.ivory)
    px(ctx, ox + 15, oy + 14, 2, 3, accent)
    px(ctx, ox + 9, oy + 21, 3, 2, accent)
    px(ctx, ox + 15, oy + 21, 2, 2, hi)
    px(ctx, ox + 20, oy + 21, 3, 2, accent)
    return
  }

  if (type === 'book') {
    // 32x32 고서적 / 필사본 / 인장함
    px(ctx, ox + 7, oy + 6, 18, 20, primary)
    px(ctx, ox + 8, oy + 7, 16, 18, secondary)
    px(ctx, ox + 7, oy + 6, 3, 20, P.wood0)
    // 금박 모서리 & 중앙 문장
    px(ctx, ox + 10, oy + 7, 14, 1, P.gold1)
    px(ctx, ox + 10, oy + 24, 14, 1, P.gold1)
    px(ctx, ox + 23, oy + 7, 1, 18, P.gold1)
    px(ctx, ox + 14, oy + 11, 6, 6, P.gold1)
    px(ctx, ox + 15, oy + 12, 4, 4, accent)
    px(ctx, ox + 16, oy + 13, 2, 2, P.gold2)
    // 하단 양피지 페이지 두께
    px(ctx, ox + 8, oy + 26, 17, 2, P.ivory)
    px(ctx, ox + 9, oy + 27, 15, 1, P.gold0)
    return
  }

  // sword (장식검 / 의전 단검)
  for (let i = 0; i < 15; i += 1) {
    px(ctx, ox + 24 - i, oy + 6 + i, 2, 2, P.ivory)
    px(ctx, ox + 25 - i, oy + 7 + i, 1, 2, P.gold2)
  }
  // 칼날 끝
  px(ctx, ox + 25, oy + 5, 2, 2, P.ivory)
  // 십자 가드(코등이)
  px(ctx, ox + 8, oy + 17, 9, 2, P.gold1)
  px(ctx, ox + 11, oy + 18, 3, 3, accent)
  // 손잡이 & 폼멜
  px(ctx, ox + 7, oy + 21, 4, 4, P.wood1)
  px(ctx, ox + 6, oy + 24, 3, 3, P.gold2)
}

/**
 * 진열장 전용 투명 배경 물품 스프라이트 렌더링
 * - 어두운 사각 배경 보드/테두리 없이 순수 도트 물품 픽셀만 추출
 * - 실제 픽셀 바운딩 박스를 정수 크롭해 가로 정중앙, 바닥 끝선이 캔버스 최하단에 딱 닿도록 정렬
 */
export function renderCabinetItemToCanvas(canvas, item) {
  if (!canvas || !item) return
  const off = document.createElement('canvas')
  off.width = 32
  off.height = 32
  const offCtx = off.getContext('2d')
  if (!offCtx) return
  offCtx.imageSmoothingEnabled = false
  offCtx.clearRect(0, 0, 32, 32)
  drawDetailedItem32(offCtx, item, 0, 0, { transparentBg: true })

  const { data } = offCtx.getImageData(0, 0, 32, 32)
  let minX = 32
  let minY = 32
  let maxX = -1
  let maxY = -1

  for (let py = 0; py < 32; py += 1) {
    for (let pxIdx = 0; pxIdx < 32; pxIdx += 1) {
      if (data[(py * 32 + pxIdx) * 4 + 3] > 0) {
        if (pxIdx < minX) minX = pxIdx
        if (pxIdx > maxX) maxX = pxIdx
        if (py < minY) minY = py
        if (py > maxY) maxY = py
      }
    }
  }

  if (maxX < minX || maxY < minY) return

  const bw = maxX - minX + 1
  const bh = maxY - minY + 1
  const size = Math.max(bw, bh)

  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, size, size)

  const destX = Math.floor((size - bw) / 2)
  const destY = size - bh
  ctx.drawImage(off, minX, minY, bw, bh, destX, destY, bw, bh)
}

// 무대 진열 장치 위 폴백 물품 스프라이트 캐시 (매 프레임 오프스크린 생성 방지)
const stageSpriteCache = new Map()

/**
 * 무대 중앙 진열 장치(easel / velvet_dome / pedestal / turntable) 위에
 * 투명 배경 물품 픽셀 스프라이트를 바닥 기준선(bottomY)에 정확히 맞춰 렌더링
 */
export function drawStageFallbackItem(ctx, item, cx, bottomY, targetSize = 28) {
  if (!item) return
  const pal = item.spritePalette || {}
  const cacheKey = `${item.id || item.spriteType}:${item.spriteType}:${pal.P || ''}:${pal.S || ''}:${pal.A || ''}:${pal.H || ''}`

  let spriteCanvas = stageSpriteCache.get(cacheKey)
  if (!spriteCanvas && typeof document !== 'undefined') {
    spriteCanvas = document.createElement('canvas')
    renderCabinetItemToCanvas(spriteCanvas, item)
    stageSpriteCache.set(cacheKey, spriteCanvas)
  }
  if (!spriteCanvas || spriteCanvas.width === 0 || spriteCanvas.height === 0) {
    return
  }

  const drawSize = Math.round(targetSize)
  const drawX = Math.round(cx - drawSize / 2)
  const drawY = Math.round(bottomY - drawSize)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(spriteCanvas, drawX, drawY, drawSize, drawSize)
}

/**
 * 턱시도 경매 진행자 (단상 뒤, 3가지 포즈: idle / raise / strike)
 */
export function drawAuctioneer(ctx, cx, podiumTopY, pose = 'idle') {
  const x = Math.round(cx)
  const y = Math.round(podiumTopY)

  // 몸통 (턱시도)
  px(ctx, x - 5, y - 10, 10, 10, P.dark0)
  px(ctx, x - 4, y - 9, 8, 9, P.dark1)
  // 하얀 셔츠 V라인 & 나비넥타이
  px(ctx, x - 1, y - 9, 2, 5, P.ivory)
  px(ctx, x - 2, y - 9, 4, 1, P.dark0)
  px(ctx, x - 1, y - 9, 2, 1, P.velvet2)

  // 머리 & 얼굴 (은은한 조명 아래)
  px(ctx, x - 2, y - 16, 5, 5, P.ivory)
  px(ctx, x - 3, y - 17, 6, 2, P.dark1) // 머리카락
  px(ctx, x - 3, y - 16, 1, 3, P.dark1)
  px(ctx, x + 2, y - 16, 1, 2, P.dark1)
  // 그림자 눈매
  px(ctx, x - 1, y - 14, 1, 1, P.dark0)
  px(ctx, x + 1, y - 14, 1, 1, P.dark0)

  // 팔과 경매 망치 포즈
  if (pose === 'surrender') {
    // 경찰 제압 시 양손을 머리 위로 번쩍 든 항복 포즈
    px(ctx, x - 7, y - 18, 2, 10, P.dark1)
    px(ctx, x - 7, y - 20, 2, 2, P.ivory)
    px(ctx, x + 5, y - 18, 2, 10, P.dark1)
    px(ctx, x + 5, y - 20, 2, 2, P.ivory)
  } else if (pose === 'raise') {
    // "한 번...", "두 번..." 시 오른팔을 높이 들어 망치를 듦
    px(ctx, x - 7, y - 15, 2, 7, P.dark1)
    px(ctx, x - 8, y - 17, 2, 2, P.ivory)
    // 망치 손잡이 + 금빛 망치 머리
    px(ctx, x - 8, y - 21, 1, 5, P.wood1)
    px(ctx, x - 10, y - 23, 5, 2, P.gold2)
    px(ctx, x - 9, y - 21, 3, 1, P.gold0)
  } else if (pose === 'strike') {
    // "낙찰!" 망치 내려치기 + 금빛 타격 불꽃
    px(ctx, x - 7, y - 7, 3, 4, P.dark1)
    px(ctx, x - 8, y - 3, 4, 2, P.gold2)
    px(ctx, x - 6, y - 2, 2, 2, P.wood1)
    // 임팩트 픽셀 스파크
    px(ctx, x - 10, y - 4, 1, 1, P.gold2)
    px(ctx, x - 9, y - 6, 1, 1, P.ivory)
    px(ctx, x - 4, y - 5, 1, 1, P.gold2)
  } else {
    // 평상시 대기 포즈
    px(ctx, x - 6, y - 9, 2, 6, P.dark1)
    px(ctx, x - 6, y - 3, 2, 2, P.ivory)
    px(ctx, x + 4, y - 9, 2, 6, P.dark1)
  }
}

/**
 * 무대 위 정장 진행 요원 (경매대 뒤 2명, 이젤 양옆 2명)
 * surrender === true 시 양손을 머리 위로 번쩍 든 항복 포즈
 */
export function drawStageStaff(
  ctx,
  cx,
  floorY,
  height = 22,
  facing = 'front',
  surrender = false,
) {
  const x = Math.round(cx)
  const y = Math.round(floorY)
  const legH = Math.round(height * 0.42)
  const torsoH = Math.round(height * 0.36)

  // 다리
  px(ctx, x - 2, y - legH, 2, legH, P.dark0)
  px(ctx, x + 1, y - legH, 2, legH, P.dark0)
  // 정장 상의
  px(ctx, x - 3, y - legH - torsoH, 7, torsoH, P.dark1)
  px(ctx, x - 2, y - legH - torsoH, 5, torsoH, P.dark2)
  // 셔츠/넥타이 포인트
  px(ctx, x, y - legH - torsoH, 1, 4, P.ivory)
  // 머리
  const headY = y - legH - torsoH - 5
  px(ctx, x - 2, headY, 4, 4, P.ivory)
  px(ctx, x - 2, headY - 1, 4, 2, facing === 'right' ? P.wood1 : P.dark0)

  if (surrender) {
    // 양손을 머리 위로 번쩍 드는 항복 포즈
    const armTop = headY - 4
    px(ctx, x - 5, armTop + 2, 2, 7, P.dark1)
    px(ctx, x - 5, armTop, 2, 2, P.ivory)
    px(ctx, x + 4, armTop + 2, 2, 7, P.dark1)
    px(ctx, x + 4, armTop, 2, 2, P.ivory)
  } else if (facing === 'left') {
    px(ctx, x - 3, headY + 6, 2, 4, P.ivory)
  } else if (facing === 'right') {
    px(ctx, x + 3, headY + 6, 2, 4, P.ivory)
  }
}

/**
 * 무대 위 픽셀 경찰 (어두운 남색 제복 + 경찰모 + 달리기/제압 포즈)
 */
export function drawPoliceOfficer(
  ctx,
  cx,
  floorY,
  { facing = 'right', running = false, stride = 0, aiming = false } = {},
) {
  const x = Math.round(cx)
  const y = Math.round(floorY)
  const dir = facing === 'right' ? 1 : -1

  // 다리 (달릴 때는 2프레임 스트라이드, 제압 시 안정적인 스탠스)
  if (running) {
    const legShift = stride % 2 === 0 ? 2 : -1
    px(ctx, x - 2 - legShift, y - 9, 2, 9, P.dark0)
    px(ctx, x + 1 + legShift, y - 9, 2, 8, P.dark1)
  } else {
    px(ctx, x - 3, y - 9, 2, 9, P.dark0)
    px(ctx, x + 1, y - 9, 2, 9, P.dark0)
  }

  // 어두운 남색 제복 상의 (#18171C + #3A6EA5 제복 라인 & 어깨 견장)
  px(ctx, x - 4, y - 18, 8, 9, P.dark0)
  px(ctx, x - 3, y - 17, 6, 8, P.dark1)
  px(ctx, x - 3, y - 17, 6, 2, P.sirenBlue) // 제복 어깨/칼라 포인트
  px(ctx, x - 3, y - 11, 6, 1, P.dark0) // 벨트
  px(ctx, x, y - 11, 1, 1, P.gold1) // 벨트 버클
  px(ctx, x + dir * 1, y - 15, 2, 1, P.gold2) // 가슴 금빛 경찰 배지

  // 머리 & 경찰모 (챙 있는 제복 모자)
  px(ctx, x - 2, y - 22, 4, 4, P.ivory)
  px(ctx, x - 3, y - 25, 6, 3, P.dark0)
  px(ctx, x - 2, y - 24, 4, 2, P.sirenBlue) // 경찰모 상단 남색 띠
  px(ctx, x, y - 24, 1, 1, P.gold2) // 모자 중앙 휘장
  // 모자 챙 (바라보는 방향)
  px(ctx, dir > 0 ? x - 2 : x - 4, y - 22, 6, 1, P.dark0)

  // 제압 포즈: 손전등을 앞으로 뻗어 비춤
  if (aiming) {
    const armX = dir > 0 ? x + 3 : x - 7
    px(ctx, armX, y - 16, 4, 2, P.dark1)
    px(ctx, dir > 0 ? x + 6 : x - 8, y - 16, 2, 2, P.ivory)
    // 손전등 본체
    px(ctx, dir > 0 ? x + 7 : x - 9, y - 16, 2, 2, P.gold1)
  } else if (running) {
    const swing = stride % 2 === 0 ? 1 : -1
    px(ctx, x - 5, y - 16 + swing, 2, 5, P.dark1)
    px(ctx, x + 3, y - 16 - swing, 2, 5, P.dark1)
  }
}

/**
 * 경찰이 비추는 좁고 깔끔한 흰색(#E8DFC8) 픽셀 손전등 빛줄기 (바이어 디더링)
 */
export function drawFlashlightBeam(ctx, x0, y0, x1, y1) {
  const dx = x1 - x0
  const dy = y1 - y0
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)))

  for (let s = 2; s <= steps; s += 1) {
    const t = s / steps
    const cx = x0 + dx * t
    const cy = y0 + dy * t
    // 좁고 깔끔한 원뿔 폭 (시작 1px -> 끝 7px)
    const halfWidth = 1 + t * 5.5
    const nx = -dy / steps
    const ny = dx / steps

    for (let w = -Math.ceil(halfWidth); w <= Math.ceil(halfWidth); w += 1) {
      const pxX = Math.round(cx + nx * w)
      const pxY = Math.round(cy + ny * w)
      const edgeFade = 1 - Math.abs(w) / (halfWidth + 0.3)
      const distFade = 1 - t * 0.45
      const intensity = edgeFade * distFade * 0.58
      if (shouldDither(pxX, pxY, intensity)) {
        ctx.fillStyle = P.ivory
        ctx.fillRect(pxX, pxY, 1, 1)
      }
    }
  }
}

// === 경찰 제압 대사 "움직이지 마!" 전용 선명한 7x7 한글 픽셀 글리프 ===
const KR_GLYPHS_7X7 = {
  움: [
    '.11111.',
    '1.....1',
    '.11111.',
    '1111111',
    '...1...',
    '1111111',
    '1.111.1',
  ],
  직: [
    '1111.1.',
    '..1..1.',
    '.1.1.1.',
    '1...11.',
    '111111.',
    '.....1.',
    '.....1.',
  ],
  이: [
    '.11..1.',
    '1..1.1.',
    '1..1.1.',
    '1..1.1.',
    '.11..1.',
    '.....1.',
    '.....1.',
  ],
  지: [
    '1111.1.',
    '..1..1.',
    '.1.1.1.',
    '1...11.',
    '.....1.',
    '.....1.',
    '.....1.',
  ],
  마: [
    '1111.1.',
    '1..1.1.',
    '1..1.11',
    '1..1.1.',
    '1111.1.',
    '.....1.',
    '.....1.',
  ],
  '!': [
    '.1.',
    '.1.',
    '.1.',
    '.1.',
    '.1.',
    '...',
    '.1.',
  ],
  ' ': [
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
  ],
}

/**
 * 선두 경찰 머리 위에 띄우는 선명한 픽셀 말풍선 "움직이지 마!"
 */
export function drawPoliceCalloutBubble(ctx, anchorX, anchorY) {
  const chars = ['움', '직', '이', '지', ' ', '마', '!']
  const gap = 1
  const textW = chars.reduce(
    (sum, ch, idx) =>
      sum + KR_GLYPHS_7X7[ch][0].length + (idx < chars.length - 1 ? gap : 0),
    0,
  )

  const bubW = textW + 10
  const bubH = 13
  const bubX = Math.max(8, Math.min(480 - bubW - 8, Math.round(anchorX - bubW / 2)))
  const bubY = Math.max(10, Math.round(anchorY - bubH - 4))

  // 픽셀 말풍선 외곽 (#0D0E12) + 크림슨 내부 테두리 (#C94A4A) + 웜 아이보리 배경 (#E8DFC8)
  px(ctx, bubX + 1, bubY + 1, bubW, bubH, P.dark0)
  px(ctx, bubX - 1, bubY - 1, bubW + 2, bubH + 2, P.dark0)
  px(ctx, bubX, bubY, bubW, bubH, P.sirenRed)
  px(ctx, bubX + 1, bubY + 1, bubW - 2, bubH - 2, P.ivory)

  // 말풍선 꼬리
  const tailX = Math.max(bubX + 4, Math.min(bubX + bubW - 6, Math.round(anchorX)))
  px(ctx, tailX, bubY + bubH, 2, 2, P.ivory)
  px(ctx, tailX - 1, bubY + bubH, 1, 2, P.dark0)
  px(ctx, tailX + 2, bubY + bubH, 1, 2, P.dark0)

  // 한글 픽셀 글리프 렌더링
  let cursorX = bubX + 5
  const startY = bubY + 3
  ctx.fillStyle = P.dark0
  for (const ch of chars) {
    const glyph = KR_GLYPHS_7X7[ch]
    for (let gy = 0; gy < glyph.length; gy += 1) {
      const row = glyph[gy]
      for (let gx = 0; gx < row.length; gx += 1) {
        if (row[gx] === '1') {
          ctx.fillRect(cursorX + gx, startY + gy, 1, 1)
        }
      }
    }
    cursorX += glyph[0].length + gap
  }
}

/**
 * 무대 중앙 오른쪽: 천 덮인 보조 전시 테이블 + 작은 골동품(흉상, 화병, 촛대)
 */
export function drawExhibitionTable(ctx, x, floorY) {
  const ox = Math.round(x)
  const fy = Math.round(floorY)

  // 테이블 본체 (천이 바닥까지 드리워짐)
  px(ctx, ox, fy - 16, 32, 16, P.dark1)
  px(ctx, ox + 1, fy - 15, 30, 14, P.velvet0)
  // 천 주름 명암
  for (let i = 3; i < 30; i += 5) {
    px(ctx, ox + i, fy - 14, 2, 13, P.dark2)
  }
  // 테이블 상판 금빛 엣지
  px(ctx, ox - 1, fy - 16, 34, 2, P.gold0)
  px(ctx, ox, fy - 16, 32, 1, P.gold1)

  // 소품 1: 고전 대리석 흉상 (왼쪽)
  px(ctx, ox + 3, fy - 24, 5, 4, P.ivory)
  px(ctx, ox + 4, fy - 25, 3, 1, P.gold2)
  px(ctx, ox + 2, fy - 20, 7, 3, P.ivory)
  px(ctx, ox + 3, fy - 17, 5, 1, P.gold0)

  // 소품 2: 작은 화병 (중앙)
  px(ctx, ox + 14, fy - 21, 4, 5, P.jade)
  px(ctx, ox + 15, fy - 23, 2, 2, P.jade)
  px(ctx, ox + 15, fy - 20, 1, 3, P.ivory)

  // 소품 3: 금빛 촛대 (오른쪽)
  px(ctx, ox + 24, fy - 23, 2, 7, P.gold1)
  px(ctx, ox + 22, fy - 22, 6, 1, P.gold1)
  px(ctx, ox + 23, fy - 17, 4, 1, P.gold0)
  // 작은 촛불 픽셀
  px(ctx, ox + 22, fy - 24, 1, 2, P.gold2)
  px(ctx, ox + 25, fy - 25, 1, 2, P.gold2)
  px(ctx, ox + 27, fy - 24, 1, 2, P.gold2)
}

/**
 * 무대 오른쪽: 이동식 스탠드 위의 실시간 디지털 전광판
 */
export function drawDigitalBoard(
  ctx,
  x,
  floorY,
  { lotLabel, priceLabel, countdownPct, urgentPhase, frameTick },
) {
  const bx = Math.round(x)
  const fy = Math.round(floorY)
  const bw = 54
  const bh = 25
  const by = fy - 42

  // 이동식 스탠드 다리 & 바퀴
  px(ctx, bx + 25, by + bh, 4, 14, P.dark2)
  px(ctx, bx + 26, by + bh, 2, 14, P.ivory)
  px(ctx, bx + 12, fy - 3, 30, 2, P.dark2)
  px(ctx, bx + 13, fy - 1, 3, 2, P.dark0)
  px(ctx, bx + 38, fy - 1, 3, 2, P.dark0)

  // 전광판 프레임 ("한 번...", "두 번..." 진입 시 테두리 은은하게 깜빡임)
  const blinkOn = Math.floor(frameTick / 14) % 2 === 0
  let borderColor = P.gold0
  if (urgentPhase === 'twice') {
    borderColor = blinkOn ? P.sirenRed : P.gold1
  } else if (urgentPhase === 'once') {
    borderColor = blinkOn ? P.gold2 : P.gold0
  } else if (urgentPhase === 'sold') {
    borderColor = P.jade
  }

  px(ctx, bx - 1, by - 1, bw + 2, bh + 2, P.dark0)
  px(ctx, bx, by, bw, bh, borderColor)
  px(ctx, bx + 1, by + 1, bw - 2, bh - 2, P.dark0)
  px(ctx, bx + 2, by + 2, bw - 4, bh - 4, P.dark1)

  // 라인 1: 출품 번호 (예: LOT 1/3)
  drawPixelText(ctx, lotLabel, bx + bw / 2, by + 4, P.gold1, 1, 'center')

  // 라인 2: 실시간 현재 최고 입찰가 (예: $14,200)
  const priceScale = priceLabel.length >= 8 ? 1 : 1
  drawPixelText(
    ctx,
    priceLabel,
    bx + bw / 2,
    by + 12,
    P.ivory,
    priceScale,
    'center',
  )

  // 전광판 내부 하단 카운트다운 픽셀 바
  const barW = bw - 8
  const fillW = Math.round(barW * Math.max(0, Math.min(1, countdownPct)))
  px(ctx, bx + 4, by + bh - 4, barW, 2, P.dark0)
  const barColor =
    urgentPhase === 'twice'
      ? P.sirenRed
      : urgentPhase === 'sold'
        ? P.jade
        : P.gold1
  if (fillW > 0) {
    px(ctx, bx + 4, by + bh - 4, fillW, 2, barColor)
  }
}

/**
 * 전경·중경 익명 관중 뒷모습 1명 렌더링 (입찰 시 팻말 들기 + 금액 말풍선)
 */
export function drawAudiencePerson(ctx, person, activeBid) {
  const cx = Math.round(person.x)
  const by = Math.round(person.y)
  const s = person.scale

  const headW = Math.max(5, Math.round(7 * s))
  const headH = Math.max(5, Math.round(7 * s))
  const shW = Math.max(11, Math.round(17 * s))
  const shH = Math.max(7, Math.round(11 * s))

  const headTop = by - shH - headH + 1

  // 의자 등받이 벨벳 테두리 (맨 뒷열 근처에 은은한 좌석감)
  if (s >= 1.1) {
    px(ctx, cx - Math.round(shW * 0.56), by - shH + 4, Math.round(shW * 1.12), shH - 2, P.velvet0)
  }

  // 정장 어깨
  px(ctx, cx - Math.floor(shW / 2), by - shH, shW, shH, P.dark0)
  px(
    ctx,
    cx - Math.floor(shW / 2) + 1,
    by - shH + 1,
    shW - 2,
    shH - 1,
    person.suitColor,
  )
  // 어깨 상단 무대 빛 반사(림라이트)
  px(
    ctx,
    cx - Math.floor(shW / 2) + 2,
    by - shH + 1,
    shW - 4,
    1,
    person.suitHighlight,
  )

  // 뒷통수 & 헤어 스타일 변형
  const hx = cx - Math.floor(headW / 2)
  px(ctx, hx - 1, headTop, headW + 2, headH, P.dark0)
  px(ctx, hx, headTop, headW, headH, person.hairColor)
  // 머리 상단 은은한 하이라이트
  px(ctx, hx + 1, headTop + 1, Math.max(2, headW - 2), 1, person.hairHighlight)
  // 긴 머리 변형
  if (person.longHair) {
    px(ctx, hx - 1, headTop + 3, headW + 2, Math.round(headH * 0.75), person.hairColor)
  }

  // === 입찰 시: 팔을 번쩍 들어 번호 팻말 + 위쪽 픽셀 말풍선 표시 ===
  if (activeBid) {
    const progress = activeBid.progress // 0 -> 1 over 1400ms
    const liftFactor =
      progress < 0.14
        ? progress / 0.14
        : progress > 0.85
          ? (1 - progress) / 0.15
          : 1
    const liftPx = Math.round(liftFactor * Math.max(9, Math.round(12 * s)))

    const armX = cx + Math.floor(shW / 2) - 2
    const armTopY = by - shH - liftPx

    // 들어 올린 정장 팔 & 손
    px(ctx, armX, armTopY + 3, 2, liftPx + 2, person.suitColor)
    px(ctx, armX, armTopY + 2, 2, 2, P.ivory)

    // 흰색 사각 경매 팻말 + 번호 (예: 72, 108, 241)
    const paddleNum = person.paddle || '72'
    const numW = measurePixelText(paddleNum, 1)
    const padW = Math.max(11, numW + 4)
    const padH = 9
    const padX = Math.round(armX - padW / 2 + 1)
    const padY = armTopY - padH + 1

    // 팻말 손잡이 막대
    px(ctx, armX, armTopY, 1, 4, P.wood1)
    // 팻말 본체 (#E8DFC8)
    px(ctx, padX - 1, padY - 1, padW + 2, padH + 2, P.dark0)
    px(ctx, padX, padY, padW, padH, P.ivory)
    drawPixelText(ctx, paddleNum, padX + padW / 2, padY + 2, P.dark0, 1, 'center')

    // 팻말 바로 위 금액 말풍선 (예: $4,500)
    if (liftFactor > 0.35) {
      const bidText = activeBid.priceText
      const textW = measurePixelText(bidText, 1)
      const bubW = textW + 8
      const bubH = 11
      const bubX = Math.max(
        6,
        Math.min(480 - bubW - 6, Math.round(padX + padW / 2 - bubW / 2)),
      )
      const bubY = Math.max(6, padY - bubH - 3)

      // 그림자 + 테두리 + 웜 아이보리 말풍선
      px(ctx, bubX + 1, bubY + 1, bubW, bubH, P.dark0)
      px(ctx, bubX - 1, bubY - 1, bubW + 2, bubH + 2, P.dark0)
      px(ctx, bubX, bubY, bubW, bubH, P.gold1)
      px(ctx, bubX + 1, bubY + 1, bubW - 2, bubH - 2, P.ivory)
      // 말풍선 꼬리 픽셀
      const tailX = Math.max(bubX + 3, Math.min(bubX + bubW - 5, padX + Math.floor(padW / 2)))
      px(ctx, tailX, bubY + bubH, 2, 2, P.ivory)
      px(ctx, tailX - 1, bubY + bubH, 1, 2, P.dark0)
      px(ctx, tailX + 2, bubY + bubH, 1, 2, P.dark0)

      drawPixelText(ctx, bidText, bubX + bubW / 2, bubY + 3, P.dark0, 1, 'center')
    }
  }
}
