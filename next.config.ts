import type { NextConfig } from "next";

// public/ 그림은 파일 이름에 해시가 없어 Vercel 기본값(max-age=0)이면 다시 올 때마다 서버에 확인한다.
// 하루 동안은 묻지 않고 쓰고, 그 뒤 일주일은 쓰면서 새로 받는다. 그림을 바꾸면 최대 하루 늦게 보일 수 있다.
const STATIC_CACHE = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:dir(tree|ornaments|letter|ui|fonts)/:path*", headers: STATIC_CACHE },
      { source: "/:file(ponix.*\\.svg)", headers: STATIC_CACHE },
    ];
  },
};

export default nextConfig;
