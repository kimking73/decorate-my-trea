"use client";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { findOrnament } from "@/lib/constants";
import OrnamentIcon from "./OrnamentIcon";

export type Letter = {
  id: string;
  ornament_type: string;
  nickname: string;
  content: string;
  is_confession: boolean;
  created_at: string;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 편지 창. 열면 포커스를 창 안으로 옮기고 Tab 을 가두며, 닫으면 열었던 장식으로 포커스를 돌려준다 (spec.md 4.2 접근성) */
export default function LetterModal({
  letter, onClose, onReport,
}: { letter: Letter; onClose: () => void; onReport?: (id: string) => void }) {
  // 닫힌 봉투 → 열린 봉투 → 편지지 (docs/d5/README.md "연출")
  const [stage, setStage] = useState<"closed" | "open" | "paper">("closed");
  const opened = stage === "paper";
  const orn = findOrnament(letter.ornament_type);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reported = useRef(false);
  // 부모가 렌더마다 새 onClose 를 넘겨도 봉투 타이머가 다시 시작되지 않게 ref 로 최신 값만 본다
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const t1 = setTimeout(() => setStage("open"), 450);
    const t2 = setTimeout(() => setStage("paper"), 900);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("keydown", onKey); };
  }, []);

  // 연 버튼 기억 → 창으로 포커스 → 닫히면 되돌리기. 신고했으면 그 장식은 곧 사라지므로 되돌리지 않는다
  // (포커스는 TreeView 가 트리 제목으로 옮긴다)
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });
    return () => { if (!reported.current && opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, []);

  // 봉투가 펼쳐지면 편지 제목("From. 닉네임")으로 — 스크린 리더가 제목부터 본문 순서로 읽는다
  useEffect(() => {
    if (opened) headingRef.current?.focus();
  }, [opened]);

  function trapTab(e: KeyboardEvent) {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    // 제목·창 자체는 Tab 목록에 없지만 포커스를 받는다(tabIndex -1). 거기서 Shift+Tab 하면 창 밖으로 나가지 않게 끝으로 보낸다
    if (e.shiftKey && (active === first || !items.includes(active as HTMLElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  const date = new Date(letter.created_at).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-black/70 p-2" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${letter.nickname}의 편지`}
        tabIndex={-1}
        onKeyDown={trapTab}
        className={`letter-stage outline-none ${letter.is_confession ? "letter-confession" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!opened ? (
          <div className="letter-envelope">
            <span className="sr-only">편지 봉투를 여는 중</span>
            <div aria-hidden className={stage === "closed" ? "letter-envelope-closed pop-in" : "letter-envelope-open"}>
              <Art src={stage === "closed" ? "/letter/envelope-closed.svg" : "/letter/envelope-open.svg"} width={360} height={stage === "closed" ? 260 : 420} />
              <span className="letter-envelope-name font-display">From. {letter.nickname}</span>
            </div>
          </div>
        ) : (
          <div className="pop-in">
            <div className="letter-paper">
              <Art src={letter.is_confession ? "/letter/letter-confession.svg" : "/letter/letter.svg"} width={360} height={540} />
              <div className="letter-text">
                {letter.is_confession && (
                  <p className="letter-pill">
                    <svg aria-hidden viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 21S2.5 14.6 2.5 8.4A5.2 5.2 0 0 1 12 5.5a5.2 5.2 0 0 1 9.5 2.9C21.5 14.6 12 21 12 21Z" /></svg>
                    고백 편지
                  </p>
                )}
                <h2 ref={headingRef} tabIndex={-1} className="letter-from font-display outline-none">From. {letter.nickname}</h2>
                <LetterBody content={letter.content} />
                <div className="letter-date">
                  <OrnamentIcon orn={orn} className="h-6 w-6 shrink-0" emojiClassName="text-xs" />
                  <p>{date}에 달린 편지</p>
                </div>
              </div>
            </div>
            <div className="letter-actions">
              {onReport ? (
                <button type="button" className="letter-action px-3 text-xs underline" onClick={() => {
                  if (confirm("이 편지를 숨기고 신고할까요?")) { reported.current = true; onReport(letter.id); }
                }}>신고/숨기기</button>
              ) : <span />}
              <button type="button" className="btn btn-primary min-h-11 !px-5 !py-2" onClick={onClose}>닫기</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** 편지 본문 칸: 여기만 스크롤한다. 긴 편지를 키보드로도 스크롤할 수 있게 포커스를 받는다 */
function LetterBody({ content }: { content: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const check = useCallback(() => {
    const el = ref.current;
    if (el) setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
  }, []);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(check); // 붙자마자 한 번, 화면을 돌리면 다시 부른다
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [check]);
  return (
    <div ref={ref} onScroll={check} className={`letter-body ${more ? "letter-body-more" : ""}`} role="group" aria-label="편지 본문" tabIndex={0}>
      <p>{content}</p>
    </div>
  );
}

/** 편지지·봉투 그림 (D5). 장식이라 이름이 없다 */
function Art({ src, width, height }: { src: string; width: number; height: number }) {
  // 정적 파일이라 next/image 최적화가 필요 없다
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={width} height={height} alt="" draggable={false} className="letter-art" />;
}
