"use client";
import { useEffect, useRef, useState } from "react";
import { nextProfLine } from "@/components/TreeScene";

/** 홈 칠판 카드의 교수님 포닉스 (로컬 시안). 누르면 고개를 절레절레 흔들며 교수님 대사가 하얀 글자로 (카드 링크와 따로 눌린다) */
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
        <img key={bubble?.key ?? 0} src="/ponix-prof.svg" alt="" className={`h-full w-auto ${bubble ? "prof-shake" : ""}`} />
      </button>
      {/* 대사는 칠판 위, 교수님 포닉스 머리 위에 (대사에 넣은 줄바꿈대로만 나뉘어 오른쪽 좁은 자리에 들어간다) */}
      {bubble && (
        <span key={bubble.key} aria-hidden className="ponix-line pop-in pointer-events-none absolute bottom-[100px] right-3 z-20 whitespace-pre text-right text-[11.5px] font-bold leading-[1.45] text-white">
          {bubble.text}
        </span>
      )}
      <p className="sr-only" role="status">{bubble?.text ?? ""}</p>
    </>
  );
}
