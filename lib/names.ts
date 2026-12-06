/**
 * 이름 뒤에 "님"을 붙인다. 이미 "님"으로 끝나면(예: 교수님 트리의 주인 이름 "OO 교수님") 그대로 둔다 (spec.md 4.6 "이름 뒤 님").
 * "OO 교수님님" 같은 중복을 막는다.
 */
export function withNim(name: string): string {
  const n = name.trim();
  return n.endsWith("님") ? n : `${n}님`;
}
