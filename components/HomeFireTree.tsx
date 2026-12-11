"use client";
import { useState, useSyncExternalStore, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import TreeScene, { type SceneOrnament, type SceneSeason } from "@/components/TreeScene";
import Snow from "@/components/Snow";
import Cheongam, { CheongamCaption } from "@/components/Cheongam";
import { THEMES } from "@/lib/constants";

const noSubscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/**
 * 홈의 포스텍 트리 (로컬 시안). 트리를 누르면 시험기간 열기로 불이 붙는다:
 * 배경이 불꽃 테마로, 눈 대신 불씨, 꺼지지 않는 청암이 깔린다. 다시 누르면 원래대로.
 * 별·포닉스는 원래 이스터에그 그대로 (data-scene-easter 버튼은 불을 켜고 끄지 않는다).
 */
export default function HomeFireTree({ ornaments, season }: { ornaments: SceneOrnament[]; season: SceneSeason }) {
  const [fire, setFire] = useState(false);
  // 배경 층은 body 에 바로 그린다 (portal 은 브라우저에서만). 홈 <main> 은 z-index 가 없어 쌓임 맥락을 만들지 않으므로,
  // z-[5] 층이 눈(z-0) 위·헤더와 본문(z-10) 아래에 놓인다. 페이지의 특정 div 를 찾지 않아 page.tsx 를 고쳐도 깨지지 않는다
  const mounted = useSyncExternalStore(noSubscribe, onClient, onServer);

  function onSceneClick(e: MouseEvent) {
    if ((e.target as Element).closest("[data-scene-easter]")) return;
    setFire((f) => !f);
  }

  return (
    <>
      {/* 불 배경 층: 불 배경 → 청암 → 불씨 순서. 배경은 opacity 만 바꾼다 */}
      {mounted && createPortal(
        <div className="pointer-events-none fixed inset-0 z-[5]">
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 transition-opacity duration-700"
            style={{ background: THEMES.exam.bg, opacity: fire ? 1 : 0 }}
          />
          {fire && <Cheongam />}
          {fire && <Snow density={70} mode="ember" />}
        </div>,
        document.body,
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
