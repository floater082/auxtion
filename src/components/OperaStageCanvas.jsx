import { useEffect, useRef } from 'react'
import { AUDIENCE_BIDDER_SEATS } from '../data/audienceLayout.js'
import { GAVEL_DURATION_MS, getAuctioneerStatus } from '../logic/aiBidding.js'
import {
  INITIAL_CASH,
  ITEMS_PER_NIGHT,
  formatMoney,
} from '../logic/auctionEngine.js'
import {
  AUCTION_TURNTABLE_SURFACE_RATIO,
  getAuctionStageItemBox,
} from '../logic/itemSizing.js'
import { OPERA_PALETTE } from '../sprites/pixelArt.js'
import { getLoadedItemImage } from './ItemArtwork.jsx'
import {
  drawAuctioneer,
  drawAudiencePerson,
  drawDigitalBoard,
  drawExhibitionTable,
  drawFlashlightBeam,
  drawPixelText,
  drawPoliceCalloutBubble,
  drawPoliceOfficer,
  drawStageFallbackItem,
  drawStageStaff,
  measurePixelText,
  px,
  shouldDither,
} from '../sprites/operaCanvasSprites.js'

const W = 480
const H = 270
const P = OPERA_PALETTE

// === 무대 중앙 진열 장치 4종 PNG 로더 및 실측 바운딩 박스 ===
const DISPLAY_SPECS = {
  easel: {
    src: './assets/displays/display_easel.png',
    sx: 512,
    sy: 108,
    sw: 1024,
    sh: 1832,
  },
  velvet_dome: {
    src: './assets/displays/display_velvet_dome.png',
    sx: 620,
    sy: 192,
    sw: 808,
    sh: 1684,
    // 상단 유리 돔 반투명 레이어만 추출하기 위한 높이(원본 192..840 -> 648px)
    domeGlassH: 648,
  },
  pedestal: {
    src: './assets/displays/display_pedestal.png',
    sx: 492,
    sy: 300,
    sw: 1064,
    sh: 1540,
  },
  turntable: {
    src: './assets/displays/display_turntable.png',
    sx: 112,
    sy: 672,
    sw: 1824,
    sh: 864,
  },
}

const displayImageCache = {}

function getLoadedDisplayImage(displayType) {
  const spec = DISPLAY_SPECS[displayType]
  if (!spec || typeof window === 'undefined') return null
  const existing = displayImageCache[displayType]
  if (existing) {
    return existing.status === 'loaded' ? existing.img : null
  }
  const entry = { status: 'loading', img: null }
  displayImageCache[displayType] = entry
  const img = new window.Image()
  img.onload = () => {
    if (img.naturalWidth > 0) {
      entry.status = 'loaded'
      entry.img = img
    } else {
      entry.status = 'error'
    }
  }
  img.onerror = () => {
    entry.status = 'error'
  }
  img.src = spec.src
  return null
}

/**
 * 무대 위 물품 이미지(PNG 우선, 미준비 시 투명 픽셀 스프라이트 폴백)를
 * 중심 X(cx), 바닥 기준선(bottomY)에 비율 왜곡 없이 안착 렌더링
 */
function drawStageExhibitItem(ctx, item, cx, bottomY, maxW, maxH) {
  if (!item) return
  const loadedImg = getLoadedItemImage(item.imagePath || item.image)
  if (loadedImg && loadedImg.naturalWidth > 0 && loadedImg.naturalHeight > 0) {
    const scale = Math.min(
      maxW / loadedImg.naturalWidth,
      maxH / loadedImg.naturalHeight,
    )
    const dw = Math.max(1, Math.round(loadedImg.naturalWidth * scale))
    const dh = Math.max(1, Math.round(loadedImg.naturalHeight * scale))
    const dx = Math.round(cx - dw / 2)
    const dy = Math.round(bottomY - dh)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(loadedImg, dx, dy, dw, dh)
    return
  }

  const size = Math.min(maxW, maxH)
  drawStageFallbackItem(ctx, item, cx, bottomY, size)
}

/**
 * 현재 출품작의 displayType에 맞춰 무대 중앙 진열 장치 + 출품 물품을 실제 스태프 키(1.0H = 23px) 비례로 렌더링
 * - easel: 거치대 턱 ~0.5H, 꼭대기 ~1.35H(31px), 물품 하단이 가로 거치대 턱에 빈틈 없이 안착
 * - velvet_dome: 붉은 받침대 윗면 ~0.64H, 돔 꼭대기 ~1.17H(27px), 물품이 유리 돔 내부 벨벳 쿠션 정중앙에 수납
 * - pedestal: 대리석 기둥 윗면 ~0.62H(16px), 물품 바닥이 대리석 윗면(붉은 테두리 안쪽)에 빈틈 없이 안착
 * - turntable: 연장된 무대 바닥(y=122..158) 중앙에 완전히 올라앉는 원형 회전 단상(64x24), 대형 물품 하단 중앙이 붉은 동심원 중심에 안착
 */
function drawStageDisplayAndItem(ctx, item) {
  const activeItem = item || {
    id: 'preview_painting',
    displayType: 'easel',
    spriteType: 'painting',
    spritePalette: { P: 'G', S: 'N', A: 'C', H: 'I' },
  }
  const isGarageLarge =
    activeItem.storageLocation === 'garage' || activeItem.size === 'large'
  const displayType = isGarageLarge
    ? 'turntable'
    : activeItem.displayType || 'pedestal'
  const spec = DISPLAY_SPECS[displayType] || DISPLAY_SPECS.pedestal
  const displayImg = getLoadedDisplayImage(displayType)
  const stageBox = getAuctionStageItemBox(activeItem, displayType)
  ctx.imageSmoothingEnabled = false

  if (displayType === 'easel') {
    const cx = 240
    const floorY = 156
    // 꼭대기 31px (~1.35H), 가로 거치대 턱 ~12px (~0.52H)
    const drawH = 31
    const drawW = 18
    const drawX = Math.round(cx - drawW / 2)
    const drawY = floorY - drawH // 125

    if (displayImg) {
      ctx.drawImage(
        displayImg,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.sh,
        drawX,
        drawY,
        drawW,
        drawH,
      )
    }
    // 이젤 가로 거치대 턱(y=144) 위에 빈틈 없이 물품 하단 딱 안착 (벽면 14종 중대형 / 진열장 소형 회화 realMaxCm 비례)
    const ledgeY = drawY + Math.round(drawH * 0.6) // 144
    drawStageExhibitItem(ctx, activeItem, cx, ledgeY, stageBox.maxW, stageBox.maxH)
    return
  }

  if (displayType === 'velvet_dome') {
    const cx = 240
    const floorY = 156
    // 전체 높이 27px (~1.17H), 붉은 벨벳 받침대 상단 칼라 ~15px (~0.65H)
    const drawH = 27
    const drawW = 14
    const drawX = Math.round(cx - drawW / 2)
    const drawY = floorY - drawH // 129

    // 1) 좌대 + 붉은 벨벳 쿠션 + 돔 본체
    if (displayImg) {
      ctx.drawImage(
        displayImg,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.sh,
        drawX,
        drawY,
        drawW,
        drawH,
      )
    }

    // 2) 유리 돔 내부 붉은 벨벳 쿠션 정중앙에 realMaxCm 상대 비율로 수납 (소형 보석/시계 시인성 하한 보장)
    const cushionY = drawY + Math.round(drawH * 0.4) // 140
    drawStageExhibitItem(ctx, activeItem, cx, cushionY, stageBox.maxW, stageBox.maxH)

    // 3) 유리 돔 상단 반투명 유리 광택 레이어를 물품 위에 덧씌움
    if (displayImg) {
      const glassDrawH = Math.round((drawH * spec.domeGlassH) / spec.sh)
      ctx.save()
      ctx.globalAlpha = 0.72
      ctx.drawImage(
        displayImg,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.domeGlassH,
        drawX,
        drawY,
        drawW,
        glassDrawH,
      )
      ctx.restore()
    }
    return
  }

  if (displayType === 'turntable') {
    // 연장된 무대 나무 바닥(y=122..158) 중앙 안에 앞뒤 완전히 들어오는 원형 회전 단상 (대형 6종 전체 통일)
    const cx = 254
    const floorY = 156
    const drawW = 64
    const drawH = 24
    const drawX = Math.round(cx - drawW / 2) // 222..286
    const drawY = floorY - drawH // 132..156 (바닥 뒤쪽 경계 y=122 안쪽에 10px 여유)

    if (displayImg) {
      ctx.drawImage(
        displayImg,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.sh,
        drawX,
        drawY,
        drawW,
        drawH,
      )
    }

    // 회전 플랫폼 윗면 붉은 동심원 정중앙(y=147)에 대형 6종 모두 item_47 기준 바닥선 통일
    // (가로형 5종 54x38, 세로형 item_08 32x48로 스포트라이트 상단 넘지 않게 안착)
    const surfaceY = drawY + Math.round(drawH * AUCTION_TURNTABLE_SURFACE_RATIO) // 147
    drawStageExhibitItem(ctx, activeItem, cx, surfaceY, stageBox.maxW, stageBox.maxH)
    return
  }

  // pedestal (대리석 기둥 받침대): 윗면이 스태프 허리~가슴 높이(~0.61H, 15px)
  const cx = 240
  const floorY = 156
  const drawH = 16
  const drawW = 12
  const drawX = Math.round(cx - drawW / 2)
  const drawY = floorY - drawH // 140

  if (displayImg) {
    ctx.drawImage(
      displayImg,
      spec.sx,
      spec.sy,
      spec.sw,
      spec.sh,
      drawX,
      drawY,
      drawW,
      drawH,
    )
  }

  // 대리석 윗면(붉은 테두리 안쪽 중앙, y=142)에 realMaxCm 상대 비율로 바닥 밀착
  const surfaceY = drawY + 2 // 142
  drawStageExhibitItem(ctx, activeItem, cx, surfaceY, stageBox.maxW, stageBox.maxH)
}

// 결정론적 의사난수 (객석 군중 머리색·정장색 고정 생성용)
function seededRand(seed) {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return v - Math.floor(v)
}

const HAIR_PRESETS = [
  { hair: P.dark0, hi: P.dark2 },
  { hair: P.dark1, hi: P.wood0 },
  { hair: P.wood0, hi: P.wood1 },
  { hair: P.wood1, hi: P.gold0 },
  { hair: P.dark2, hi: P.ivory }, // 회색/은발
  { hair: P.gold0, hi: P.gold1 }, // 금발
  { hair: P.ivory, hi: P.gold2 }, // 백발
]

const SUIT_PRESETS = [
  { suit: P.dark0, hi: P.dark2 },
  { suit: P.dark1, hi: P.dark2 },
  { suit: P.dark2, hi: P.wood0 },
  { suit: P.velvet0, hi: P.velvet1 },
  { suit: P.wood0, hi: P.wood1 },
]

/**
 * 전경·중경 5열 빽빽한 익명 관중 배열 생성 (입찰 가능 좌석 포함)
 */
function buildAuditoriumCrowd() {
  const rows = [
    { y: 173, count: 19, scale: 0.76, xStart: 62, xEnd: 418 },
    { y: 186, count: 18, scale: 0.88, xStart: 42, xEnd: 438 },
    { y: 202, count: 15, scale: 1.0, xStart: 30, xEnd: 450 },
    { y: 222, count: 12, scale: 1.16, xStart: 22, xEnd: 458 },
    { y: 252, count: 9, scale: 1.38, xStart: 24, xEnd: 456 },
  ]

  const crowd = []
  const floorBidders = AUDIENCE_BIDDER_SEATS.filter((s) => s.section === 'floor')

  let idx = 1
  rows.forEach((row, rowIdx) => {
    for (let i = 0; i < row.count; i += 1) {
      const t = row.count === 1 ? 0.5 : i / (row.count - 1)
      const jitterX = (seededRand(idx * 3.1) - 0.5) * 6
      const jitterY = (seededRand(idx * 7.3) - 0.5) * 2
      const x = Math.round(row.xStart + t * (row.xEnd - row.xStart) + jitterX)
      const y = Math.round(row.y + jitterY)

      // 입찰 좌석과 가까우면 중복 방지 위해 건너뜀
      const nearBidder = floorBidders.some(
        (b) => Math.abs(b.x - x) < 12 * row.scale && Math.abs(b.y - y) < 8,
      )
      if (nearBidder) {
        idx += 1
        continue
      }

      const hairP = HAIR_PRESETS[Math.floor(seededRand(idx * 11.7) * HAIR_PRESETS.length)]
      const suitP = SUIT_PRESETS[Math.floor(seededRand(idx * 17.9) * SUIT_PRESETS.length)]

      crowd.push({
        id: `bg-crowd-${rowIdx}-${i}`,
        rowIdx,
        x,
        y,
        scale: row.scale,
        hairColor: hairP.hair,
        hairHighlight: hairP.hi,
        suitColor: suitP.suit,
        suitHighlight: suitP.hi,
        longHair: seededRand(idx * 23.3) > 0.65,
      })
      idx += 1
    }
  })

  // 실제 입찰 가능한 1층 좌석 18명을 같은 원근감 스타일로 합류
  floorBidders.forEach((seat, sIdx) => {
    const hairP = HAIR_PRESETS[(sIdx * 2 + 1) % HAIR_PRESETS.length]
    const suitP = SUIT_PRESETS[(sIdx + 1) % SUIT_PRESETS.length]
    crowd.push({
      id: seat.id,
      paddle: seat.paddle,
      x: seat.x,
      y: seat.y,
      scale: seat.scale,
      hairColor: hairP.hair,
      hairHighlight: hairP.hi,
      suitColor: suitP.suit,
      suitHighlight: suitP.hi,
      longHair: sIdx % 3 === 0,
    })
  })

  // 뒤에서 앞으로(y 오름차순) 정렬해 자연스러운 원근 겹침 보장
  crowd.sort((a, b) => a.y - b.y)
  return crowd
}

const AUDITORIUM_CROWD = buildAuditoriumCrowd()
const BALCONY_BIDDERS = AUDIENCE_BIDDER_SEATS.filter(
  (s) => s.section === 'left-balcony' || s.section === 'right-balcony',
)

/**
 * 레이어 1: 클래식 오페라 극장 정적 건축물 오프스크린 480x270 캔버스 사전 렌더링
 * (좌우 3층 원근 발코니, 벽등, VIP 실루엣, 금빛 프로시니엄 아치, 버건디 벨벳 커튼, 무대 바닥)
 */
function createStaticOperaBackdrop() {
  const off = document.createElement('canvas')
  off.width = W
  off.height = H
  const ctx = off.getContext('2d')
  ctx.imageSmoothingEnabled = false

  // 전체 깊은 암부 배경
  px(ctx, 0, 0, W, H, P.dark0)

  // === 천장 금빛 아치 장식 ===
  px(ctx, 0, 0, W, 24, P.dark1)
  for (let x = 90; x < 390; x += 12) {
    px(ctx, x, 2, 8, 4, P.wood0)
    px(ctx, x + 2, 3, 4, 2, P.gold0)
  }

  // === 좌·우 3층 대칭 사선 원근 발코니 (박스석) ===
  const drawSideBalconies = (isRight) => {
    const mapX = (lx) => (isRight ? W - 1 - lx : lx)
    const drawHSeg = (lx, y, w, h, color) => {
      if (isRight) {
        px(ctx, W - lx - w, y, w, h, color)
      } else {
        px(ctx, lx, y, w, h, color)
      }
    }

    // 발코니 외벽 배경 (x: 0..112)
    drawHSeg(0, 0, 114, 174, P.dark1)
    drawHSeg(0, 0, 96, 166, P.wood0)

    // 3개 층 사선 박스석 정의 (바깥쪽 yOuter -> 무대쪽 yInner)
    const tiers = [
      { yOuter: 4, yInner: 46, railH: 13, boxH: 22 },
      { yOuter: 50, yInner: 86, railH: 14, boxH: 24 },
      { yOuter: 100, yInner: 122, railH: 15, boxH: 24 },
    ]

    tiers.forEach((tier, tIdx) => {
      for (let lx = 0; lx < 104; lx += 1) {
        const progress = lx / 104
        const railY = Math.round(tier.yOuter + (tier.yInner - tier.yOuter) * progress)
        const boxTop = railY - tier.boxH

        // 박스석 안쪽 어두운 벨벳 공간
        drawHSeg(lx, Math.max(0, boxTop), 1, tier.boxH, P.velvet0)
        if (lx % 6 < 2) {
          drawHSeg(lx, Math.max(0, boxTop), 1, tier.boxH - 2, P.dark0)
        }

        // 발코니 금빛/원목 난간 본체
        drawHSeg(lx, railY, 1, tier.railH, P.wood1)
        // 상단·하단 금빛 몰딩
        drawHSeg(lx, railY, 1, 2, P.gold1)
        drawHSeg(lx, railY + 2, 1, 1, P.gold2)
        drawHSeg(lx, railY + tier.railH - 2, 1, 2, P.gold0)
        drawHSeg(lx, railY + tier.railH, 1, 2, P.dark0)

        // 앤틱 골드 조각 패턴 (반복 문양)
        if (lx % 8 >= 2 && lx % 8 <= 5) {
          drawHSeg(lx, railY + 5, 1, 4, P.gold0)
          if (lx % 8 === 3 || lx % 8 === 4) {
            drawHSeg(lx, railY + 6, 1, 2, P.gold1)
          }
        }
      }

      // 각 층 발코니 안에 앉아 있는 소수의 어두운 VIP 관중 실루엣
      const vipXs = [18, 42, 68, 86]
      vipXs.forEach((vx, vIdx) => {
        const progress = vx / 104
        const railY = Math.round(tier.yOuter + (tier.yInner - tier.yOuter) * progress)
        if ((vIdx + tIdx) % 3 === 2) return
        drawHSeg(vx - 3, railY - 7, 7, 7, P.dark0)
        drawHSeg(vx - 2, railY - 12, 5, 5, P.dark1)
        drawHSeg(vx - 1, railY - 11, 3, 1, P.wood1)
      })

      // 따뜻한 발코니 벽등 (작은 빛 번짐 픽셀)
      const lampXs = [26, 76]
      lampXs.forEach((lx) => {
        const progress = lx / 104
        const lampY = Math.round(tier.yOuter + (tier.yInner - tier.yOuter) * progress) - 4
        const sx = mapX(lx)
        // 벽등 바이어 디더링 빛 번짐
        for (let dy = -6; dy <= 6; dy += 1) {
          for (let dx = -6; dx <= 6; dx += 1) {
            const dist = Math.hypot(dx, dy)
            if (dist <= 6 && shouldDither(sx + dx, lampY + dy, (1 - dist / 6) * 0.55)) {
              px(ctx, sx + dx, lampY + dy, 1, 1, dist < 3 ? P.gold2 : P.gold1)
            }
          }
        }
        px(ctx, sx - 1, lampY - 1, 3, 2, P.ivory)
        px(ctx, sx, lampY + 1, 1, 2, P.gold0)
      })
    })

    // 1층 발코니 아래 고전 기둥 회랑
    drawHSeg(0, 128, 108, 42, P.dark1)
    for (let colX = 10; colX < 100; colX += 24) {
      drawHSeg(colX, 124, 6, 44, P.wood0)
      drawHSeg(colX + 1, 124, 2, 44, P.wood1)
      drawHSeg(colX - 1, 124, 8, 3, P.gold0)
    }

    // 무대 옆 웅장한 금빛 수직 기둥 (프로시니엄 측면 기둥)
    drawHSeg(102, 10, 14, 152, P.wood0)
    drawHSeg(104, 12, 10, 148, P.gold0)
    drawHSeg(106, 12, 4, 148, P.gold1)
    drawHSeg(107, 12, 1, 148, P.gold2)
    // 기둥 가로 띠 장식
    for (let py = 24; py < 156; py += 26) {
      drawHSeg(102, py, 14, 3, P.gold2)
      drawHSeg(102, py + 3, 14, 2, P.dark0)
    }
  }

  drawSideBalconies(false)
  drawSideBalconies(true)

  // === 중앙 웅장한 금빛 프로시니엄 아치 프레임 (x: 114..366) ===
  px(ctx, 114, 0, 252, 162, P.dark0)

  // 아치 곡선 외곽 금빛 몰딩
  for (let x = 114; x <= 366; x += 1) {
    const nx = (x - 240) / 126 // -1 .. 1
    const archY = Math.round(8 + nx * nx * 36)
    // 아치 위쪽 천장 벽면
    px(ctx, x, 0, 1, archY, P.wood0)
    if (x % 6 < 3 && archY > 4) {
      px(ctx, x, Math.max(0, archY - 6), 1, 4, P.gold0)
    }
    // 3단 금빛 아치 프레임
    px(ctx, x, archY, 1, 3, P.gold2)
    px(ctx, x, archY + 3, 1, 4, P.gold1)
    px(ctx, x, archY + 7, 1, 3, P.gold0)
    px(ctx, x, archY + 10, 1, 2, P.dark0)
  }

  // 프로시니엄 좌우 금빛 내부 기둥
  px(ctx, 114, 44, 10, 118, P.gold0)
  px(ctx, 116, 44, 4, 118, P.gold1)
  px(ctx, 117, 44, 1, 118, P.gold2)
  px(ctx, 356, 44, 10, 118, P.gold0)
  px(ctx, 360, 44, 4, 118, P.gold1)
  px(ctx, 362, 44, 1, 118, P.gold2)

  // === 아치 안쪽 깊고 무거운 버건디·크림슨 벨벳 커튼 ===
  // 상단 4단 물결 커튼 발란스 (swags)
  for (let x = 124; x <= 356; x += 1) {
    const nx = (x - 240) / 116
    const topY = Math.round(18 + nx * nx * 30)
    const swagWave = Math.abs(Math.sin(((x - 124) / 232) * Math.PI * 3))
    const bottomY = Math.round(48 + (1 - swagWave) * 14 + Math.abs(nx) * 8)

    for (let y = topY; y <= bottomY; y += 1) {
      const pleat = (x + Math.floor(y * 0.2)) % 9
      let color = P.velvet0
      if (pleat >= 2 && pleat <= 5) color = P.velvet1
      if (pleat === 3 && y < bottomY - 3) color = P.velvet2
      if (y >= bottomY - 1) color = P.gold0 // 커튼 하단 금실 테두리
      px(ctx, x, y, 1, 1, color)
    }
  }

  // === 연장된 무대 나무 바닥 (뒤쪽 깊숙이 y=122 ~ 앞쪽 y=159, 원근 음영 디더링) ===
  const stageBackY = 122
  const stageFrontY = 159
  const stageDepth = stageFrontY - stageBackY

  for (let y = stageBackY; y < stageFrontY; y += 1) {
    const depthT = (y - stageBackY) / stageDepth // 0(뒤쪽 암부) -> 1(앞쪽 밝은 원목)
    for (let x = 124; x < 356; x += 1) {
      let color = P.wood0
      if (depthT < 0.28) {
        // 뒤쪽 경계: 검은 뒷배경에서 어두운 원목으로 자연스럽게 이어지는 원근 음영
        const fade = depthT / 0.28
        if (!shouldDither(x, y, fade * 0.92)) {
          color = P.dark0
        } else {
          color = shouldDither(x, y, fade * 0.55) ? P.wood0 : P.dark1
        }
      } else if (depthT < 0.58) {
        // 중경 바닥: 어두운 원목 판자 + 은은한 가로 이음새
        const midT = (depthT - 0.28) / 0.3
        if ((y - stageBackY) % 4 === 0) {
          color = P.dark1
        } else if (shouldDither(x, y, midT * 0.22)) {
          color = P.wood1
        } else {
          color = P.wood0
        }
      } else {
        // 전경 바닥: 기존 따뜻한 원목 마루 판자 화풍 유지
        color = y % 3 === 0 ? P.wood1 : P.wood0
      }
      px(ctx, x, y, 1, 1, color)
    }
  }

  // 연장된 무대 바닥 전체 원근 마루선 (뒤쪽 소실점 방향으로 수렴)
  for (let i = -6; i <= 6; i += 1) {
    const topX = 240 + i * 11
    const botX = 240 + i * 24
    for (let step = 3; step < stageDepth; step += 1) {
      const t = step / stageDepth
      const lx = Math.round(topX + (botX - topX) * t)
      if (lx >= 126 && lx < 354) {
        px(ctx, lx, stageBackY + step, 1, 1, t < 0.35 ? P.dark0 : P.dark1)
      }
    }
  }

  // 좌·우 드리워진 버건디 벨벳 측면 커튼 (연장된 바닥 양끝 위로 자연스럽게 드리움)
  for (let y = 52; y < 158; y += 1) {
    const sway = Math.round(Math.sin(y * 0.06) * 2)
    const leftW = 14 + sway
    const rightW = 14 - sway
    for (let dx = 0; dx < leftW; dx += 1) {
      const c = dx % 5 === 2 ? P.velvet2 : dx % 5 < 4 ? P.velvet1 : P.velvet0
      px(ctx, 124 + dx, y, 1, 1, c)
    }
    for (let dx = 0; dx < rightW; dx += 1) {
      const c = dx % 5 === 2 ? P.velvet2 : dx % 5 < 4 ? P.velvet1 : P.velvet0
      px(ctx, 355 - dx, y, 1, 1, c)
    }
  }

  // === 무대 상단 조명 바 & 5개 조명 기구 ===
  px(ctx, 146, 62, 188, 2, P.dark2)
  const lampXs = [168, 204, 240, 276, 312]
  lampXs.forEach((lx) => {
    px(ctx, lx - 3, 62, 6, 3, P.dark2)
    px(ctx, lx - 2, 64, 4, 2, P.gold2)
    px(ctx, lx - 1, 65, 2, 1, P.ivory)
  })

  // 무대 앞쪽 금빛 가장자리 & 어두운 앞벽
  px(ctx, 114, 159, 252, 2, P.gold0)
  px(ctx, 114, 161, 252, 6, P.dark0)
  px(ctx, 114, 161, 252, 2, P.velvet0)

  // === 무대 위 고정 가구: 원목 계단 + 나무 경매대(단상) + 중앙 이젤 다리 + 보조 전시 테이블 ===
  // 왼쪽: 경매대 계단 & 클래식 원목 경매대(단상)
  px(ctx, 174, 152, 34, 4, P.velvet0)
  px(ctx, 174, 152, 34, 1, P.gold0)
  px(ctx, 180, 134, 20, 18, P.dark0)
  px(ctx, 181, 135, 18, 17, P.wood1)
  px(ctx, 183, 138, 14, 12, P.wood0)
  px(ctx, 184, 139, 12, 10, P.gold0)
  px(ctx, 185, 140, 10, 8, P.wood1)
  // 단상 상판
  px(ctx, 179, 133, 22, 2, P.gold1)
  px(ctx, 180, 133, 20, 1, P.gold2)
  // 작은 구즈넥 마이크
  px(ctx, 195, 129, 1, 4, P.dark2)
  px(ctx, 194, 128, 2, 1, P.ivory)

  // 객석 바닥 (어두운 버건디 카펫)
  px(ctx, 0, 167, W, H - 167, P.dark0)
  for (let y = 168; y < H; y += 3) {
    px(ctx, 0, y, W, 1, P.dark1)
  }

  return off
}

/**
 * 레이어 2: 상단 조명 바에서 내려오는 스포트라이트 (바이어 디더링)
 * - 일반(easel/velvet_dome/pedestal): 5개 원뿔형 핀 스포트라이트
 * - 대형 회전 단상(turntable): 중앙 핀 조명 대신 무대 중앙을 넓게 비추는 광역 스포트라이트
 */
function drawStageSpotlights(
  ctx,
  flashBoost = 0,
  dimFactor = 0,
  isWideTurntable = false,
) {
  const lampXs = [168, 204, 240, 276, 312]
  const dimScale = 1 - dimFactor * 0.58

  if (isWideTurntable) {
    // 대형 물품 전용: 무대 중앙 전체(원형 단상 + 대형 출품작)를 밝게 감싸는 광역 스포트라이트
    const wideCenterX = 254
    for (let y = 66; y <= 158; y += 1) {
      const progress = (y - 66) / 92
      const halfSpread = 24 + progress * 46
      const beamStrength = (0.4 + flashBoost * 0.24) * dimScale
      const minX = Math.max(138, Math.floor(wideCenterX - halfSpread))
      const maxX = Math.min(346, Math.ceil(wideCenterX + halfSpread))

      for (let x = minX; x <= maxX; x += 1) {
        const edgeRatio = 1 - Math.abs(x - wideCenterX) / (halfSpread + 0.01)
        const falloff = (1 - progress * 0.25) * Math.pow(edgeRatio, 0.72)
        const intensity = falloff * beamStrength
        if (shouldDither(x, y, intensity)) {
          ctx.fillStyle =
            intensity > 0.28 ? P.gold2 : intensity > 0.14 ? P.gold1 : P.gold0
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }

    // 좌우 보조 경매대/전광판 약광
    const sideLamps = [168, 312]
    for (let y = 66; y <= 156; y += 1) {
      const progress = (y - 66) / 90
      const halfSpread = 5 + progress * 20
      for (const lx of sideLamps) {
        const beamStrength = (0.18 + flashBoost * 0.16) * dimScale
        const minX = Math.max(138, Math.floor(lx - halfSpread))
        const maxX = Math.min(342, Math.ceil(lx + halfSpread))
        for (let x = minX; x <= maxX; x += 1) {
          const edgeRatio = 1 - Math.abs(x - lx) / (halfSpread + 0.01)
          const intensity = (1 - progress * 0.45) * edgeRatio * beamStrength
          if (shouldDither(x, y, intensity)) {
            ctx.fillStyle = intensity > 0.16 ? P.gold1 : P.gold0
            ctx.fillRect(x, y, 1, 1)
          }
        }
      }
    }

    // 회전 단상 아래 넓은 무대 바닥 반사광 풀
    const widePools = [
      { cx: 190, rx: 20, boost: (0.2 + flashBoost * 0.18) * dimScale },
      { cx: 254, rx: 50, boost: (0.4 + flashBoost * 0.28) * dimScale },
      { cx: 332, rx: 20, boost: (0.16 + flashBoost * 0.15) * dimScale },
    ]
    for (const pool of widePools) {
      for (let y = 136; y <= 158; y += 1) {
        const dy = Math.abs(y - 147) / 11
        for (let x = pool.cx - pool.rx; x <= pool.cx + pool.rx; x += 1) {
          const dx = Math.abs(x - pool.cx) / pool.rx
          const d = Math.hypot(dx, dy)
          if (d < 1 && shouldDither(x, y, (1 - d) * pool.boost)) {
            ctx.fillStyle = d < 0.5 ? P.gold2 : P.gold1
            ctx.fillRect(x, y, 1, 1)
          }
        }
      }
    }
    return
  }

  for (let y = 66; y <= 156; y += 1) {
    const progress = (y - 66) / 90 // 0 at rig -> 1 at floor
    const halfSpread = 5 + progress * 24

    for (let i = 0; i < lampXs.length; i += 1) {
      const lx = lampXs[i]
      // 중앙 진열대 쪽 빛줄기를 더 선명하게
      const beamStrength = ((i === 2 ? 0.34 : 0.22) + flashBoost * 0.25) * dimScale
      const minX = Math.max(138, Math.floor(lx - halfSpread))
      const maxX = Math.min(342, Math.ceil(lx + halfSpread))

      for (let x = minX; x <= maxX; x += 1) {
        const edgeRatio = 1 - Math.abs(x - lx) / (halfSpread + 0.01)
        const falloff = (1 - progress * 0.45) * edgeRatio
        const intensity = falloff * beamStrength
        if (shouldDither(x, y, intensity)) {
          ctx.fillStyle =
            intensity > 0.26 ? P.gold2 : intensity > 0.14 ? P.gold1 : P.gold0
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }
  }

  // 무대 바닥 원형 반사광 (중앙 진열대 + 경매대 아래)
  const floorPools = [
    { cx: 190, rx: 22, boost: (0.22 + flashBoost * 0.2) * dimScale },
    { cx: 240, rx: 32, boost: (0.32 + flashBoost * 0.3) * dimScale },
    { cx: 332, rx: 20, boost: (0.16 + flashBoost * 0.15) * dimScale },
  ]
  for (const pool of floorPools) {
    for (let y = 150; y <= 158; y += 1) {
      const dy = Math.abs(y - 154) / 5
      for (let x = pool.cx - pool.rx; x <= pool.cx + pool.rx; x += 1) {
        const dx = Math.abs(x - pool.cx) / pool.rx
        const d = Math.hypot(dx, dy)
        if (d < 1 && shouldDither(x, y, (1 - d) * pool.boost)) {
          ctx.fillStyle = d < 0.45 ? P.gold2 : P.gold1
          ctx.fillRect(x, y, 1, 1)
        }
      }
    }
  }
}

// 단속 제압 컷신용 픽셀 경찰 4명 동선 (좌우 커튼 뒤 -> 경매사 & 이젤/직원 옆)
const RAID_OFFICERS = [
  {
    id: 'lead',
    startX: 126,
    targetX: 174,
    floorY: 155,
    facing: 'right',
    beamTargetX: 194,
    beamTargetY: 124,
  },
  {
    id: 'left-2',
    startX: 122,
    targetX: 204,
    floorY: 156,
    facing: 'left',
    beamTargetX: 186,
    beamTargetY: 126,
  },
  {
    id: 'right-1',
    startX: 352,
    targetX: 277,
    floorY: 155,
    facing: 'left',
    beamTargetX: 240,
    beamTargetY: 126,
  },
  {
    id: 'right-2',
    startX: 348,
    targetX: 224,
    floorY: 156,
    facing: 'right',
    beamTargetX: 244,
    beamTargetY: 125,
  },
]

/**
 * 경찰 단속 2.8초 무대 제압 컷신: 경찰 4명 진입·제압 + 좁은 흰색 손전등 + "움직이지 마!" 말풍선
 */
function drawStagePoliceRaid(ctx, raidElapsedMs) {
  if (raidElapsedMs < 400) return

  const isTakedown = raidElapsedMs >= 1300
  const rawT = Math.min(1, Math.max(0, (raidElapsedMs - 400) / 900))
  const easeT = 1 - (1 - rawT) * (1 - rawT)
  const stride = Math.floor(raidElapsedMs / 95)

  // 제압 시점(1.3초~2.8초): 좁고 깔끔한 흰색 픽셀 손전등 빛줄기 먼저 그림
  if (isTakedown) {
    for (const officer of RAID_OFFICERS) {
      const originX =
        officer.facing === 'right' ? officer.targetX + 8 : officer.targetX - 8
      const originY = officer.floorY - 15
      drawFlashlightBeam(
        ctx,
        originX,
        originY,
        officer.beamTargetX,
        officer.beamTargetY,
      )
    }
  }

  // 경찰 4명 렌더링
  for (const officer of RAID_OFFICERS) {
    const curX = isTakedown
      ? officer.targetX
      : Math.round(officer.startX + (officer.targetX - officer.startX) * easeT)

    drawPoliceOfficer(ctx, curX, officer.floorY, {
      facing: officer.facing,
      running: !isTakedown,
      stride,
      aiming: isTakedown,
    })
  }

  // 제압 순간(1.3초~2.8초): 선두 경찰 머리 위에 선명한 "움직이지 마!" 픽셀 말풍선
  if (isTakedown) {
    const lead = RAID_OFFICERS[0]
    drawPoliceCalloutBubble(ctx, lead.targetX + 4, lead.floorY - 26)
  }
}

/**
 * 2층·3층 발코니 VIP가 입찰했을 때 발코니 난간 위로 팻말 & 금액 말풍선 표시
 */
function drawBalconyBid(ctx, seat, activeBid) {
  const x = Math.round(seat.x)
  const y = Math.round(seat.y)
  const lift = activeBid.progress < 0.14
    ? activeBid.progress / 0.14
    : activeBid.progress > 0.85
      ? (1 - activeBid.progress) / 0.15
      : 1
  const liftPx = Math.round(lift * 10)

  const padNum = seat.paddle || '12'
  const padW = Math.max(11, measurePixelText(padNum, 1) + 4)
  const padH = 9
  const padX = Math.round(x - padW / 2)
  const padY = y - 10 - liftPx - padH

  // 팻말 막대 + 흰색 팻말
  px(ctx, x, padY + padH, 1, 5, P.wood1)
  px(ctx, padX - 1, padY - 1, padW + 2, padH + 2, P.dark0)
  px(ctx, padX, padY, padW, padH, P.ivory)
  drawPixelText(ctx, padNum, padX + padW / 2, padY + 2, P.dark0, 1, 'center')

  if (lift > 0.35) {
    const bidText = activeBid.priceText
    const bubW = measurePixelText(bidText, 1) + 8
    const bubH = 11
    const bubX = Math.max(4, Math.min(W - bubW - 4, Math.round(x - bubW / 2)))
    const bubY = Math.max(4, padY - bubH - 3)

    px(ctx, bubX + 1, bubY + 1, bubW, bubH, P.dark0)
    px(ctx, bubX - 1, bubY - 1, bubW + 2, bubH + 2, P.dark0)
    px(ctx, bubX, bubY, bubW, bubH, P.gold1)
    px(ctx, bubX + 1, bubY + 1, bubW - 2, bubH - 2, P.ivory)
    drawPixelText(ctx, bidText, bubX + bubW / 2, bubY + 3, P.dark0, 1, 'center')
  }
}

export default function OperaStageCanvas({
  item,
  lotIndex = 0,
  currentBid = 0,
  highestBidder = null,
  remainingMs = GAVEL_DURATION_MS,
  status = 'live',
  activeBubbles = {},
  gavelShakeKey = 0,
  raidTriggered = false,
  raidStartedAt = null,
  dimmed = false,
}) {
  const canvasRef = useRef(null)
  const staticBgRef = useRef(null)
  const shakeUntilRef = useRef(0)
  const flashUntilRef = useRef(0)
  const prevShakeKeyRef = useRef(gavelShakeKey)

  // 최신 props를 애니메이션 루프에서 안전하게 참조
  const stateRef = useRef({
    item,
    lotIndex,
    currentBid,
    highestBidder,
    remainingMs,
    status,
    activeBubbles,
    raidTriggered,
    raidStartedAt,
    dimmed,
  })
  stateRef.current = {
    item,
    lotIndex,
    currentBid,
    highestBidder,
    remainingMs,
    status,
    activeBubbles,
    raidTriggered,
    raidStartedAt,
    dimmed,
  }

  // 낙찰 망치 타격 시 0.22초 캔버스 흔들림 & 0.28초 스포트라이트 플래시 트리거
  useEffect(() => {
    if (gavelShakeKey > prevShakeKeyRef.current) {
      const now = performance.now()
      shakeUntilRef.current = now + 220
      flashUntilRef.current = now + 280
    }
    prevShakeKeyRef.current = gavelShakeKey
  }, [gavelShakeKey])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    if (!staticBgRef.current) {
      staticBgRef.current = createStaticOperaBackdrop()
    }

    let rafId = 0
    let frameTick = 0

    const renderFrame = (now) => {
      frameTick += 1
      ctx.imageSmoothingEnabled = false

      const {
        item: curItem,
        lotIndex: curLotIdx,
        currentBid: curBid,
        highestBidder: curWinner,
        remainingMs: curRem,
        status: curStatus,
        activeBubbles: curBubbles,
        raidTriggered: curRaid,
        raidStartedAt: curRaidStart,
        dimmed: curDimmed,
      } = stateRef.current

      const raidElapsedMs =
        curRaid && curRaidStart !== null ? Math.max(0, now - curRaidStart) : -1
      const isRaidActive = curRaid && raidElapsedMs >= 0
      const isRaidTakedown = isRaidActive && raidElapsedMs >= 1300
      const spotlightDimFactor = isRaidActive
        ? Math.min(1, raidElapsedMs / 400)
        : 0

      // 낙찰 흔들림(0.22초) 또는 단속 시작(0.0~0.4초) 짧은 화면 흔들림
      let shakeX = 0
      if (now < shakeUntilRef.current) {
        const rem = shakeUntilRef.current - now
        shakeX = Math.floor(rem / 38) % 2 === 0 ? -3 : 3
      } else if (isRaidActive && raidElapsedMs < 400) {
        shakeX = Math.floor(raidElapsedMs / 45) % 2 === 0 ? -2 : 2
      }

      const flashBoost =
        now < flashUntilRef.current ? (flashUntilRef.current - now) / 280 : 0

      ctx.save()
      px(ctx, 0, 0, W, H, P.dark0)
      ctx.translate(shakeX, 0)

      // === 레이어 1: 정적 클래식 오페라 건축물 ===
      ctx.drawImage(staticBgRef.current, 0, 0)

      const isTurntable =
        curItem?.displayType === 'turntable' ||
        curItem?.storageLocation === 'garage' ||
        curItem?.size === 'large'

      // === 레이어 2: 바이어 디더링 스포트라이트 (turntable 시 중앙 광역 스포트라이트 전환) ===
      drawStageSpotlights(ctx, flashBoost, spotlightDimFactor, isTurntable)

      // 단속 컷신 중 무대 전체에 은은한 암전 톤 (기존 좌측/화면 불빛 제거)
      if (isRaidActive) {
        const dimAlpha = 0.22 * spotlightDimFactor
        ctx.fillStyle = `rgba(13, 14, 18, ${dimAlpha.toFixed(3)})`
        ctx.fillRect(0, 0, W, H)
      }

      // === 레이어 3: 무대 위 배우·진열 장치·물품·전광판 ===
      const auctioneerInfo = getAuctioneerStatus(curRem, curStatus, curWinner)
      let auctioneerPose = 'idle'
      if (isRaidTakedown) {
        auctioneerPose = 'surrender'
      } else if (curStatus === 'sold') {
        auctioneerPose = 'strike'
      } else if (
        curStatus === 'live' &&
        (auctioneerInfo.phase === 'once' || auctioneerInfo.phase === 'twice')
      ) {
        auctioneerPose = 'raise'
      }

      // 3-1. 왼쪽: 경매대 뒤 진행 요원 2명 + 나무 경매대 + 턱시도 경매 진행자
      drawStageStaff(ctx, 158, 154, 21, 'front', isRaidTakedown)
      drawStageStaff(ctx, 169, 153, 21, 'front', isRaidTakedown)
      drawAuctioneer(ctx, 190, 133, auctioneerPose)

      // 3-2. 중앙: displayType별 진열 장치 PNG(easel/velvet_dome/pedestal/turntable) + 출품 물품 + 양옆 진행 요원
      if (isTurntable) {
        // 대형 회전 단상(x=222..286) 바깥쪽 좌우로 한 발짝 물러나 스태프 다리가 플랫폼과 절대 겹치지 않게 배치
        drawStageStaff(ctx, 213, 155, 22, 'right', isRaidTakedown)
        drawStageDisplayAndItem(ctx, curItem)
        drawStageStaff(ctx, 295, 155, 22, 'left', isRaidTakedown)
      } else {
        drawExhibitionTable(ctx, 272, 155)
        drawStageStaff(ctx, 216, 155, 22, 'right', isRaidTakedown)
        drawStageDisplayAndItem(ctx, curItem)
        drawStageStaff(ctx, 264, 155, 22, 'left', isRaidTakedown)
      }

      // 3-3. 오른쪽: 이동식 스탠드 디지털 전광판 (LOT 번호 + 실시간 현재가)
      const lotLabel = curItem
        ? `LOT ${curLotIdx + 1}/${ITEMS_PER_NIGHT}`
        : 'AUCTION'
      const priceLabel = curItem ? formatMoney(curBid) : formatMoney(INITIAL_CASH)
      const countdownPct =
        curStatus === 'live' ? curRem / GAVEL_DURATION_MS : 0

      drawDigitalBoard(ctx, 308, 155, {
        lotLabel,
        priceLabel,
        countdownPct,
        urgentPhase: curItem ? auctioneerInfo.phase : 'open',
        frameTick,
      })

      // 3-4. 경찰 단속 무대 제압 컷신 (0.4초~1.3초 진입 / 1.3초~2.8초 제압·손전등·"움직이지 마!")
      if (isRaidActive) {
        drawStagePoliceRaid(ctx, raidElapsedMs)
      }

      // === 레이어 4: 전경 및 중경 객석 관중 (5열 원근 배치) ===
      const activeFloorPaddles = []

      for (let i = 0; i < AUDITORIUM_CROWD.length; i += 1) {
        const basePerson = AUDITORIUM_CROWD[i]
        // 경찰 제압 시 객석 관중 일부가 놀란 듯 1~2px 미세하게 좌우 흔들림
        const startledShift =
          isRaidTakedown && i % 3 !== 0
            ? Math.round(Math.sin(now * 0.032 + i * 2.1) * 1.4)
            : 0
        const person =
          startledShift !== 0
            ? { ...basePerson, x: basePerson.x + startledShift }
            : basePerson

        const rawBubble = !isRaidActive ? curBubbles[basePerson.id] : null
        if (rawBubble) {
          const progress = Math.min(1, Math.max(0, (now - rawBubble.startedAt) / 1400))
          drawAudiencePerson(ctx, person, null)
          activeFloorPaddles.push({
            person,
            activeBid: {
              progress,
              priceText: formatMoney(rawBubble.amount),
            },
          })
        } else {
          drawAudiencePerson(ctx, person, null)
        }
      }

      // 2층·3층 발코니 VIP 입찰 팻말 & 말풍선
      if (!isRaidActive) {
        for (let i = 0; i < BALCONY_BIDDERS.length; i += 1) {
          const seat = BALCONY_BIDDERS[i]
          const rawBubble = curBubbles[seat.id]
          if (rawBubble) {
            const progress = Math.min(
              1,
              Math.max(0, (now - rawBubble.startedAt) / 1400),
            )
            drawBalconyBid(ctx, seat, {
              progress,
              priceText: formatMoney(rawBubble.amount),
            })
          }
        }
      }

      // 객석 입찰자의 팻말과 금액 말풍선 최상단 렌더 (가림 방지)
      for (let i = 0; i < activeFloorPaddles.length; i += 1) {
        const { person, activeBid } = activeFloorPaddles[i]
        drawAudiencePerson(ctx, person, activeBid)
      }

      // === 레이어 5: 서브 화면(타이틀/낮 정산/결과) 배경 딤 처리 ===
      if (curDimmed) {
        ctx.fillStyle = 'rgba(13, 14, 18, 0.56)'
        ctx.fillRect(0, 0, W, H)
      }

      ctx.restore()
      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  return (
    <div
      className={`opera-canvas-shell pointer-events-none fixed inset-0 z-0 flex items-center justify-center bg-[#0D0E12] ${
        dimmed ? 'opera-canvas-dimmed' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="pixel-art h-full w-full object-contain"
      />
    </div>
  )
}
