import Link from "next/link";
import SiteLogo from "@/components/SiteLogo";
import { redirect } from "next/navigation";
import TreeStyleForm from "@/components/TreeStyleForm";
import { getMyTree, getOrnaments, getRevealAt, getUser, loginPath } from "@/lib/data";
import { getSeason } from "@/lib/season";

export const dynamic = "force-dynamic";

// 내 트리 꾸미기: 트리 색·배경 테마 (spec.md 4.7). 트리 주인만
export default async function MyTreeStylePage() {
  const user = await getUser();
  if (!user) redirect(loginPath("/me/style"));
  const tree = await getMyTree(user.id);
  if (!tree) redirect("/me");
  const [ornaments, revealAt] = await Promise.all([getOrnaments(tree.id), getRevealAt()]);
  const { progress, bulbsOn, daysLeft, revealed } = getSeason(Date.now(), revealAt);

  return (
    <main className="min-h-dvh" style={{ background: "linear-gradient(#0f2a44,#1c4566)" }}>
      <header className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <SiteLogo />
        <Link href="/me" className="flex min-h-11 items-center px-2 text-sm opacity-85">← 내 트리</Link>
      </header>
      <h1 className="font-display mx-auto mb-3 max-w-md px-4 text-2xl">내 트리 꾸미기</h1>
      <div className="mx-auto max-w-md px-4 pb-6">
        <TreeStyleForm
          initialColor={tree.tree_color}
          initialTheme={tree.theme}
          ornaments={ornaments.slice(0, 18)}
          season={{ progress, bulbsOn, daysLeft, revealed }}
        />
      </div>
    </main>
  );
}
