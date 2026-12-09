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
  const peakDateObj = new Date(peakTs * 1000);
  const peakDate = peakDateObj.toISOString().slice(0, 10);

  for (const pt of validPoints) {
    if (pt.ts > peakTs) tradingDaysSincePeak++;
  }

  // Sample ~52 weekly points for chart consistency
  const weeklyDates = [];
  const weeklyPrices = [];
  const step = Math.max(1, Math.floor(validPoints.length / 52));
  for (let i = 0; i < validPoints.length; i += step) {
    weeklyDates.push(new Date(validPoints[i].ts * 1000).toISOString().slice(0, 10));
    weeklyPrices.push(Number(validPoints[i].close.toFixed(2)));
  }
  const lastPt = validPoints[validPoints.length - 1];
  if (lastPt && weeklyDates[weeklyDates.length - 1] !== new Date(lastPt.ts * 1000).toISOString().slice(0, 10)) {
    weeklyDates.push(new Date(lastPt.ts * 1000).toISOString().slice(0, 10));
    weeklyPrices.push(Number(lastPt.close.toFixed(2)));
  }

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
    weeklyDates,
    weeklyPrices
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
  try {
    const indices = await Promise.all(SYMBOLS.map(fetchYahooIndex));
    res.status(200).json({
      asOfDate: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
      indices
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
