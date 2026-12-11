"use client";
import { useSyncExternalStore } from "react";

/**
 * 꺼지지 않는 청암 (시험기간 불 붙은 트리 배경, 로컬 시안).
 * 화면 아래에 도서관 실루엣을 깔고, 접속한 시각에 따라 켜진 창문 수가 달라진다.
 * 새벽 2~6시에는 창문이 전부 켜진다. 시각은 장식에만 쓴다 (편지 공개 판단과 무관).
 * 데모·로컬 확인용으로 `?hour=3`처럼 시각을 바꿔 볼 수 있다 (`?dday=`와 같이 실서버에서는 무시).
 */

// `?hour=` 미리보기는 데모 모드(Supabase 공개 변수 없음)나 개발 서버에서만 (페이지의 parseForcedDday 와 같은 기준)
const ALLOW_FORCED_HOUR =
  !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || process.env.NODE_ENV !== "production";

// 페이지를 오래 열어 둬도 시각이 바뀌면 창문이 따라 바뀌게 1분마다 다시 읽는다 (같은 시(時)면 다시 그리지 않음)
function subscribeMinute(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

function readHour() {
  if (ALLOW_FORCED_HOUR) {
    const raw = new URLSearchParams(window.location.search).get("hour");
    const forced = raw == null || raw === "" ? NaN : Number(raw);
    if (Number.isInteger(forced) && forced >= 0 && forced < 24) return forced;
  }
  return new Date().getHours();
}

/** 시각 → 켜진 창문 비율 */
function litRatio(hour: number) {
  if (hour >= 2 && hour < 6) return 1;
  if (hour >= 22 || hour < 2) return 0.85;
  if (hour >= 18) return 0.7;
  return 0.45;
}

// 창문 자리 (viewBox 400×200). 본관 4줄 + 가운데 탑 7줄
type Win = { x: number; y: number; w: number; h: number };
const WINDOWS: Win[] = [];
for (let r = 0; r < 4; r++)
  for (let c = 0; c < 16; c++) {
    const x = 26 + c * 22;
    if (x > 150 && x < 240) continue; // 탑 자리
    WINDOWS.push({ x, y: 112 + r * 21, w: 13, h: 11 });
  }
for (let r = 0; r < 7; r++)
  for (let c = 0; c < 4; c++) WINDOWS.push({ x: 163 + c * 19, y: 52 + r * 20, w: 11, h: 11 });

/** 창문마다 고정된 0~1 값 (켜짐 순서). 화면마다 같은 모양이 되게 난수 대신 해시 */
function rank(i: number) {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** 서버 그림은 밤 10시 기준, 브라우저에서 실제 시각으로 다시 그린다 */
function useHour() {
  return useSyncExternalStore(subscribeMinute, readHour, () => 22);
}

/** 청암 한 줄 안내 (본문 흐름에 두는 글자. 배경 그림과 겹치지 않게 따로) */
export function CheongamCaption() {
  const hour = useHour();
  const ratio = litRatio(hour);
  const lit = WINDOWS.filter((_, i) => rank(i) < ratio).length;
  return (
    <p className="mb-2 mt-1.5 rounded-full bg-black/30 px-3 py-1 text-center text-xs text-amber-200/90">
      {hour >= 2 && hour < 6 ? "🌙 청암은 오늘도 잠들지 않습니다" : `🏛️ 청암학술정보관 · 불 켜진 창 ${lit}/${WINDOWS.length}`}
    </p>
  );
}

/** 화면 아래에 깔리는 청암 실루엣 (fixed). 쌓임 순서는 놓는 곳의 DOM 순서로 정한다 — 불씨(Snow)보다 앞에 둔다 */
export default function Cheongam({ className = "" }: { className?: string }) {
  const ratio = litRatio(useHour());

  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 bottom-0 flex justify-center ${className}`}>
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet" className="block h-auto max-h-[24vh] w-full max-w-[560px] opacity-40">
        <defs>
          <linearGradient id="cheongam-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a1a22" />
            <stop offset="1" stopColor="#140c12" />
          </linearGradient>
          <radialGradient id="cheongam-halo" cx="50%" cy="70%" r="60%">
            <stop offset="0" stopColor="#ffb347" stopOpacity=".28" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* 건물 뒤로 번지는 불빛 */}
        <ellipse cx="200" cy="150" rx="210" ry="90" fill="url(#cheongam-halo)" />
        {/* 본관 · 가운데 탑 · 지붕 */}
        <rect x="14" y="100" width="372" height="100" fill="url(#cheongam-wall)" />
        <rect x="150" y="38" width="100" height="162" fill="url(#cheongam-wall)" />
        <rect x="146" y="32" width="108" height="8" fill="#3a2630" />
        <rect x="10" y="94" width="380" height="7" fill="#3a2630" />
        {WINDOWS.map((w, i) => {
          const on = rank(i) < ratio;
          return (
            <rect
              key={i}
              x={w.x} y={w.y} width={w.w} height={w.h} rx="1.5"
              fill={on ? "#ffd27a" : "#2e222b"}
              className={on && i % 9 === 4 ? "win-flicker" : undefined}
              style={on && i % 9 === 4 ? { animationDelay: `${(i % 7) * 0.8}s` } : undefined}
            />
          );
        })}
        {/* 입구 */}
        <rect x="186" y="176" width="28" height="24" fill="#ffcf73" opacity=".85" />
      </svg>
    </div>
  );
}
