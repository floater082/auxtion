// Web Audio API 기반 8비트 레트로 신스 효과음 엔진 (외부 오디오 파일 없음)

let audioCtx = null
let muted = false
let activeSirenNodes = []
let activeCutsceneNodes = []
let activePhoneRingNodes = []

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

/**
 * 브라우저 오디오 정책 대응: 첫 클릭/입력 시 AudioContext 안전 활성화
 */
export function unlockAudio() {
  getAudioContext()
}

export function isSoundMuted() {
  return muted
}

export function stopPoliceSirenSound() {
  activeSirenNodes.forEach((node) => {
    try {
      node.stop()
    } catch {
      // 이미 종료된 오실레이터 무시
    }
    try {
      node.disconnect()
    } catch {
      // 무시
    }
  })
  activeSirenNodes = []
}

export function stopCutsceneSounds() {
  activeCutsceneNodes.forEach((node) => {
    try {
      if (typeof node.stop === 'function') {
        node.stop()
      }
    } catch {
      // 이미 종료된 오실레이터/버퍼 무시
    }
    try {
      node.disconnect()
    } catch {
      // 무시
    }
  })
  activeCutsceneNodes = []
}

function trackCutsceneNodes(...nodes) {
  activeCutsceneNodes.push(...nodes)
}

export function stopPhoneRing() {
  activePhoneRingNodes.forEach((node) => {
    try {
      if (typeof node.stop === 'function') {
        node.stop()
      }
    } catch {
      // 이미 종료된 오실레이터 무시
    }
    try {
      node.disconnect()
    } catch {
      // 무시
    }
  })
  activePhoneRingNodes = []
}

export function setSoundMuted(nextMuted) {
  muted = Boolean(nextMuted)
  if (muted) {
    stopPoliceSirenSound()
    stopCutsceneSounds()
    stopPhoneRing()
  }
}

function playTone({
  type = 'square',
  freqStart = 440,
  freqEnd = null,
  duration = 0.08,
  delay = 0,
  volume = 0.08,
  trackAsSiren = false,
  trackAsCutscene = false,
}) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freqStart, now)
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + duration,
    )
  }

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(volume, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.015)

  if (trackAsSiren) {
    activeSirenNodes.push(osc, gain)
  }
  if (trackAsCutscene) {
    activeCutsceneNodes.push(osc, gain)
  }
}

function playNoiseBurst({
  duration = 0.07,
  delay = 0,
  volume = 0.06,
  filterFreq = 900,
  filterType = 'lowpass',
  q = 1,
  trackAsCutscene = false,
}) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount)
  }

  const now = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  src.buffer = buffer
  filter.type = filterType
  filter.frequency.setValueAtTime(filterFreq, now)
  if (q !== 1) {
    filter.Q.setValueAtTime(q, now)
  }

  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  src.start(now)
  src.stop(now + duration + 0.01)

  if (trackAsCutscene) {
    activeCutsceneNodes.push(src, filter, gain)
  }
}

// === 밤 오페라 경매장 효과음 ===

/** 1) 플레이어 입찰 클릭음 */
export function playPlayerBidSound() {
  playTone({ type: 'square', freqStart: 540, freqEnd: 780, duration: 0.065, volume: 0.07 })
}

/** 2) 관중 입찰 알림음 */
export function playCrowdBidSound() {
  playTone({ type: 'triangle', freqStart: 392, freqEnd: 494, duration: 0.075, volume: 0.07 })
}

/** 3) 점프 입찰 시 짧은 강조음 */
export function playJumpBidSound() {
  playTone({ type: 'square', freqStart: 440, duration: 0.055, delay: 0, volume: 0.075 })
  playTone({ type: 'square', freqStart: 659, duration: 0.055, delay: 0.05, volume: 0.075 })
  playTone({ type: 'square', freqStart: 880, duration: 0.09, delay: 0.1, volume: 0.08 })
}

/** 4) 카운트다운 틱 소리 ("한 번..." / "두 번...") */
export function playCountdownTickSound(isUrgent = false) {
  playTone({
    type: 'square',
    freqStart: isUrgent ? 520 : 340,
    freqEnd: isUrgent ? 420 : 280,
    duration: 0.05,
    volume: isUrgent ? 0.07 : 0.05,
  })
}

/**
 * 단일 원목 경매 망치 타격음 ("탁!" — 우드블록/원목 공명 모달 합성)
 * - 580Hz 원목 몸통 공명 + 1,180Hz 단단한 목재 배음 + 920Hz/2,350Hz 공진 충격 노이즈 + 240Hz 가벼운 단상 울림
 */
function playWoodGavelHit(ctx, startTime, intensity = 1.0, pitchMult = 1.0) {
  // 1) 원목 타격대 주 공명 (속이 단단한 나무 "탁" 바디, 580Hz -> 510Hz)
  const bodyOsc = ctx.createOscillator()
  const bodyGain = ctx.createGain()
  bodyOsc.type = 'sine'
  bodyOsc.frequency.setValueAtTime(580 * pitchMult, startTime)
  bodyOsc.frequency.exponentialRampToValueAtTime(510 * pitchMult, startTime + 0.045)
  bodyGain.gain.setValueAtTime(0.0001, startTime)
  bodyGain.gain.linearRampToValueAtTime(0.22 * intensity, startTime + 0.0012)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.058)
  bodyOsc.connect(bodyGain)
  bodyGain.connect(ctx.destination)
  bodyOsc.start(startTime)
  bodyOsc.stop(startTime + 0.068)

  // 2) 단단한 목재 2차 배음 (딱 떨어지는 나무 질감, 1,180Hz -> 1,050Hz)
  const overtoneOsc = ctx.createOscillator()
  const overtoneFilter = ctx.createBiquadFilter()
  const overtoneGain = ctx.createGain()
  overtoneOsc.type = 'triangle'
  overtoneOsc.frequency.setValueAtTime(1180 * pitchMult, startTime)
  overtoneOsc.frequency.exponentialRampToValueAtTime(1050 * pitchMult, startTime + 0.025)
  overtoneFilter.type = 'lowpass'
  overtoneFilter.frequency.setValueAtTime(2600, startTime)
  overtoneGain.gain.setValueAtTime(0.0001, startTime)
  overtoneGain.gain.linearRampToValueAtTime(0.14 * intensity, startTime + 0.001)
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.032)
  overtoneOsc.connect(overtoneFilter)
  overtoneFilter.connect(overtoneGain)
  overtoneGain.connect(ctx.destination)
  overtoneOsc.start(startTime)
  overtoneOsc.stop(startTime + 0.042)

  // 3) 원목 단상 가벼운 바닥 울림 (저음 붐 없이 단단한 무게감만, 240Hz -> 170Hz)
  const deskOsc = ctx.createOscillator()
  const deskGain = ctx.createGain()
  deskOsc.type = 'sine'
  deskOsc.frequency.setValueAtTime(240 * pitchMult, startTime)
  deskOsc.frequency.exponentialRampToValueAtTime(170 * pitchMult, startTime + 0.042)
  deskGain.gain.setValueAtTime(0.0001, startTime)
  deskGain.gain.linearRampToValueAtTime(0.095 * intensity, startTime + 0.0015)
  deskGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.048)
  deskOsc.connect(deskGain)
  deskGain.connect(ctx.destination)
  deskOsc.start(startTime)
  deskOsc.stop(startTime + 0.058)

  // 4) 나무와 나무가 부딪히는 순간의 공진 충격파 (920Hz 목재 노크 + 2,350Hz 표면 크랙)
  const noiseDur = 0.032
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * noiseDur))
  const noiseBuf = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const ch = noiseBuf.getChannelData(0)
  for (let i = 0; i < sampleCount; i += 1) {
    const env = Math.pow(1 - i / sampleCount, 2.2)
    ch[i] = (Math.random() * 2 - 1) * env
  }

  // 4a) 920Hz 고Q 밴드패스 — 우드블록 특유의 텅 빈 목재 노크감
  const woodKnockSrc = ctx.createBufferSource()
  woodKnockSrc.buffer = noiseBuf
  const woodKnockFilter = ctx.createBiquadFilter()
  woodKnockFilter.type = 'bandpass'
  woodKnockFilter.frequency.setValueAtTime(920 * pitchMult, startTime)
  woodKnockFilter.Q.setValueAtTime(5.2, startTime)
  const woodKnockGain = ctx.createGain()
  woodKnockGain.gain.setValueAtTime(0.28 * intensity, startTime)
  woodKnockGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.03)
  woodKnockSrc.connect(woodKnockFilter)
  woodKnockFilter.connect(woodKnockGain)
  woodKnockGain.connect(ctx.destination)
  woodKnockSrc.start(startTime)
  woodKnockSrc.stop(startTime + noiseDur + 0.008)

  // 4b) 2,350Hz 단단한 표면 충돌 크랙 (18ms 초단기 감쇠)
  const crackSrc = ctx.createBufferSource()
  crackSrc.buffer = noiseBuf
  const crackFilter = ctx.createBiquadFilter()
  crackFilter.type = 'bandpass'
  crackFilter.frequency.setValueAtTime(2350 * pitchMult, startTime)
  crackFilter.Q.setValueAtTime(2.8, startTime)
  const crackGain = ctx.createGain()
  crackGain.gain.setValueAtTime(0.18 * intensity, startTime)
  crackGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.018)
  crackSrc.connect(crackFilter)
  crackFilter.connect(crackGain)
  crackGain.connect(ctx.destination)
  crackSrc.start(startTime)
  crackSrc.stop(startTime + 0.025)

  // 5) 오페라 극장 목재 단상의 아주 미세한 초기 반사음 (0.026초 뒤 잔향)
  const slapTime = startTime + 0.026
  const slapOsc = ctx.createOscillator()
  const slapGain = ctx.createGain()
  slapOsc.type = 'sine'
  slapOsc.frequency.setValueAtTime(610 * pitchMult, slapTime)
  slapOsc.frequency.exponentialRampToValueAtTime(520 * pitchMult, slapTime + 0.035)
  slapGain.gain.setValueAtTime(0.0001, slapTime)
  slapGain.gain.linearRampToValueAtTime(0.032 * intensity, slapTime + 0.002)
  slapGain.gain.exponentialRampToValueAtTime(0.0001, slapTime + 0.042)
  slapOsc.connect(slapGain)
  slapGain.connect(ctx.destination)
  slapOsc.start(slapTime)
  slapOsc.stop(slapTime + 0.05)
}

/**
 * 5) 낙찰 나무 망치 3타 소리 (딱! — 딱! — 딱!)
 * 단단한 원목 경매 망치로 목재 단상을 3회 연속 두드리는 리얼 목재 타격음
 */
export function playGavelStrikeSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const baseTime = ctx.currentTime
  const strikes = [
    { delay: 0.0, intensity: 0.92, pitchMult: 0.985 },
    { delay: 0.19, intensity: 0.96, pitchMult: 1.012 },
    { delay: 0.39, intensity: 1.08, pitchMult: 1.0 },
  ]

  strikes.forEach(({ delay, intensity, pitchMult }) => {
    playWoodGavelHit(ctx, baseTime + delay, intensity, pitchMult)
  })
}

/** 6) 정산 수익 띠링 소리 */
export function playSettlementSound(netProfit) {
  if (netProfit > 0) {
    playTone({ type: 'square', freqStart: 523, duration: 0.07, delay: 0, volume: 0.07 })
    playTone({ type: 'square', freqStart: 659, duration: 0.07, delay: 0.07, volume: 0.07 })
    playTone({ type: 'square', freqStart: 784, duration: 0.07, delay: 0.14, volume: 0.07 })
    playTone({ type: 'square', freqStart: 1046, duration: 0.14, delay: 0.21, volume: 0.08 })
  } else if (netProfit < 0) {
    playTone({ type: 'triangle', freqStart: 260, duration: 0.1, delay: 0, volume: 0.06 })
    playTone({ type: 'triangle', freqStart: 196, duration: 0.16, delay: 0.1, volume: 0.06 })
  }
}

/** 7) 망꾼 경고 비프음 */
export function playLookoutBeepSound() {
  playTone({ type: 'square', freqStart: 880, duration: 0.08, delay: 0, volume: 0.085 })
  playTone({ type: 'square', freqStart: 880, duration: 0.08, delay: 0.14, volume: 0.085 })
  playTone({ type: 'square', freqStart: 1046, duration: 0.12, delay: 0.28, volume: 0.09 })
}

/**
 * 8) 경찰 단속 효과음 (이전 버전의 깔끔하고 덜 자극적인 레트로 8비트 톤으로 복구)
 */
export function playPoliceSirenSound() {
  stopPoliceSirenSound()
  const steps = [
    { f1: 620, f2: 880, d: 0 },
    { f1: 880, f2: 620, d: 0.24 },
    { f1: 620, f2: 880, d: 0.48 },
    { f1: 880, f2: 580, d: 0.72 },
  ]
  for (const s of steps) {
    playTone({
      type: 'square',
      freqStart: s.f1,
      freqEnd: s.f2,
      duration: 0.23,
      delay: s.d,
      volume: 0.07,
      trackAsSiren: true,
    })
  }
}

/** 9) 안전 도주 성공음 */
export function playEscapeSound() {
  playTone({ type: 'triangle', freqStart: 440, freqEnd: 587, duration: 0.08, delay: 0, volume: 0.08 })
  playTone({ type: 'triangle', freqStart: 587, freqEnd: 784, duration: 0.12, delay: 0.08, volume: 0.08 })
}

// === 낮 서재 상호작용용 가벼운 8비트 효과음 ===

/** 10) 서재 사물 클릭음 */
export function playObjectClickSound() {
  playTone({ type: 'triangle', freqStart: 520, freqEnd: 660, duration: 0.045, volume: 0.06 })
}

/** 11) 종이 넘기는 소리 (신문 / 초대장) */
export function playPaperRustleSound() {
  playNoiseBurst({ duration: 0.09, delay: 0, volume: 0.055, filterFreq: 1800, filterType: 'bandpass' })
  playNoiseBurst({ duration: 0.06, delay: 0.06, volume: 0.04, filterFreq: 2200, filterType: 'bandpass' })
}

/**
 * 12) 전화기 숫자 버튼음 — 실제 버튼식 전화기 표준 DTMF(이중 순수 사인파) + 미세한 저역 클릭감
 * 행(Low): [1,2,3]=697Hz, [4,5,6]=770Hz, [7,8,9]=852Hz, [*,0,#]=941Hz
 * 열(High): [1,4,7,*]=1209Hz, [2,5,8,0]=1336Hz, [3,6,9,#]=1477Hz
 */
const DTMF_TABLE = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
}

function playDualSineBurst({
  freq1,
  freq2,
  duration = 0.09,
  delay = 0,
  volume = 0.065,
  fade = 0.005,
}) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const start = ctx.currentTime + delay
  const end = start + duration

  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const gain1 = ctx.createGain()
  const gain2 = ctx.createGain()

  osc1.type = 'sine'
  osc2.type = 'sine'
  osc1.frequency.setValueAtTime(freq1, start)
  osc2.frequency.setValueAtTime(freq2, start)

  ;[gain1, gain2].forEach((g) => {
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(volume, start + fade)
    g.gain.setValueAtTime(volume, Math.max(start + fade, end - fade))
    g.gain.linearRampToValueAtTime(0.0001, end)
  })

  osc1.connect(gain1)
  osc2.connect(gain2)
  gain1.connect(ctx.destination)
  gain2.connect(ctx.destination)

  osc1.start(start)
  osc2.start(start)
  osc1.stop(end + 0.01)
  osc2.stop(end + 0.01)
}

export function playPhoneKey(key) {
  if (muted) return
  const pair = DTMF_TABLE[String(key)] || [770, 1336]
  playDualSineBurst({
    freq1: pair[0],
    freq2: pair[1],
    duration: 0.09,
    delay: 0,
    volume: 0.065,
    fade: 0.005,
  })
  // 버튼이 눌리는 둔탁한 물리 클릭감 (0.015초 저역 필터 노이즈)
  playNoiseBurst({
    duration: 0.015,
    delay: 0,
    volume: 0.028,
    filterFreq: 380,
    filterType: 'lowpass',
  })
}

export const playPhoneDigitSound = playPhoneKey

/**
 * 13) 수화기 통화 연결음 — 440Hz + 480Hz 사인파 0.25초 울림 / 0.15초 쉼 × 2회 + 짧은 수화기 들림 클릭
 */
export function playPhoneConnect() {
  if (muted) return
  playDualSineBurst({
    freq1: 440,
    freq2: 480,
    duration: 0.25,
    delay: 0,
    volume: 0.045,
    fade: 0.008,
  })
  playDualSineBurst({
    freq1: 440,
    freq2: 480,
    duration: 0.25,
    delay: 0.4,
    volume: 0.045,
    fade: 0.008,
  })
  // 수화기 들림 클릭음 (두 번째 신호음 직후)
  playNoiseBurst({
    duration: 0.025,
    delay: 0.7,
    volume: 0.045,
    filterFreq: 520,
    filterType: 'lowpass',
  })
}

export const playPhoneConnectSound = playPhoneConnect

/**
 * 14) 잘못된 번호 오류음 — 480Hz + 620Hz 사인파 0.15초 간격 2회 (실제 통화중/결번 톤)
 */
export function playPhoneError() {
  if (muted) return
  playDualSineBurst({
    freq1: 480,
    freq2: 620,
    duration: 0.14,
    delay: 0,
    volume: 0.05,
    fade: 0.006,
  })
  playDualSineBurst({
    freq1: 480,
    freq2: 620,
    duration: 0.14,
    delay: 0.29,
    volume: 0.05,
    fade: 0.006,
  })
}

export const playPhoneErrorSound = playPhoneError

/**
 * 14-2) 8비트 전화 벨소리 (레트로 탁상 전화기 2연타 떨림 벨 — 전역 음소거 연동)
 */
export function playPhoneRing() {
  if (muted) return
  stopPhoneRing()
  const ctx = getAudioContext()
  if (!ctx) return

  const baseNow = ctx.currentTime
  // 2회 짧은 떨림 벨 (따르르릉— 따르르릉—, 0.0s ~ 0.84s로 0.9s 진동 구간과 정확히 싱크)
  const burstStarts = [0, 0.46]
  const pulsesPerBurst = 7
  const pulseDur = 0.048

  burstStarts.forEach((burstOffset) => {
    for (let i = 0; i < pulsesPerBurst; i += 1) {
      const start = baseNow + burstOffset + i * pulseDur
      const end = start + pulseDur - 0.004
      const freq = i % 2 === 0 ? 880 : 1108

      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, start)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(2400, start)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(0.042, start + 0.005)
      gain.gain.setValueAtTime(0.042, Math.max(start + 0.005, end - 0.006))
      gain.gain.linearRampToValueAtTime(0.0001, end)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)

      activePhoneRingNodes.push(osc, filter, gain)
      osc.start(start)
      osc.stop(end + 0.01)
    }
  })
}

export const playPhoneRingSound = playPhoneRing

/**
 * 14-3) 수화기 들기 효과음 (벨소리 즉시 중단 + 수화기 드는 물리 클릭 + 회선 연결음)
 */
export function playPhonePickup() {
  stopPhoneRing()
  if (muted) return
  playNoiseBurst({
    duration: 0.035,
    delay: 0,
    volume: 0.055,
    filterFreq: 680,
    filterType: 'lowpass',
  })
  playTone({
    type: 'triangle',
    freqStart: 420,
    freqEnd: 640,
    duration: 0.075,
    delay: 0.03,
    volume: 0.05,
  })
}

export const playPhonePickupSound = playPhonePickup

/** 15) 물품 판매 정산음 */
export function playSaleCashSound(netProfit = 0) {
  if (netProfit >= 0) {
    playTone({ type: 'square', freqStart: 587, duration: 0.065, delay: 0, volume: 0.065 })
    playTone({ type: 'square', freqStart: 784, duration: 0.075, delay: 0.065, volume: 0.07 })
    playTone({ type: 'square', freqStart: 1046, duration: 0.12, delay: 0.14, volume: 0.075 })
  } else {
    playTone({ type: 'triangle', freqStart: 310, duration: 0.09, delay: 0, volume: 0.06 })
    playTone({ type: 'triangle', freqStart: 220, duration: 0.14, delay: 0.09, volume: 0.06 })
  }
}

/** 16) 경매 초대장 붉은 봉랍 뜯는 소리 */
export function playWaxSealSound() {
  playTone({ type: 'triangle', freqStart: 190, freqEnd: 95, duration: 0.08, delay: 0, volume: 0.09 })
  playNoiseBurst({ duration: 0.11, delay: 0.04, volume: 0.065, filterFreq: 1400, filterType: 'bandpass' })
  playTone({ type: 'square', freqStart: 523, freqEnd: 659, duration: 0.09, delay: 0.12, volume: 0.06 })
}

/** 17) 지하 비밀 창고(벙커) 해금 효과음 (철제 잠금장치 해제 + 웅장한 개방 화음) */
export function playGarageUnlockSound() {
  playNoiseBurst({ duration: 0.07, delay: 0, volume: 0.08, filterFreq: 680, filterType: 'bandpass' })
  playTone({ type: 'triangle', freqStart: 180, freqEnd: 110, duration: 0.12, delay: 0.02, volume: 0.11 })
  playTone({ type: 'square', freqStart: 392, duration: 0.09, delay: 0.14, volume: 0.07 })
  playTone({ type: 'square', freqStart: 523, duration: 0.09, delay: 0.23, volume: 0.075 })
  playTone({ type: 'square', freqStart: 659, duration: 0.09, delay: 0.32, volume: 0.08 })
  playTone({ type: 'square', freqStart: 784, duration: 0.2, delay: 0.41, volume: 0.085 })
}

/**
 * 17-2) 게임 클리어 전용 8비트 오페라 팡파레
 * - 어두운 단조(A minor) 선율에서 웅장한 피카르디 3도 장화음(A major)으로 해소되는 오리지널 오페라풍 엔딩 사운드
 */
export function playGameClearSound() {
  if (muted) return
  // 베이스 라인 (묵직한 트라이앵글 저음)
  playTone({ type: 'triangle', freqStart: 220, duration: 0.22, delay: 0.0, volume: 0.08 })
  playTone({ type: 'triangle', freqStart: 196, duration: 0.22, delay: 0.22, volume: 0.08 })
  playTone({ type: 'triangle', freqStart: 164.81, duration: 0.24, delay: 0.44, volume: 0.085 })
  playTone({ type: 'triangle', freqStart: 220, duration: 0.72, delay: 0.68, volume: 0.095 })

  // 주선율 (클래식 오페라풍 상승 카덴차 -> 장3도 해소)
  playTone({ type: 'square', freqStart: 440, duration: 0.16, delay: 0.0, volume: 0.048 })
  playTone({ type: 'square', freqStart: 523.25, duration: 0.16, delay: 0.15, volume: 0.05 })
  playTone({ type: 'square', freqStart: 587.33, duration: 0.16, delay: 0.3, volume: 0.052 })
  playTone({ type: 'square', freqStart: 659.25, duration: 0.2, delay: 0.45, volume: 0.055 })

  // 최종 장화음 해소 (A4 + C#5 + E5 + A5)
  playTone({ type: 'triangle', freqStart: 440, duration: 0.72, delay: 0.68, volume: 0.06 })
  playTone({ type: 'square', freqStart: 554.37, duration: 0.68, delay: 0.68, volume: 0.042 })
  playTone({ type: 'triangle', freqStart: 659.25, duration: 0.7, delay: 0.68, volume: 0.055 })
  playTone({ type: 'square', freqStart: 880, duration: 0.74, delay: 0.72, volume: 0.05 })
  // 잔향 반짝임
  playTone({ type: 'sine', freqStart: 1108.73, duration: 0.42, delay: 0.88, volume: 0.032 })
}

/** 18) 일수 명함이 나무 책상 위를 미끄러지며 스치는 짧은 종이 마찰음 */
export function playCardSlideSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const duration = 0.42
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleCount
    const env = Math.sin(Math.min(1, t * 5) * (Math.PI / 2)) * Math.pow(1 - t, 1.35)
    data[i] = (Math.random() * 2 - 1) * env
  }

  const now = ctx.currentTime
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  src.buffer = buffer
  filter.type = 'bandpass'
  filter.Q.setValueAtTime(1.8, now)
  filter.frequency.setValueAtTime(1550, now)
  filter.frequency.exponentialRampToValueAtTime(520, now + duration)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.085, now + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  src.start(now)
  src.stop(now + duration + 0.02)

  // 책상에 톡 떨어지는 가벼운 착지 마찰감
  playNoiseBurst({
    duration: 0.03,
    delay: 0.02,
    volume: 0.045,
    filterFreq: 720,
    filterType: 'lowpass',
  })
}

/** 19) 사망 컷신 — 등 뒤 문고리 철컥 + 낡은 나무문 삐걱임 */
export function playDoorCreakSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  // 1) 문고리 걸쇠 철컥 (짧은 금속 클릭 2연타)
  playNoiseBurst({
    duration: 0.022,
    delay: 0,
    volume: 0.11,
    filterFreq: 3800,
    filterType: 'highpass',
    trackAsCutscene: true,
  })
  playTone({
    type: 'square',
    freqStart: 2050,
    freqEnd: 920,
    duration: 0.024,
    delay: 0,
    volume: 0.065,
    trackAsCutscene: true,
  })
  playNoiseBurst({
    duration: 0.026,
    delay: 0.045,
    volume: 0.095,
    filterFreq: 2600,
    filterType: 'bandpass',
    q: 2.2,
    trackAsCutscene: true,
  })
  playTone({
    type: 'triangle',
    freqStart: 1480,
    freqEnd: 640,
    duration: 0.028,
    delay: 0.045,
    volume: 0.06,
    trackAsCutscene: true,
  })

  // 2) 낡은 나무문 경첩 삐걱임 (0.07s ~ 0.41s, 느린 공명 스윕 + 미세 진동)
  const start = ctx.currentTime + 0.07
  const dur = 0.34
  const osc = ctx.createOscillator()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(165, start)
  osc.frequency.linearRampToValueAtTime(248, start + 0.14)
  osc.frequency.linearRampToValueAtTime(212, start + 0.24)
  osc.frequency.linearRampToValueAtTime(152, start + dur)

  lfo.type = 'sine'
  lfo.frequency.setValueAtTime(19, start)
  lfoGain.gain.setValueAtTime(16, start)
  lfo.connect(lfoGain)
  lfoGain.connect(osc.frequency)

  filter.type = 'bandpass'
  filter.Q.setValueAtTime(7.5, start)
  filter.frequency.setValueAtTime(480, start)
  filter.frequency.linearRampToValueAtTime(720, start + 0.16)
  filter.frequency.linearRampToValueAtTime(410, start + dur)

  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(0.068, start + 0.045)
  gain.gain.setValueAtTime(0.055, start + 0.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(start)
  lfo.start(start)
  osc.stop(start + dur + 0.02)
  lfo.stop(start + dur + 0.02)
  trackCutsceneNodes(osc, lfo, lfoGain, filter, gain)
}

/** 19-2) 사망 컷신 — 묵직하고 둔탁한 구두 발소리 단발 */
export function playSingleHeavyFootstepSound() {
  if (muted) return
  // 구두 굽 착지
  playTone({
    type: 'triangle',
    freqStart: 94,
    freqEnd: 33,
    duration: 0.13,
    delay: 0,
    volume: 0.21,
    trackAsCutscene: true,
  })
  playNoiseBurst({
    duration: 0.065,
    delay: 0,
    volume: 0.085,
    filterFreq: 280,
    filterType: 'lowpass',
    trackAsCutscene: true,
  })
  // 앞창 무게 실림
  playTone({
    type: 'sine',
    freqStart: 66,
    freqEnd: 28,
    duration: 0.095,
    delay: 0.032,
    volume: 0.11,
    trackAsCutscene: true,
  })
  playNoiseBurst({
    duration: 0.045,
    delay: 0.032,
    volume: 0.045,
    filterFreq: 210,
    filterType: 'lowpass',
    trackAsCutscene: true,
  })
}

/** 19-3) 구버전 호환: 무거운 구두 발소리 (3회) */
export function playEnforcerFootstepsSound() {
  if (muted) return
  ;[0, 0.34, 0.68].forEach((delay) => {
    playTone({
      type: 'triangle',
      freqStart: 95,
      freqEnd: 38,
      duration: 0.12,
      delay,
      volume: 0.16,
      trackAsCutscene: true,
    })
    playNoiseBurst({
      duration: 0.06,
      delay,
      volume: 0.06,
      filterFreq: 320,
      filterType: 'lowpass',
      trackAsCutscene: true,
    })
  })
}

/** 20) 사망 컷신 — 차가운 금속성 권총 해머/슬라이드 장전음 (찰칵) */
export function playPistolCockSound() {
  if (muted) return
  playNoiseBurst({
    duration: 0.026,
    delay: 0,
    volume: 0.105,
    filterFreq: 3900,
    filterType: 'highpass',
    trackAsCutscene: true,
  })
  playTone({
    type: 'square',
    freqStart: 2350,
    freqEnd: 1180,
    duration: 0.028,
    delay: 0.008,
    volume: 0.08,
    trackAsCutscene: true,
  })
  playNoiseBurst({
    duration: 0.034,
    delay: 0.095,
    volume: 0.125,
    filterFreq: 4400,
    filterType: 'highpass',
    trackAsCutscene: true,
  })
  playTone({
    type: 'square',
    freqStart: 2950,
    freqEnd: 1420,
    duration: 0.036,
    delay: 0.1,
    volume: 0.09,
    trackAsCutscene: true,
  })
}

/**
 * 21) 사망 컷신 — 4연발 권총 격발음 (발사 단계별 음향 변조)
 * - 1발: 날카로운 권총 격발음 + 둔탁한 피격음
 * - 2발: 2차 권총 격발음 + 의자 삐걱임
 * - 3발: 청각 충격으로 살짝 먹먹해진 3차 격발음
 * - 4발: 저음 위주로 묵직하게 뭉개진 마지막 4차 격발음
 */
export function playCutsceneShotSound(shotNumber = 1) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  if (shotNumber === 1 || shotNumber === 2) {
    const pitchJitter = shotNumber === 2 ? 0.96 : 1.0
    // 날카로운 총구 화염 크랙 (고역·중고역 파열음)
    playNoiseBurst({
      duration: 0.048,
      delay: 0,
      volume: 0.28,
      filterFreq: 2650 * pitchJitter,
      filterType: 'highpass',
      trackAsCutscene: true,
    })
    playNoiseBurst({
      duration: 0.18,
      delay: 0,
      volume: 0.36,
      filterFreq: 1650 * pitchJitter,
      filterType: 'bandpass',
      q: 0.75,
      trackAsCutscene: true,
    })
    // 총성 저중역 충격파
    playTone({
      type: 'sawtooth',
      freqStart: 255 * pitchJitter,
      freqEnd: 38,
      duration: 0.18,
      delay: 0,
      volume: 0.27,
      trackAsCutscene: true,
    })
    playTone({
      type: 'triangle',
      freqStart: 138 * pitchJitter,
      freqEnd: 30,
      duration: 0.23,
      delay: 0.006,
      volume: 0.23,
      trackAsCutscene: true,
    })
    // 좁은 서재 실내 잔향 꼬리
    playNoiseBurst({
      duration: 0.26,
      delay: 0.022,
      volume: 0.11,
      filterFreq: 860,
      filterType: 'lowpass',
      trackAsCutscene: true,
    })

    if (shotNumber === 1) {
      // 1발째: 둔탁한 피격음 (+35ms)
      playTone({
        type: 'sine',
        freqStart: 118,
        freqEnd: 34,
        duration: 0.125,
        delay: 0.035,
        volume: 0.23,
        trackAsCutscene: true,
      })
      playNoiseBurst({
        duration: 0.085,
        delay: 0.035,
        volume: 0.15,
        filterFreq: 240,
        filterType: 'lowpass',
        trackAsCutscene: true,
      })
    } else {
      // 2발째: 몸이 꺾이며 나는 나무 의자 삐걱임 (+60ms)
      const start = ctx.currentTime + 0.06
      const dur = 0.24
      const chairOsc = ctx.createOscillator()
      const chairFilter = ctx.createBiquadFilter()
      const chairGain = ctx.createGain()

      chairOsc.type = 'sawtooth'
      chairOsc.frequency.setValueAtTime(142, start)
      chairOsc.frequency.linearRampToValueAtTime(108, start + 0.12)
      chairOsc.frequency.linearRampToValueAtTime(126, start + dur)

      chairFilter.type = 'bandpass'
      chairFilter.Q.setValueAtTime(6.8, start)
      chairFilter.frequency.setValueAtTime(410, start)
      chairFilter.frequency.linearRampToValueAtTime(275, start + dur)

      chairGain.gain.setValueAtTime(0.0001, start)
      chairGain.gain.linearRampToValueAtTime(0.085, start + 0.025)
      chairGain.gain.exponentialRampToValueAtTime(0.0001, start + dur)

      chairOsc.connect(chairFilter)
      chairFilter.connect(chairGain)
      chairGain.connect(ctx.destination)

      chairOsc.start(start)
      chairOsc.stop(start + dur + 0.02)
      trackCutsceneNodes(chairOsc, chairFilter, chairGain)
    }
    return
  }

  if (shotNumber === 3) {
    // 3발째: 청각 충격으로 고역이 살짝 깎이고 먹먹해진 격발음
    playNoiseBurst({
      duration: 0.21,
      delay: 0,
      volume: 0.31,
      filterFreq: 1120,
      filterType: 'lowpass',
      trackAsCutscene: true,
    })
    playNoiseBurst({
      duration: 0.14,
      delay: 0,
      volume: 0.18,
      filterFreq: 760,
      filterType: 'bandpass',
      q: 1.1,
      trackAsCutscene: true,
    })
    playTone({
      type: 'sawtooth',
      freqStart: 185,
      freqEnd: 34,
      duration: 0.22,
      delay: 0,
      volume: 0.24,
      trackAsCutscene: true,
    })
    playTone({
      type: 'triangle',
      freqStart: 118,
      freqEnd: 28,
      duration: 0.26,
      delay: 0.008,
      volume: 0.24,
      trackAsCutscene: true,
    })
    return
  }

  // 4발째: 저음 위주로 묵직하게 뭉개진 마지막 근접 격발음
  playNoiseBurst({
    duration: 0.34,
    delay: 0,
    volume: 0.3,
    filterFreq: 520,
    filterType: 'lowpass',
    trackAsCutscene: true,
  })
  playTone({
    type: 'sine',
    freqStart: 126,
    freqEnd: 24,
    duration: 0.38,
    delay: 0,
    volume: 0.33,
    trackAsCutscene: true,
  })
  playTone({
    type: 'triangle',
    freqStart: 88,
    freqEnd: 24,
    duration: 0.34,
    delay: 0.006,
    volume: 0.26,
    trackAsCutscene: true,
  })
}

/** 21-2) 사망 컷신 — 바닥에 떨어져 튕기는 금속 탄피 소리 (2.40s) */
export function playShellCasingSound() {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const bounces = [
    { delay: 0.0, f1: 4680, f2: 5890, dur: 0.042, vol: 0.052 },
    { delay: 0.085, f1: 4790, f2: 6010, dur: 0.03, vol: 0.032 },
    { delay: 0.148, f1: 4860, f2: 6140, dur: 0.022, vol: 0.018 },
  ]

  bounces.forEach(({ delay, f1, f2, dur, vol }) => {
    const start = ctx.currentTime + delay
    ;[f1, f2].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, start + dur)

      const amp = idx === 0 ? vol : vol * 0.65
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(amp, start + 0.0015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.01)
      trackCutsceneNodes(osc, gain)
    })

    playNoiseBurst({
      duration: 0.012,
      delay,
      volume: vol * 0.8,
      filterFreq: 5200,
      filterType: 'highpass',
      trackAsCutscene: true,
    })
  })
}

/**
 * 22) 사망 컷신 — 얇은 고주파 이명음 (~3.8kHz)
 * 2.85s(Shot 3)부터 서서히 올라왔다가 3.60s(Shot 4) 직후 여운을 남기고 5.00s 전 완전 정적으로 페이드아웃
 */
export function startCutsceneTinnitusSound(totalDurationSec = 2.08) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const oscMain = ctx.createOscillator()
  const oscBeat = ctx.createOscillator()
  const gainMain = ctx.createGain()
  const gainBeat = ctx.createGain()

  oscMain.type = 'sine'
  oscBeat.type = 'sine'
  oscMain.frequency.setValueAtTime(3800, now)
  oscMain.frequency.linearRampToValueAtTime(3740, now + totalDurationSec)
  oscBeat.frequency.setValueAtTime(3814, now)
  oscBeat.frequency.linearRampToValueAtTime(3752, now + totalDurationSec)

  // 서서히 시작(0.0 -> 0.72s) -> 4발 직후 피크(0.88s) -> 5.00s 전 완전 소멸
  gainMain.gain.setValueAtTime(0.0001, now)
  gainMain.gain.linearRampToValueAtTime(0.026, now + 0.72)
  gainMain.gain.linearRampToValueAtTime(0.042, now + 0.88)
  gainMain.gain.exponentialRampToValueAtTime(0.0001, now + totalDurationSec)

  gainBeat.gain.setValueAtTime(0.0001, now)
  gainBeat.gain.linearRampToValueAtTime(0.006, now + 0.72)
  gainBeat.gain.linearRampToValueAtTime(0.01, now + 0.88)
  gainBeat.gain.exponentialRampToValueAtTime(0.0001, now + totalDurationSec)

  oscMain.connect(gainMain)
  oscBeat.connect(gainBeat)
  gainMain.connect(ctx.destination)
  gainBeat.connect(ctx.destination)

  oscMain.start(now)
  oscBeat.start(now)
  oscMain.stop(now + totalDurationSec + 0.03)
  oscBeat.stop(now + totalDurationSec + 0.03)

  trackCutsceneNodes(oscMain, oscBeat, gainMain, gainBeat)
}

/** 23) 구버전 호환: 소음기 총성 */
export function playSuppressedGunshotSound() {
  playCutsceneShotSound(1)
}

/** 24) 구버전 호환: 황동 스탠드 스위치 클릭음 */
export function playLampClickSound() {
  if (muted) return
  playNoiseBurst({
    duration: 0.018,
    delay: 0,
    volume: 0.14,
    filterFreq: 4600,
    filterType: 'highpass',
  })
  playTone({
    type: 'square',
    freqStart: 3200,
    freqEnd: 1450,
    duration: 0.022,
    delay: 0,
    volume: 0.095,
  })
}

/** 25) 구버전 호환: 고주파 이명음 */
export function playTinnitusFadeSound() {
  startCutsceneTinnitusSound(1.45)
}
