"use client";
import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import TreeScene, { type SceneOrnament, type SceneSeason } from "@/components/TreeScene";
import Snow from "@/components/Snow";
import Cheongam, { CheongamCaption } from "@/components/Cheongam";
import { THEMES } from "@/lib/constants";

const noSubscribe = () => () => {};

/**
 * 홈의 포스텍 트리 (로컬 시안). 트리를 누르면 시험기간 열기로 불이 붙는다:
 * 배경이 불꽃 테마로, 눈 대신 불씨, 꺼지지 않는 청암이 깔린다. 다시 누르면 원래대로.
 * 별·포닉스는 원래 이스터에그 그대로 (data-scene-easter 버튼은 불을 켜고 끄지 않는다).
 */
export default function HomeFireTree({ ornaments, season }: { ornaments: SceneOrnament[]; season: SceneSeason }) {
  const [fire, setFire] = useState(false);
  // 배경 층은 홈 page.tsx 의 #home-fire-layer (눈 위·헤더와 본문 아래)에 그린다
  const layer = useSyncExternalStore(noSubscribe, () => document.getElementById("home-fire-layer"), () => null);

  function onSceneClick(e: MouseEvent) {
    if ((e.target as Element).closest("[data-scene-easter]")) return;
    setFire((f) => !f);
  }

  return (
    <>
      {/* 불 배경 층: 불 배경 → 청암 → 불씨 순서. 배경은 opacity 만 바꾼다 */}
      {layer && createPortal(
        <>
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 transition-opacity duration-700"
            style={{ background: THEMES.exam.bg, opacity: fire ? 1 : 0 }}
          />
          {fire && <Cheongam className="" />}
          {fire && <Snow density={70} mode="ember" />}
        </>,
        layer,
      )}

      <div className="mt-3 w-full max-w-[300px] cursor-pointer" onClick={onSceneClick}>
        <TreeScene theme="classic" ornaments={ornaments} season={season} lockedIcons={!season.revealed} fire={fire} />
      </div>
      <button
        type="button"
        onClick={() => setFire((f) => !f)}
        aria-pressed={fire}
        className="mt-3 min-h-11 rounded-full bg-black/25 px-4 text-xs text-amber-200"
      >
        {fire ? "🔥 불이 붙었어요! 편지로 식혀 주세요 · 끄기" : "🔥 트리를 눌러 보세요 (시험기간 모드)"}
      </button>
      {fire && <CheongamCaption />}
    </>
  );
}
