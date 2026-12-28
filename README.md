# MSK House Dashboard

집 라즈베리파이([mskhouse-server](https://github.com/Mskim17/mskhouse-server), 비공개)의 온습도 · 날씨 · 미세먼지를 보고 이케아 전등 · 콘센트를 켜고 끄는 대시보드. Vercel에 배포한다.

## 구조

- 브라우저 → Vercel(`/api/house/*`) → 라즈베리파이(`MSKHOUSE_URL`, Tailscale Funnel HTTPS).
- 라즈베리파이 API 토큰(`MSKHOUSE_TOKEN`)은 Vercel 서버에서만 붙인다. 브라우저로 가지 않는다.
- 비밀번호로 로그인하면 30일짜리 쿠키(httpOnly, 서명)를 주고, 쓰는 동안은 하루마다 30일로 늘린다. 처음 로그인부터 180일이 지나면 연장과 상관없이 다시 로그인한다. 로그인하지 않으면 화면은 `/login`으로, API는 401.
- 쿠키 서명 키는 `SESSION_SECRET`과 `DASHBOARD_PASSWORD`로 만든다. 둘 중 하나를 바꾸면 모든 기기의 로그인이 풀린다(쿠키를 잃어버렸을 때).
- 로그인 시도 횟수를 세는 저장소가 없으므로 비밀번호는 12자 이상이어야 한다(짧으면 로그인 자체가 막힌다).
- 로그인 검사는 `proxy.ts`(Next 16에서 middleware의 새 이름).

## 환경 변수(Vercel → Settings → Environment Variables, 로컬은 `.env.local`)

| 이름 | 내용 |
| --- | --- |
| `MSKHOUSE_URL` | 라즈베리파이 주소, 예: `https://mskhouse.<tailnet>.ts.net` |
| `MSKHOUSE_TOKEN` | 라즈베리파이 `.env`의 `API_TOKEN`과 같은 값 |
| `DASHBOARD_PASSWORD` | 로그인 비밀번호, 12자 이상 |
| `SESSION_SECRET` | 쿠키 서명 키, `openssl rand -hex 32`. 바꾸면 모두 로그아웃된다 |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 카카오맵 키(기존) |

## 개발

```bash
npm install
npm run dev
```
