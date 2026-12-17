import { useEffect, useState } from 'react'
import {
  playCutsceneShotSound,
  playDoorCreakSound,
  playPistolCockSound,
  playShellCasingSound,
  playSingleHeavyFootstepSound,
  startCutsceneTinnitusSound,
  stopCutsceneSounds,
  stopPoliceSirenSound,
} from '../logic/sound.js'
import ResultScreen from './ResultScreen.jsx'

// =========================================================================
// 4연발 총구 섬광 사망 컷신 미세 조정 상수
// =========================================================================

// 4발 격발 시점 (ms): 1.35s, 2.10s, 2.85s, 3.60s
export const SHOT_TIMINGS = [1350, 2100, 2850, 3600]

// 1~3발 비선형 총구 섬광 지속 시간 (ms)
export const FLASH_DURATION_MS = 130

// 4발째(근접 과노출) 총구 섬광 지속 시간 (ms)
export const FINAL_FLASH_DURATION_MS = 160

// 등 뒤 우측 후방 총구 섬광 기준 좌표 (%)
export const FLASH_ORIGIN = {
  x: 63,
  y: 43,
}

// 침입 사운드, 최종 암전 및 게임 오버 전환 시점 (ms)
const DOOR_CREAK_MS = 150
const FOOTSTEP_TIMINGS = [550, 950]
const PISTOL_COCK_MS = 1200
const SHELL_CASING_MS = 2400
const FINAL_FADE_START_MS = 4300
const GAMEOVER_AT_MS = 5000
const MICRO_SHAKE_MS = 35

// =========================================================================
// 320x180 도트 격자 기반 4단계 플레이어 그림자 실루엣 ([x, y, width, height])
// =========================================================================

// Shot 1 (정자세): 중앙 진열장 왼쪽~책상 중앙 (X: 30%~56% [96..179], Y: 28%~100% [50..180])
const SHADOW_SHOT_1_RECTS = [
  // 머리 (정자세 뒷모습·약간 좌측 전방 투영)
  [130, 50, 16, 2],
  [126, 52, 24, 2],
  [124, 54, 28, 4],
  [122, 58, 32, 6],
  [121, 64, 34, 8],
  [120, 68, 36, 4], // 양쪽 귀 윤곽
  [122, 72, 32, 6],
  [124, 78, 28, 4],
  [126, 82, 24, 4],
  [128, 86, 20, 3],
  // 목·깃
  [130, 89, 16, 6],
  [126, 95, 24, 3],
  // 어깨선 (정장 어깨 경사)
  [116, 98, 44, 3],
  [108, 101, 60, 4],
  [103, 105, 70, 5],
  [100, 110, 76, 6],
  [98, 116, 80, 10],
  // 상체·등 그림자 (전화기와 책상 중앙 위로 드리워짐)
  [97, 126, 82, 22],
  [96, 148, 83, 32],
]

// Shot 2 (상체 숙임): 머리·어깨가 약 28% 아래로 주저앉아 진열장 하단~전화기 위로 구부정하게 꺾임
// (X: 28%~55% [90..176], Y: 48%~100% [86..180])
const SHADOW_SHOT_2_RECTS = [
  // 앞으로 푹 꺾인 머리 (진열장 하단 유리에 실루엣이 선명히 드러남)
  [114, 86, 16, 2],
  [110, 88, 24, 3],
  [107, 91, 30, 5],
  [106, 96, 32, 8],
  [108, 104, 28, 6],
  // 굽은 등과 살짝 들린 우측 어깨
  [140, 98, 22, 4],
  [136, 102, 32, 5],
  [130, 107, 40, 6],
  [96, 108, 18, 5],
  [92, 113, 80, 7],
  [90, 120, 84, 10],
  // 전화기와 책상 위로 무너지는 상체
  [90, 130, 86, 22],
  [90, 152, 86, 28],
]

// Shot 3 (책상 위 붕괴): 진열장 위 그림자는 대부분 사라지고 책상 상판·신문·전화기 위로 낮고 불규칙하게 엎어짐
// (X: 22%~54% [70..173], Y: 65%~100% [117..180])
const SHADOW_SHOT_3_RECTS = [
  // 꺾이며 책상 위로 쓰러지는 머리·굽은 등줄기 (불규칙한 붕괴 실루엣)
  [108, 117, 20, 3],
  [102, 120, 30, 4],
  [96, 124, 42, 5],
  [134, 121, 22, 4],
  [126, 125, 38, 6],
  [90, 129, 76, 6],
  // 신문지 위로 축 꺾인 왼팔·팔꿈치
  [76, 134, 20, 5],
  [70, 139, 30, 8],
  [73, 147, 26, 7],
  [78, 154, 22, 6],
  // 책상·신문·전화기 전체로 퍼진 상체 그림자
  [84, 135, 86, 12],
  [82, 147, 90, 15],
  [86, 162, 87, 18],
]

// Shot 4 (완전 정지): 책상 위에 완전히 힘없이 납작 엎드려 움직임이 없는 그림자
// (X: 20%~52% [64..166], Y: 68%~100% [122..180])
const SHADOW_SHOT_4_RECTS = [
  // 책상 상판에 완전히 힘없이 납작 눌린 머리·어깨선 (Shot 3보다 더 낮고 완만함)
  [86, 124, 18, 3],
  [80, 127, 30, 4],
  [75, 131, 44, 5],
  [112, 132, 34, 4],
  [72, 136, 86, 5],
  // 신문지 끝까지 힘없이 축 늘어진 왼팔·손
  [66, 141, 22, 5],
  [64, 146, 26, 8],
  [66, 154, 22, 6],
  // 완전히 엎드려 납작 퍼진 정지 그림자
  [74, 141, 90, 13],
  [78, 154, 88, 12],
  [82, 166, 84, 14],
]

const SHADOW_RECTS_BY_SHOT = {
  1: SHADOW_SHOT_1_RECTS,
  2: SHADOW_SHOT_2_RECTS,
  3: SHADOW_SHOT_3_RECTS,
  4: SHADOW_SHOT_4_RECTS,
}

// 4발째 전용 네 모서리 세밀한 거친 도트 혈흔 디더링 비네팅 (320x180, 4px 격자 기반)
function buildCornerBloodDither() {
  const blocks = []
  const cell = 4
  for (let y = 0; y < 180; y += cell) {
    for (let x = 0; x < 320; x += cell) {
      // 화면 중심(160, 90) 기준 타원형 정규화 거리
      const nx = (x + cell * 0.5 - 160) / 160
      const ny = (y + cell * 0.5 - 90) / 90
      const dist = Math.sqrt(nx * nx + ny * ny)
      if (dist < 0.84) continue

      // 4x4 결정적 디더링 노이즈로 거친 도트 혈흔 가장자리 생성
      const hash = ((x * 73 + y * 151) ^ (x * y)) & 15
      const threshold = (dist - 0.84) / 0.56 // 0.0 ~ ~1.02
      if (threshold <= 0.16 && hash > 3) continue
      if (threshold <= 0.34 && hash > 8) continue
      if (threshold <= 0.52 && hash > 12) continue

      let color = '#780811'
      let opacity = 0.72
      if (dist > 1.18) {
        color = '#2b0104'
        opacity = 0.96
      } else if (dist > 1.04) {
        color = '#4a0308'
        opacity = 0.88
      } else if (dist > 0.94) {
        color = '#63060d'
        opacity = 0.78
      }
      blocks.push([x, y, cell, cell, color, opacity])
    }
  }
  return blocks
}

const SHOT4_BLOOD_PIXELS = buildCornerBloodDither()

/**
 * z-20 어둠 및 역전 그림자 SVG <mask> 통합 오버레이
 * - 마스크 배경 전체: #000000 (투명 처리 -> z-20 어둠이 걷히며 z-10 밝은 서재 + z-15 총구 섬광이 화면 전체로 비침)
 * - 마스크 내부 4단계 플레이어 그림자 도트 실루엣: #ffffff (불투명 유지 -> 그림자 모양만큼만 rgba(4, 6, 12, 0.82) 어둠이 남아 빛을 차단)
 */
function ShadowMaskDarknessOverlay({ shot, durationMs }) {
  const rects = SHADOW_RECTS_BY_SHOT[shot]

  if (!rects) {
    return (
      <div
        aria-hidden="true"
        style={{ zIndex: 20, backgroundColor: 'rgba(4, 6, 12, 0.82)' }}
        className="pointer-events-none absolute inset-0"
      />
    )
  }

  const maskId = `death-shadow-cutout-mask-${shot}`

  return (
    <div
      key={`shadow-mask-burst-${shot}`}
      aria-hidden="true"
      style={{ zIndex: 20 }}
      className="pointer-events-none absolute inset-0"
    >
      {/* 20-a) SVG <mask> 적용 어둠 오버레이: 그림자 영역(#ffffff)만 rgba(4, 6, 12, 0.82) 어둠 유지 */}
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        style={{
          animation: `muzzleShadowMaskHold ${durationMs}ms linear 1 both`,
        }}
        className="pixel-art absolute inset-0 block h-full w-full select-none"
      >
        <defs>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="320"
            height="180"
          >
            {/* 마스크 배경 전체: #000000 (투명 -> 어둠 걷힘, 주변 서재·광원 노출) */}
            <rect x="0" y="0" width="320" height="180" fill="#000000" />
            {/* 마스크 내부 4단계 플레이어 그림자 도트 실루엣: #ffffff (불투명 -> 어둠 유지로 빛 차단) */}
            <g fill="#ffffff">
              {rects.map(([x, y, w, h], idx) => (
                <rect key={`mask-shadow-${idx}`} x={x} y={y} width={w} height={h} />
              ))}
            </g>
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="320"
          height="180"
          fill="rgba(4, 6, 12, 0.82)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* 20-b) 전체 화면 기본 어둠 레이어: 발포 찰나(6%~30%) 0으로 열렸다가 55%(0.65) -> 100%(1.0) 기본 어둠 복귀 */}
      <div
        style={{
          backgroundColor: 'rgba(4, 6, 12, 0.82)',
          animation: `muzzleDarknessLift ${durationMs}ms linear 1 both`,
        }}
        className="absolute inset-0"
      />
    </div>
  )
}

function Shot4BloodVignetteOverlay({ durationMs }) {
  return (
    <div
      aria-hidden="true"
      style={{
        zIndex: 25,
        animation: `shot4BloodVignette ${durationMs}ms linear 1 both`,
      }}
      className="pointer-events-none absolute inset-0"
    >
      {/* 모서리에서 안쪽으로 스며드는 검붉은 바탕 비네팅 */}
      <div
        style={{
          background:
            'radial-gradient(ellipse 72% 68% at 50% 50%, rgba(0, 0, 0, 0) 42%, rgba(92, 6, 12, 0.56) 80%, rgba(56, 2, 6, 0.92) 100%)',
        }}
        className="absolute inset-0"
      />
      {/* 네 모서리 거친 도트 혈흔 클러스터 */}
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="pixel-art absolute inset-0 block h-full w-full select-none"
      >
        {SHOT4_BLOOD_PIXELS.map(([x, y, w, h, color, op], idx) => (
          <rect
            key={`blood-${idx}`}
            x={x}
            y={y}
            width={w}
            height={h}
            fill={color}
            opacity={op}
          />
        ))}
      </svg>
    </div>
  )
}

/**
 * 불 꺼진 서재 4연발 총구 섬광·그림자 사망 컷신 및 전용 게임 오버 화면
 * - 시점 100% 정면 고정 (카메라 회전/기울기/줌/이동 없음, 발포 순간 30ms 2~3px 초미세 진동만 적용)
 * - 0.00s ~ 1.35s: 칠흑 암전 (#000000) + 문고리/나무문 삐걱임(0.15s) + 구두 발소리 2회(0.55s, 0.95s) + 장전음(1.20s)
 * - 1.35s (Shot 1): 정자세 그림자 + 130ms 비선형 섬광 + 1차 격발/피격음
 * - 2.10s (Shot 2): 상체 숙임 그림자 + 130ms 비선형 섬광 + 2차 격발/의자 삐걱임 (+ 2.40s 탄피 소리)
 * - 2.85s (Shot 3): 책상 위 붕괴 그림자 + 130ms 비선형 섬광 + 먹먹한 3차 격발음 + 3.8kHz 이명 시작
 * - 3.60s (Shot 4): 완전 정지 그림자 + 160ms 과노출 섬광 + 4발째 전용 도트 붉은 혈흔 비네팅 + 뭉개진 4차 격발음
 * - 3.76s ~ 5.00s: 완전 암전 속에서 이명음만 서서히 잦아든 뒤 5.00s에 "사망" 게임 오버 화면 전환
 */
export default function EnforcerDeathCutscene({
  day,
  cash = 0,
  stats = null,
  transactionLog = [],
  onRestart,
}) {
  const [stage, setStage] = useState('cutscene') // 'cutscene' | 'gameover'
  const [activeShot, setActiveShot] = useState(0) // 0 (대기 암전) | 1 | 2 | 3 | 4
  const [isMicroShaking, setIsMicroShaking] = useState(false)
  const [isFinalFadeout, setIsFinalFadeout] = useState(false)

  useEffect(() => {
    stopPoliceSirenSound()
    stopCutsceneSounds()

    const timers = []

    // 0.15s: 등 뒤 문고리 철컥 + 낡은 나무문 삐걱임
    timers.push(
      window.setTimeout(() => {
        playDoorCreakSound()
      }, DOOR_CREAK_MS),
    )

    // 0.55s, 0.95s: 묵직하고 둔탁한 구두 발소리 2회 후 정지
    FOOTSTEP_TIMINGS.forEach((ms) => {
      timers.push(
        window.setTimeout(() => {
          playSingleHeavyFootstepSound()
        }, ms),
      )
    })

    // 1.20s: 차가운 금속성 권총 해머/슬라이드 장전음
    timers.push(
      window.setTimeout(() => {
        playPistolCockSound()
      }, PISTOL_COCK_MS),
    )

    // 1.35s / 2.10s / 2.85s / 3.60s: 4연발 격발 + 역전 그림자 마스크 전환 + 비선형 섬광(130ms/160ms) + 30ms 초미세 진동
    SHOT_TIMINGS.forEach((shotMs, idx) => {
      const shotNum = idx + 1

      timers.push(
        window.setTimeout(() => {
          setActiveShot(shotNum)
          setIsMicroShaking(true)
          playCutsceneShotSound(shotNum)
          if (shotNum === 3) {
            const tinnitusSec = Math.max(1.2, (GAMEOVER_AT_MS - shotMs - 70) / 1000)
            startCutsceneTinnitusSound(tinnitusSec)
          }
        }, shotMs),
      )

      timers.push(
        window.setTimeout(() => {
          setIsMicroShaking(false)
        }, shotMs + MICRO_SHAKE_MS),
      )
    })

    // 2.40s: 2발째 직후 바닥에 떨어져 튕기는 금속 탄피 소리
    timers.push(
      window.setTimeout(() => {
        playShellCasingSound()
      }, SHELL_CASING_MS),
    )

    // 4.30s ~ 5.00s: 게임 오버 전환 직전에만 서서히 완전한 검정(#000000)으로 암전
    timers.push(
      window.setTimeout(() => {
        setIsFinalFadeout(true)
      }, FINAL_FADE_START_MS),
    )

    // 5.00s: 완전 정적 후 기존 "사망" 게임 오버 화면으로 전환
    timers.push(
      window.setTimeout(() => {
        stopCutsceneSounds()
        setStage('gameover')
      }, GAMEOVER_AT_MS),
    )

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      stopCutsceneSounds()
    }
  }, [])

  if (stage === 'gameover') {
    return (
      <div className="fixed inset-0 z-50 bg-[#060609]">
        <ResultScreen
          outcome="death"
          day={day}
          cash={cash}
          stats={stats}
          transactionLog={transactionLog}
          onRestart={onRestart}
        />
      </div>
    )
  }

  const isFinalShot = activeShot === 4
  const currentFlashDurationMs = isFinalShot
    ? FINAL_FLASH_DURATION_MS
    : FLASH_DURATION_MS

  // z-10 서재 배경 필터: 밝고 차가운 고대비 상태로 대기 (z-20 어둠 마스크가 걷히는 순간 즉시 선명하게 드러남)
  const studyFilter = 'grayscale(0.65) contrast(1.35) brightness(1.45)'

  // z-15 총구 섬광 광원 (우측 후방 63% 43%에서 좌측 전방으로 퍼지는 차가운 백색 글로우)
  const muzzleGlowBackground = isFinalShot
    ? `radial-gradient(ellipse 118% 120% at ${FLASH_ORIGIN.x}% ${FLASH_ORIGIN.y}%, rgba(235, 245, 255, 0.62) 0%, rgba(210, 232, 255, 0.36) 46%, rgba(165, 200, 245, 0.16) 78%, rgba(120, 160, 220, 0.04) 100%)`
    : `radial-gradient(ellipse 118% 120% at ${FLASH_ORIGIN.x}% ${FLASH_ORIGIN.y}%, rgba(225, 240, 255, 0.45) 0%, rgba(200, 226, 255, 0.28) 46%, rgba(155, 192, 240, 0.12) 78%, rgba(110, 150, 215, 0.03) 100%)`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black">
      {/* DayStudyCanvas와 100% 동일한 16:9 고정 프레임 (회전·기울기·줌·이동 절대 금지) */}
      <div
        style={{
          width: 'min(100vw, calc(100vh * 16 / 9))',
          aspectRatio: '16 / 9',
        }}
        className={`relative overflow-hidden bg-black ${
          isMicroShaking ? 'animate-micro-shot-shake' : ''
        }`}
      >
        {/* 1) z-10: 고정 서재 배경 (밝고 차가운 고대비 필터) */}
        <img
          src="./assets/day_study.png"
          alt=""
          draggable={false}
          style={{
            zIndex: 10,
            filter: studyFilter,
          }}
          className="pixel-art pointer-events-none absolute inset-0 block h-full w-full object-fill select-none"
        />

        {/* 2) z-15: 총구 섬광 광원 오버레이 (우측 후방 63% 43% -> 좌측 전방 차가운 백색 글로우) */}
        {activeShot > 0 && (
          <div
            key={`flash-glare-${activeShot}`}
            aria-hidden="true"
            style={{
              zIndex: 15,
              background: muzzleGlowBackground,
              animation: `${
                isFinalShot ? 'muzzleColdGlareFinal' : 'muzzleColdGlare'
              } ${currentFlashDurationMs}ms linear 1 both`,
            }}
            className="pointer-events-none absolute inset-0"
          />
        )}

        {/* 3) z-20: 어둠 및 역전 그림자 SVG <mask> 통합 오버레이
            (그림자 영역만 rgba(4, 6, 12, 0.82)로 남아 빛을 차단하고, 나머지 주변 서재·광원이 환하게 비침) */}
        <ShadowMaskDarknessOverlay
          shot={activeShot}
          durationMs={currentFlashDurationMs}
        />

        {/* 4) z-25: 4발째 섬광 순간에만 네 모서리에서 번지는 거친 도트 붉은 혈흔 비네팅 */}
        {isFinalShot && (
          <Shot4BloodVignetteOverlay
            key="shot4-blood-vignette"
            durationMs={FINAL_FLASH_DURATION_MS}
          />
        )}

        {/* 5) z-30: 컷신 맨 끝(4.3s ~ 5.0s) 게임 오버 전환 직전에만 서서히 완전한 검정(#000000)으로 암전 */}
        <div
          aria-hidden="true"
          style={{
            zIndex: 30,
            backgroundColor: '#000000',
            opacity: isFinalFadeout ? 1 : 0,
            transition: 'opacity 700ms ease-in',
          }}
          className="pointer-events-none absolute inset-0"
        />
      </div>
    </div>
  )
}
