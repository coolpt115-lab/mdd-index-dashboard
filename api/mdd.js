const SYMBOLS = [
  { id: 'IXIC', symbol: '^IXIC', ticker: '.IXIC', nameKo: '나스닥 지수', nameEn: 'NASDAQ Composite', badgeColor: '#38bdf8' },
  { id: 'INX', symbol: '^GSPC', ticker: '.INX', nameKo: 'S&P 500 지수', nameEn: "Standard & Poor's 500", badgeColor: '#a78bfa' },
  { id: 'DJI', symbol: '^DJI', ticker: '.DJI', nameKo: '다우 존스 지수', nameEn: 'Dow Jones Industrial Average', badgeColor: '#34d399' },
  { id: 'KOSPI', symbol: '^KS11', ticker: 'KOSPI', nameKo: '코스피 지수', nameEn: 'Korea Composite Stock Price Index', badgeColor: '#fbbf24' }
];

async function fetchYahooIndex(cfg) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cfg.symbol)}?range=1y&interval=1d`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (!res.ok) throw new Error(`Yahoo fetch failed for ${cfg.symbol}: ${res.status}`);
  const json = await res.json();
  const result = json.chart?.result?.[0];
  if (!result) throw new Error(`No chart data for ${cfg.symbol}`);

  const timestamps = result.timestamp || [];
  const closes = result.indicators?.quote?.[0]?.close || [];
  const meta = result.meta || {};

  let peakPrice = -Infinity;
  let peakTs = timestamps[0];
  let tradingDaysSincePeak = 0;

  const validPoints = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = closes[i];
    if (c != null && Number.isFinite(c)) {
      validPoints.push({ ts: timestamps[i], close: c });
      if (c >= peakPrice) {
        peakPrice = c;
        peakTs = timestamps[i];
      }
    }
  }

  const currentPrice = Number((meta.regularMarketPrice ?? validPoints[validPoints.length - 1]?.close ?? 0).toFixed(2));
  for (const pt of validPoints) {
    if (pt.ts > peakTs) tradingDaysSincePeak++;
  }

  // 주간 종가: 각 주(월~일)의 마지막 거래일 종가. 지수끼리 같은 축을 쓰도록
  // 주 라벨은 그 주의 금요일 날짜로 통일한다(진행 중인 주도 금요일 라벨).
  // 하락률은 표본이 아닌 일별 종가의 누적 최고점 기준으로 계산한다.
  const tzOffsetSec = meta.gmtoffset || 0; // 거래소 현지 날짜 기준
  const localDate = (ts) => new Date((ts + tzOffsetSec) * 1000);
  const weekFriday = (ts) => {
    const d = localDate(ts);
    const dow = d.getUTCDay(); // 0=일
    const diff = dow === 0 ? -2 : 5 - dow;
    d.setUTCDate(d.getUTCDate() + diff);
    return d.toISOString().slice(0, 10);
  };

  const weekMap = new Map();
  let runPeak = -Infinity;
  for (const pt of validPoints) {
    if (pt.close > runPeak) runPeak = pt.close;
    weekMap.set(weekFriday(pt.ts), {
      date: localDate(pt.ts).toISOString().slice(0, 10),
      close: pt.close,
      dd: (pt.close / runPeak - 1) * 100
    });
  }
  const weeklyDates = [];
  const weeklyCloseDates = [];
  const weeklyPrices = [];
  const weeklyDrawdowns = [];
  for (const [fri, w] of weekMap) {
    weeklyDates.push(fri);
    weeklyCloseDates.push(w.date);
    weeklyPrices.push(Number(w.close.toFixed(2)));
    weeklyDrawdowns.push(Number(w.dd.toFixed(2)));
  }
  const lastCloseDate = weeklyCloseDates[weeklyCloseDates.length - 1];
  const peakDate = localDate(peakTs).toISOString().slice(0, 10);

  return {
    id: cfg.id,
    ticker: cfg.ticker,
    nameKo: cfg.nameKo,
    nameEn: cfg.nameEn,
    badgeColor: cfg.badgeColor,
    currentPrice,
    peakPrice: Number(peakPrice.toFixed(2)),
    peakDate,
    tradingDaysActual: tradingDaysSincePeak,
    lastCloseDate,
    weeklyDates,
    weeklyCloseDates,
    weeklyPrices,
    weeklyDrawdowns
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
  try {
    const indices = await Promise.all(SYMBOLS.map(fetchYahooIndex));
    res.status(200).json({
      asOfDate: new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10), // KST 날짜
      updatedAt: new Date().toISOString(),
      indices
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
