"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { findOrnament, isFireTheme, isThemeId, isTreeColor, pairedTreeColor, THEMES, TREE_COLORS, type ThemeId, type TreeColorId } from "@/lib/constants";
import { TOTAL_BULBS } from "@/lib/season";
import BULB_POS from "@/public/tree/bulbs.json";
import OrnamentIcon from "./OrnamentIcon";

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
// 켜진 전구는 원본 그림의 노란빛, 꺼진 전구는 원본의 회갈색
const BULB_WARM = "#f6ce52";
const BULB_OFF = "#9f9985";
// 전구가 놓이는 세로 구간(viewBox y). 전구 묶음 레이어를 이 띠 크기로만 만든다.
const BAND_TOP = 90;
const BAND_H = 205;
// 맨 위 별의 가운데 (star.webp, viewBox 단위). 별 버튼과 반짝임의 기준점
const STAR_X = 153;
const STAR_Y = 42;

// 불 붙은 트리의 불꽃 자리 (viewBox 300×370). 좌우 대칭·줄 맞춤이 보이지 않게 가지 끝·안쪽에 흩어 둔다.
// 불꽃은 모두 똑바로 서 있고 크기는 FLAME_W 하나
const FLAMES: [number, number][] = [
  [141, 84], [171, 106], [116, 142], [207, 148],
  [155, 134], [94, 181], [176, 192], [229, 211],
  [126, 219], [69, 238], [199, 252], [108, 271],
  [247, 283], [161, 287], [57, 301], [214, 309],
];
/** 불꽃 하나의 폭 (트리 폭 대비 %) */
const FLAME_W = 9.5;

// 공부하는 포닉스 (시험기간 불 붙은 트리): 누를 때마다 다음 상태. 10번째에는 숨은 대사
const STUDY: { prop: string; line: string }[] = [
  { prop: "✏️", line: "필기 중이에요… 말 걸지 마세요" },
  { prop: "💤", line: "5분만… 진짜 5분만 잘게요…" },
  { prop: "☕", line: "오늘 세 번째 커피예요" },
  { prop: "📖", line: "이거 시험 범위 맞죠…?" },
  { prop: "🔥", line: "트리가 타는 건지 제 머리가 타는 건지" },
];
const STUDY_SECRET = "…교수님, 시험 범위 어디까지예요?";

// 꼭대기 별 연타: 이어서 누른 횟수 → 학점. 2번째부터 F 가 뜨고 점점 올라 7번째에 A+ 로 팡 터진다
const STAR_GRADES: Record<number, "F" | "C" | "B" | "A+"> = { 2: "F", 3: "F", 4: "C", 5: "C", 6: "B", 7: "A+" };
const STAR_COMBO_TAPS = 7;
/** 이 시간 안에 다시 눌러야 연타로 센다 (ms) */
const STAR_TAP_GAP = 1200;
/** A+ 를 받으면 별이 커지며 환하게 빛나는 시간 (ms). globals.css 의 star-aplus 와 같게 */
const STAR_APLUS_MS = 2200;

// 교수님 포닉스 대사 (교수님 트리·홈 칠판 카드에서 누르면 하나씩).
// 좁은 칠판 자리에서도 말이 끊기는 곳에서만 줄이 바뀌도록 \n 으로 직접 나눈다 (화면에서는 whitespace-pre-line)
export const PROF_LINES = [
  "교수님도\n수업하기 싫습니다…",
  "채점은\n교수님도 괴롭습니다",
  "질문은 메일로…\n답장은 종강 후에…",
  "A+를 뿌려 줄까\n말까 고민 중입니다",
  "출석 부르기 전에\n들어오세요",
  "이번 시험,\n쉽게 냈습니다\n(진짜로)",
  "과제 연장은…\n생각해 보겠습니다",
];

/** 지금 대사와 다른 교수님 대사 하나 */
export function nextProfLine(current: string | null | undefined): string {
  const cur = current ? PROF_LINES.indexOf(current) : -1;
  if (cur < 0) return PROF_LINES[Math.floor(Math.random() * PROF_LINES.length)];
  return PROF_LINES[(cur + 1 + Math.floor(Math.random() * (PROF_LINES.length - 1))) % PROF_LINES.length];
}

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
  const id: ThemeId = isThemeId(theme) ? theme : "classic"; // 모르는 id(prototype 키 포함)는 classic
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
  lockedIcons?: boolean;
  /** 트리 색 id (trees.tree_color). 없거나 모르는 id면 theme의 트리 색 (spec.md 2.2·4.7) */
  treeColor?: string | null;
  /** 스토리 이미지용 정지 화면 (C7 StoryCard): 움직임·버튼 없이 그림만 */
  still?: boolean;
  /** 포닉스 이스터에그: 빨간 배경을 켤지·끌지 (spec.md 4.3). 넘긴 화면(트리 화면)만 배경을 바꾸고, 없으면 포닉스는 뛰기만 한다 */
  onPonixRed?: (on: boolean) => void;
  /** 불 붙은 트리로 그릴지. 없으면 테마로 정한다 (exam 테마면 불) */
  fire?: boolean;
  /** 교수님 트리: 포닉스가 교수님 포닉스가 되고 누르면 대사를 한다 */
  professor?: boolean;
};

export default function TreeScene({ theme, ornaments, season, onOrnamentClick, lockedIcons, treeColor, still, onPonixRed, fire: fireProp, professor }: Props) {
  const [ponixRed, setPonixRed] = useState(false);
  const [ponixHop, setPonixHop] = useState(0);
  const [starBurst, setStarBurst] = useState(0);
  const [chase, setChase] = useState(false);
  const [sleigh, setSleigh] = useState(false);
  // 화면에는 띄우지 않고 스크린 리더(role="status")에만 읽히는 안내 (spec.md 4.2 접근성 "알림")
  const [announce, setAnnounce] = useState("");
  const chaseTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // 포닉스 말풍선 (공부하는 포닉스·교수님 대사). key 를 바꿔 같은 문구도 다시 튀어나오게 한다
  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);
  const [studyTaps, setStudyTaps] = useState(0);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // 꼭대기 별 연타 (학점 배지 · A+ 폭죽). key 를 바꿔 같은 학점도 다시 튀어나오게 한다
  const [grade, setGrade] = useState<{ text: string; key: number } | null>(null);
  const [aplusPop, setAplusPop] = useState(0);
  const starTaps = useRef(0);
  const lastStarTap = useRef(0);
  const gradeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const popTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // 화면을 떠나면 남은 타이머를 정리한다 (언마운트 뒤 setState 방지)
  useEffect(() => () => {
    chaseTimers.current.forEach(clearTimeout);
    clearTimeout(bubbleTimer.current);
    clearTimeout(gradeTimer.current);
    clearTimeout(popTimer.current);
  }, []);

  const art = treeArt(theme, treeColor);
  const fire = fireProp ?? isFireTheme(art.theme);
  const stage = stageOf(season);
  // 불 붙은 트리에는 눈이 쌓이지 않는다
  const snowy = stage >= 2 && !fire;
  const studyProp = studyTaps === 0 ? "📖" : STUDY[(studyTaps - 1) % STUDY.length].prop;
  const lit = new Set(LIGHT_ORDER.slice(0, season.bulbsOn));
  const allOn = chase || season.revealed;
  const starGlow = season.revealed || season.daysLeft <= 7 || chase;


  // 별: 한 번 누르면 반짝 + 전구 전부 켜지며 체이스 + 산타 썰매 (화면 알림 없음, spec.md 4.3).
  // 썰매가 지나가는 동안 다시 누르면 반짝만 한다 (썰매·체이스를 겹치거나 다시 시작하지 않음)
  function onStar() {
    setStarBurst((n) => n + 1);
    // 불 붙은 트리: 학점 연타만 (썰매·전구 체이스 없음). 일반 트리: 썰매만 (학점 없음)
    if (fire) return starCombo();
    if (sleigh) return;
    setChase(true);
    setSleigh(true);
    setAnnounce("산타 썰매가 지나가며 전구를 모두 켰어요");
    chaseTimers.current.forEach(clearTimeout);
    chaseTimers.current = [
      setTimeout(() => setChase(false), 4500),
      setTimeout(() => { setSleigh(false); setAnnounce(""); }, 4600), // 비워 둬야 다음에 같은 문구를 다시 읽는다
    ];
  }

  // 별 연타 (불 붙은 트리 전용): 이어서 누를수록 학점이 F → C → B 로 오르고, 7번째에 A+ 로 팡
  function starCombo() {
    const now = Date.now();
    const n = now - lastStarTap.current < STAR_TAP_GAP ? starTaps.current + 1 : 1;
    lastStarTap.current = now;
    starTaps.current = n >= STAR_COMBO_TAPS ? 0 : n;
    const g = STAR_GRADES[n];
    if (!g) return;
    clearTimeout(gradeTimer.current);
    setGrade((p) => ({ text: g, key: (p?.key ?? 0) + 1 }));
    if (n >= STAR_COMBO_TAPS) {
      setAplusPop((k) => k + 1);
      setAnnounce("별을 일곱 번 눌러 A+를 받았어요!");
      clearTimeout(popTimer.current);
      popTimer.current = setTimeout(() => setAplusPop(0), STAR_APLUS_MS);
      gradeTimer.current = setTimeout(() => setGrade(null), 1800);
    } else {
      // 연타가 끊기면 배지를 치운다
      gradeTimer.current = setTimeout(() => setGrade(null), STAR_TAP_GAP + 200);
    }
  }

  // 포닉스: 탭하면 트리 화면 배경이 빨간 그라데이션으로 (트리는 그대로, 알림 없음 — 상태는 aria-pressed 로).
  // 배경은 onPonixRed 를 넘긴 화면이 칠한다
  function say(text: string) {
    clearTimeout(bubbleTimer.current);
    setBubble((b) => ({ text, key: (b?.key ?? 0) + 1 }));
    setAnnounce(text);
    bubbleTimer.current = setTimeout(() => { setBubble(null); setAnnounce(""); }, 2600);
  }

  function onPonix() {
    setPonixHop((n) => n + 1);
    if (professor) return say(nextProfLine(bubble?.text));
    if (fire) {
      const n = studyTaps + 1;
      setStudyTaps(n);
      return say(n % 10 === 0 ? STUDY_SECRET : STUDY[(n - 1) % STUDY.length].line);
    }
    if (!onPonixRed) return;
    const next = !ponixRed;
    setPonixRed(next);
    onPonixRed(next);
  }

  return (
    <div inert={still} className={`relative mx-auto aspect-[300/370] w-full max-w-[380px] select-none ${still ? "tree-still" : ""}`}>
      {/* 트리 그림 레이어 (spec.md 4.2 "트리 그림 파일"의 겹치는 순서). 필터는 모두 구워 넣은 WebP 라 화면에서 그리지 않는다 (C2) */}
      {snowy && <Layer src="snow-ground-back.webp" />}
      {/* 불 붙은 트리: 트리 뒤 붉은 빛 (움직이지 않는 그라데이션) */}
      {fire && <div aria-hidden className="fire-glow pointer-events-none absolute inset-0" />}
      {/* 불 붙은 트리는 그을린 색. 정지 그림에 한 번 거는 필터라 매 프레임 다시 그리지 않는다 */}
      <Layer src={`tree-${art.tree}.webp`} style={fire ? { filter: "sepia(.55) saturate(1.7) hue-rotate(-18deg) brightness(.78)" } : undefined} />
      {snowy && <Layer src="snow-ground.webp" />}
      {snowy && <Layer src={`snow-${stage - 1}.webp`} />}
      <Layer src="garland.svg" />

      {/* 불꽃: 가지 끝마다 흔들리는 불 (transform 만 움직인다, 동작 줄이기면 멈춤) */}
      {fire && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {FLAMES.map(([x, y], i) => (
            <span key={i} className="flame" style={{ left: `${(x / 300) * 100}%`, top: `${(y / 370) * 100}%`, width: `${FLAME_W}%` }}>
              <span className="flame-inner" style={{ animationDelay: `${((i * 7) % 11) * 0.09}s`, animationDuration: `${0.62 + ((i * 5) % 7) * 0.07}s` }} />
            </span>
          ))}
        </div>
      )}

      {/* 전구. SVG 필터(feGaussianBlur) 대신 HTML + box-shadow 라서 깜빡임(opacity)은 합성 단계에서만 처리된다 (C2 측정).
          12/24에 24개가 다 켜지고, 12/25 이후에도 같은 노란 전구 그대로 둔다 */}
      <div
        className="pointer-events-none absolute inset-x-0"
        style={{ top: `${(BAND_TOP / 370) * 100}%`, height: `${(BAND_H / 370) * 100}%` }}
        aria-hidden
      >
        {BULBS.map(([x, y], i) => {
          const on = allOn || lit.has(i);
          return (
            <span
              key={i}
              className={`bulb ${on ? `bulb-lit ${chase ? "bulb-chase" : "bulb-on"}` : ""}`}
              style={{
                left: `${(x / 300) * 100}%`, top: `${((y - BAND_TOP) / BAND_H) * 100}%`,
                width: `${((on ? 7.6 : 6.4) / 300) * 100}%`,
                color: on ? BULB_WARM : BULB_OFF,
                animationDelay: on ? (chase ? `${i * 0.06}s` : `${(i % 6) * 0.35}s`) : undefined,
              }}
            />
          );
        })}
      </div>

      {/* 선물 (lv3 1개 · lv4 2개) — 별·장식보다 아래 */}
      {stage >= 3 && <Layer key={`gift${stage}`} src={`gift-${stage - 2}.webp`} className="pop-in" style={{ transformOrigin: "50% 92%" }} />}

      {/* 꼭대기 별 (맨 위 레이어, star.webp). 빛나는 별은 밝은 복사본(star-glow.webp)을 겹쳐 opacity 만 움직인다 (filter 를 애니메이션하면 매 프레임 다시 그린다).
          누르면 반짝이는 기준점은 별 가운데 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {/* A+ 를 받으면 별 뒤로 부드러운 빛이 퍼진다 */}
        {!still && aplusPop > 0 && (
          <span key={`halo${aplusPop}`} className="star-aplus-halo" style={{ left: `${(STAR_X / 300) * 100}%`, top: `${(STAR_Y / 370) * 100}%` }} />
        )}
        {/* A+ 를 받으면 별이 커지며 밝아졌다가 돌아온다 (바깥 층: 크기, 밝은 복사본: opacity) */}
        <div
          key={`aplus${aplusPop}`}
          className={`absolute inset-0 ${!still && aplusPop > 0 ? "star-aplus" : ""}`}
          style={{ transformOrigin: `${(STAR_X / 300) * 100}% ${(STAR_Y / 370) * 100}%` }}
        >
          <div key={starBurst} className={`absolute inset-0 ${starBurst ? "star-burst" : ""}`} style={{ transformOrigin: `${(STAR_X / 300) * 100}% ${(STAR_Y / 370) * 100}%` }}>
            <Layer src="star.webp" />
            {starGlow && <Layer src="star-glow.webp" className="star-glow-layer" />}
            {!still && aplusPop > 0 && <Layer src="star-glow.webp" className="star-aplus-glow" />}
          </div>
        </div>
      </div>
      {/* 다시 반짝이게 하려고 바꾸는 key 는 버튼 밖(그림 쪽)에 둔다 — 버튼 자체가 다시 만들어지면 키보드 포커스가 사라진다 (C9) */}
      <button
        type="button"
        onClick={onStar}
        data-scene-easter=""
        aria-label={fire ? "트리 꼭대기 별 (여러 번 누르면 학점이 올라요)" : "트리 꼭대기 별 (누르면 산타가 와요)"}
        className="absolute min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${(STAR_X / 300) * 100}%`, top: `${(STAR_Y / 370) * 100}%`, width: "16%", aspectRatio: "1" }}
      />

      {/* 별 연타 학점 글자 (별 오른쪽). 7번째 A+ 에는 별이 커지며 빛난다 (위 별 레이어) */}
      {!still && grade && (
        <span
          aria-hidden
          key={grade.key}
          className={`star-grade star-grade-${grade.text === "A+" ? "aplus" : grade.text.toLowerCase()} pointer-events-none absolute z-20`}
          style={{ left: `${((STAR_X + (grade.text === "A+" ? 40 : 30)) / 300) * 100}%`, top: `${((STAR_Y - 6) / 370) * 100}%` }}
        >
          {grade.text}
        </span>
      )}

      {/* 장식(편지). 페이지가 바뀌면 key가 바뀌어 장식 묶음만 다시 들어온다 (.page-anim 안에서만 애니메이션).
          보이는 장식은 34px(작은 미리보기에서는 트리 폭에 맞춰 줄어듦, .orn-icon), 버튼은 44×44px. 닉네임은 트리 위에 보이지 않고 편지를 열어야 보인다 (D7, spec.md 4.2 접근성). */}
      {/* 불 붙은 트리에서는 장식을 어둡게 해 불꽃이 먼저 보이게 한다 (.orn-dim, 버튼·누르기는 그대로) */}
      <div key={ornaments[0]?.id ?? "empty"} className={`orn-page pointer-events-none absolute inset-0 ${fire ? "orn-dim" : ""}`}>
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
            aria-label={`${orn.label} 장식, ${i + 1}번째${lockedIcons ? ", 12월 25일에 열려요" : ""}`}
          >
            <span
              aria-hidden
              className="ornament-sway orn-icon relative block"
              style={{ animationDelay: `${(i % 5) * 0.3}s` }}
            >
              <OrnamentIcon orn={orn} className="h-full w-full" emojiClassName="orn-emoji" />
              {lockedIcons && <span className="absolute -bottom-1 -right-1 text-[10px]">🔒</span>}
            </span>
          </button>
        );
      })}
      </div>


      {/* 포닉스 (탭하면 트리 화면 배경이 빨갛게, 미리보기에서는 뛰기만) */}
      {!still && <button
        type="button"
        onClick={onPonix}
        data-scene-easter=""
        aria-label={professor ? "교수님 포닉스 (누르면 한마디)" : fire ? "공부하는 포닉스 (누르면 한마디)" : !onPonixRed ? "포닉스" : ponixRed ? "포닉스 (누르면 원래 배경으로)" : "포닉스 (누르면 배경이 빨간색으로)"}
        aria-pressed={onPonixRed && !fire && !professor ? ponixRed : undefined}
        className="absolute bottom-[1%] left-[2%] min-h-11 w-[16%] min-w-11"
      >
        <span key={ponixHop} className={`relative block ${ponixHop ? (professor ? "prof-shake" : "ponix-hop") : ""}`}>
          {professor ? (
            // eslint-disable-next-line @next/next/no-img-element -- 작은 정적 SVG
            <img src="/ponix-prof.svg" alt="" width={512} height={512} draggable={false} className="block h-auto w-full" />
          ) : (
            <Ponix tap={ponixRed && !fire} hopped={ponixHop > 0 && !fire} />
          )}
          {/* 공부하는 포닉스: 손에 든 소품 (누를 때마다 바뀐다) */}
          {fire && !professor && <span aria-hidden className="absolute -right-[14%] bottom-[16%] text-[clamp(14px,5vw,22px)] leading-none">{studyProp}</span>}
        </span>
      </button>}

      {/* 포닉스 대사 (공부하는 포닉스·교수님). 말풍선 없이 하얀 글자만 */}
      {!still && bubble && (
        <div aria-hidden key={bubble.key} className="ponix-line pop-in pointer-events-none absolute bottom-[4%] left-[25%] z-20 max-w-[73%] whitespace-pre-line text-left text-[13px] font-bold leading-[1.45] text-white">
          {bubble.text}
        </div>
      )}

      {/* 산타 썰매 (sleigh.webp, 960×320 투명). 화면 폭 띠(overflow hidden) 안에서만 움직여 가로 스크롤이 생기지 않는다. 동작 줄이기면 띠째 숨김 */}
      {sleigh && (
        <div aria-hidden className="sleigh-lane pointer-events-none fixed inset-x-0 top-[18%] z-50 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- 별을 눌렀을 때만 받는 정적 그림 */}
          <img src="/tree/sleigh.webp" alt="" width={960} height={320} draggable={false} className="sleigh block h-auto w-[min(72vw,320px)]" />
        </div>
      )}
      {/* 스크린 리더용: 항상 붙어 있는 알림 영역이어야 새 문구를 읽는다 */}
      <p className="sr-only" role="status">{announce}</p>
    </div>
  );
}

/**
 * 포닉스 (POSTECH 공식 캐릭터, D6 · spec.md 4.3). 평소엔 기본 포즈, 빨간 배경인 동안 엄지척.
 * 두 그림 모두 512×512·발끝 맞춤이라 바꿔 끼워도 제자리. 엄지척 그림은 처음 누른 뒤부터 받는다
 * (누르지 않는 방문자는 받지 않음). 받는 동안은 기본 포즈를 그대로 보여 빈칸이 생기지 않게 한다.
 */
function Ponix({ tap, hopped }: { tap: boolean; hopped: boolean }) {
  const [tapReady, setTapReady] = useState(false);
  const showTap = tap && tapReady;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- 작은 정적 SVG라 최적화 불필요 */}
      <img src="/ponix.svg" alt="" width={512} height={512} draggable={false} className={`h-auto w-full ${showTap ? "hidden" : "block"}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {hopped && <img src="/ponix-tap.svg" alt="" width={512} height={512} draggable={false} onLoad={() => setTapReady(true)} className={`h-auto w-full ${showTap ? "block" : "hidden"}`} />}
    </>
  );
}

/** 트리 화면 배경 (테마의 bg-* 그라데이션). 예전 테마 id 는 artAs 그림의 배경 (spec.md 4.7) */
export function themeBackground(theme: string) {
  const th = THEMES[treeArt(theme).theme];
  return { background: th.bg, color: th.text };
}
