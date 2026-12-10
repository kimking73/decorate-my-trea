"use client";

// 자동 PR 리뷰 시험용 — 머지하지 않는다
export default function ReviewProbe() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return <p>{key ? "연결됨" : "없음"}</p>;
}
