"use client";
import { useEffect, useRef, useState } from "react";
import { artTheme, findOrnament, treeArt } from "@/lib/constants";
import { TOTAL_BULBS } from "@/lib/season";
import BULBS from "@/public/tree/bulbs.json";
import OrnamentIcon from "./OrnamentIcon";

export type SceneOrnament = {
  id: string;
  ornament_type: string;
  nickname: string;
  isNew?: boolean;
};

export type SceneSeason = { bulbsOn: number; progress: number; daysLeft: number; revealed: boolean };

// 그림 좌표(300x370) 기준 장식 슬롯 18개. 층 6줄(1·2·3·4·4·4)에 36 이상 띄워 놓고, 트리 전체에 고르게 퍼지도록 섞인 순서로 채운다.
const SLOTS: [number, number][] = [
  [150, 174], [118, 286], [182, 286], [128, 136], [216, 212], [84, 212],
  [176, 250], [124, 250], [172, 136], [52, 286], [248, 286], [106, 174],
  [194, 174], [150, 98], [228, 250], [72, 250], [128, 212], [172, 212],
];
export const SLOTS_PER_PAGE = SLOTS.length;

// 하루에 하나씩 켜지는 순서 — 트리 전체에 흩어지도록 (7 과 24 는 서로소)
const LIGHT_ORDER = Array.from({ length: TOTAL_BULBS }, (_, j) => (j * 7) % TOTAL_BULBS);
const BULB_COLORS = ["#ffd84d", "#ff5a6e", "#5ab0ff", "#7dff9a"];
// 전구(bulbs.json, y 102~283)가 놓이는 세로 구간. 전구 묶음 레이어를 이 띠 크기로만 만들어 무지개 때 겹치는 레이어 4장의 메모리를 줄인다.
const BAND_TOP = 90;
const BAND_H = 205;

// 별 그림에서 별이 있는 칸(그림 좌표). 별 레이어를 트리 전체가 아니라 이 칸 크기로만 만든다. star.webp 는 후광이 잘리지 않게 위로 45 넓다(600×830). 별 중심은 (153.5, 43).
const STAR = { x: 93.5, y: -45, w: 120, h: 155, cy: 88 };
const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** 트리 그림 한 장. 별(StarArt)을 뺀 모두가 600×740 투명 그림이라 그대로 겹치면 맞는다 (spec.md 4.2).
 *  스토리 이미지(html-to-image)가 읽을 수 있게 next/image 가 아니라 같은 주소의 <img> 로 바로 불러온다. */
function Art({ file }: { file: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/tree/${file}`} alt="" aria-hidden width={600} height={740} loading="eager" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full max-w-none" />;
}

/** 별 그림에서 별 칸만 보이게 자른 것 */
function StarArt() {
  return (
    <span className="absolute inset-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/tree/star.webp" alt="" width={600} height={830} loading="eager" decoding="sync" draggable={false} className="absolute h-auto max-w-none"
        style={{ width: pct(300, STAR.w), left: pct(-STAR.x, STAR.w), top: 0 }} />
    </span>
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
  /** 스토리 이미지용 정지 화면: 애니메이션·포닉스·자물쇠 없음 (spec.md 2.2, C7) */
  still?: boolean;
};

export default function TreeScene({ theme, ornaments, season, onOrnamentClick, starMode = "normal", crying, lockedIcons, treeColor, still }: Props) {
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

  // 포닉스 이스터에그(빨간 트리) 중에는 그 색이 우선
  const tree = ponixRed ? "red" : treeArt(theme, treeColor);
  // 쌓인 눈: 12/1 이전 없음 → 조금 → D-7 중간 → 12/25 수북 (spec.md 4.2)
  const snow = season.revealed ? 4 : season.bulbsOn === 0 ? 0 : season.daysLeft <= 7 ? 3 : 2;
  const lit = new Set(LIGHT_ORDER.slice(0, season.bulbsOn));
  const allOn = chase || season.revealed;
  const rainbow = season.revealed && !chase && !still; // 정지 화면은 전구 묶음 한 장만
  const locked = lockedIcons && !still;
  const starGlow = season.revealed || season.daysLeft <= 7 || chase;
  const gifts = season.revealed ? 3 : Math.max(0, Math.min(3, 4 - season.daysLeft));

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
    <div inert={still} className={`relative mx-auto aspect-[300/370] w-full max-w-[380px] select-none ${still ? "tree-still" : ""}`}>
      {/* 아래에서 위로: 트리(바닥 눈 포함) → 쌓인 눈 → 전구 줄 → 전구 → 선물 → 별 → 장식. 지금 필요한 색·단계만 불러온다.
          색이 바뀌면 같은 <img> 의 src 만 바꿔, 새 그림을 받을 때까지 앞 그림이 남는다. */}
      <Art file={`tree-${tree}.webp`} />
      {snow > 0 && <Art file={`snow-${snow}.webp`} />}
      <Art file="garland.svg" />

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
                  color: on ? BULB_COLORS[(i + k) % BULB_COLORS.length] : "#9f9985",
                  animationDelay: on && !rainbow ? (chase ? `${i * 0.06}s` : `${(i % 6) * 0.35}s`) : undefined,
                }}
              />
            );
          })}
        </div>
      ))}

      {/* 선물 상자 (D-3 부터 1→3개, 한 장에 누적) */}
      {gifts > 0 && <Art file={`gift-${gifts}.webp`} />}

      {/* 꼭대기 별 */}
      {/* 다시 반짝이게 하려고 바꾸는 key 는 버튼 밖 그림에 둔다 — 버튼 자체가 다시 만들어지면 키보드 포커스가 사라진다 (C9) */}
      <span
        key={`star${starBurst}`}
        aria-hidden
        className={`pointer-events-none absolute block ${starBurst ? "star-burst" : ""}`}
        style={{ left: pct(STAR.x, 300), top: pct(STAR.y, 370), width: pct(STAR.w, 300), height: pct(STAR.h, 370), transformOrigin: `50% ${pct(STAR.cy, STAR.h)}` }}
      >
        {starMode === "aplus" ? (
          <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl" style={{ top: pct(STAR.cy, STAR.h) }}>
            <span className={starGlow ? "twinkle" : "block opacity-80"}>🅰️</span>
            {starGlow && <span className="twinkle-glow">🅰️</span>}
          </span>
        ) : (
          <>
            <StarArt />
            {/* 빛나는 별: 후광을 더한 복사본을 겹쳐 opacity 만 움직인다 (filter 없음, spec.md 4.2) */}
            {starGlow && <span className="star-shine"><StarArt /></span>}
          </>
        )}
      </span>
      <button
        type="button"
        onClick={onStar}
        aria-label="트리 꼭대기 별 (누르면 반짝, 일곱 번 연달아 누르면 산타가 와요)"
        className="absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: pct(STAR.x + STAR.w / 2, 300), top: pct(STAR.y + STAR.cy, 370) }}
      />

      {/* 장식(편지). 페이지가 바뀌면 key가 바뀌어 장식 묶음만 다시 들어온다 (.page-anim 안에서만 애니메이션).
          보이는 장식은 34px(작은 미리보기에서는 트리 폭에 맞춰 줄어듦, .orn-icon), 버튼은 44×44px. 닉네임은 트리 위에 보이지 않고 편지를 열어야 보인다 (D7, spec.md 4.2 접근성). */}
      <div key={ornaments[0]?.id ?? "empty"} className="orn-page pointer-events-none absolute inset-0">
      {ornaments.slice(0, SLOTS_PER_PAGE).map((o, i) => {
        const [x, y] = SLOTS[i];
        const orn = findOrnament(o.ornament_type);
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onOrnamentClick?.(o)}
            className={`pointer-events-auto absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center ${o.isNew ? "pop-in" : ""}`}
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 370) * 100}%` }}
            aria-label={`${orn.label} 장식, ${i + 1}번째${locked ? ", 12월 25일에 열려요" : ""}`}
          >
            <span
              aria-hidden
              className={`ornament-sway orn-icon relative block ${crying ? "cry" : ""}`}
              style={{ animationDelay: `${(i % 5) * 0.3}s` }}
            >
              <OrnamentIcon orn={orn} emoji={crying ? "😭" : undefined} className="h-full w-full" emojiClassName="orn-emoji" />
              {locked && <span className="absolute -bottom-1 -right-1 text-[10px]">🔒</span>}
            </span>
          </button>
        );
      })}
      </div>

      {/* 포닉스 (탭하면 레드 트리) */}
      {!still && (
        <button
          type="button"
          onClick={onPonix}
          aria-label={ponixRed ? "포닉스 (누르면 원래 트리로)" : "포닉스 (누르면 포스텍 레드 트리로 변신)"}
          aria-pressed={ponixRed}
          className="absolute bottom-[1%] left-[2%] min-h-11 w-[16%] min-w-11"
        >
          <span key={ponixHop} className={`block ${ponixHop ? "ponix-hop" : ""}`}><Ponix /></span>
        </button>
      )}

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

export function themeBackground(theme: string) {
  const th = artTheme(theme); // 예전(retired) 테마는 artAs 배경으로 (spec.md 4.7)
  return { background: th.bg, color: th.text };
}
