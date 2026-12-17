// =========================================================================
// 아이템 진열장·지하 창고·경매장 무대 크기 및 배치 기준 상수 모음
// (추후 크기 비율 미세 조정 시 이 파일 상단의 상수만 수정하면 전 화면에 일괄 반영됨)
// =========================================================================

// 1) 서재 진열장 (소형 32종) 실측 크기(realMaxCm) 기반 스케일 상수
export const DISPLAY_MIN_SCALE = 16
export const DISPLAY_MAX_SCALE = 92
export const MAX_REAL_CM = 100
export const SCALE_GAMMA = 0.55

// 2) 대형 6종 4단계 체급 배율 상수 (창고·경매장 턴테이블 공용 기준)
//    서열: 스탠(100%) > 거스(95%) > 에이팩스(78%) > 클래식카(54%, 기존 벤츠 대비 ~65%) / 조각상(45% 세로)
export const LARGE_ITEM_SCALES = {
  item_43: 1.0,  // 1단계 초대형: 티라노사우루스 스탠 (11.8m) — 최대 크기 기준 100%
  item_41: 0.95, // 1단계 초대형: 티라노사우루스 거스 (11.5m) — 스탠 대비 95%
  item_42: 0.78, // 2단계 대형:   스테고사우루스 에이팩스 (8.2m) — 스탠 대비 78%
  item_47: 0.54, // 3단계 중대형: 메르세데스-벤츠 300 SLR (4.35m) — 스탠 대비 54% (기존 벤츠 대비 ~65%)
  item_48: 0.54, // 3단계 중대형: 페라리 250 GTO (4.32m) — 벤츠와 동일 체급
  item_08: 0.45, // 4단계 등신대: 자코메티 조각상 (높이 1.8m) — 스포츠카 전고보다 크고 공룡의 약 절반 높이
}

export const GARAGE_TALL_ITEM_IDS = new Set(['item_08'])
export const GARAGE_CAR_ITEM_IDS = new Set(['item_47', 'item_48'])

// 3) 지하 비밀 창고 (대형 6종) 기준 박스 상수 (슬롯 크기 대비 %, bottomPct = 콘크리트 단상 윗면)
export const GARAGE_BASE_WIDTH_PCT = 108   // 100% 기준(스탠) 최대 폭 (슬롯 경계 넘어 overflow: visible 허용)
export const GARAGE_BASE_HEIGHT_PCT = 82   // 100% 기준(스탠) 최대 높이 (스탠이 거스보다 확실히 크고 웅장하게, 배지 비침범)
export const GARAGE_GUS_HEIGHT_CAP_PCT = 68 // 거스(1.998:1 가로형)는 스탠(1.45:1)보다 체급이 살짝 작게 95% 서열 유지
export const GARAGE_CAR_MIN_HEIGHT_PCT = 50 // 벤츠 걸윙 도어 상단 여유 확보 (벤츠·페라리 차체 폭·전고 동일화)
export const GARAGE_TALL_BASE_HEIGHT_PCT = 100 // 세로 조각상(0.45 * 100 = 45% -> 스포츠카 전고보다 크고 공룡 절반)
export const GARAGE_BOTTOM_PCT = 20

// 4) 밤 오페라 경매장 무대(480x270 가상 캔버스 기준) 품목군별 크기 상수
//    - 턴테이블 대형 6종: 원형 단상 폭 64px, surfaceY = drawY(132) + round(24 * 0.625) = 147
export const AUCTION_TURNTABLE_SURFACE_RATIO = 0.625
export const AUCTION_TURNTABLE_BASE_W = 84 // 100% 기준(스탠): 64px 턴테이블 좌우로 머리·꼬리 뻗어 나옴
export const AUCTION_TURNTABLE_BASE_H = 58 // 100% 기준(스탠): 스포트라이트 상단(y=66) 아래 웅장하게 안착
export const AUCTION_TURNTABLE_CAR_MIN_H = 31 // 벤츠 걸윙 도어 포함 폭 45px 유지 (페라리와 차체 크기 통일)
export const AUCTION_TURNTABLE_TALL_BASE_H = 58 // 0.45 * 58 ≈ 26px (스태프 22px 옆 등신대 조각상 비율)

//    - 벽면 14종(대형 회화·유니폼): 무대 중앙 스포트라이트 내 묵직한 중대형 기준 박스
export const AUCTION_WALL_BOX = {
  maxW: 24,
  maxH: 22,
}

//    - 진열장 32종(무대 위 시인성 확보용 분리 상수: 다이아몬드·시계가 점처럼 작아지지 않도록 하한선 분리)
export const AUCTION_SMALL_MIN_SCALE = 42
export const AUCTION_SMALL_MAX_SCALE = 100
export const AUCTION_SMALL_MAX_CM = 100
export const AUCTION_SMALL_GAMMA = 0.55

//    - 진열장 32종용 무대 진열대별 최대 기준 크기 (100% 스케일일 때의 가상 캔버스 px)
export const AUCTION_SMALL_FIXTURE_MAX_PX = {
  easel: 18,
  pedestal: 18,
  velvet_dome: 11,
}

/**
 * 아이템의 실물 최대 길이(cm) 반환
 */
export function getItemRealMaxCm(item) {
  if (!item) return 40
  if (Number.isFinite(item.realMaxCm) && item.realMaxCm > 0) {
    return item.realMaxCm
  }
  const w = Number(item.realWidthCm) || 0
  const h = Number(item.realHeightCm) || 0
  return Math.max(w, h, 20)
}

/**
 * 서재 진열장(32종) 슬롯 내부 크기 퍼센트(16% ~ 92%) 계산
 * 공식: DISPLAY_MIN_SCALE + (DISPLAY_MAX_SCALE - DISPLAY_MIN_SCALE) * (min(realMaxCm, MAX_REAL_CM) / MAX_REAL_CM) ^ SCALE_GAMMA
 */
export function getShowcaseSlotPercent(item) {
  const realMaxCm = Math.max(0.1, getItemRealMaxCm(item))
  const ratio = Math.min(realMaxCm, MAX_REAL_CM) / MAX_REAL_CM
  return (
    DISPLAY_MIN_SCALE +
    (DISPLAY_MAX_SCALE - DISPLAY_MIN_SCALE) * Math.pow(ratio, SCALE_GAMMA)
  )
}

/**
 * 대형 6종 체급 배율 조회 (미등록 대형품은 0.75 기본값)
 */
export function getLargeItemScale(item) {
  if (item?.id && Number.isFinite(LARGE_ITEM_SCALES[item.id])) {
    return LARGE_ITEM_SCALES[item.id]
  }
  return 0.75
}

/**
 * 지하 비밀 창고(6종) 단상 박스 규칙 반환
 * - 1단계 티라노사우루스(43: 100%, 41: 95%): 슬롯 테두리 넘어 overflow: visible 허용, 상단 배지 비침범
 * - 2단계 스테고사우루스(42: 78%): 티라노보다 한 체급 작게
 * - 3단계 클래식카(47, 48: 54%): 단상 폭 안쪽에 여유 있게 두 차량 동일 크기로 배치
 * - 4단계 등신대 조각상(08: 45% 세로): 스포츠카 전고보다 크고 공룡의 약 절반 높이
 */
export function getGarageItemBox(item) {
  const scale = getLargeItemScale(item)

  if (item?.id && GARAGE_TALL_ITEM_IDS.has(item.id)) {
    const heightPct = Math.round(GARAGE_TALL_BASE_HEIGHT_PCT * scale)
    return {
      scale,
      widthPct: 48,
      heightPct,
      maxHeightPct: heightPct,
      bottomPct: GARAGE_BOTTOM_PCT,
    }
  }

  const widthPct = Math.round(GARAGE_BASE_WIDTH_PCT * scale)
  const rawHeightPct = Math.round(GARAGE_BASE_HEIGHT_PCT * scale)
  let heightPct = rawHeightPct
  if (item?.id === 'item_41') {
    heightPct = Math.min(rawHeightPct, GARAGE_GUS_HEIGHT_CAP_PCT)
  } else if (item?.id && GARAGE_CAR_ITEM_IDS.has(item.id)) {
    heightPct = Math.max(rawHeightPct, GARAGE_CAR_MIN_HEIGHT_PCT)
  }

  return {
    scale,
    widthPct,
    heightPct,
    maxHeightPct: Math.min(GARAGE_BASE_HEIGHT_PCT, heightPct),
    bottomPct: GARAGE_BOTTOM_PCT,
  }
}

/**
 * 경매장 무대(480x270 캔버스)에서 진열장 32종 물품의 상대적 크기(px) 계산
 */
export function getAuctionSmallItemPx(item, fixtureType = 'pedestal') {
  const realMaxCm = Math.max(0.1, getItemRealMaxCm(item))
  const ratio = Math.min(realMaxCm, AUCTION_SMALL_MAX_CM) / AUCTION_SMALL_MAX_CM
  const scalePct =
    AUCTION_SMALL_MIN_SCALE +
    (AUCTION_SMALL_MAX_SCALE - AUCTION_SMALL_MIN_SCALE) *
      Math.pow(ratio, AUCTION_SMALL_GAMMA)
  const baseMax =
    AUCTION_SMALL_FIXTURE_MAX_PX[fixtureType] ??
    AUCTION_SMALL_FIXTURE_MAX_PX.pedestal
  return Math.max(5, Math.round((baseMax * scalePct) / 100))
}

/**
 * 경매장 무대 출품작의 최종 렌더링 최대 박스(maxW, maxH) 반환
 * - 대형 6종(턴테이블): 창고와 동일한 4단계 체급 배율(LARGE_ITEM_SCALES) 동기화
 * - 벽면 14종(wall): 중대형 기준 박스
 * - 진열장 32종(showcase): realMaxCm 기반 경매장 전용 스케일
 */
export function getAuctionStageItemBox(item, displayType = 'pedestal') {
  const isLarge =
    item?.storageLocation === 'garage' ||
    item?.size === 'large' ||
    displayType === 'turntable'

  if (isLarge) {
    const scale = getLargeItemScale(item)
    if (item?.id && GARAGE_TALL_ITEM_IDS.has(item.id)) {
      return {
        maxW: 24,
        maxH: Math.round(AUCTION_TURNTABLE_TALL_BASE_H * scale),
      }
    }
    const maxW = Math.round(AUCTION_TURNTABLE_BASE_W * scale)
    const rawH = Math.round(AUCTION_TURNTABLE_BASE_H * scale)
    const maxH =
      item?.id && GARAGE_CAR_ITEM_IDS.has(item.id)
        ? Math.max(rawH, AUCTION_TURNTABLE_CAR_MIN_H)
        : rawH
    return { maxW, maxH }
  }

  if (item?.storageLocation === 'wall') {
    return AUCTION_WALL_BOX
  }

  const sizePx = getAuctionSmallItemPx(item, displayType)
  return { maxW: sizePx, maxH: sizePx }
}
