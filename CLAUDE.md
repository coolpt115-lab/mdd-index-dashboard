# MDD대시보드

나스닥·S&P 500·다우·코스피 4개 지수의 52주 고점 대비 하락률(MDD)과 고점 이후 거래일 수를 보여주는 정적 페이지 + 서버리스 API입니다.

- 사이트: https://mdd-index-dashboard.vercel.app
- GitHub: `coolpt115-lab/mdd-index-dashboard` (**공개** 저장소)
- Vercel: 팀 `terini`, 프로젝트 `mdd-index-dashboard` (GitHub 연동으로 push 시 자동 배포)

## 구조

| 파일 | 역할 |
|---|---|
| `public/index.html` | 화면 전체(Tailwind CDN, 차트, 자동 갱신). 처음엔 코드 안의 `INITIAL_INDICES` 고정값을 그리고, 곧바로 `/api/mdd`를 불러와 덮어씀. 이후 60초마다 다시 불러옴 |
| `api/mdd.js` | Yahoo Finance 차트 API(`range=1y&interval=1d`)에서 지수별 1년 일봉을 받아 고점·고점일·고점 이후 거래일 수, 주간 종가(`weeklyDates`=그 주 금요일 라벨, `weeklyCloseDates`=실제 종가일)와 일별 누적 최고점 기준 주간 하락률(`weeklyDrawdowns`)을 돌려줌. CDN 캐시 60초 |
| `vercel.json` | `/api/*`는 함수로, 나머지는 `public/`으로 보냄 |
| `public/manifest.json`, 아이콘들 | 홈 화면 추가(PWA)용 |

## 알아 둘 점

- `tradingDaysActual`은 1년 일봉 중 고점일 이후 종가가 있는 날의 수입니다(거래일 기준).
- `INITIAL_INDICES`·`WEEKLY_DATES`는 API가 실패할 때만 쓰는 2026-12-09 저장값입니다.
- 추이 차트는 지수마다 날짜가 달라도 금요일 라벨로 한 축에 맞춰 그립니다. 하락률을 표본 주가로 다시 계산하면 실제 고점이 빠져 카드 값과 어긋나므로 `weeklyDrawdowns`를 씁니다.
- 달력일 조정일수의 기준일(`AS_OF_DATE`)은 API의 `asOfDate`(KST 날짜)로 바뀝니다.
- 로컬 확인: `vercel dev`, 또는 간단한 node 서버로 `public/`과 `api/mdd.js`를 띄워 봅니다.
- `.vercel/`, `.env.local`은 `vercel link`가 만든 파일로 git에 넣지 않습니다.
- 저장소가 공개이므로 비밀값을 넣지 않습니다. push 하면 바로 배포되므로 사용자 확인 후 push 합니다.
