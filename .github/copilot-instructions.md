# 코드 리뷰 지침 (포스텍 트리)

Next.js 15 App Router + React 19 + Supabase(RLS·RPC) + Vercel. 12/25 0시에 편지가 한꺼번에 공개되는 익명 편지 트리 서비스다.
리뷰는 **한국어**로, 쉬운 말로 쓴다. 각 지적에 "어떤 입력·상황에서 무엇이 잘못되는지"를 한 줄로 적는다. 스타일 취향·포맷팅은 지적하지 않는다 (lint가 한다).

## 심각도 (제목 앞에 표시)
- 🔴 반드시 고침: 보안·개인정보 노출, 데이터 손실, 공개 전 본문 노출, 운영 장애
- 🟡 고치길 권장: 버그, 빠진 에러 처리, 문서·계약 불일치
- ⚪ 사소함: 필요 없는 코드, 더 단순한 방법

## 🔴 반드시 확인할 규칙
1. **공개 시점은 DB가 강제**: 편지 본문 열람은 RLS `is_revealed()`가 정한다. 클라이언트 시간·`REVEAL_AT`·`?dday=`로 본문을 보여 주는 코드는 막는다. `?dday=`는 데모·비운영 빌드에서만 동작해야 한다.
2. **고백 여부 비공개**: `is_confession`은 공개 전 어떤 응답·props·RPC 결과에도 나가면 안 된다 (홈 집계 숫자만 허용).
3. **서버 전용 비밀**: `SUPABASE_SERVICE_ROLE_KEY`·`createAdminClient()`·`IP_HASH_SALT`는 `app/api/**`나 `server-only` 코드에서만. `"use client"` 파일에서 `NEXT_PUBLIC_` 없는 환경변수를 읽으면 지적한다. 키·salt 값이 코드·문서·커밋에 있으면 지적한다.
4. **익명성**: 작성자 계정을 저장하지 않는다. IP·브라우저 ID는 솔트 해시만 저장하고 어디에도 내보내지 않는다.
5. **장식·테마 id**: `lib/constants.ts`의 장식·학과·트리 색·테마 `id`는 DB에 저장된다. 기존 id를 바꾸거나 지우면 막는다 (추가와 `retired: true`만 허용). 선택지에 새로 넣는 장식은 `public/ornaments/<id>.svg`가 있어야 한다.
6. **마이그레이션** (`supabase/migrations/`): 기존 파일은 수정하지 않고 새 번호로 추가한다. RLS 정책·`security definer` 함수의 권한(`grant`·`search_path`)을 본다. 새 권한 규칙이면 `scripts/test-rls.sql`에 케이스가 있어야 한다. 나중 파일이 앞 함수를 덮으므로 함수 시그니처가 바뀌면 배포 순서(앱 먼저? DB 먼저?)를 PR 설명에 적었는지 본다.
7. **`POST /api/letters`** (`spec.md` 5.2): 입력 검증·금칙어 → `anon_id` 쿠키 → 해시 → `submit_letter()` 1회. `Content-Type`·`Origin` 검사로 다른 출처를 막고, 실서버에서 Supabase 설정이 없으면 성공처럼 답하지 않고 `503`. 같은 편지 재전송은 `letterId`로 한 번만 저장된다.
8. **리디렉트**: 로그인 후 `next` 같은 이동 주소는 `lib/safe-next.ts`를 거쳐야 한다 (오픈 리디렉트).

## 🟡 확인할 것
- **데모 모드**: Supabase 환경변수가 없으면 데모 모드(`isConfigured` false). 새 기능이 데모 모드에서 터지지 않는지, 데모에서는 저장하지 않는지 본다. CI 빌드는 데모 모드로 돈다.
- **동시 접속**: 12/25 0시 동시 접속(`spec.md` 4.5). 매 요청 쿼리를 늘리거나, 클라이언트가 동시에 새로고침을 쏟는 코드(`useRevealRefresh.ts`)는 지적한다.
- **계약**: `spec.md` 2.2의 타입(`Tree`, `OrnamentRow`, `Stats`), 컴포넌트 props, `app/actions.ts`·`lib/data.ts` 함수 시그니처가 바뀌었는데 `spec.md`가 안 바뀌었으면 지적한다.
- **역할 경계**: 프론트엔드 파일(`app/**/page.tsx`, `components/*Form.tsx`)에서 Supabase를 직접 쿼리하지 않고 `app/actions.ts`·`lib/data.ts`를 호출한다.
- **접근성·모바일**: 버튼에 접근 가능한 이름, 포커스 링, 375px 폭에서 넘침. 인앱 브라우저(카카오톡)를 고려한다.
- **문서 우선**: 규칙·화면·계약이 바뀌면 `spec.md`도 바뀌어야 한다. 끝난 작업은 `plan.md`에서 `[x]`. `plan.md`의 `<!-- timeline:start -->`~`<!-- timeline:end -->` 사이는 손으로 고치지 않는다.

## ⚪ 단순하게
- 요청에 없는 옵션·추상화·래퍼, 쓰이지 않는 props·export, 몇 줄을 위한 새 의존성은 지적한다.

## 지적하지 않을 것
- 이미 CI가 잡는 lint·타입 오류, 따옴표·세미콜론 같은 포맷, 한국어 문구의 말투 취향.
- `spec.md`에 이유가 적힌 의도된 결정 (예: IP 제한을 넉넉하게 둔 것).
