# MDD대시보드

나스닥·S&P 500·다우·코스피 4개 지수의 52주 고점 대비 하락률(MDD)과 고점 이후 거래일 수를 보여주는 정적 페이지 + 서버리스 API입니다.

- 사이트: https://mdd-index-dashboard.vercel.app
- GitHub: `coolpt115-lab/mdd-index-dashboard` (**공개** 저장소)
- Vercel: 팀 `terini`, 프로젝트 `mdd-index-dashboard` (GitHub 연동으로 push 시 자동 배포)

## 구조

| 파일 | 역할 |
|---|---|
| `public/index.html` | 화면 전체(Tailwind CDN, 차트, 자동 갱신). 처음엔 코드 안의 `INITIAL_INDICES` 고정값을 그리고, 곧바로 `/api/mdd`를 불러와 덮어씀. 이후 60초마다 다시 불러옴 |
| `api/mdd.js` | Yahoo Finance 차트 API(`range=1y&interval=1d`)에서 지수별 1년 일봉을 받아 고점·고점일·고점 이후 거래일 수·약 52개 표본 시계열을 돌려줌. CDN 캐시 60초 |
| `vercel.json` | `/api/*`는 함수로, 나머지는 `public/`으로 보냄 |
| `public/manifest.json`, 아이콘들 | 홈 화면 추가(PWA)용 |

## 알아 둘 점

- `tradingDaysActual`은 1년 일봉 중 고점일 이후 종가가 있는 날의 수입니다(거래일 기준).
- `INITIAL_INDICES`와 상단 시각(`14:30`)은 API가 실패할 때만 보이는 고정값입니다.
- 화면 아래 "Vercel 무료 배포 방법" 안내 섹션과 README의 "1시간 주기 갱신" 문구는 실제 동작(60초)과 다릅니다.
- `.vercel/`, `.env.local`은 `vercel link`가 만든 파일로 git에 넣지 않습니다.
- 저장소가 공개이므로 비밀값을 넣지 않습니다. push 하면 바로 배포되므로 사용자 확인 후 push 합니다.
