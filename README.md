# 글로벌 지수 MDD 대시보드 (나스닥 · S&P 500 · 다우 · 코스피)

52주 최고점 대비 현재 하락률(MDD)과 **최고점 대비 조정일수(주차수)**를 한눈에 모니터링하는 대시보드입니다.

## Vercel 배포 방법

### 방법 1: GitHub 연동 (가장 쉬움)
1. 이 폴더의 파일들을 GitHub 새 저장소에 업로드합니다.
2. [vercel.com/new](https://vercel.com/new)에 로그인한 뒤 해당 저장소를 선택하고 **Deploy**를 클릭합니다.
3. 배포 완료 후 `/api/mdd` 서버리스 함수가 Yahoo Finance에서 실시간 데이터를 1시간 주기로 자동 갱신합니다.

### 방법 2: Vercel CLI 사용
```bash
npx vercel --prod
```
