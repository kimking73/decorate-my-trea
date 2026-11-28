# D3 트리 일러스트 · D-day 단계 시안

- 디자인 캔버스: [D3 트리 일러스트·D-day 단계](https://claude.ai/artifact/KcWn15MUUk3T7LVXuZeKnD) (개요·테마별 4단계·레이어 분해)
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
SVG의 `<g id>`가 레이어 이름이다. 좌표는 지금 `components/TreeScene.tsx`와 같다 (TIERS·GARLANDS·LIGHT_ORDER·SLOTS·선물 위치).

| # | `g id` | 코드 위치 | 단계에 따라 |
| --- | --- | --- | --- |
| 1 | `bg` | `THEMES[theme].bg` | 고정 |
| 2 | `motif` | 새 테마 모티프 SVG | 고정 (달·별 / 수식·분필 받침 / 모눈·03:00 AM / 불꽃·깃털·불씨) |
| 3 | `flakes` | `Snow.tsx` | 개수만 늘어남 (시안 0·14·24·34) |
| 4 | `ground` | 바닥 눈 ellipse | rx 70+80p, ry 3+12p, 투명도 0.35+0.6p (지금 식 그대로) |
| 5 | `trunk` | 줄기 rect | 고정 (테마 줄기 색) |
| 6 | `tiers` | `TIERS`, `tree[0..2]` | 고정. 아래층 트리 색 → 가운데 섞은 색 → 위층 색. 칠판은 불투명도 0.9 |
| 7 | `snow` | 층 테두리 + `snow-cap` | 테두리 두께 2+6p(지금 1+5p), 테두리 아래 눈 방울 반지름 1.5+3.5p (새로 추가) |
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
