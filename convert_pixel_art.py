#!/usr/bin/env python3
"""
Black Market Auction — 16-bit Pixel Art Batch Converter
Converts raw_items/* into crisp 16-bit pixel-art PNG sprites at public/assets/items/item_XX.png
and generates raw_items/preview_grid.png for visual QA.
"""

from __future__ import annotations

import os
import re
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps

try:
    import pillow_avif  # noqa: F401
except ImportError:
    pass


# === 경로 및 상수 ===
ROOT_DIR = Path(__file__).resolve().parent
RAW_DIR = ROOT_DIR / "raw_items"
OUT_DIR = ROOT_DIR / "public" / "assets" / "items"
PREVIEW_PATH = RAW_DIR / "preview_grid.png"

SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".avif"}
EXT_PRIORITY = {".png": 5, ".webp": 4, ".avif": 3, ".jpeg": 2, ".jpg": 1}

OUTLINE_RGBA = (26, 21, 20, 255)  # #1a1514
UPSCALE_FACTOR = 4
PALETTE_COLORS = 28  # 24~32색 범위

# === 품목 분류 및 도트 기본 해상도(최대 변 기준) ===
WALL_PAINTINGS = {2, 3, 4, 6, 7, 9, 11, 13, 14, 16, 17, 24}
WALL_UNIFORMS = {50, 51}
GARAGE_LARGE = {8, 41, 42, 43, 47, 48}
SHOWCASE_PAINTINGS = {1, 5, 10, 12, 15, 18, 19, 23}
SHOWCASE_OBJECTS = {
    20, 21, 22, 25, 26, 27, 28, 29, 30, 31, 32,
    33, 34, 35, 36, 37, 38, 39, 40, 44, 45, 46, 49, 52,
}


def classify_item(num: int) -> dict:
    if num in WALL_PAINTINGS:
        return {
            "kind": "wall_painting",
            "label": "WALL_ART",
            "max_dim": 76,
            "is_painting": True,
            "frame_px": 3,
        }
    if num in WALL_UNIFORMS:
        return {
            "kind": "wall_uniform",
            "label": "UNIFORM",
            "max_dim": 76,
            "is_painting": False,
            "frame_px": 0,
        }
    if num in GARAGE_LARGE:
        return {
            "kind": "garage_large",
            "label": "GARAGE",
            "max_dim": 112,
            "is_painting": False,
            "frame_px": 0,
        }
    if num in SHOWCASE_PAINTINGS:
        return {
            "kind": "showcase_painting",
            "label": "SMALL_ART",
            "max_dim": 56,
            "is_painting": True,
            "frame_px": 2,
        }
    return {
        "kind": "showcase_object",
        "label": "OBJECT",
        "max_dim": 52,
        "is_painting": False,
        "frame_px": 0,
    }


def extract_item_number(path: Path) -> int | None:
    if path.name.lower() == "preview_grid.png":
        return None
    match = re.search(r"(\d+)", path.stem)
    if not match:
        return None
    num = int(match.group(1))
    if 1 <= num <= 52:
        return num
    return None


def trim_painting_white_margins(img_rgba: Image.Image) -> Image.Image:
    """
    회화·서화류 전용: rembg 없이 이미지 바깥쪽의 흰색 여백(RGB >= 245) 및 투명 여백만
    상하좌우에서 깔끔하게 트리밍해 직사각형 캔버스 원본을 보존한다.
    """
    arr = np.array(img_rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3]

    # 흰색 여백 판정: RGB 모두 245 이상이거나 투명 픽셀
    is_margin = (
        (alpha < 128)
        | ((rgb[:, :, 0] >= 245) & (rgb[:, :, 1] >= 245) & (rgb[:, :, 2] >= 245))
    )

    # 행/열 단위로 바깥쪽에서 안쪽으로 스캔 (97% 이상이 흰색 여백인 테두리 행/열만 제거)
    row_margin_ratio = is_margin.mean(axis=1)
    col_margin_ratio = is_margin.mean(axis=0)

    top = 0
    while top < h - 4 and row_margin_ratio[top] >= 0.97:
        top += 1
    bottom = h - 1
    while bottom > top + 3 and row_margin_ratio[bottom] >= 0.97:
        bottom -= 1

    # 상하 트리밍된 범위에서 좌우 재계산
    sub_margin = is_margin[top : bottom + 1, :]
    col_margin_ratio = sub_margin.mean(axis=0)

    left = 0
    while left < w - 4 and col_margin_ratio[left] >= 0.97:
        left += 1
    right = w - 1
    while right > left + 3 and col_margin_ratio[right] >= 0.97:
        right -= 1

    cropped = arr[top : bottom + 1, left : right + 1].copy()
    # 캔버스 내부는 완전 불투명으로 고정 (혹시 모를 투명 픽셀은 따뜻한 캔버스 톤으로 메움)
    trans_mask = cropped[:, :, 3] < 128
    if np.any(trans_mask):
        cropped[trans_mask] = [240, 234, 220, 255]
    cropped[:, :, 3] = 255
    return Image.fromarray(cropped, mode="RGBA")


def flood_fill_white_background(
    img_rgba: Image.Image,
    is_jpeg: bool = False,
) -> Image.Image:
    """
    일반 사물·유니폼·창고류 전용:
    바깥 테두리 4면에서 시작하는 4-연결 BFS Flood Fill로 외부 흰색 배경만 제거한다.
    내부가 밝은 백자(20, 21)나 종이·고서적(25~32) 내부에 구멍이 뚫리지 않는다.
    """
    arr = np.array(img_rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    alpha = arr[:, :, 3]

    # 이미 외곽 테두리가 대부분 투명한 PNG라면 기존 알파를 유지하되,
    # 테두리에 남은 순백색 잔여 배경만 보수적으로 정리
    border_alpha = np.concatenate([alpha[0, :], alpha[-1, :], alpha[:, 0], alpha[:, -1]])
    already_transparent = float(np.mean(border_alpha < 128)) > 0.55

    # 테두리 밝은 픽셀로부터 실제 배경색 기준 추정
    border_rgb = np.concatenate(
        [rgb[0, :, :], rgb[-1, :, :], rgb[:, 0, :], rgb[:, -1, :]],
        axis=0,
    )
    bright_border = border_rgb[
        (border_rgb.min(axis=1) >= 220)
        & ((border_rgb.max(axis=1) - border_rgb.min(axis=1)) <= 22)
    ]

    if len(bright_border) > 0:
        bg_ref = np.median(bright_border, axis=0)
    else:
        bg_ref = np.array([255, 255, 255], dtype=np.float64)

    # JPEG 압축 노이즈 고려한 외곽 흰색 허용치 (보수적으로 설정해 백자/종이/핑크 보석 침식 방지)
    if already_transparent:
        min_luma = 248
        max_chroma = 6
        max_dist = 12
    elif is_jpeg:
        min_luma = 230
        max_chroma = 16
        max_dist = 32
    else:
        min_luma = 239
        max_chroma = 8
        max_dist = 20

    rgb_min = rgb.min(axis=2)
    rgb_max = rgb.max(axis=2)
    chroma = rgb_max - rgb_min
    dist = np.abs(rgb - bg_ref.reshape(1, 1, 3)).max(axis=2)

    is_bg_candidate = (
        (alpha < 128)
        | ((rgb_min >= min_luma) & (chroma <= max_chroma) & (dist <= max_dist))
    )

    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    # 4면 바깥 테두리에서 배경 후보 픽셀을 시드로 추가
    for x in range(w):
        if is_bg_candidate[0, x] and not visited[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if is_bg_candidate[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(h):
        if is_bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if is_bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))

    # 4-연결 BFS (대각선 누수 방지로 백자·고서적 내부 보호)
    while queue:
        cy, cx = queue.popleft()
        if cy > 0 and not visited[cy - 1, cx] and is_bg_candidate[cy - 1, cx]:
            visited[cy - 1, cx] = True
            queue.append((cy - 1, cx))
        if cy + 1 < h and not visited[cy + 1, cx] and is_bg_candidate[cy + 1, cx]:
            visited[cy + 1, cx] = True
            queue.append((cy + 1, cx))
        if cx > 0 and not visited[cy, cx - 1] and is_bg_candidate[cy, cx - 1]:
            visited[cy, cx - 1] = True
            queue.append((cy, cx - 1))
        if cx + 1 < w and not visited[cy, cx + 1] and is_bg_candidate[cy, cx + 1]:
            visited[cy, cx + 1] = True
            queue.append((cy, cx + 1))

    # 안티앨리어싱/JPEG 1px 흰 테두리 잔여물만 미세 정리 (배경에 직접 닿아 있고 매우 밝은 무채색인 경우)
    bg_mask = visited | (alpha < 128)
    if not already_transparent:
        fringe_luma = 218 if is_jpeg else 230
        fringe_chroma = 18 if is_jpeg else 8
        for _ in range(2):
            padded_bg = np.pad(bg_mask, 1, mode="constant", constant_values=True)
            touches_bg = (
                padded_bg[:-2, 1:-1]
                | padded_bg[2:, 1:-1]
                | padded_bg[1:-1, :-2]
                | padded_bg[1:-1, 2:]
            )
            fringe = (
                (~bg_mask)
                & touches_bg
                & (rgb_min >= fringe_luma)
                & (chroma <= fringe_chroma)
            )
            if not np.any(fringe):
                break
            bg_mask = bg_mask | fringe

    out = arr.copy()
    out[bg_mask, 3] = 0
    out[~bg_mask, 3] = 255

    # 타이트 크롭
    ys, xs = np.where(out[:, :, 3] >= 128)
    if len(ys) == 0:
        return img_rgba

    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    return Image.fromarray(out[y0:y1, x0:x1], mode="RGBA")


def dilate_rgb_into_transparent(arr_rgba: np.ndarray, iterations: int = 4) -> np.ndarray:
    """
    축소 리샘플링 시 투명 픽셀의 검정/흰색 RGB가 경계로 번지는 현상을 막기 위해
    불투명 경계 색상을 투명 영역으로 몇 픽셀 확장한다.
    """
    rgb = arr_rgba[:, :, :3].copy()
    mask = arr_rgba[:, :, 3] >= 128
    if mask.all() or not mask.any():
        return rgb

    for _ in range(iterations):
        inv = ~mask
        if not inv.any():
            break
        # 4방향 이웃 중 유효한 픽셀의 평균으로 채움
        acc = np.zeros((rgb.shape[0], rgb.shape[1], 3), dtype=np.int32)
        cnt = np.zeros((rgb.shape[0], rgb.shape[1]), dtype=np.int32)

        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            src_y0 = max(0, -dy)
            src_y1 = rgb.shape[0] - max(0, dy)
            src_x0 = max(0, -dx)
            src_x1 = rgb.shape[1] - max(0, dx)

            dst_y0 = max(0, dy)
            dst_y1 = rgb.shape[0] - max(0, -dy)
            dst_x0 = max(0, dx)
            dst_x1 = rgb.shape[1] - max(0, -dx)

            m = mask[src_y0:src_y1, src_x0:src_x1]
            acc[dst_y0:dst_y1, dst_x0:dst_x1] += rgb[src_y0:src_y1, src_x0:src_x1] * m[:, :, None]
            cnt[dst_y0:dst_y1, dst_x0:dst_x1] += m.astype(np.int32)

        fill = inv & (cnt > 0)
        if not fill.any():
            break
        rgb[fill] = (acc[fill] // cnt[fill, None]).astype(np.uint8)
        mask[fill] = True

    return rgb


def downscale_and_quantize(
    img_rgba: Image.Image,
    target_inner_max: int,
    num_colors: int = PALETTE_COLORS,
    is_painting: bool = False,
) -> Image.Image:
    """
    1) 16비트 픽셀 게임풍 채도·대비·선명도 보정
    2) 투명 영역 RGB 번짐 방지 인페인팅 후 비율 유지 축소
    3) 알파 채널 이진화 (alpha < 128 -> 0, >= 128 -> 255)
    4) 불투명 픽셀만 대상으로 24~32색 양자화(디더링 없음, 믹셀 방지)
    """
    w, h = img_rgba.size
    scale = target_inner_max / float(max(w, h))
    new_w = max(8, int(round(w * scale)))
    new_h = max(8, int(round(h * scale)))

    arr = np.array(img_rgba, dtype=np.uint8)
    clean_rgb = dilate_rgb_into_transparent(arr, iterations=6)
    rgb_img = Image.fromarray(clean_rgb, mode="RGB")
    alpha_img = Image.fromarray(arr[:, :, 3], mode="L")

    # 16비트 색감 통일 보정 (과하지 않게 선명하고 묵직하게)
    rgb_img = ImageEnhance.Color(rgb_img).enhance(1.18)
    rgb_img = ImageEnhance.Contrast(rgb_img).enhance(1.12)
    rgb_img = ImageEnhance.Sharpness(rgb_img).enhance(1.15)

    small_rgb = rgb_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    if is_painting:
        bin_alpha = np.full((new_h, new_w), 255, dtype=np.uint8)
    else:
        small_alpha = alpha_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        alpha_arr = np.array(small_alpha, dtype=np.uint8)
        # 알파 채널 엄격 이진화 (반투명 안티앨리어싱 완전 제거)
        bin_alpha = np.where(alpha_arr >= 128, 255, 0).astype(np.uint8)

    # 불투명 픽셀만 추출해 28색 팔레트 양자화 (투명 배경색이 팔레트를 낭비하지 않도록)
    rgb_arr = np.array(small_rgb, dtype=np.uint8)
    opaque_mask = bin_alpha == 255
    opaque_pixels = rgb_arr[opaque_mask]

    if len(opaque_pixels) > 0:
        # 1차원 스트립 이미지로 팔레트 학습 후 매핑 (디더링 OFF -> 깨끗한 16비트 도트 면)
        strip = Image.fromarray(opaque_pixels.reshape(1, -1, 3), mode="RGB")
        quant_strip = strip.quantize(
            colors=num_colors,
            method=Image.Quantize.MEDIANCUT,
            dither=Image.Dither.NONE,
        ).convert("RGB")
        quant_pixels = np.array(quant_strip, dtype=np.uint8).reshape(-1, 3)
        rgb_arr[opaque_mask] = quant_pixels

    rgb_arr[~opaque_mask] = [0, 0, 0]
    out_arr = np.dstack([rgb_arr, bin_alpha])
    return Image.fromarray(out_arr, mode="RGBA")


def add_pixel_frame(img_rgba: Image.Image, frame_px: int) -> Image.Image:
    """
    회화·서화류 1x 픽셀 격자 위에 클래식 금장/원목 톤 도트 액자 + 최외곽 1px #1a1514 외곽선을 직접 그린다.
    - 벽면 대작: frame_px = 3 (+ 1px outline)
    - 진열장 소형 회화: frame_px = 2 (+ 1px outline)
    """
    arr = np.array(img_rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    pad = frame_px + 1
    out_h = h + pad * 2
    out_w = w + pad * 2

    canvas = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    canvas[pad : pad + h, pad : pad + w] = arr

    # 게임 팔레트와 통일된 클래식 금장/원목 톤
    c_outline = np.array(OUTLINE_RGBA, dtype=np.uint8)           # #1a1514
    c_corner = np.array([242, 220, 155, 255], dtype=np.uint8)    # #F2DC9B
    c_gold_hi = np.array([227, 190, 114, 255], dtype=np.uint8)   # #E3BE72
    c_gold_mid = np.array([196, 152, 74, 255], dtype=np.uint8)   # #C4984A
    c_gold_sh = np.array([138, 100, 44, 255], dtype=np.uint8)    # #8A642C
    c_wood_mid = np.array([106, 76, 44, 255], dtype=np.uint8)    # #6A4C2C
    c_wood_dk = np.array([58, 39, 24, 255], dtype=np.uint8)      # #3A2718

    def draw_rect_ring(inset: int, top_left_c, bottom_right_c, corner_c=None):
        y0, y1 = inset, out_h - 1 - inset
        x0, x1 = inset, out_w - 1 - inset
        canvas[y0, x0 : x1 + 1] = top_left_c
        canvas[y0 : y1 + 1, x0] = top_left_c
        canvas[y1, x0 : x1 + 1] = bottom_right_c
        canvas[y0 : y1 + 1, x1] = bottom_right_c
        if corner_c is not None:
            canvas[y0, x0] = corner_c
            canvas[y0, x1] = corner_c
            canvas[y1, x0] = corner_c
            canvas[y1, x1] = corner_c

    if frame_px >= 3:
        # 3px 클래식 금장/원목 액자 (외곽 베벨 -> 중앙 금장 몰딩 -> 안쪽 원목 음영 턱)
        draw_rect_ring(1, c_gold_hi, c_gold_sh, corner_c=c_corner)
        draw_rect_ring(2, c_gold_mid, c_wood_mid, corner_c=c_gold_hi)
        draw_rect_ring(3, c_wood_dk, c_wood_dk)
        # 네 모서리 금장 장식 픽셀 포인트
        canvas[2, 2] = c_corner
        canvas[2, out_w - 3] = c_corner
        canvas[out_h - 3, 2] = c_corner
        canvas[out_h - 3, out_w - 3] = c_gold_mid
    else:
        # 2px 소형 원목/금장 액자
        draw_rect_ring(1, c_gold_hi, c_gold_sh, corner_c=c_corner)
        draw_rect_ring(2, c_wood_mid, c_wood_dk)

    # 맨 바깥 1px 어두운 외곽선 (#1a1514)
    draw_rect_ring(0, c_outline, c_outline)
    return Image.fromarray(canvas, mode="RGBA")


def add_pixel_outline(img_rgba: Image.Image) -> Image.Image:
    """
    사물·유니폼·창고류 1x 픽셀 격자에서 불투명 픽셀의 4-연결 바깥 경계를 따라
    1px 어두운 외곽선(#1a1514)을 추가한다.
    """
    arr = np.array(img_rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    padded = np.zeros((h + 2, w + 2, 4), dtype=np.uint8)
    padded[1 : h + 1, 1 : w + 1] = arr

    opaque = padded[:, :, 3] >= 128
    # 4방향 이웃에 불투명 픽셀이 있는 투명 픽셀에 외곽선 적용
    up = np.zeros_like(opaque)
    down = np.zeros_like(opaque)
    left = np.zeros_like(opaque)
    right = np.zeros_like(opaque)

    up[1:, :] = opaque[:-1, :]
    down[:-1, :] = opaque[1:, :]
    left[:, 1:] = opaque[:, :-1]
    right[:, :-1] = opaque[:, 1:]

    outline_mask = (~opaque) & (up | down | left | right)
    padded[outline_mask] = OUTLINE_RGBA
    return Image.fromarray(padded, mode="RGBA")


def convert_single_item(src_path: Path, item_num: int) -> dict:
    spec = classify_item(item_num)
    is_jpeg = src_path.suffix.lower() in {".jpg", ".jpeg"}

    with Image.open(src_path) as raw_img:
        raw_img = ImageOps.exif_transpose(raw_img)
        rgba = raw_img.convert("RGBA")

    if spec["is_painting"]:
        cropped = trim_painting_white_margins(rgba)
        # 액자(frame_px) + 외곽선(1px) 양쪽 합계를 제외한 내부 최대 해상도 계산
        inner_max = spec["max_dim"] - 2 * (spec["frame_px"] + 1)
        pixel_1x = downscale_and_quantize(
            cropped,
            target_inner_max=inner_max,
            num_colors=PALETTE_COLORS,
            is_painting=True,
        )
        finished_1x = add_pixel_frame(pixel_1x, spec["frame_px"])
    else:
        cropped = flood_fill_white_background(rgba, is_jpeg=is_jpeg)
        inner_max = spec["max_dim"] - 2  # 1px 외곽선 양쪽 확보
        pixel_1x = downscale_and_quantize(
            cropped,
            target_inner_max=inner_max,
            num_colors=PALETTE_COLORS,
            is_painting=False,
        )
        finished_1x = add_pixel_outline(pixel_1x)

    # 최종 저장: Image.NEAREST 정확한 정수 배수(4배) 확대
    w1, h1 = finished_1x.size
    final_img = finished_1x.resize(
        (w1 * UPSCALE_FACTOR, h1 * UPSCALE_FACTOR),
        Image.Resampling.NEAREST,
    )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / f"item_{item_num:02d}.png"
    final_img.save(out_path, format="PNG", optimize=True)

    return {
        "num": item_num,
        "src": src_path.name,
        "out": out_path.name,
        "out_path": out_path,
        "label": spec["label"],
        "size_1x": (w1, h1),
        "size_4x": final_img.size,
    }


def build_preview_grid(results: list[dict]) -> None:
    """
    변환된 모든 결과물을 어두운 회색 배경(#262932) 위에 번호 라벨과 함께
    한눈에 볼 수 있는 preview_grid.png로 저장한다.
    """
    if not results:
        return

    cols = 7
    rows = (len(results) + cols - 1) // cols
    cell_w = 220
    cell_h = 240
    pad = 16
    header_h = 54

    grid_w = cols * cell_w + (cols + 1) * pad
    grid_h = header_h + rows * cell_h + (rows + 1) * pad

    canvas = Image.new("RGBA", (grid_w, grid_h), (38, 41, 50, 255))
    draw = ImageDraw.Draw(canvas)

    try:
        font_title = ImageFont.truetype("arial.ttf", 22)
        font_label = ImageFont.truetype("arial.ttf", 14)
        font_sub = ImageFont.truetype("arial.ttf", 11)
    except OSError:
        font_title = ImageFont.load_default()
        font_label = ImageFont.load_default()
        font_sub = ImageFont.load_default()

    draw.text(
        (pad, 16),
        f"16-BIT PIXEL ART CONVERSION PREVIEW ({len(results)} items)",
        fill=(242, 220, 155, 255),
        font=font_title,
    )

    for idx, entry in enumerate(sorted(results, key=lambda r: r["num"])):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = header_h + pad + r * (cell_h + pad)
        x1 = x0 + cell_w
        y1 = y0 + cell_h

        # 셀 카드 배경 (체커보드 느낌의 어두운 슬레이트 + 금색 테두리)
        draw.rectangle([x0, y0, x1, y1], fill=(52, 56, 68, 255), outline=(140, 114, 66, 255), width=2)
        draw.rectangle([x0 + 2, y0 + 2, x1 - 2, y0 + 30], fill=(28, 30, 38, 255))

        num_str = f"#{entry['num']:02d}  [{entry['label']}]"
        draw.text((x0 + 10, y0 + 8), num_str, fill=(242, 220, 155, 255), font=font_label)

        with Image.open(entry["out_path"]) as sprite:
            sprite_rgba = sprite.convert("RGBA")
            sw, sh = sprite_rgba.size
            max_box = 166
            fit_scale = min(max_box / sw, max_box / sh, 1.0)
            if fit_scale < 1.0:
                disp = sprite_rgba.resize(
                    (max(1, int(round(sw * fit_scale))), max(1, int(round(sh * fit_scale)))),
                    Image.Resampling.NEAREST,
                )
            else:
                disp = sprite_rgba

            dw, dh = disp.size
            px = x0 + (cell_w - dw) // 2
            py = y0 + 34 + (174 - dh) // 2
            canvas.paste(disp, (px, py), disp)

        w1, h1 = entry["size_1x"]
        w4, h4 = entry["size_4x"]
        meta = f"{w1}x{h1} -> {w4}x{h4} ({entry['src']})"
        draw.text((x0 + 8, y1 - 20), meta, fill=(205, 202, 194, 255), font=font_sub)

    canvas.convert("RGB").save(PREVIEW_PATH, format="PNG")


def main() -> int:
    if not RAW_DIR.exists():
        print(f"[ERROR] raw_items folder not found: {RAW_DIR}")
        return 1

    # raw_items 스캔 및 동일 번호 중복 시 우선순위(.png > .webp > .avif > .jpeg > .jpg) 선택
    candidates: dict[int, Path] = {}
    skipped_duplicates: list[tuple[str, str]] = []
    ignored_files: list[str] = []

    for entry in sorted(RAW_DIR.iterdir()):
        if not entry.is_file():
            continue
        if entry.name.lower() == "preview_grid.png":
            continue
        ext = entry.suffix.lower()
        if ext not in SUPPORTED_EXTS:
            ignored_files.append(entry.name)
            continue

        num = extract_item_number(entry)
        if num is None:
            ignored_files.append(entry.name)
            continue

        if num in candidates:
            prev = candidates[num]
            prev_score = (EXT_PRIORITY.get(prev.suffix.lower(), 0), prev.stat().st_size)
            curr_score = (EXT_PRIORITY.get(ext, 0), entry.stat().st_size)
            if curr_score > prev_score:
                skipped_duplicates.append((prev.name, entry.name))
                candidates[num] = entry
            else:
                skipped_duplicates.append((entry.name, prev.name))
        else:
            candidates[num] = entry

    converted: list[dict] = []
    failed: list[tuple[str, str]] = []

    for num in sorted(candidates.keys()):
        src_path = candidates[num]
        try:
            res = convert_single_item(src_path, num)
            converted.append(res)
        except Exception as exc:  # noqa: BLE001
            failed.append((src_path.name, str(exc)))

    build_preview_grid(converted)

    # 최종 01~52 상태 점검
    converted_nums = {r["num"] for r in converted}
    preserved_existing: list[str] = []
    missing_nums: list[int] = []

    for num in range(1, 53):
        target = OUT_DIR / f"item_{num:02d}.png"
        if target.exists():
            if num not in converted_nums:
                preserved_existing.append(target.name)
        else:
            missing_nums.append(num)

    # === 터미널 요약 출력 ===
    print("=" * 72)
    print("  16-BIT PIXEL ART BATCH CONVERSION SUMMARY")
    print("=" * 72)
    print(f"[Converted] ({len(converted)} files):")
    for r in converted:
        w1, h1 = r["size_1x"]
        w4, h4 = r["size_4x"]
        print(
            f"  - {r['src']:<12} -> {r['out']}  "
            f"[{r['label']:<9}]  1x:{w1:>3}x{h1:<3} -> 4x:{w4:>3}x{h4:<3}"
        )

    if skipped_duplicates:
        print(f"\n[Duplicate numbers resolved] ({len(skipped_duplicates)}):")
        for dropped, kept in skipped_duplicates:
            print(f"  - Skipped {dropped} (used higher-priority {kept})")

    if ignored_files:
        print(f"\n[Ignored non-numbered/unsupported files] ({len(ignored_files)}):")
        for name in ignored_files:
            print(f"  - {name}")

    print(f"\n[Failed] ({len(failed)} files):")
    if failed:
        for name, err in failed:
            print(f"  - {name}: {err}")
    else:
        print("  - None")

    print(f"\n[Preserved existing files not in raw_items] ({len(preserved_existing)} files):")
    if preserved_existing:
        print("  - " + ", ".join(preserved_existing))
    else:
        print("  - None")

    print(f"\n[Missing from item_01 ~ item_52] ({len(missing_nums)} items):")
    if missing_nums:
        print("  - " + ", ".join(f"item_{n:02d}.png" for n in missing_nums))
    else:
        print("  - None (all 52 items complete!)")

    print(f"\n[Preview Grid]: {PREVIEW_PATH}")
    print("=" * 72)
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
