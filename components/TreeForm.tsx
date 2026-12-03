"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveMyTree } from "@/app/actions";
import TreeScene, { themeBackground, type SceneOrnament, type SceneSeason } from "@/components/TreeScene";
import { isTreeColor, THEMES, TREE_COLORS, USER_THEME_IDS, type ThemeId, type TreeColorId } from "@/lib/constants";

const MAX_NAME = 20; // saveMyTree·DB check와 같은 길이

/**
 * 트리 만들기(/create)·수정하기(/me/style) 공용: 이름 → 트리 색 → 배경 테마, 미리보기 (spec.md 3장·5.1, F12).
 * 색 값은 D11 전까지 임시 (spec.md 4.7)
 */
export default function TreeForm({ mode, initialName, initialColor, initialTheme, ornaments, season }: {
  mode: "create" | "edit";
  initialName: string;
  initialColor: string | null;
  initialTheme: string;
  ornaments: SceneOrnament[];
  season: SceneSeason;
}) {
  const [state, action, pending] = useActionState(saveMyTree, undefined);
  const [name, setName] = useState(initialName.slice(0, MAX_NAME));
  const [color, setColor] = useState<TreeColorId>(isTreeColor(initialColor) ? initialColor : "green");
  const [theme, setTheme] = useState<ThemeId>(USER_THEME_IDS.includes(initialTheme as ThemeId) ? (initialTheme as ThemeId) : "classic");
  const isCreate = mode === "create";
  const shownName = name.trim() || "포닉스";

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="tree_color" value={color} />
      <input type="hidden" name="theme" value={theme} />

      {state?.error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-slate-800">
          <p className="text-sm font-bold text-red-700">저장하지 못했어요</p>
          <p className="text-sm">{state.error}</p>
        </div>
      )}

      <div>
        <h1 className="font-display text-3xl">{isCreate ? "내 트리 만들기" : "내 트리 수정하기"}</h1>
        {isCreate && <p className="mt-1 text-[15px] opacity-85">이름을 적고 트리 색과 배경을 골라 주세요.</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="owner_name" className="text-sm font-bold">트리 이름</label>
        <div className="flex items-center gap-2">
          <input
            id="owner_name" name="owner_name" required maxLength={MAX_NAME} value={name}
            onChange={(e) => setName(e.target.value)} placeholder="예: 포닉스" aria-describedby="owner_name-help"
            className="min-h-13 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-base text-slate-900 focus:border-[#c8102e]"
          />
          <span className="shrink-0 text-[15px]">님의 트리</span>
        </div>
        <div id="owner_name-help" className="flex justify-between text-xs opacity-80">
          <span>친구들에게 보이는 이름이에요</span>
          <span className="tabular-nums">{name.length} / {MAX_NAME}</span>
        </div>
      </div>

      <section aria-label="미리보기" className="relative overflow-hidden rounded-2xl text-center" style={themeBackground(theme)}>
        <p className="font-display pt-3 text-xl">{shownName}님의 트리</p>
        {/* 미리보기 안의 별·포닉스·장식은 누르거나 Tab으로 가지 않게 inert (spec.md 3장) */}
        <div inert className="pointer-events-none mx-auto max-w-[240px]" aria-hidden>
          <TreeScene theme={theme} treeColor={color} ornaments={ornaments} season={season} lockedIcons />
        </div>
      </section>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-base font-bold">트리 색</legend>
        <div className="grid grid-cols-6 gap-2">
          {(Object.keys(TREE_COLORS) as TreeColorId[]).map((id) => (
            <button
              key={id} type="button" onClick={() => setColor(id)} aria-pressed={color === id}
              className="flex min-h-18 flex-col items-center gap-1.5 py-1"
            >
              <span
                className={`size-10 rounded-full ${color === id ? "ring-3 ring-white ring-offset-2 ring-offset-[#1c4566]" : "border border-white/40"}`}
                style={{ background: TREE_COLORS[id].tree[1] }}
              />
              <span className={`text-center text-[11px] leading-tight ${color === id ? "font-bold" : "opacity-85"}`}>{TREE_COLORS[id].name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-base font-bold">배경 테마</legend>
        <div className="grid grid-cols-2 gap-2">
          {USER_THEME_IDS.map((id) => (
            <button
              key={id} type="button" onClick={() => setTheme(id)} aria-pressed={theme === id}
              className={`flex min-h-24 flex-col gap-1.5 rounded-xl bg-white p-2 text-left ${theme === id ? "outline-3 outline-[#c8102e]" : ""}`}
            >
              <span className="h-13 rounded-lg" style={{ background: THEMES[id].bg }} />
              <span className="text-[13px] font-bold text-slate-900">{THEMES[id].name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {isCreate ? (
        <div className="flex flex-col gap-2.5">
          <button className="btn btn-primary w-full text-lg" disabled={pending}>{pending ? "만드는 중…" : "🎄 트리 만들기"}</button>
          <p className="text-center text-sm opacity-80">색과 테마는 나중에 &lsquo;내 트리 수정하기&rsquo;에서 바꿀 수 있어요</p>
        </div>
      ) : (
        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <Link href="/me" className="btn btn-ghost w-full">취소</Link>
          <button className="btn btn-primary w-full" disabled={pending}>{pending ? "저장하는 중…" : "저장하기"}</button>
        </div>
      )}
    </form>
  );
}
