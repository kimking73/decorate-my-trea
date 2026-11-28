// D4 장식 아이콘 40종 생성기. node ornaments.js <출력 폴더>
// 스타일: 트리와 같은 무광 플랫 + 왼쪽 위가 밝은 부드러운 그라데이션 + 고운 그레인. 외곽선 없음.
const fs = require('fs'), path = require('path');
const out = process.argv[2] || 'ornaments';
fs.mkdirSync(out, { recursive: true });

// 색: POSTECH 3색 (Red PANTONE 215 C · Orange 130 C · Gray 404 C) + 그 밝은/어두운 단계 + 크림
const PR = '#AC145A', PO = '#F6A700', PG = '#7A7772';
const C = {
  G0: '#4A4845', G1: PG, G2: '#A3A09B', O: PO, O2: '#B87A00', Y: '#F9CC6A',
  CR: '#F7F3EC', CR2: '#E4DCCD', R: PR, R2: '#6E0E3A', M: PR, P: '#6E0E3A',
  N: '#4A4845', N2: PG, BN: '#B87A00', BN2: '#4A4845', CK: '#E0A033', GY: '#A3A09B', GY2: '#4A4845',
};
function hex(c) { return [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

function build(id, draw, dir = out) {
  const used = new Set();
  const g = c => { used.add(c); return `url(#g${c.slice(1)})`; };
  const body = draw(g);
  const defs = [...used].map(c => `<radialGradient id="g${c.slice(1)}" gradientUnits="userSpaceOnUse" cx="22" cy="20" r="50"><stop offset="0" stop-color="${mix(c, '#FFFFFF', 0.3)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, '#000000', 0.28)}"/></radialGradient>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<defs>${defs}<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="1" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 -.64" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.3 0 0 0 .62" result="l"/><feComposite in="d" in2="SourceGraphic" operator="in" result="dt"/><feComposite in="l" in2="SourceGraphic" operator="in" result="lt"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dt"/><feMergeNode in="lt"/></feMerge></filter></defs>
${body.includes('<image') ? body : `<g filter="url(#grain)">${body}</g>`}
</svg>
`;
  fs.writeFileSync(path.join(dir, id + ".svg"), svg);
}
// 걸이: 고리 + (선택) 금색 캡 또는 끈
const loop = (x = 32, y = 5) => `<circle cx="${x}" cy="${y}" r="3" fill="none" stroke="${C.O2}" stroke-width="1.6"/>`;
const cap = (g, x = 32, y = 8) => loop(x, y - 3) + `<rect x="${x - 4.5}" y="${y}" width="9" height="5.5" rx="1.2" fill="${g(C.O)}"/><rect x="${x - 4.5}" y="${y + 1.6}" width="9" height="1" fill="${C.O2}" opacity=".7"/>`;
const string = (x, y1, y2) => loop(x, y1) + `<line x1="${x}" y1="${y1 + 3}" x2="${x}" y2="${y2}" stroke="${C.O2}" stroke-width="1.2"/>`;
const shine = (x, y, rx = 5, ry = 3, rot = -35) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#FFFFFF" opacity=".32"/>`;
const clip = (id, shape, inner) => `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
// 로고 메달(logo=true)은 반짝임을 로고 위에 올리지 않는다
const medal = (g, inner, rim = C.R, logo = false) => cap(g, 32, 9) + `<circle cx="32" cy="37" r="22" fill="${g(C.CR)}"/><circle cx="32" cy="37" r="20.5" fill="none" stroke="${rim}" stroke-width="3"/>` + inner + (logo ? '' : shine(24, 26, 5, 2.6));

const I = {};
// ── 기본 10
I['ball-red'] = g => cap(g, 32, 12) + `<circle cx="32" cy="39" r="21" fill="${g(C.R)}"/>` + clip('c', `<circle cx="32" cy="39" r="21"/>`, `<path d="M8 36 C18 29 24 43 32 36 S46 29 56 36 V42 C46 35 40 49 32 42 S18 35 8 42 Z" fill="${C.CR}" opacity=".92"/>`) + shine(24, 29);
I['ball-gold'] = g => cap(g, 32, 12) + `<circle cx="32" cy="39" r="21" fill="${g(C.O)}"/>` + [[22, 33], [34, 29], [44, 37], [27, 45], [39, 49], [18, 42], [46, 47], [32, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${C.CR}" opacity=".9"/>`).join('') + shine(24, 29);
I['star'] = g => { const p = []; for (let k = 0; k < 16; k++) { const r = k % 2 ? 7.5 : (k % 4 ? 17 : 25), a = -Math.PI / 2 + k * Math.PI / 8; p.push((32 + r * Math.cos(a)).toFixed(1) + ' ' + (37 + r * Math.sin(a)).toFixed(1)); } return loop(32, 5) + `<circle cx="32" cy="37" r="15" fill="${C.Y}" opacity=".35"/><path d="M${p.join(' L')} Z" fill="${g(C.Y)}"/><circle cx="32" cy="37" r="3.5" fill="#FFF6D8" opacity=".8"/>`; };
I['gift'] = g => string(32, 4, 16) + `<rect x="12" y="31" width="40" height="27" rx="3" fill="${g(C.G1)}"/><rect x="10" y="24" width="44" height="10" rx="2.5" fill="${g(C.G2)}"/><rect x="29" y="24" width="6" height="34" fill="${g(C.O)}"/><ellipse cx="25" cy="20" rx="7" ry="4.5" transform="rotate(-25 25 20)" fill="${g(C.O)}"/><ellipse cx="39" cy="20" rx="7" ry="4.5" transform="rotate(25 39 20)" fill="${g(C.O)}"/><circle cx="32" cy="22" r="3.6" fill="${C.O2}"/>`;
I['snowman'] = g => string(32, 4, 15) + `<circle cx="32" cy="46" r="14" fill="${g(C.CR)}"/><circle cx="32" cy="25" r="10" fill="${g(C.CR)}"/><rect x="21" y="32" width="22" height="5.5" rx="2.7" fill="${g(C.O)}"/><rect x="35" y="34" width="5.5" height="11" rx="2.5" fill="${g(C.O)}"/><circle cx="28.5" cy="23.5" r="1.6" fill="${C.N}"/><circle cx="35.5" cy="23.5" r="1.6" fill="${C.N}"/><path d="M32 26 L38 27.5 L32 29 Z" fill="${C.O}"/><circle cx="32" cy="44" r="1.6" fill="${C.N}"/><circle cx="32" cy="50" r="1.6" fill="${C.N}"/>` + shine(26, 20, 3.5, 2);
I['bell'] = g => string(32, 4, 12) + `<path d="M32 13 C21 13 18 23 18 33 C18 41 15 45 11 49 H53 C49 45 46 41 46 33 C46 23 43 13 32 13 Z" fill="${g(C.O)}"/><rect x="9" y="47" width="46" height="6" rx="3" fill="${g(C.O2)}"/><circle cx="32" cy="56" r="4" fill="${C.O2}"/><ellipse cx="26" cy="14" rx="6" ry="3.6" transform="rotate(-20 26 14)" fill="${g(C.G1)}"/><ellipse cx="38" cy="14" rx="6" ry="3.6" transform="rotate(20 38 14)" fill="${g(C.G1)}"/><circle cx="32" cy="14.5" r="3" fill="${C.G0}"/>` + shine(25, 28, 3, 7, 10);
I['candy'] = g => loop(28, 5) + `<path d="M40 58 V26 A10 10 0 0 0 20 26 V30" fill="none" stroke="${g(C.CR)}" stroke-width="9" stroke-linecap="round"/><path d="M40 58 V26 A10 10 0 0 0 20 26 V30" fill="none" stroke="${C.R}" stroke-width="9" stroke-dasharray="4.5 6" stroke-dashoffset="2"/>`;
I['cookie'] = g => string(32, 3, 12) + `<circle cx="32" cy="20" r="9" fill="${g(C.CK)}"/><path d="M28.5 26.5 L14 28.5 Q8.5 29.2 8.7 33.6 Q9 37.8 14 37.8 L22 37.6 L22 44 L17.6 54.6 Q16.2 59.2 20.4 60.2 Q24.2 61 25.8 57.4 L32 47.5 L38.2 57.4 Q39.8 61 43.6 60.2 Q47.8 59.2 46.4 54.6 L42 44 L42 37.6 L50 37.8 Q55 37.8 55.3 33.6 Q55.5 29.2 50 28.5 L35.5 26.5 Z" fill="${g(C.CK)}"/><circle cx="28.5" cy="19" r="1.5" fill="${C.BN2}"/><circle cx="35.5" cy="19" r="1.5" fill="${C.BN2}"/><path d="M28.5 23 Q32 26 35.5 23" fill="none" stroke="${C.CR}" stroke-width="1.4" stroke-linecap="round"/><path d="M12 31 l1.5 2 l1.5 -2 l1.5 2 M48 31 l1.5 2 l1.5 -2 l1.5 2" fill="none" stroke="${C.CR}" stroke-width="1.4" stroke-linecap="round"/><circle cx="32" cy="33" r="1.8" fill="${C.R}"/><circle cx="32" cy="39" r="1.8" fill="${C.R}"/>`;
I['sock'] = g => string(32, 3, 13) + `<path d="M22 20 H42 V40 Q42 44 46 45 L50 46 Q57 48 55.5 54.5 Q53.5 60 46 60 H30 Q22 60 22 52 Z" fill="${g(C.R)}"/><rect x="20" y="13" width="24" height="10" rx="3" fill="${g(C.CR)}"/><path d="M22 30 H42 M22 35 H42" stroke="${C.CR}" stroke-width="2" opacity=".85"/><path d="M47 46 Q56 48 55.5 54.5 Q54 59 48 60 Q50 52 47 46 Z" fill="${C.CR}" opacity=".9"/>`;
I['deer'] = g => string(32, 3, 24) + `<path d="M25 26 L20 11 M21.5 16 L15 12.5 M22.8 20 L28 13 M39 26 L44 11 M42.5 16 L49 12.5 M41.2 20 L36 13" fill="none" stroke="${C.BN2}" stroke-width="3" stroke-linecap="round"/><ellipse cx="19" cy="32" rx="6" ry="3.4" transform="rotate(-30 19 32)" fill="${g(C.BN)}"/><ellipse cx="45" cy="32" rx="6" ry="3.4" transform="rotate(30 45 32)" fill="${g(C.BN)}"/><ellipse cx="32" cy="39" rx="13" ry="15" fill="${g(C.BN)}"/><ellipse cx="32" cy="48" rx="8.5" ry="6.5" fill="${g(C.Y)}"/><circle cx="27" cy="35" r="1.8" fill="${C.N}"/><circle cx="37" cy="35" r="1.8" fill="${C.N}"/><circle cx="32" cy="45.5" r="4" fill="${g(C.R)}"/>` + shine(30.5, 44.5, 1.4, 0.9, 0);
// ── POSTECH 10
I['jigok'] = g => string(32, 3, 19) + `<path d="M14 35 Q15 20 32 20 Q49 20 50 35 Z" fill="${g(C.CR)}"/>` + [[22, 29], [28, 25], [35, 26], [41, 30], [31, 31], [24, 33], [38, 33]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="1" fill="${C.CR2}"/>`).join('') + `<path d="M11 34 H53 Q53 53 32 55 Q11 53 11 34 Z" fill="${g(C.G2)}"/><path d="M13 40 H51" stroke="${C.CR}" stroke-width="2.4" opacity=".85"/><rect x="25" y="54" width="14" height="4" rx="1.5" fill="${C.G1}"/><path d="M42 12 L56 30 M46 11 L58 27" stroke="${C.BN}" stroke-width="2.2" stroke-linecap="round"/>`;
I['stairs77'] = g => loop(32, 5) + `<path d="M8 58 V48 H19 V39 H30 V30 H41 V21 H52 V58 Z" fill="${g(C.G1)}"/><path d="M8 48 H19 M19 39 H30 M30 30 H41 M41 21 H52" stroke="${C.CR}" stroke-width="2.2" stroke-linecap="round"/><path d="M10 13 H18 L13 26 M21 13 H29 L24 26" fill="none" stroke="${C.O}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
I['aplus'] = g => cap(g, 32, 9) + `<circle cx="32" cy="37" r="21" fill="${g(C.M)}"/><g transform="translate(8.3 0) skewX(-12)" fill="${C.CR}" stroke="${C.CR}" stroke-width=".8" stroke-linejoin="round"><path fill-rule="evenodd" d="M13.5 49 L20.5 26.5 H29.5 L36.5 49 H29.6 L28.4 44.6 H21.6 L20.4 49 Z M23 39.6 H27 L25 32.4 Z"/><path d="M41.2 31.5 H46.2 V35.3 H50 V40.3 H46.2 V44.1 H41.2 V40.3 H37.4 V35.3 H41.2 Z" fill="${C.O}" stroke="${C.O}"/></g>` + shine(23, 27, 4, 2.4);
I['coffee'] = g => string(28, 3, 14) + `<path d="M22 22 q3 -4 0 -7 M30 22 q3 -4 0 -7" fill="none" stroke="${C.GY}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><circle cx="45" cy="39" r="6.5" fill="none" stroke="${g(C.CR)}" stroke-width="4"/><rect x="14" y="25" width="28" height="31" rx="5" fill="${g(C.CR)}"/><ellipse cx="28" cy="26.5" rx="12" ry="2.6" fill="${C.BN2}"/><rect x="14" y="40" width="28" height="5" fill="${C.O}"/>`;
I['gwamegi'] = g => string(31, 3, 27) + `<path d="M7 38 Q20 23 41 31 L55 22 Q50 38 55 54 L41 45 Q20 53 7 38 Z" fill="${g(C.N2)}"/><path d="M11 40 Q22 47 40 43" fill="none" stroke="${C.CR}" stroke-width="2.5" opacity=".6" stroke-linecap="round"/><path d="M24 30 V44 M30 30 V45 M36 31 V44" stroke="${C.N}" stroke-width="1.4" opacity=".55"/><circle cx="15" cy="35.5" r="2.6" fill="${C.CR}"/><circle cx="15" cy="35.5" r="1.2" fill="${C.N}"/>`;
I['sea'] = g => cap(g, 32, 9) + `<circle cx="32" cy="37" r="21" fill="${g(C.N)}"/>` + clip('c', `<circle cx="32" cy="37" r="21"/>`, `<circle cx="40" cy="31" r="6" fill="${g(C.O)}"/><path d="M8 40 Q16 34 24 40 T40 40 T56 40 V60 H8 Z" fill="${g(C.G2)}"/><path d="M8 48 Q16 42 24 48 T40 48 T56 48 V60 H8 Z" fill="${g(C.G1)}"/><path d="M10 40.5 Q16 36 22 40" fill="none" stroke="${C.CR}" stroke-width="1.8" stroke-linecap="round" opacity=".85"/><path d="M34 48.5 Q40 44 46 48" fill="none" stroke="${C.CR}" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`) + shine(23, 27, 4, 2.4);
I['laptop'] = g => string(32, 3, 17) + `<rect x="13" y="17" width="38" height="27" rx="3" fill="${g(C.GY2)}"/><rect x="16.5" y="20.5" width="31" height="20" rx="1.5" fill="${g(C.G1)}"/><path d="M25 31 L30 36 L40 25" fill="none" stroke="${C.O}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 46 H57 L53 53 H11 Z" fill="${g(C.GY)}"/><rect x="27" y="46" width="10" height="2" rx="1" fill="${C.GY2}"/>`;
const flask = (liquid) => g => loop(32, 4) + `<rect x="25.5" y="8" width="13" height="6" rx="1.5" fill="${g(C.BN)}"/><path d="M27 14 H37 V26 L51 52 Q53 57 47.5 57 H16.5 Q11 57 13 52 L27 26 Z" fill="${g(C.CR)}" opacity=".95"/>` + clip('c', `<path d="M27 14 H37 V26 L51 52 Q53 57 47.5 57 H16.5 Q11 57 13 52 L27 26 Z"/>`, `<rect x="8" y="38" width="48" height="22" fill="${g(liquid)}"/><path d="M8 38 Q20 35 32 38 T56 38" fill="none" stroke="${C.CR}" stroke-width="1.5" opacity=".6"/>`) + `<circle cx="26" cy="47" r="2.2" fill="${C.CR}" opacity=".85"/><circle cx="34" cy="51" r="1.6" fill="${C.CR}" opacity=".85"/><circle cx="38" cy="44" r="1.3" fill="${C.CR}" opacity=".85"/>` + shine(30, 22, 1.4, 4, 0);
I['flask'] = flask(C.O);
const ALT = { 'flask-pink': flask('#E0186E') };
I['bike'] = g => string(32, 3, 28) + `<circle cx="17" cy="45" r="10.5" fill="none" stroke="${C.N}" stroke-width="3.6"/><circle cx="47" cy="45" r="10.5" fill="none" stroke="${C.N}" stroke-width="3.6"/><path d="M17 45 L27 30 H42 L47 45 M27 30 L32 45 L42 30 M32 45 H17" fill="none" stroke="${C.O}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M23 26 H31 M40 24 H46" stroke="${C.BN2}" stroke-width="3" stroke-linecap="round"/><path d="M42 30 L43 24" stroke="${C.O}" stroke-width="2.6" stroke-linecap="round"/>`;
I['grad'] = g => string(32, 3, 19) + `<path d="M17 34 V45 Q32 53 47 45 V34 L32 40 Z" fill="${g(C.N2)}"/><path d="M5 29 L32 19 L59 29 L32 39 Z" fill="${g(C.N)}"/><path d="M32 29 L51 33 V46" fill="none" stroke="${C.O}" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="29" r="2.2" fill="${C.O}"/><rect x="48.5" y="44" width="5" height="8" rx="2" fill="${g(C.O)}"/>`;
// ── 교수님 4
I['chalk'] = g => loop(32, 5) + `<line x1="32" y1="8" x2="32" y2="20" stroke="${C.O2}" stroke-width="1.2"/><rect x="12" y="20" width="32" height="9" rx="2.5" transform="rotate(-14 28 25)" fill="${g(C.CR)}"/><rect x="20" y="32" width="32" height="9" rx="2.5" transform="rotate(8 36 37)" fill="${g(C.Y)}"/><rect x="8" y="47" width="48" height="8" rx="2.5" fill="${g(C.G1)}"/><circle cx="16" cy="44" r="1.3" fill="${C.CR}" opacity=".7"/><circle cx="46" cy="45" r="1" fill="${C.CR}" opacity=".7"/><circle cx="40" cy="43.5" r="1.4" fill="${C.Y}" opacity=".7"/>`;
I['thanks'] = g => string(32, 3, 12) + `<path d="M32 34 V58" stroke="${C.G1}" stroke-width="3" stroke-linecap="round"/><ellipse cx="25" cy="47" rx="7" ry="3" transform="rotate(30 25 47)" fill="${g(C.G2)}"/><ellipse cx="39" cy="51" rx="7" ry="3" transform="rotate(-30 39 51)" fill="${g(C.G2)}"/><path d="M18 30 Q16 20 22 18 Q24 12 30 14 Q32 10 36 14 Q42 12 43 18 Q49 21 46 30 Q40 37 32 36 Q23 37 18 30 Z" fill="${g(C.R)}"/><path d="M21 26 Q26 22 31 26 Q36 21 43 26 M24 31 Q32 27 40 31" fill="none" stroke="${C.R2}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><path d="M27 41 L37 41 L35 45 L32 43 L29 45 Z" fill="${C.O}"/>`;
I['notebook'] = g => loop(33, 4) + `<rect x="20" y="12" width="34" height="47" rx="3" fill="${g(C.CR2)}"/><rect x="16" y="10" width="34" height="47" rx="3" fill="${g(C.N)}"/><rect x="24" y="19" width="20" height="11" rx="1.5" fill="${C.CR}"/><path d="M27 23 H41 M27 26.5 H37" stroke="${C.GY}" stroke-width="1.4" stroke-linecap="round"/>` + [16, 23, 30, 37, 44, 51].map(y => `<circle cx="16" cy="${y}" r="2.6" fill="none" stroke="${C.GY}" stroke-width="1.6"/>`).join('') + `<path d="M44 10 V24 L41 21 L38 24 V10" fill="${C.O}"/>`;
I['apple'] = g => string(32, 3, 18) + `<path d="M32 22 C24 15 11 19 11 34 C11 49 22 59 32 55 C42 59 53 49 53 34 C53 19 40 15 32 22 Z" fill="${g(C.R)}"/><path d="M32 22 Q31 16 33 12" fill="none" stroke="${C.BN2}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="39" cy="15" rx="6" ry="3" transform="rotate(-25 39 15)" fill="${g(C.G2)}"/>` + shine(22, 31, 3, 5.5, 20);
// ── 학과 16 (메달 모양)
// 무은재학부 새싹만 초록 (사용자 요청, 팔레트 예외)
I['dept-mueunjae'] = g => medal(g, `<path d="M32 50 V36" stroke="#2F5D50" stroke-width="3" stroke-linecap="round"/><ellipse cx="25.5" cy="33" rx="7.5" ry="4" transform="rotate(30 25.5 33)" fill="${g('#3E8A5C')}"/><ellipse cx="38.5" cy="30" rx="8" ry="4.2" transform="rotate(-35 38.5 30)" fill="${g('#3E8A5C')}"/><path d="M24 50 H40" stroke="${C.BN}" stroke-width="3" stroke-linecap="round"/>`);
I['dept-math'] = g => medal(g, `<path d="M42 25 H23 L33 37 L23 49 H42" fill="none" stroke="${C.N}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
I['dept-phys'] = g => medal(g, [0, 60, 120].map(r => `<ellipse cx="32" cy="37" rx="13" ry="5" transform="rotate(${r} 32 37)" fill="none" stroke="${C.N}" stroke-width="2.2"/>`).join('') + `<circle cx="32" cy="37" r="3.4" fill="${C.O}"/>`);
I['dept-chem'] = g => medal(g, clip('cf', `<path d="M29 23 H35 V30.5 A10 10 0 1 1 29 30.5 Z"/>`, `<rect x="18" y="37" width="28" height="20" fill="${g(C.G2)}"/>`) + `<path d="M29 23 H35 V30.5 A10 10 0 1 1 29 30.5 Z" fill="none" stroke="${C.N}" stroke-width="2.4" stroke-linejoin="round"/><rect x="27.5" y="21" width="9" height="3" rx="1" fill="${C.N}"/><circle cx="29" cy="44" r="1.6" fill="${C.CR}"/><circle cx="35" cy="47" r="1.2" fill="${C.CR}"/>`);
I['dept-life'] = g => medal(g, `<path d="M28 31 H36 M27 35 H37 M27 39 H37 M28 43 H36" stroke="${C.GY}" stroke-width="1.6" stroke-linecap="round"/><path d="M25 23 Q47 30 32 37 Q17 44 39 51" fill="none" stroke="${C.M}" stroke-width="3" stroke-linecap="round"/><path d="M39 23 Q17 30 32 37 Q47 44 25 51" fill="none" stroke="${C.G1}" stroke-width="3" stroke-linecap="round"/>`);
I['dept-mse'] = g => medal(g, `<path d="M21 32 L26.5 24 H37.5 L43 32 Z" fill="${g(C.G2)}"/><path d="M21 32 H43 L32 50 Z" fill="${g(C.G1)}"/><path d="M26.5 24 L29.5 32 L32 50 M37.5 24 L34.5 32 L32 50 M29.5 32 L32 24 L34.5 32" fill="none" stroke="${C.CR}" stroke-width="1" opacity=".6"/>`);
I['dept-me'] = g => { const p = []; for (let k = 0; k < 32; k++) { const tooth = Math.floor(k / 2) % 2 === 0, r = tooth ? 14 : 10.5, a = (k / 32) * Math.PI * 2; p.push((32 + r * Math.cos(a)).toFixed(1) + ' ' + (37 + r * Math.sin(a)).toFixed(1)); } return medal(g, `<path d="M${p.join(' L')} Z" fill="${g(C.N2)}" stroke="${C.N2}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="37" r="4.5" fill="${C.CR}"/>`); };
I['dept-ime'] = g => medal(g, `<rect x="21" y="40" width="5.5" height="9" rx="1" fill="${g(C.G2)}"/><rect x="29.5" y="35" width="5.5" height="14" rx="1" fill="${g(C.G2)}"/><rect x="38" y="30" width="5.5" height="19" rx="1" fill="${g(C.G2)}"/><path d="M20 37 L28 30 L34 33 L43 24 M38 24 H43 V29" fill="none" stroke="${C.O}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`);
I['dept-ee'] = g => medal(g, `<path d="M35.5 21 L23.5 39 H31 L28 53 L41.5 33 H34 Z" fill="${g(C.O)}" stroke="${C.O2}" stroke-width="1" stroke-linejoin="round"/>`);
I['dept-cse'] = g => medal(g, `<path d="M27 29 L19 37 L27 45 M37 29 L45 37 L37 45" fill="none" stroke="${C.N}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M34.5 27 L29.5 47" stroke="${C.O}" stroke-width="3" stroke-linecap="round"/>`);
I['dept-cheme'] = g => medal(g, `<rect x="23" y="24" width="18" height="26" rx="4" fill="${g(C.G1)}"/><path d="M23 30.5 H41 M23 43.5 H41" stroke="${C.CR}" stroke-width="2" opacity=".85"/><path d="M32 33 Q35.5 37.5 35.5 39.5 A3.5 3.5 0 0 1 28.5 39.5 Q28.5 37.5 32 33 Z" fill="${C.O}"/>`);
I['dept-cite'] = g => medal(g, `<path d="M29 21 L35 19 L41.5 35 L35.5 37.5 Z" fill="${g(C.N2)}"/><rect x="33" y="35.5" width="5" height="4" transform="rotate(-22 35.5 37.5)" fill="${C.N}"/><path d="M40 33 Q48 40 41 48" fill="none" stroke="${C.N}" stroke-width="3" stroke-linecap="round"/><rect x="25" y="41" width="15" height="3" rx="1" fill="${C.GY}"/><rect x="21" y="48" width="23" height="4" rx="2" fill="${g(C.N)}"/>`);
I['dept-semi'] = g => medal(g, [26.5, 32, 37.5].map(v => `<path d="M${v} 22 V27 M${v} 47 V52 M17 ${v + 5} H22 M42 ${v + 5} H47" stroke="${C.GY}" stroke-width="2" stroke-linecap="round"/>`).join('') + `<rect x="21.5" y="26.5" width="21" height="21" rx="2.5" fill="${g(C.N)}"/><rect x="27.5" y="32.5" width="9" height="9" rx="1.5" fill="${C.O}"/>`);
I['dept-ai'] = g => medal(g, `<path d="M32 26 V21" stroke="${C.N}" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="20" r="2.4" fill="${C.O}"/><rect x="20" y="26" width="24" height="19" rx="5.5" fill="${g(C.G2)}"/><rect x="17" y="32" width="3.5" height="7" rx="1.5" fill="${C.G1}"/><rect x="43.5" y="32" width="3.5" height="7" rx="1.5" fill="${C.G1}"/><circle cx="27" cy="34.5" r="2.8" fill="${C.O}"/><circle cx="37" cy="34.5" r="2.8" fill="${C.O}"/><path d="M27.5 40.5 H36.5" stroke="${C.N}" stroke-width="2" stroke-linecap="round"/><rect x="25" y="46" width="14" height="5" rx="2" fill="${C.G1}"/>`);
I['dept-grad'] = g => medal(g, `<path d="M35 23 A13 13 0 1 0 45.5 44 A10.5 10.5 0 1 1 35 23 Z" fill="${g(C.O)}"/><path d="M42 25 l1.2 2.6 l2.8 .3 l-2.1 1.9 l.6 2.8 l-2.5 -1.4 l-2.5 1.4 l.6 -2.8 l-2.1 -1.9 l2.8 -.3 Z" fill="${C.Y}"/>`);
I['dept-hss'] = g => medal(g, `<path d="M32 27 Q25 23 18 25 V47 Q25 45 32 49 Q39 45 46 47 V25 Q39 23 32 27 Z" fill="${g(C.CR2)}"/><path d="M32 27 V49" stroke="${C.R}" stroke-width="2"/><path d="M21 31 H29 M21 35 H29 M35 31 H43 M35 35 H43" stroke="${C.GY}" stroke-width="1.4" stroke-linecap="round"/>`);
I['dept-etc'] = g => medal(g, `<path d="M32 22 L40 33 H36 L43 42 H21 L28 33 H24 Z" fill="${g(C.G1)}"/><rect x="29.5" y="42" width="5" height="7" fill="${C.BN2}"/><circle cx="32" cy="22" r="2.4" fill="${C.O}"/>`);

// ── 학과 공식 로고 (학교에서 받은 파일을 그대로 넣는다. 다시 그리지 않음). node gen-ornaments.cjs <출력> <로고 폴더>
const LOGO_DIR = process.argv[3];
// 원형 로고는 메달 안을 꽉 채우고(r), 사각·글자형 로고는 크림 바탕 위에 맞춰 넣는다(box)
const LOGOS = {};
['ee', 'life', 'semi', 'cse', 'cite', 'hss', 'cheme', 'ai'].forEach(k => { LOGOS['dept-' + k] = { file: k + '.jpg', r: 19.5 }; });
// 기본 장식: 포항공대 엠블럼 (금색 테두리로 학과 메달과 구분)
LOGOS['emblem'] = { file: 'emblem.jpg', r: 19.5, rim: C.O, bare: true };
['chem', 'phys', 'mse', 'me', 'ime', 'gift', 'gsit', 'math'].forEach(k => { LOGOS['dept-' + k] = { file: k + '.png', box: { me: 28, gift: 33, gsit: 30, math: 25 }[k] || 30 }; });
if (LOGO_DIR) for (const [id, L] of Object.entries(LOGOS)) {
  const f = path.join(LOGO_DIR, L.file);
  if (!fs.existsSync(f)) continue;
  const uri = 'data:image/' + (f.endsWith('.jpg') ? 'jpeg' : 'png') + ';base64,' + fs.readFileSync(f).toString('base64');
  if (L.bare) { I[id] = g => cap(g, 32, 12) + `<clipPath id="lc"><circle cx="32" cy="39" r="21"/></clipPath><image href="${uri}" x="11" y="18" width="42" height="42" clip-path="url(#lc)"/>`; continue; }
  I[id] = g => medal(g, L.r
    ? `<clipPath id="lc"><circle cx="32" cy="37" r="${L.r}"/></clipPath><image href="${uri}" x="${32 - L.r}" y="${37 - L.r}" width="${L.r * 2}" height="${L.r * 2}" clip-path="url(#lc)"/>`
    : `<image href="${uri}" x="${32 - L.box / 2}" y="${37 - L.box / 2}" width="${L.box}" height="${L.box}" preserveAspectRatio="xMidYMid meet"/>`, L.rim || C.R, true);
}

// ── 포닉스 (id는 ponix-cookie 유지): 학교 공식 포닉스 그림(받은 파일 그대로)만 고리에 건다. 다시 그리지 않음
if (LOGO_DIR && fs.existsSync(path.join(LOGO_DIR, 'ponix.png'))) {
  const uri = 'data:image/png;base64,' + fs.readFileSync(path.join(LOGO_DIR, 'ponix.png')).toString('base64');
  I['ponix-cookie'] = g => string(32, 3, 12) + `<image href="${uri}" x="4" y="12" width="56" height="50" preserveAspectRatio="xMidYMid meet"/>`;
}

for (const [id, f] of Object.entries(I)) build(id, f);
// 대안 시안 (선택지에 없음): <출력>/alt/
if (process.argv[4]) { fs.mkdirSync(process.argv[4], { recursive: true }); for (const [id, f] of Object.entries(ALT)) { build(id, f, process.argv[4]); } }
console.log(Object.keys(I).length);
