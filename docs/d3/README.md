# D3 트리 일러스트 · D-day 단계 시안

- 디자인 캔버스: [D3 트리 일러스트·D-day 단계](https://claude.ai/artifact/KcWn15MUUk3T7LVXuZeKnD) (개요·테마별 4단계·레이어 분해)
- 2026-11-28 개정: 트리 몸통과 쌓인 눈은 손그림 이미지(`public/tree/`). Firefly로 만든 트리 1장(`tree-source-firefly.png`)에서 테마 4색과 눈 3장을 스크립트로 만들었다. 이 폴더의 SVG는 그 이미지를 `../../public/tree/`로 불러 쓴다 (브라우저에서 파일을 직접 열어야 이미지가 보인다).
- 이 폴더의 SVG: 테마 4종 × 단계 4장 = 16장 (`<테마>-<단계>.svg`, viewBox 300×370). 캔버스의 `TreeStage` 컴포넌트와 같은 식으로 만들었다.
- 색 값은 D11(배경 테마 6종)에서 그대로 가져왔다. 규칙은 `spec.md` 4.2·4.7.

## 테마 (D3에서 쓴 4종)
| id | 역할 | 이름 |
| --- | --- | --- |
| `classic` | 기본 트리 | 눈 내린 밤의 지곡 |
| `chalkboard` | 교수님 트리 전용 | 분필 날리는 무은재 |
| `lab` (새 id) | 추가 테마 | 새벽 세 시의 랩실 |
| `postech` | 추가 테마 · 포닉스 레드 트리 | 포닉스가 날아오른 밤 |

## 단계
| 파일 | 시점 (`?dday=`) | 전구 | 쌓인 눈 p | 별 | 선물 |
| --- | --- | --- | --- | --- | --- |
| `*-off` | 12/1 이전 (30) | 0 | 0 | 흐림 | 0 |
| `*-mid` | 12/13 (12) | 13 | 0.5 | 흐림 | 0 |
| `*-d3` | 12/22 (3) | 22 | 0.875 | 빛남 | 1 |
| `*-xmas` | 12/25 0시 (0) | 24 · 무지개 | 1 | 빛남 | 3 |

## 레이어 구조 (뒤 → 앞) — C5에서 확인할 것
SVG의 `<g id>`가 레이어 이름이다. LIGHT_ORDER·선물 위치는 지금 `components/TreeScene.tsx`와 같고, 트리 층(TIERS)·줄기는 이미지로 바뀌며 GARLANDS·SLOTS는 손그림 트리에 맞춘 새 값이다 (좌표 300×370).

- 트리 이미지: `public/tree/tree-<theme>.webp` (600×740 투명, 줄기 포함) → `<img>` 한 장을 300×370 영역에 꽉 채운다
- 쌓인 눈: `public/tree/snow-1.webp`(12/1~, p<0.7) · `snow-2.webp`(D-3 무렵, p<1) · `snow-3.webp`(12/25, p=1). 모든 테마 공통. **2026-11-28 현재 3장 모두 Firefly 눈(조금) 한 장의 사본** — 중간·수북 Firefly 결과가 오면 교체
- Firefly 눈 뽑기: `python3 scripts/tree-snow-extract.py <트리 원본> <Firefly 눈 이미지> <출력 PNG>` (예전 트리로 생성된 눈이어도 실루엣이 같아 맞춰 넣는다. 원본: `snow-source-firefly-1.png`)
- 새 GARLANDS: `[96,139,150,165,204,137]`, `[76,203,150,231,224,201]`, `[54,267,150,297,246,265]`
- 새 SLOTS: `[150,88],[110,296],[190,296],[150,200],[118,160],[182,160],[66,290],[234,290],[108,226],[192,226],[150,294],[128,260],[172,260],[86,262],[214,262],[130,134],[170,134],[150,236]`
- 다시 만들기: `python3 scripts/tree-recolor.py <원본 PNG> <출력 폴더>` → `python3 scripts/tree-snow.py <출력 폴더>/tree-classic.png <출력 폴더>` (Pillow·numpy 필요)

| # | `g id` | 코드 위치 | 단계에 따라 |
| --- | --- | --- | --- |
| 1 | `bg` | `THEMES[theme].bg` | 고정 |
| 2 | `motif` | 새 테마 모티프 SVG | 고정 (달·별 / 수식·분필 받침 / 모눈·03:00 AM / 불꽃·깃털·불씨) |
| 3 | `flakes` | `Snow.tsx` | 개수만 늘어남 (시안 0·14·24·34) |
| 4 | `ground` | 바닥 눈 ellipse | rx 70+80p, ry 3+12p, 투명도 0.35+0.6p (지금 식 그대로) |
| 6 | `tree` | `public/tree/tree-<theme>.webp` | 고정. 한 그루를 테마 4색으로 바꾼 손그림 (줄기 포함) |
| 7 | `snow-0`~`snow-3`, `snow-cap` | 단마다 눈 띠 1장 | 위 단 물결을 따라 아래 단 위에 얹힌다. 두께 2+7p, 양 끝은 얇아짐. 위 단이 띠 윗부분을 덮도록 각 단 바로 뒤에 그린다 |
| 8 | `garland` | `GARLANDS` | 고정 (테마 전선 색) |
| 9 | `bulbs` | HTML 전구 (C2 규칙대로 SVG 필터 없이) | 켜진 전구 #F5A800 + 번짐, 꺼진 전구는 테마 off 색. 12/25 무지개는 #F5A800·#FFD45C·#F7F3EC·#FF7A3D |
| 10 | `star` | 별 버튼 | D-7 전 55% 흐림, D-7부터 빛 번짐 2겹 (opacity 겹치기) |
| 11 | (장식) | `SLOTS`, D4 아이콘 | 이번 SVG에는 없음 (캔버스 레이어 분해에서 슬롯 위치만 표시) |
| 12 | `gifts` | 선물 상자 SVG (이모지 대체) | D-3 1개 → D-1 3개 |

테마별 값 (트리·위층·눈·줄기·전선·꺼진 전구·별)
| id | tree | treeUp | snow | trunk | wire | off | star |
| --- | --- | --- | --- | --- | --- | --- | --- |
| classic | #2F5D50 | #457F6E | #F7F3EC | #5C4A45 | #0A1224 | #3A4458 | #F5A800 |
| chalkboard | #E6DDCF | #F7F3EC | #FFFFFF | #8A6A4A | #8A8378 | #7D8F84 | #F5A800 |
| lab | #6B6762 | #8C8782 | #D9D5CF | #D9D5CF | #D9D5CF | #4A4744 | #FAFAF8 |
| postech | #B9B3AC | #DDD9D4 | #F7F3EC | #7A7570 | #5A0F35 | #7E3A5C | #F5A800 |

## 글씨체 (2026-11-28 결정)
- 제목: 학교안심 별빛하늘 Bold (KERIS 무료 글꼴, Google Fonts에 없음 → `next/font/local`로 자체 호스팅)
- 기본: Grandiflora One (Google Fonts, `next/font/google`). 획이 가늘어 14px 이하 작은 글씨는 실기기에서 읽히는지 확인 필요
