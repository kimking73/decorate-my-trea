"use client";
import { useEffect, useRef, useState } from "react";
import { nextProfLine } from "@/components/TreeScene";

/** 홈 칠판 카드의 교수님 포닉스 (로컬 시안). 누르면 교수님 대사가 말풍선으로 (카드 링크와 따로 눌린다) */
export default function ProfPonixButton() {
  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onClick() {
    clearTimeout(timer.current);
    setBubble((b) => ({ text: nextProfLine(b?.text), key: (b?.key ?? 0) + 1 }));
    timer.current = setTimeout(() => setBubble(null), 2600);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label="교수님 포닉스 (누르면 한마디)"
        className="absolute -bottom-1 right-2 h-[92px] min-w-11"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- 작은 장식 SVG */}
        <img src="/ponix-prof.svg" alt="" className="h-full w-auto" />
      </button>
      {bubble && (
        <div key={bubble.key} className="pop-in pointer-events-none absolute bottom-[86px] right-3 z-20 max-w-[62%] rounded-2xl bg-white px-3 py-2 text-left text-[13px] font-bold leading-snug text-slate-900 shadow-lg">
          {bubble.text}
        </div>
      )}
      <p className="sr-only" role="status">{bubble?.text ?? ""}</p>
    </>
  );
}
