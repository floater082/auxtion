import { useEffect, useRef, useState } from 'react'
import { renderCabinetItemToCanvas } from '../sprites/operaCanvasSprites.js'

// URL별 이미지 로드 상태 캐시 ('loaded' | 'error' | 'loading')
const imageCache = new Map()

/**
 * 캔버스(OperaStageCanvas 등)에서도 동일한 캐시로 item PNG 이미지를 참조할 수 있는 헬퍼
 * 로드 완료된 Image 인스턴스가 있으면 반환하고, 실패·미로드 시 null 반환 (폴백 스프라이트 렌더)
 */
export function getLoadedItemImage(src) {
  if (!src || typeof window === 'undefined') return null
  const existing = imageCache.get(src)
  if (existing) {
    return existing.status === 'loaded' ? existing.img : null
  }

  const entry = { status: 'loading', img: null }
  imageCache.set(src, entry)

  const img = new window.Image()
  img.onload = () => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      entry.status = 'loaded'
      entry.img = img
    } else {
      entry.status = 'error'
    }
  }
  img.onerror = () => {
    entry.status = 'error'
  }
  img.src = src
  return null
}

/**
 * 물품 PNG(/assets/items/item_XX.png) 우선 표시 + 로드 실패/부재 시 카테고리별 픽셀 스프라이트 자동 폴백
 * - objectPosition: 'bottom'(선반·단상 바닥 밀착 정렬: bottom center) | 'center'(A4 서류/벽면용)
 */
export default function ItemArtwork({
  item,
  className = '',
  objectPosition = 'bottom',
}) {
  const canvasRef = useRef(null)
  const src = item?.imagePath || item?.image || ''
  const [loadedSrc, setLoadedSrc] = useState(() => {
    const cached = src ? imageCache.get(src) : null
    return cached?.status === 'loaded' ? src : null
  })

  useEffect(() => {
    if (!src) {
      setLoadedSrc(null)
      return undefined
    }

    const cached = imageCache.get(src)
    if (cached?.status === 'loaded') {
      setLoadedSrc(src)
      return undefined
    }
    if (cached?.status === 'error') {
      setLoadedSrc(null)
      return undefined
    }

    let cancelled = false
    setLoadedSrc(null)

    const img = new window.Image()
    const entry = { status: 'loading', img: null }
    imageCache.set(src, entry)

    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.status = 'loaded'
        entry.img = img
        if (!cancelled) setLoadedSrc(src)
      } else {
        entry.status = 'error'
        if (!cancelled) setLoadedSrc(null)
      }
    }
    img.onerror = () => {
      entry.status = 'error'
      if (!cancelled) setLoadedSrc(null)
    }
    img.src = src

    return () => {
      cancelled = true
    }
  }, [src])

  useEffect(() => {
    if (loadedSrc === src && src) return
    renderCabinetItemToCanvas(canvasRef.current, item)
  }, [item, loadedSrc, src])

  const objectPosStyle =
    objectPosition === 'center' ? 'center center' : 'bottom center'

  if (loadedSrc && loadedSrc === src) {
    return (
      <img
        src={src}
        alt={item?.name || '물품'}
        onError={() => {
          imageCache.set(src, { status: 'error', img: null })
          setLoadedSrc(null)
        }}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          objectPosition: objectPosStyle,
          imageRendering: 'pixelated',
        }}
        className={`pixel-art block ${className}`}
      />
    )
  }

  return (
    <canvas
      ref={canvasRef}
      width={24}
      height={24}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        objectPosition: objectPosStyle,
        imageRendering: 'pixelated',
      }}
      className={`pixel-art block ${className}`}
      aria-label={item?.name || '물품'}
    />
  )
}
