#!/usr/bin/env node
// 트리 그림 굽기 (C5, spec.md 4.2 "C5 반영 규칙"): docs/d3/re/*.svg → public/tree/*.webp (600×740, 투명)
// 사용법: node scripts/bake-tree.mjs [이름 ...]   예) node scripts/bake-tree.mjs tree-green snow-3  (없으면 전부)
// 필요한 것: Google Chrome, cwebp (brew install webp). 다른 경로면 CHROME=… CWEBP=… 로 지정한다.
// 원본 SVG는 고치지 않는다. 임시 페이지에 원본을 넣고 필요한 그룹만 남긴 뒤 화면을 찍는다.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "docs/d3/re");
const OUT = join(ROOT, "public/tree");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CWEBP = process.env.CWEBP || "/opt/homebrew/bin/cwebp";

// src: 원본 파일 / keep: 이 id 그룹만 남김 / drop: 이 id 그룹을 뺌 / red: 이 id 그룹(층)만 붉게
// top: 위로 이만큼(원본 단위) 더 넓혀 굽는다. 별 후광이 대지 위에서 직선으로 잘리지 않게 (TreeScene STAR.y 와 같은 값)
// 트리는 별만 뺀다 (별은 눈에 묻히지 않게 star.webp로 맨 위에 겹친다)
const JOBS = [
  ...["green", "beige", "cream", "gray"].map((c) => ({ name: `tree-${c}`, src: `tree-${c}.svg`, drop: "star", q: 88 })),
  // 포닉스 레드 트리: 원본에 빨간 트리가 없어 초록 트리의 층 색만 바꾼 임시본 (줄기·바닥 눈은 그대로)
  { name: "tree-red", src: "tree-green.svg", drop: "star", red: "tree-green", q: 88 },
  { name: "snow-2", src: "lv2.svg", keep: "snow-light", q: 85 },
  { name: "snow-3", src: "lv3.svg", keep: "snow-medium", q: 85 },
  { name: "snow-4", src: "lv4.svg", keep: "snow-heavy", q: 85 },
  { name: "star", src: "star.svg", keep: "star", top: 45, q: 88, alphaQ: 100 },
];

// 밝기(초록 층은 약 0.35~0.46) → 포스텍 레드 3단(#a50d26 → #c8102e → #d93a52) 근처로 편다
const RED_FILTER = `<svg width="0" height="0" style="position:absolute"><filter id="bake-red" color-interpolation-filters="sRGB">
  <feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0"/>
  <feComponentTransfer><feFuncR type="linear" slope="1.5" intercept="0.17"/><feFuncG type="linear" slope="1.2" intercept="-0.37"/><feFuncB type="linear" slope="1.2" intercept="-0.27"/></feComponentTransfer>
</filter></svg>`;

function pageHtml(job) {
  const svg = readFileSync(join(SRC, job.src), "utf8").replace(/<\?xml[^>]*\?>/, "");
  const edit = `(${((job) => {
    const svg = document.querySelector("svg");
    const find = (id) => {
      const el = svg.querySelector(`g[id="${id}"]`);
      if (!el) throw new Error(`그룹 없음: ${id}`);
      return el;
    };
    try {
      if (job.drop) find(job.drop).remove();
      if (job.keep) {
        // 그룹의 조상만 따라 올라가며 형제를 지운다 (필터·그라디언트가 든 defs는 남김)
        for (let el = find(job.keep); el !== svg; el = el.parentNode) {
          for (const sib of [...el.parentNode.children]) if (sib !== el && sib.tagName !== "defs") sib.remove();
        }
      }
      if (job.top) svg.setAttribute("viewBox", `0 ${-job.top} 300 ${370 + job.top}`);
      if (job.red) find(job.red).style.filter = "url(#bake-red)";
    } catch (e) {
      // 실패한 그림이 조용히 저장되지 않게 표시한다 (아래에서 DOM으로 확인)
      document.documentElement.dataset.bake = e.message;
      return;
    }
    document.documentElement.dataset.bake = "ok";
  }).toString()})(${JSON.stringify(job)});`;
  return `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}body>svg:first-of-type{display:block;width:300px;height:${370 + (job.top ?? 0)}px;overflow:hidden}</style>
<body>${svg}${job.red ? RED_FILTER : ""}<script>${edit}</script>`;
}

for (const bin of [CHROME, CWEBP]) {
  if (!existsSync(bin)) {
    console.error(`실행 파일이 없어요: ${bin}`);
    process.exit(1);
  }
}

const only = process.argv.slice(2);
const unknown = only.filter((n) => !JOBS.some((j) => j.name === n));
if (unknown.length) {
  console.error(`모르는 이름: ${unknown.join(", ")} (가능: ${JOBS.map((j) => j.name).join(", ")})`);
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "bake-tree-"));
try {
  // 창은 넉넉히 잡고(헤드리스 최소 창 크기 때문) 왼쪽 위 600×740(별은 600×830)만 cwebp로 자른다
  const chrome = (...args) =>
    execFileSync(
      CHROME,
      ["--headless=new", `--user-data-dir=${join(tmp, "profile")}`, "--no-first-run", "--disable-extensions", "--hide-scrollbars",
        "--force-device-scale-factor=2", "--window-size=800,700", "--default-background-color=00000000", ...args],
      { stdio: ["ignore", "pipe", "ignore"], timeout: 90_000, maxBuffer: 64 * 1024 * 1024, encoding: "utf8" },
    );
  for (const job of JOBS.filter((j) => !only.length || only.includes(j.name))) {
    const html = join(tmp, `${job.name}.html`);
    const png = join(tmp, `${job.name}.png`);
    const out = join(OUT, `${job.name}.webp`);
    writeFileSync(html, pageHtml(job));
    const url = pathToFileURL(html).href;
    const state = chrome("--dump-dom", url).match(/data-bake="([^"]*)"/)?.[1];
    if (state !== "ok") throw new Error(`${job.name}: ${state ?? "페이지 스크립트가 돌지 않았어요"}`);
    chrome(`--screenshot=${png}`, url);
    execFileSync(CWEBP, ["-quiet", "-crop", "0", "0", "600", String(740 + 2 * (job.top ?? 0)), "-q", String(job.q), "-alpha_q", String(job.alphaQ ?? 90), "-m", "6", "-sharp_yuv", png, "-o", out]);
    console.log(`${job.name}.webp  ${(statSync(out).size / 1024).toFixed(1)}KB`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
