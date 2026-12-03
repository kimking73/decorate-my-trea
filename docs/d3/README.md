# D3 트리 그림 파일

`public/tree/`의 트리 그림이 어디서 왔고 어떻게 다시 만드는지 적는다. 언제 어떤 파일을 겹치는지는 [`spec.md` 4.2 "C5 반영 규칙"](../../spec.md)이 기준이다.

C5(2026-12-04)부터 트리·눈·별은 다시 그린 원본 [`re/`](./re/README.md)에서 굽는다. 전구 줄·전구 위치·선물은 첫 원본(PR #31의 `stage-1~4.svg`)에서 뽑은 파일을 그대로 쓴다. 이 폴더의 `preview.png`는 첫 원본으로 만든 예전 합성 이미지이고, 지금 모습은 [`re/preview.png`](./re/preview.png)에 가깝다.

## 파일 (`public/tree/`)

모든 파일은 viewBox `0 0 300 370` 좌표다. WebP는 600×740px에 배경이 투명하고 원점이 같다. `star.webp`만 후광이 잘리지 않게 위로 45단위(90px) 넓은 600×830px이다. 겹치는 순서는 표의 위에서 아래다.

| 파일 | 내용 | 원본 |
| --- | --- | --- |
| `tree-green.webp` · `tree-beige.webp` · `tree-cream.webp` · `tree-gray.webp` | 층 3개 + 줄기 + 바닥 눈(`snow-3d` 필터째), 별 없음 | `re/tree-<색>.svg`에서 `star` 그룹을 뺀 것 |
| `tree-red.webp` | 포닉스 레드 트리 (임시본) | `re/tree-green.svg`의 층 색만 바꾼 것 |
| `snow-2.webp` · `snow-3.webp` · `snow-4.webp` | 쌓인 눈 조금 · 중간 · 수북 (`snow-3d` 필터째) | `re/lv2~4.svg`의 `snow-light` · `snow-medium` · `snow-heavy` |
| `garland.svg` | 전구 줄 곡선 5개 | `레이어 10` |
| `bulbs.json` | 전구 위치 24개 `[[x, y], …]` | `레이어 8`의 전구 31개 중 24개 |
| `gift-1.webp` · `gift-2.webp` · `gift-3.webp` | 선물 1 · 2 · 3개 (누적) | `레이어 11` (`gift-3`의 청록 상자는 임시본) |
| `star.webp` | 별 + 노란 빛 (맨 위) | `re/star.svg` |

**다시 그린 원본과 대조한 결과 (C5)**: `garland.svg`의 곡선 5개는 `re/lv1~4.svg`의 `레이어 10`과 글자까지 같고, `bulbs.json` 24개는 `re/lv1.svg` `레이어 8`의 전구 중심과 0.06 단위 안에서 같다. 선물은 바닥 눈 위에 올라가고 `re/lv3`·`lv4`의 선물 자리와 맞는다. 그래서 다시 뽑지 않았다.

원본에서 쓰지 않은 레이어:

| 레이어 | 내용 | 안 쓴 이유 |
| --- | --- | --- |
| `레이어 9` | 남색 배경 `<rect fill="#0c172f">` | 배경은 테마가 칠한다 |
| `레이어 6` / `레이어 7` | 켜진 전구 (원 + 빛 그라디언트, stage-4는 빛 PNG) | 전구는 HTML + `box-shadow`로 그린다 (spec.md 4.2 C2) |
| `레이어 8` 원 자체 | 꺼진 전구 원 | 위치만 `bulbs.json`으로 옮겼다 |

## 임시본 (디자이너가 그려 주면 바꿀 것)

- **세 번째 선물 상자** — 원본에는 상자가 2개뿐이다. `gift-3`의 청록 상자는 분홍 상자를 색만 바꾼 복사본이다.
- **포닉스 레드 트리** — 원본에 빨간 트리가 없어 `tree-red`는 초록 트리의 층 색만 바꾼 것이다.

같은 파일 이름, 600×740px, 같은 원점으로 내보내면 코드를 고치지 않고 바꿀 수 있다.

## 전구 24개 고른 방법

원본 전구는 31개이고 코드는 `TOTAL_BULBS = 24`(12/1 ~ 12/24 하루 1개)다. 전구 줄 5개마다 양 끝 전구는 남기고, 줄 위 간격이 가장 고르게 되도록 7개를 뺐다. 뺀 전구는 (92.3, 181.8), (127.5, 109.4), (156.7, 269.8), (158.5, 150.5), (191.9, 125.1), (208.7, 243.3), (217.3, 205.9)이다. 좌표는 stage-1 기준이다(stage-2~4의 전구는 최대 0.7 단위 어긋나 있었다).

## 다시 만들 때

`re/`의 원본 SVG를 바꿨으면 다시 굽는다. Google Chrome과 `cwebp`(`brew install webp`)가 필요하다.

```bash
node scripts/bake-tree.mjs                # 트리 5장 · 눈 3장 · 별 (전부)
node scripts/bake-tree.mjs tree-green     # 하나만
```

스크립트는 원본을 고치지 않고 임시 페이지에서 필요한 그룹만 남겨 Chrome 헤드리스로 2배(600×740px) 투명 PNG를 찍고 WebP로 바꾼다. 남기거나 빼는 그룹 id는 스크립트의 `JOBS`에 있다. `garland.svg`·`bulbs.json`·선물은 굽지 않는다.

확인:

```bash
du -ch public/tree/* | tail -1                      # 합계 1MB 이하
grep -l 'data:image' public/tree/*.svg               # 출력 없음
for f in public/tree/*.webp; do sips -g pixelWidth -g pixelHeight "$f" | tail -2 | tr '\n' ' '; echo " $f"; done   # 모두 600 740
```

첫 원본 시안 SVG는 PR #31 브랜치(`task/D3-tree-svg`)의 커밋 `67e4a96`에 있다.
