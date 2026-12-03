"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { findOrnament, isTreeColor, pairedTreeColor, THEMES, TREE_COLORS, type ThemeId, type TreeColorId } from "@/lib/constants";
import { TOTAL_BULBS } from "@/lib/season";
import BULB_POS from "@/public/tree/bulbs.json";

export type SceneOrnament = {
  id: string;
  ornament_type: string;
  nickname: string;
  isNew?: boolean;
};

export type SceneSeason = { bulbsOn: number; progress: number; daysLeft: number; revealed: boolean };

// SVG 좌표(300x360) 기준 장식 슬롯. 트리 전체에 고르게 퍼지도록 섞인 순서로 채운다.
const SLOTS: [number, number][] = [
  [150, 92], [104, 290], [196, 290], [150, 205], [112, 168], [188, 168],
  [60, 300], [240, 300], [100, 222], [200, 222], [150, 300],
  [130, 255], [172, 255], [86, 262], [214, 262], [124, 128], [176, 128], [150, 168],
];
export const SLOTS_PER_PAGE = SLOTS.length;

// 전구 위치 24개 (viewBox 300×370 단위, D3 다시 그린 원본의 전구 자리 — spec.md 4.2 "트리 그림 파일")
const BULBS = (BULB_POS as [number, number][]).slice(0, TOTAL_BULBS);
// 켜지는 순서 (12/7부터 하루 1~2개, lib/season.ts) — 트리 전체에 흩어지도록 (7 과 24 는 서로소)
const LIGHT_ORDER = Array.from({ length: TOTAL_BULBS }, (_, j) => (j * 7) % TOTAL_BULBS);
// 무지개(12/25~) 색. 평소 켜진 전구는 원본 그림의 노란빛, 꺼진 전구는 원본의 회갈색
const BULB_COLORS = ["#ffd84d", "#ff5a6e", "#5ab0ff", "#7dff9a"];
const BULB_WARM = "#f6ce52";
const BULB_OFF = "#9f9985";
// 전구가 놓이는 세로 구간(viewBox y). 전구 묶음 레이어를 이 띠 크기로만 만들어 무지개 때 겹치는 레이어 4장의 메모리를 줄인다.
const BAND_TOP = 90;
const BAND_H = 205;
// 맨 위 별의 가운데 (star.webp, viewBox 단위). 별 버튼과 반짝임의 기준점
const STAR_X = 153;
const STAR_Y = 42;

/** 날짜 → 그림 단계 lv1~4 (spec.md 4.2 시점 표). 12/7 배포에 맞춰 첫 화면이 lv1이고 12/25에 lv4가 된다 */
function stageOf(season: SceneSeason): 1 | 2 | 3 | 4 {
  if (season.revealed) return 4;
  if (season.daysLeft <= 7) return 3; // D-7 ~ D-1 (12/18 ~ 12/24), 별이 빛나기 시작하는 날과 같다
  if (season.daysLeft <= 12) return 2; // D-12 ~ D-8 (12/13 ~ 12/17)
  return 1; // ~ D-13 (~ 12/12)
}

/**
 * 저장된 테마·트리 색 → 그릴 그림 (spec.md 4.2 "트리 그림 고르기", 4.7).
 * 칠판(교수님)은 D8 시안대로 베이지 트리. 예전 id 는 artAs 그림, 그 조합이 짝이 아니면 테마의 짝 트리.
 */
export function treeArt(theme: string, treeColor?: string | null): { theme: ThemeId; tree: TreeColorId } {
  // 모르는 id(prototype 키 포함)는 classic — themeOf 와 같은 규칙
  const id: ThemeId = Object.prototype.hasOwnProperty.call(THEMES, theme) ? (theme as ThemeId) : "classic";
  const raw = THEMES[id];
  const artTheme = raw.artAs ?? id;
  if (artTheme === "chalkboard") return { theme: artTheme, tree: "beige" };
  const pair = pairedTreeColor(artTheme);
  if (!isTreeColor(treeColor)) return { theme: artTheme, tree: pair };
  const c = TREE_COLORS[treeColor];
  const tree = c.artAs ?? treeColor;
  const legacy = !!raw.retired || !!c.retired;
  return { theme: artTheme, tree: legacy && tree !== pair ? pair : tree };
}

/** 트리 영역에 그대로 겹치는 그림 한 장 (600×740 투명, viewBox 300×370과 같은 대지) */
function Layer({ src, className = "", style }: { src: string; className?: string; style?: CSSProperties }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 bg-no-repeat ${className}`}
      style={{ backgroundImage: `url(/tree/${src})`, backgroundSize: "100% 100%", ...style }}
    />
  );
}

type Props = {
  theme: string;
  ornaments: SceneOrnament[];
  season: SceneSeason;
  onOrnamentClick?: (o: SceneOrnament) => void;
  starMode?: "normal" | "aplus";
  crying?: boolean;
  lockedIcons?: boolean;
  /** 트리 색 id (trees.tree_color). 없거나 모르는 id면 theme의 트리 색 (spec.md 2.2·4.7) */
  treeColor?: string | null;
};

export default function TreeScene({ theme, ornaments, season, onOrnamentClick, starMode = "normal", crying, lockedIcons, treeColor }: Props) {
  const [ponixRed, setPonixRed] = useState(false);
  const [ponixHop, setPonixHop] = useState(0);
  const [starClicks, setStarClicks] = useState(0);
  const [starBurst, setStarBurst] = useState(0);
  const [chase, setChase] = useState(false);
  const [sleigh, setSleigh] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const starTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chaseTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // 화면을 떠나면 남은 타이머를 정리한다 (언마운트 뒤 setState 방지)
  useEffect(() => () => {
    if (starTimer.current) clearTimeout(starTimer.current);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    chaseTimers.current.forEach(clearTimeout);
  }, []);

  const art = treeArt(theme, treeColor);
  const stage = stageOf(season);
  const lit = new Set(LIGHT_ORDER.slice(0, season.bulbsOn));
  const allOn = chase || season.revealed;
  const rainbow = season.revealed && !chase;
  const starGlow = season.revealed || season.daysLeft <= 7 || chase;


  function flash(msg: string) {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }

  // 별: 누를 때마다 반짝, 7연타 → 전구 전부 켜지며 체이스 + 산타 썰매
  function onStar() {
    setStarBurst((n) => n + 1);
    const n = starClicks + 1;
    setStarClicks(n);
    if (starTimer.current) clearTimeout(starTimer.current);
    starTimer.current = setTimeout(() => setStarClicks(0), 1500);
    if (n >= 7) {
      setStarClicks(0);
      setChase(true);
      setSleigh(true);
      flash("🎅 호호호! 산타가 불을 켜고 지나갔어요");
      chaseTimers.current.forEach(clearTimeout);
      chaseTimers.current = [setTimeout(() => setChase(false), 4500), setTimeout(() => setSleigh(false), 4600)];
    }
  }

  // 포닉스: 탭하면 포스텍 레드 트리로 변신
  function onPonix() {
    setPonixHop((n) => n + 1);
    setPonixRed((r) => {
      flash(r ? "🎄 원래 트리로 돌아왔어요" : "🔥 포닉스 파워! 포스텍 레드 트리 변신!");
      return !r;
    });
  }

  return (
    <div className="relative mx-auto aspect-[300/370] w-full max-w-[380px] select-none">
      {/* 트리 그림 레이어 (spec.md 4.2 "트리 그림 파일"의 겹치는 순서). 필터는 모두 구워 넣은 WebP 라 화면에서 그리지 않는다 (C2) */}
      {stage >= 2 && <Layer src="snow-ground-back.webp" />}
      <Layer src={`tree-${art.tree}.webp`} />
      {/* 포닉스 이스터에그: 포스텍 레드 트리를 위에 겹쳐 opacity 로 바꾼다. 한 번 누른 뒤에만 불러온다 */}
      {ponixHop > 0 && <Layer src="tree-red.webp" className="transition-opacity duration-500" style={{ opacity: ponixRed ? 1 : 0 }} />}
      {stage >= 2 && <Layer src="snow-ground.webp" />}
      {stage >= 2 && <Layer src={`snow-${stage - 1}.webp`} />}
      <Layer src="garland.svg" />

      {/* 전구. SVG 필터(feGaussianBlur) 대신 HTML + box-shadow 라서 깜빡임(opacity)은 합성 단계에서만 처리된다.
          무지개(12/25~)는 색을 한 칸씩 민 전구 묶음 4장을 겹쳐 놓고 opacity 로 번갈아 보여 준다 — 색(color)을
          직접 애니메이션하면 매 프레임 메인 스레드에서 다시 그려야 한다 (C2 측정). */}
      {(rainbow ? [0, 1, 2, 3] : [0]).map((k) => (
        <div
          key={rainbow ? `r${k}` : "b"}
          className={`pointer-events-none absolute inset-x-0 ${rainbow ? "bulbs-rainbow" : ""}`}
          style={{ top: `${(BAND_TOP / 370) * 100}%`, height: `${(BAND_H / 370) * 100}%`, animationDelay: rainbow ? `${k * 0.75 - 3}s` : undefined }}
          aria-hidden
        >
          {BULBS.map(([x, y], i) => {
            const on = allOn || lit.has(i);
            return (
              <span
                key={i}
                className={`bulb ${on ? `bulb-lit ${chase ? "bulb-chase" : rainbow ? "" : "bulb-on"}` : ""}`}
                style={{
                  left: `${(x / 300) * 100}%`, top: `${((y - BAND_TOP) / BAND_H) * 100}%`,
                  width: `${((on ? 7.6 : 6.4) / 300) * 100}%`,
                  color: on ? (rainbow ? BULB_COLORS[(i + k) % BULB_COLORS.length] : BULB_WARM) : BULB_OFF,
                  animationDelay: on && !rainbow ? (chase ? `${i * 0.06}s` : `${(i % 6) * 0.35}s`) : undefined,
                }}
              />
            );
          })}
        </div>
      ))}

      {/* 선물 (lv3 1개 · lv4 2개) — 별·장식보다 아래 */}
      {stage >= 3 && <Layer key={`gift${stage}`} src={`gift-${stage - 2}.webp`} className="pop-in" style={{ transformOrigin: "50% 92%" }} />}

      {/* 꼭대기 별 (맨 위 레이어, star.webp). 빛나는 별은 밝은 복사본(star-glow.webp)을 겹쳐 opacity 만 움직인다 (filter 를 애니메이션하면 매 프레임 다시 그린다).
          누르면 반짝이는 기준점은 별 가운데 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div key={starBurst} className={`absolute inset-0 ${starBurst ? "star-burst" : ""}`} style={{ transformOrigin: `${(STAR_X / 300) * 100}% ${(STAR_Y / 370) * 100}%` }}>
          {starMode === "aplus" ? (
            <span className="twinkle absolute -translate-x-1/2 -translate-y-1/2 text-4xl" style={{ left: `${(STAR_X / 300) * 100}%`, top: `${(STAR_Y / 370) * 100}%` }}>🅰️</span>
          ) : (
            <>
              <Layer src="star.webp" />
              {starGlow && <Layer src="star-glow.webp" className="star-glow-layer" />}
            </>
          )}
        </div>
      </div>
      {/* 다시 반짝이게 하려고 바꾸는 key 는 버튼 밖(그림 쪽)에 둔다 — 버튼 자체가 다시 만들어지면 키보드 포커스가 사라진다 (C9) */}
      <button
        type="button"
        onClick={onStar}
        aria-label="트리 꼭대기 별 (누르면 반짝, 일곱 번 연달아 누르면 산타가 와요)"
        className="absolute min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${(STAR_X / 300) * 100}%`, top: `${(STAR_Y / 370) * 100}%`, width: "16%", aspectRatio: "1" }}
      />

      {/* 장식(편지). 페이지가 바뀌면 key가 바뀌어 장식 묶음만 다시 들어온다 (.page-anim 안에서만 애니메이션). */}
      <div key={ornaments[0]?.id ?? "empty"} className="orn-page pointer-events-none absolute inset-0">
      {ornaments.slice(0, SLOTS_PER_PAGE).map((o, i) => {
        const [x, y] = SLOTS[i];
        const orn = findOrnament(o.ornament_type);
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onOrnamentClick?.(o)}
            className={`pointer-events-auto absolute flex min-h-11 w-[15%] min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center ${o.isNew ? "pop-in" : ""}`}
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 370) * 100}%` }}
            aria-label={`${o.nickname}, ${orn.label} 장식${lockedIcons ? ", 12월 25일에 열려요" : ""}`}
          >
            <span
              aria-hidden
              className={`ornament-sway relative grid aspect-square w-[66%] place-items-center rounded-full border-2 border-white/80 text-[clamp(13px,4.2vw,19px)] shadow-md ${crying ? "cry" : ""}`}
              style={{ background: orn.bg, animationDelay: `${(i % 5) * 0.3}s` }}
            >
              {crying ? "😭" : orn.emoji}
              {lockedIcons && <span className="absolute -bottom-1 -right-1 text-[10px]">🔒</span>}
            </span>
            <span aria-hidden className="mt-0.5 max-w-[130%] truncate rounded-full bg-black/60 px-1 text-[9px] leading-[14px] text-white">
              {o.nickname}
            </span>
          </button>
        );
      })}
      </div>


      {/* 포닉스 (탭하면 레드 트리) */}
      <button
        type="button"
        onClick={onPonix}
        aria-label={ponixRed ? "포닉스 (누르면 원래 트리로)" : "포닉스 (누르면 포스텍 레드 트리로 변신)"}
        aria-pressed={ponixRed}
        className="absolute bottom-[1%] left-[2%] min-h-11 w-[16%] min-w-11"
      >
        <span key={ponixHop} className={`block ${ponixHop ? "ponix-hop" : ""}`}><Ponix /></span>
      </button>

      {sleigh && <div aria-hidden className="sleigh pointer-events-none fixed left-0 top-[18%] z-50 text-5xl">🦌🦌🛷🎅</div>}
      {toast && (
        <div aria-hidden className="pop-in pointer-events-none absolute inset-x-0 top-1/3 z-40 mx-auto w-max max-w-[90%] rounded-full bg-black/70 px-4 py-2 text-sm text-white">
          {toast}
        </div>
      )}
      {/* 스크린 리더용: 항상 붙어 있는 알림 영역이어야 새 문구를 읽는다 */}
      <p className="sr-only" role="status">{toast ?? ""}</p>
    </div>
  );
}

/** 간단한 불새 캐릭터 (포닉스 오마주, 공식 로고 아님) */
function Ponix() {
  return (
    <svg viewBox="0 0 64 64" className="h-auto w-full drop-shadow-md" aria-hidden>
      <path d="M14 40 C2 36 4 22 10 18 C10 26 14 30 18 32 Z" fill="#ff9f1c" />
      <path d="M16 44 C4 46 2 34 6 28 C8 36 14 38 20 38 Z" fill="#ffd166" />
      <ellipse cx="32" cy="40" rx="15" ry="13" fill="#e63946" />
      <path d="M24 38 C28 30 36 30 40 36 C36 34 30 36 26 42 Z" fill="#ff7b54" />
      <circle cx="40" cy="26" r="10" fill="#e63946" />
      <path d="M36 16 C36 8 42 6 44 4 C42 10 46 12 44 18 Z" fill="#ffb703" />
      <path d="M40 17 C42 11 48 10 50 8 C48 14 50 16 46 20 Z" fill="#ff9f1c" />
      <circle cx="43" cy="25" r="3" fill="#fff" />
      <circle cx="44" cy="25" r="1.6" fill="#1d1d1d" />
      <path d="M49 27 L57 29 L49 31 Z" fill="#ffb703" />
      <ellipse cx="38" cy="31" rx="2.5" ry="1.5" fill="#ff8fa3" opacity=".8" />
      <path d="M28 52 L26 58 M34 52 L35 58" stroke="#ffb703" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** 트리 화면 배경 (테마의 bg-* 그라데이션). 예전 테마 id 는 artAs 그림의 배경 (spec.md 4.7) */
export function themeBackground(theme: string) {
  const th = THEMES[treeArt(theme).theme];
  return { background: th.bg, color: th.text };
}
