(() => {
  const TZ = "Europe/Madrid";
  const AUTO_KEY = "cartera-auto-refresh";
  const SORT_KEY = "cartera-sort";
  const CAT_FILTER_KEY = "cartera-category-filter";
  const SOURCE_KEY = "cartera-live-source";
  const UNLOCK_KEY = "cartera-unlock";
  const VIEW_KEY = "cartera-view";
  const NEWS_HASH = "#noticias";
  const SECTOR_KEY = "cartera-sector";
  const THEME_KEY = "cartera-theme";
  const HIDE_US_OVERRIDE_KEY = "cartera-hide-us-override";
  const POST_KEY = "cartera-post-view";
  const SECONDARY_KEY = "cartera-secondary-open";
  const COMPARE_KEY = "cartera-compare";
  const COMPARE_MAX = 6;
  const COMPARE_COLORS = ["var(--cmp-0)", "var(--cmp-1)", "var(--cmp-2)", "var(--cmp-3)", "var(--cmp-4)", "var(--cmp-5)"];
  const AGG_ID = "__CARTERA__";
  const WIDE_CHART_W = 320;
  const WIDE_CHART_H = 198;
  const NY_TZ = "America/New_York";
  const US_GOOD_FRIDAY = {
    2024: "2024-03-29",
    2025: "2025-04-18",
    2026: "2026-04-03",
    2027: "2027-03-26",
    2028: "2028-04-14",
    2029: "2029-03-30"
  };
  const AUTH = {
    saltHex: "1b650c734f8a9d75eded8004053a84da",
    iterations: 310000,
    bits: 256,
    hashHex: "0f00bb2e9d428fdef5ef5649c61add1435046eb2944c78fe573e23ed8315c964"
  };
  const SORT_DEFAULT_DIR = { change: "desc", name: "asc", volume: "desc", category: "asc" };
  const TV_COLUMNS = [
    "name", "description", "close", "change", "change_abs", "volume",
    "high", "low", "open", "currency", "exchange", "type", "update_mode",
    "timezone", "current_session", "price_52_week_high", "price_52_week_low",
    "average_volume_30d_calc", "relative_volume_10d_calc", "last_bar_update_time"
  ];

  const FILTERS = [
    { id: "all", label: "Todas" },
    { id: "up", label: "Suben" },
    { id: "down", label: "Bajan" }
  ];

  const SORTS = [
    { id: "change", label: "% día" },
    { id: "name", label: "Nombre" },
    { id: "volume", label: "Vol. rel." },
    { id: "category", label: "Categoría" }
  ];

  const CATEGORY_IDS = ["quality", "value", "growth", "china", "crypto", "gold", "silver", "energy"];
  const CHART_RANGES = [
    { id: "1d", label: "1D", range: "1d", interval: "5m" },
    { id: "5d", label: "1S", range: "5d", interval: "15m" },
    { id: "1mo", label: "1M", range: "1mo", interval: "1d" },
    { id: "3mo", label: "3M", range: "3mo", interval: "1d" },
    { id: "6mo", label: "6M", range: "6mo", interval: "1d" },
    { id: "1y", label: "1A", range: "1y", interval: "1d" },
    { id: "5y", label: "5A", range: "5y", interval: "1wk" }
  ];

  const SESSION_LABEL = {
    market: "Abierto",
    pre_market: "Pre",
    post_market: "Post",
    out_of_session: "Cerrado"
  };

  let config = { positions: [] };
  let snapshot = { quotes: {} };
  let rows = [];
  let filter = "all";
  let categoryFilter = new Set(CATEGORY_IDS);
  let sort = "change";
  let sortDir = "desc";
  let preferredSource = "tv";
  let denseView = false;
  let sectorView = false;
  let benchQuotes = {};
  let benchFetch = null;
  let newsItems = [];
  let newsTicker = "all";
  let newsLang = "all";
  let newsView = false;
  let quoteStatus = "";
  let hideUs = false;
  let postView = false;
  let secondaryOpen = false;
  let usSessionMeta = { session: "closed", date: "", open: false };
  let expanded = new Set();
  let autoTimer = null;
  let lastLiveAt = null;
  let liveSource = "snapshot";
  let started = false;
  let chartUid = 0;
  let sparkCache = { at: 0, map: {} };
  const rowChartRange = new Map();
  const rowRangeData = new Map();
  const aggBarCache = new Map();
  let aggRange = "1mo";
  let aggLoadSeq = 0;
  let aggView = { range: "1mo", loading: true, spark: [], changePct: null, note: "Pesos iguales" };
  const SPARK_TTL_MS = 5 * 60 * 1000;
  const SPARK_TIMEOUT_MS = 12000;

  const els = {
    gate: document.getElementById("gate"),
    gateForm: document.getElementById("gateForm"),
    gatePassword: document.getElementById("gatePassword"),
    gateSubmit: document.getElementById("gateSubmit"),
    gateError: document.getElementById("gateError"),
    app: document.getElementById("app"),
    refresh: document.getElementById("refreshBtn"),
    auto: document.getElementById("autoRefresh"),
    status: document.getElementById("statusLine"),
    delay: document.getElementById("delayLine"),
    summary: document.getElementById("summary"),
    markets: document.getElementById("markets"),
    filters: document.getElementById("filterChips"),
    cats: document.getElementById("categoryChips"),
    sorts: document.getElementById("sortChips"),
    list: document.getElementById("list"),
    secondaryWrap: document.getElementById("secondaryWrap"),
    secondaryToggle: document.getElementById("secondaryToggle"),
    secondaryList: document.getElementById("secondaryList"),
    secondaryMeta: document.getElementById("secondaryMeta"),
    view: document.getElementById("viewBtn"),
    newsBtn: document.getElementById("newsBtn"),
    newsPanel: document.getElementById("newsPanel"),
    newsChips: document.getElementById("newsChips"),
    newsLangChips: document.getElementById("newsLangChips"),
    newsList: document.getElementById("newsList"),
    postBtn: document.getElementById("postBtn"),
    postPanel: document.getElementById("postPanel"),
    postList: document.getElementById("postList"),
    hideUs: document.getElementById("hideUsBtn"),
    sector: document.getElementById("sectorBtn"),
    theme: document.getElementById("themeBtn"),
    themeGate: document.getElementById("themeBtnGate"),
    themeColor: document.querySelector('meta[name="theme-color"]'),
    logout: document.getElementById("logoutBtn"),
    lookupInput: document.getElementById("lookupInput"),
    lookupSuggest: document.getElementById("lookupSuggest"),
    lookupHint: document.getElementById("lookupHint"),
    lookupSheet: document.getElementById("lookupSheet"),
    lookupBody: document.getElementById("lookupBody"),
    lookupClose: document.getElementById("lookupClose"),
    compare: document.getElementById("compare"),
    compareInput: document.getElementById("compareInput"),
    compareSuggest: document.getElementById("compareSuggest"),
    compareHint: document.getElementById("compareHint"),
    compareChips: document.getElementById("compareChips"),
    compareBody: document.getElementById("compareBody")
  };

  const nf = (value, digits = 2) => new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);

  const dt = (date, opts) => new Intl.DateTimeFormat("es-ES", { timeZone: TZ, ...opts }).format(date);

  function priceDigits(value) {
    const abs = Math.abs(value);
    if (abs < 1) return 4;
    if (abs < 10) return 3;
    return 2;
  }

  function sessionClass(session) {
    if (session === "market") return "open";
    if (session === "pre_market") return "pre";
    if (session === "post_market") return "post";
    return "closed";
  }

  function dirClass(pct) {
    return (globalThis.CarteraDayMoves && globalThis.CarteraDayMoves.dayDirection({ changePct: pct })) || "flat";
  }

  function signedPct(pct) {
    if (pct == null || Number.isNaN(pct)) return "n/d";
    const sign = pct > 0 ? "+" : "";
    return `${sign}${nf(pct, 2)}%`;
  }

  function signedPctAtClose(pct) {
    if (pct == null || Number.isNaN(pct)) return "n/d";
    const body = nf(Math.abs(pct), 2);
    if (pct > 0) return `+${body} %`;
    if (pct < 0) return `−${body} %`;
    return `${body} %`;
  }

  async function loadJson(path) {
    const res = await fetch(`${path}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`${path} HTTP ${res.status}`);
    return res.json();
  }

  async function fetchTradingView(tickers) {
    const res = await fetch("https://scanner.tradingview.com/global/scan", {
      method: "POST",
      headers: { "content-type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ symbols: { tickers }, columns: TV_COLUMNS })
    });
    if (!res.ok) throw new Error(`TradingView HTTP ${res.status}`);
    const payload = await res.json();
    const map = {};
    for (const item of payload.data || []) {
      const d = item.d || [];
      map[item.s] = Object.fromEntries(TV_COLUMNS.map((col, i) => [col, d[i]]));
    }
    return map;
  }

  function fromSnapshot(position) {
    const snap = snapshot.quotes?.[position.symbol];
    if (!snap) return null;
    return {
      price: snap.price,
      previousClose: snap.previousClose,
      change: snap.change,
      changePct: snap.changePct,
      currency: snap.currency,
      exchange: snap.exchange,
      timezone: snap.timezone,
      dayHigh: snap.dayHigh,
      dayLow: snap.dayLow,
      volume: snap.volume,
      weekHigh: snap.fiftyTwoWeekHigh,
      weekLow: snap.fiftyTwoWeekLow,
      spark: snap.spark || [],
      session: null,
      updateMode: "snapshot",
      source: "snapshot",
      lastBar: snap.regularMarketTime
    };
  }

  function fromTv(position, tv) {
    const quote = tv[position.tv];
    if (!quote || quote.close == null) return null;
    const changePct = quote.change;
    const changeAbs = quote.change_abs;
    const previousClose = (quote.close != null && changeAbs != null)
      ? quote.close - changeAbs
      : null;
    return {
      price: quote.close,
      previousClose,
      change: changeAbs,
      changePct,
      currency: quote.currency,
      exchange: quote.exchange,
      timezone: quote.timezone,
      dayHigh: quote.high,
      dayLow: quote.low,
      volume: quote.volume,
      weekHigh: quote.price_52_week_high,
      weekLow: quote.price_52_week_low,
      avgVolume: quote.average_volume_30d_calc,
      relVolume: quote.relative_volume_10d_calc,
      spark: [],
      session: quote.current_session,
      updateMode: quote.update_mode,
      source: "tradingview",
      lastBar: quote.last_bar_update_time,
      tvName: quote.description || quote.name
    };
  }

  function nowMs() {
    const mock = globalThis.__carteraNowMs;
    if (typeof mock === "number" && Number.isFinite(mock)) return mock;
    return Date.now();
  }

  function nowDate() {
    return new Date(nowMs());
  }

  function yahooSession(meta) {
    const now = Math.floor(nowMs() / 1000);
    const pre = meta?.currentTradingPeriod?.pre;
    const regular = meta?.currentTradingPeriod?.regular;
    const post = meta?.currentTradingPeriod?.post;
    if (regular?.start != null && now >= regular.start && now < regular.end) return "market";
    if (pre?.start != null && now >= pre.start && now < (pre.end ?? regular?.start ?? Infinity)) return "pre_market";
    if (post?.start != null && now >= post.start && now < post.end) return "post_market";
    if (regular?.start != null && now < regular.start) return "pre_market";
    if (regular?.end != null && now >= regular.end) {
      if (post?.end != null && now < post.end) return "post_market";
      return "out_of_session";
    }
    return null;
  }

  function sparkKindAt(t, meta) {
    const pre = meta?.currentTradingPeriod?.pre;
    const regular = meta?.currentTradingPeriod?.regular;
    const post = meta?.currentTradingPeriod?.post;
    if (regular?.start != null && t >= regular.start && t <= regular.end) return "regular";
    if (pre?.start != null && t >= pre.start && t < (pre.end ?? regular?.start ?? Infinity)) return "pre";
    if (post?.start != null && t >= post.start && t < post.end) return "post";
    return "out";
  }

  function tzParts(date, tz) {
    const parts = {};
    for (const part of new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date)) {
      if (part.type !== "literal") parts[part.type] = part.value;
    }
    const weekday = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[parts.weekday];
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day),
      hour: Number(parts.hour),
      minute: Number(parts.minute),
      weekday,
      date: `${parts.year}-${parts.month}-${parts.day}`
    };
  }

  function nyParts(date = nowDate()) {
    return tzParts(date, NY_TZ);
  }

  function ymd(year, month, day) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function observeUsHoliday(year, month, day) {
    const utc = Date.UTC(year, month - 1, day);
    const weekday = new Date(utc).getUTCDay();
    if (weekday === 6) {
      const prev = new Date(utc - 86400000);
      return ymd(prev.getUTCFullYear(), prev.getUTCMonth() + 1, prev.getUTCDate());
    }
    if (weekday === 0) {
      const next = new Date(utc + 86400000);
      return ymd(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
    }
    return ymd(year, month, day);
  }

  function nthWeekdayOfMonth(year, month, weekday, n) {
    let count = 0;
    for (let day = 1; day <= 31; day += 1) {
      const utc = Date.UTC(year, month - 1, day);
      if (new Date(utc).getUTCMonth() !== month - 1) break;
      if (new Date(utc).getUTCDay() === weekday) {
        count += 1;
        if (count === n) return ymd(year, month, day);
      }
    }
    return null;
  }

  function lastWeekdayOfMonth(year, month, weekday) {
    for (let day = 31; day >= 1; day -= 1) {
      const utc = Date.UTC(year, month - 1, day);
      if (new Date(utc).getUTCMonth() !== month - 1) continue;
      if (new Date(utc).getUTCDay() === weekday) return ymd(year, month, day);
    }
    return null;
  }

  function usHolidayDates(year) {
    const dates = new Set([
      observeUsHoliday(year, 1, 1),
      nthWeekdayOfMonth(year, 1, 1, 3),
      nthWeekdayOfMonth(year, 2, 1, 3),
      US_GOOD_FRIDAY[year],
      lastWeekdayOfMonth(year, 5, 1),
      observeUsHoliday(year, 6, 19),
      observeUsHoliday(year, 7, 4),
      nthWeekdayOfMonth(year, 9, 1, 1),
      nthWeekdayOfMonth(year, 11, 4, 4),
      observeUsHoliday(year, 12, 25)
    ]);
    const nextNyd = observeUsHoliday(year + 1, 1, 1);
    if (nextNyd && nextNyd.startsWith(`${year}-`)) dates.add(nextNyd);
    dates.delete(undefined);
    dates.delete(null);
    return dates;
  }

  function isUsHoliday(parts) {
    return usHolidayDates(parts.year).has(parts.date);
  }

  function isUsRegularHours(date = nowDate()) {
    return usSessionPhase(date) === "open";
  }

  function usSessionPhase(date = nowDate()) {
    const parts = nyParts(date);
    if (parts.weekday === 0 || parts.weekday === 6) return "closed";
    if (isUsHoliday(parts)) return "closed";
    const mins = parts.hour * 60 + parts.minute;
    if (mins >= 4 * 60 && mins < 9 * 60 + 30) return "pre";
    if (mins >= 9 * 60 + 30 && mins < 16 * 60) return "open";
    if (mins >= 16 * 60 && mins < 20 * 60) return "post";
    return "closed";
  }

  function quotedUsSession() {
    const sessions = rows.filter(isUsListing).map((row) => row.session).filter(Boolean);
    if (!sessions.length) return null;
    if (sessions.some((session) => session === "market")) return "market";
    if (sessions.some((session) => session === "pre_market")) return "pre_market";
    if (sessions.some((session) => session === "post_market")) return "post_market";
    return "out_of_session";
  }

  function isUsMarketOpen(date = nowDate()) {
    const phase = usSessionPhase(date);
    const clockVisible = phase === "open" || phase === "pre" || phase === "post";
    if (typeof globalThis.__carteraNowMs === "number" && Number.isFinite(globalThis.__carteraNowMs)) {
      return clockVisible;
    }
    const parts = nyParts(date);
    if (parts.weekday === 0 || parts.weekday === 6 || isUsHoliday(parts)) return false;
    const quoted = quotedUsSession();
    if (phase === "closed" && (quoted === "market" || quoted === "pre_market" || quoted === "post_market")) {
      return true;
    }
    if (phase === "open" && quoted === "out_of_session") return false;
    return clockVisible;
  }

  function usSessionSnapshot(date = nowDate()) {
    const parts = nyParts(date);
    const phase = usSessionPhase(date);
    const open = isUsMarketOpen(date);
    return { session: open ? "open" : "closed", date: parts.date, open, phase };
  }

  function loadHideUsOverride() {
    try {
      const raw = JSON.parse(localStorage.getItem(HIDE_US_OVERRIDE_KEY) || "null");
      if (
        raw
        && typeof raw.hide === "boolean"
        && (raw.session === "open" || raw.session === "closed")
        && typeof raw.date === "string"
      ) {
        return raw;
      }
    } catch {}
    return null;
  }

  function activeHideUsOverride(snap) {
    const saved = loadHideUsOverride();
    if (!saved) return null;
    if (saved.session === snap.session && saved.date === snap.date) return saved;
    localStorage.removeItem(HIDE_US_OVERRIDE_KEY);
    return null;
  }

  function fromYahooChart(result, opts = {}) {
    const meta = result?.meta;
    if (!meta || meta.regularMarketPrice == null) return null;
    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];
    const spark = [];
    timestamps.forEach((t, i) => {
      if (closes[i] != null) spark.push({ t, v: closes[i], k: sparkKindAt(t, meta) });
    });
    const lastPre = [...spark].reverse().find((p) => p.k === "pre");
    const lastPost = [...spark].reverse().find((p) => p.k === "post");
    const regular = spark.filter((p) => p.k === "regular");
    const previousClose = meta.chartPreviousClose || meta.previousClose;
    const price = meta.regularMarketPrice;
    const change = previousClose ? price - previousClose : 0;
    const changePct = previousClose ? (change / previousClose) * 100 : 0;
    const fulldayPrice = meta.fulldayPrice;
    const fulldayChangePercent = meta.fulldayChangePercent;
    return {
      price,
      previousClose,
      change,
      changePct,
      fulldayPrice,
      fulldayChangePercent,
      lastPrePrice: lastPre ? lastPre.v : null,
      lastPostPrice: lastPost ? lastPost.v : null,
      regularStart: meta.currentTradingPeriod?.regular?.start ?? null,
      regularEnd: meta.currentTradingPeriod?.regular?.end ?? null,
      hasPrePostMarketData: !!meta.hasPrePostMarketData,
      currency: meta.currency,
      exchange: meta.fullExchangeName || meta.exchangeName,
      timezone: meta.exchangeTimezoneName,
      dayHigh: meta.regularMarketDayHigh,
      dayLow: meta.regularMarketDayLow,
      volume: meta.regularMarketVolume,
      weekHigh: meta.fiftyTwoWeekHigh,
      weekLow: meta.fiftyTwoWeekLow,
      spark: opts.keepAll ? spark : (regular.length ? regular : spark),
      name: meta.shortName || meta.longName || meta.symbol,
      session: yahooSession(meta),
      updateMode: "yahoo",
      source: "yahoo",
      lastBar: meta.regularMarketTime
    };
  }

  function parseJinaJson(text) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("Jina no devolvió JSON");
    return JSON.parse(text.slice(start, end + 1));
  }

  async function fetchYahooViaJina(yahooUrl, timeoutMs = SPARK_TIMEOUT_MS) {
    const res = await fetch(`https://r.jina.ai/${yahooUrl}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) throw new Error(`Jina HTTP ${res.status}`);
    return parseJinaJson(await res.text());
  }

  function yahooSparkUrl(symbols, includePrePost = false) {
    return `https://query1.finance.yahoo.com/v7/finance/spark?symbols=${encodeURIComponent(symbols.join(","))}&range=1d&interval=5m&includePrePost=${includePrePost ? "true" : "false"}`;
  }

  async function fetchYahooSparkChunk(symbols, includePrePost = false, range = "1d", interval = "5m") {
    const url = `https://query1.finance.yahoo.com/v7/finance/spark?symbols=${encodeURIComponent(symbols.join(","))}&range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}&includePrePost=${includePrePost ? "true" : "false"}`;
    const payload = await fetchYahooViaJina(url);
    const map = {};
    const keepAll = range !== "1d" || interval !== "5m";
    for (const item of payload.spark?.result || []) {
      const quoted = fromYahooChart(item.response?.[0], { keepAll });
      if (quoted) map[item.symbol] = quoted;
    }
    return map;
  }

  async function fetchYahooQuotes(symbols) {
    const unique = [...new Set((symbols || []).filter(Boolean))];
    if (!unique.length) return {};
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(unique.join(","))}&fields=symbol,regularMarketPrice,regularMarketPreviousClose,preMarketPrice,preMarketChangePercent,postMarketPrice,postMarketChangePercent`;
    const payload = await fetchYahooViaJina(url);
    const map = {};
    for (const item of payload.quoteResponse?.result || []) {
      if (item?.symbol) map[item.symbol] = item;
    }
    return map;
  }

  async function fetchYahooChart5m(symbol, range = "1d", includePrePost = false) {
    return fetchYahooChart(symbol, { range, interval: "5m", includePrePost });
  }

  async function fetchYahooChart(symbol, { range = "1d", interval = "5m", includePrePost = false, keepAll = false } = {}) {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(range)}&includePrePost=${includePrePost ? "true" : "false"}`;
    const payload = await fetchYahooViaJina(url, 18000);
    const result = payload.chart?.result?.[0];
    return fromYahooChart(result, { keepAll });
  }

  function isCryptoQuote(row) {
    if (row?.alwaysOpen || row?.utcOpenBaseline) return true;
    const type = String(row?.quoteType || "").toUpperCase();
    const symbol = String(row?.symbol || row?.yahoo || "").toUpperCase();
    if (type.includes("CRYPTO")) return true;
    return symbol === "BTC-USD" || (symbol.endsWith("-USD") && type === "");
  }

  function chartRangeSpec(rangeId, row) {
    const spec = CHART_RANGES.find((item) => item.id === rangeId) || CHART_RANGES[0];
    const crypto = isCryptoQuote(row);
    return {
      ...spec,
      includePrePost: crypto && spec.id === "1d",
      keepAll: spec.id !== "1d" || crypto
    };
  }

  function rangeMetrics(quoted, rangeId) {
    const spark = quoted?.spark || [];
    const last = spark.length ? spark[spark.length - 1].v : quoted?.price;
    if (rangeId === "1d") {
      return { price: quoted?.price ?? last, changePct: quoted?.changePct, previousClose: quoted?.previousClose };
    }
    const first = spark[0]?.v;
    const changePct = first && last != null ? ((last - first) / first) * 100 : null;
    return { price: last, changePct, previousClose: first };
  }

  function rangeChipsHtml(activeId, attr = "data-chart-range") {
    return `<div class="lookup-ranges chart-ranges" role="group" aria-label="Rango del gráfico">${
      CHART_RANGES.map((item) => (
        `<button class="chip ${activeId === item.id ? "active" : ""}" type="button" ${attr}="${item.id}">${item.label}</button>`
      )).join("")
    }</div>`;
  }

  function chartRangeOf(symbol) {
    const id = rowChartRange.get(symbol);
    return CHART_RANGES.some((item) => item.id === id) ? id : "1d";
  }

  function rangeTipMode(rangeId) {
    if (rangeId === "1d") return "time";
    if (rangeId === "5d") return "full";
    return "date";
  }

  function rowChartView(row) {
    const range = chartRangeOf(row.symbol);
    if (range === "1d") {
      return {
        range,
        spark: row.spark,
        previousClose: row.previousClose,
        changePct: row.changePct,
        tip: row.sparkSessionDate ? "full" : "time",
        loading: false,
        sessionDate: row.sparkSessionDate || null
      };
    }
    const hit = rowRangeData.get(`${row.symbol}:${range}`);
    if (hit?.spark?.length) {
      const metrics = rangeMetrics({ spark: hit.spark, price: row.price }, range);
      return {
        range,
        spark: hit.spark,
        previousClose: metrics.previousClose,
        changePct: metrics.changePct,
        tip: rangeTipMode(range),
        loading: false
      };
    }
    return { range, spark: [], previousClose: null, changePct: null, tip: rangeTipMode(range), loading: true };
  }

  function rangePctHtml(view) {
    if (view.loading) return '<div class="range-pct flat">…</div>';
    return `<div class="range-pct ${dirClass(view.changePct || 0)}">${signedPct(view.changePct)}</div>`;
  }

  async function ensureRowRange(symbol, rangeId) {
    if (rangeId === "1d") return;
    const key = `${symbol}:${rangeId}`;
    const hit = rowRangeData.get(key);
    const ttl = rangeId === "5d" ? 5 * 60 * 1000 : 30 * 60 * 1000;
    if (hit?.spark?.length && Date.now() - hit.at < ttl) return;
    const row = rows.find((item) => item.symbol === symbol);
    if (!row || row.missing) return;
    const quoted = await fetchYahooChart(row.yahoo || row.symbol, chartRangeSpec(rangeId, row));
    if (quoted?.spark?.length >= 2) {
      rowRangeData.set(key, { spark: quoted.spark, at: Date.now() });
    }
  }

  async function restoreOpenRowCharts() {
    const jobs = rows
      .filter((row) => !row.missing && expanded.has(row.symbol) && chartRangeOf(row.symbol) !== "1d")
      .map((row) => ensureRowRange(row.symbol, chartRangeOf(row.symbol)).catch(() => {}));
    if (jobs.length) await Promise.all(jobs);
  }

  async function setRowChartRange(symbol, rangeId) {
    if (!CHART_RANGES.some((item) => item.id === rangeId)) return;
    if (symbol === AGG_ID) {
      await loadAggRange(rangeId);
      return;
    }
    rowChartRange.set(symbol, rangeId);
    if (rangeId !== "1d") {
      try {
        await ensureRowRange(symbol, rangeId);
      } catch (error) {
        console.warn("Rango de gráfica falló", symbol, rangeId, error);
      }
    }
    renderList();
  }

  // peso (opcional en data/cartera.json): número relativo por posición; se normaliza.
  // Si ninguna posición lo tiene, pesos iguales. Si solo algunas, el resto cuenta 0.
  function rawPeso(row) {
    const pos = (config.positions || []).find((item) => item.symbol === row.symbol);
    const value = pos?.peso ?? row?.peso;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function positionPesos(list) {
    const positions = (list || []).filter((row) => row && !row.missing);
    const raw = positions.map(rawPeso);
    const any = raw.some((w) => w != null);
    if (!any) {
      const eq = positions.length ? 1 / positions.length : 0;
      return {
        mode: "equal",
        weights: Object.fromEntries(positions.map((row) => [row.symbol, eq])),
        skipped: []
      };
    }
    const weights = {};
    const skipped = [];
    let sum = 0;
    positions.forEach((row, i) => {
      const w = raw[i] != null && raw[i] > 0 ? raw[i] : 0;
      weights[row.symbol] = w;
      if (w <= 0) skipped.push(row.symbol);
      sum += w;
    });
    if (sum <= 0) {
      const eq = positions.length ? 1 / positions.length : 0;
      return {
        mode: "equal",
        weights: Object.fromEntries(positions.map((row) => [row.symbol, eq])),
        skipped: []
      };
    }
    Object.keys(weights).forEach((key) => { weights[key] /= sum; });
    return { mode: "custom", weights, skipped };
  }

  function pesoNote(info) {
    if (info.mode !== "custom") return "Pesos iguales";
    if (!info.skipped?.length) return "Pesos personalizados";
    return `Pesos personalizados (sin peso: ${info.skipped.join(", ")})`;
  }

  function aggRangeSpec(rangeId) {
    const spec = CHART_RANGES.find((item) => item.id === rangeId) || CHART_RANGES[2];
    if (rangeId === "1d") return spec;
    return { ...spec, interval: "1d", keepAll: true, includePrePost: false };
  }

  function cacheTtlMs(rangeId) {
    return rangeId === "1d" || rangeId === "5d" ? 5 * 60 * 1000 : 30 * 60 * 1000;
  }

  function sparkFromRangeCache(row, rangeId) {
    const ttl = cacheTtlMs(rangeId);
    const now = Date.now();
    const rowHit = rowRangeData.get(`${row.symbol}:${rangeId}`);
    const spec = CHART_RANGES.find((item) => item.id === rangeId);
    if (rowHit?.spark?.length >= 2 && spec?.interval === "1d" && now - rowHit.at < ttl) {
      return rowHit.spark;
    }
    const aggHit = aggBarCache.get(`${row.symbol}:${rangeId}`);
    if (aggHit?.spark?.length >= 2 && now - aggHit.at < ttl) return aggHit.spark;
    if (rowHit?.spark?.length >= 2 && spec?.interval === "1d") return rowHit.spark;
    return aggHit?.spark || [];
  }

  function storeAggBars(row, rangeId, spark) {
    if (!spark || spark.length < 2) return;
    const payload = { spark, at: Date.now() };
    aggBarCache.set(`${row.symbol}:${rangeId}`, payload);
    const spec = CHART_RANGES.find((item) => item.id === rangeId);
    if (spec?.interval === "1d") {
      const key = `${row.symbol}:${rangeId}`;
      if (!rowRangeData.get(key)?.spark?.length) rowRangeData.set(key, payload);
    }
  }

  function categoryOpen() {
    return allCategoriesOn() || categoryFilter.size === 0;
  }

  function isSecondaryList(row) {
    return String(row?.lista || "").trim().toLowerCase() === "secundaria";
  }

  function aggUniverse() {
    const catsOpen = categoryOpen();
    return rows.filter((row) => {
      if (row.missing) return false;
      if (isSecondaryList(row)) return false;
      if (hideUs && isUsListing(row)) return false;
      if (!catsOpen) {
        const id = categoryId(row);
        if (!id || !categoryFilter.has(id)) return false;
      }
      return true;
    });
  }

  async function fillAggRangeData(rangeId) {
    if (rangeId === "1d") return;
    const spec = aggRangeSpec(rangeId);
    const need = aggUniverse().filter((row) => sparkFromRangeCache(row, rangeId).length < 2);
    if (!need.length) return;
    const symbols = [...new Set(need.map((row) => row.yahoo || row.symbol))];
    const map = {};
    try {
      const parts = await Promise.all(chunkSymbols(symbols, 12).map((chunk) =>
        fetchYahooSparkChunk(chunk, false, spec.range, spec.interval).catch(() => ({}))
      ));
      for (const part of parts) Object.assign(map, part);
    } catch (error) {
      console.warn("Cartera agregada: spark por rango falló", error);
    }
    const still = need.filter((row) => !(map[row.yahoo || row.symbol]?.spark?.length >= 2));
    if (still.length) {
      const extras = await Promise.all(still.map((row) => {
        const symbol = row.yahoo || row.symbol;
        return fetchYahooChart(symbol, spec).then((q) => [symbol, q]).catch(() => null);
      }));
      for (const pair of extras) {
        if (pair && pair[1]?.spark?.length >= 2) map[pair[0]] = pair[1];
      }
    }
    for (const row of need) {
      const quoted = map[row.yahoo || row.symbol];
      if (quoted?.spark?.length >= 2) storeAggBars(row, rangeId, quoted.spark);
    }
  }

  function madridBucket5(tSec) {
    const parts = tzParts(new Date(Number(tSec) * 1000), TZ);
    const minute = Math.floor(parts.minute / 5) * 5;
    return zonedLocalToUnixSec(parts.year, parts.month, parts.day, parts.hour, minute, TZ);
  }

  function buildAggIntraday(info) {
    const members = [];
    for (const row of aggUniverse()) {
      if (row.missing) continue;
      const w = info.weights[row.symbol] || 0;
      if (w <= 0) continue;
      const spark = sparkSamples(row.spark);
      const prev = Number(row.previousClose);
      if (spark.length < 2 || !Number.isFinite(prev) || prev === 0) continue;
      members.push({
        w,
        prev,
        points: spark.map((p) => ({ t: madridBucket5(p.t), v: Number(p.v) })).sort((a, b) => a.t - b.t)
      });
    }
    if (!members.length) return { spark: [], changePct: null };
    const times = [...new Set(members.flatMap((m) => m.points.map((p) => p.t)))].sort((a, b) => a - b);
    const lastT = Math.max(...members.map((m) => m.points[m.points.length - 1].t));
    const spark = [];
    const idx = members.map(() => 0);
    for (const t of times) {
      if (t > lastT) break;
      let num = 0;
      let den = 0;
      members.forEach((m, i) => {
        while (idx[i] + 1 < m.points.length && m.points[idx[i] + 1].t <= t) idx[i] += 1;
        const pt = m.points[idx[i]];
        if (!pt || pt.t > t) return;
        num += m.w * ((pt.v / m.prev - 1) * 100);
        den += m.w;
      });
      if (den <= 0) continue;
      spark.push({ t, v: num / den, k: "regular" });
    }
    const changePct = spark.length ? spark[spark.length - 1].v : null;
    return { spark, changePct };
  }

  function buildAggDaily(rangeId, info) {
    const members = [];
    for (const row of aggUniverse()) {
      if (row.missing) continue;
      const w = info.weights[row.symbol] || 0;
      if (w <= 0) continue;
      const spark = sparkSamples(sparkFromRangeCache(row, rangeId));
      if (spark.length < 2) continue;
      const byDay = new Map();
      for (const p of spark) {
        byDay.set(dayKey(new Date(p.t * 1000), TZ), { t: p.t, v: p.v });
      }
      if (byDay.size < 2) continue;
      members.push({ w, byDay });
    }
    if (!members.length) return { spark: [], changePct: null };
    const days = [...new Set(members.flatMap((m) => [...m.byDay.keys()]))].sort();
    const state = members.map((m) => ({ ...m, last: null, baseline: null }));
    const spark = [];
    for (const day of days) {
      let num = 0;
      let den = 0;
      let t = null;
      for (const s of state) {
        const pt = s.byDay.get(day);
        if (pt) s.last = pt;
        if (!s.last) continue;
        if (s.baseline == null) s.baseline = s.last.v;
        if (!s.baseline) continue;
        num += s.w * ((s.last.v / s.baseline - 1) * 100);
        den += s.w;
        if (!t || s.last.t > t) t = s.last.t;
      }
      if (den <= 0 || t == null) continue;
      spark.push({ t, v: num / den, k: "regular" });
    }
    const changePct = spark.length ? spark[spark.length - 1].v : null;
    return { spark, changePct };
  }

  function computeAggView(rangeId) {
    const info = positionPesos(aggUniverse());
    const built = rangeId === "1d" ? buildAggIntraday(info) : buildAggDaily(rangeId, info);
    return {
      range: rangeId,
      loading: false,
      spark: built.spark,
      changePct: built.changePct,
      note: pesoNote(info)
    };
  }

  function aggDayView() {
    return computeAggView("1d");
  }

  async function loadAggRange(rangeId) {
    if (!CHART_RANGES.some((item) => item.id === rangeId)) return;
    aggRange = rangeId;
    rowChartRange.set(AGG_ID, rangeId);
    const seq = ++aggLoadSeq;
    aggView = { ...aggView, range: rangeId, loading: true };
    renderList();
    try {
      await fillAggRangeData(rangeId);
      if (seq !== aggLoadSeq) return;
      aggView = computeAggView(rangeId);
    } catch (error) {
      console.warn("Cartera agregada falló", error);
      if (seq !== aggLoadSeq) return;
      aggView = { range: rangeId, loading: false, spark: [], changePct: null, note: pesoNote(positionPesos(aggUniverse())) };
    }
    renderList();
  }

  async function fetchYahooSearch(query) {
    const q = encodeURIComponent(query);
    const urls = [
      `https://query1.finance.yahoo.com/v1/finance/search?q=${q}&quotesCount=8&newsCount=0&listsCount=0`,
      `https://query2.finance.yahoo.com/v1/finance/search?q=${q}&quotesCount=8&newsCount=0&listsCount=0`
    ];
    for (const url of urls) {
      try {
        const payload = await fetchYahooViaJina(url, 10000);
        const quotes = (payload.quotes || []).filter((item) => item && item.symbol);
        if (quotes.length) return quotes;
      } catch {}
    }
    return [];
  }

  async function enrichUsCloseSparks(map, positions) {
    const extra = (positions || []).filter((p) => p.utcOpenBaseline);
    if (!extra.length) return map;
    const spec = globalThis.CarteraBtcWeekend.weekendSparkSpec(nowDate());
    const fetched = await Promise.all(extra.map((p) => {
      const symbol = p.yahoo || p.symbol;
      return fetchYahooChart(symbol, { range: spec.range, interval: spec.interval, keepAll: true })
        .then((q) => [symbol, q])
        .catch(() => null);
    }));
    for (const pair of fetched) {
      if (pair && pair[1]?.spark?.length >= 2) map[pair[0]] = pair[1];
    }
    return map;
  }

  function chunkSymbols(symbols, size = 20) {
    const chunks = [];
    for (let i = 0; i < symbols.length; i += size) chunks.push(symbols.slice(i, i + size));
    return chunks;
  }

  async function fetchYahooLive(positions) {
    const us = [...new Set(positions.filter(isUsListing).map((p) => p.yahoo || p.symbol))];
    const rest = [...new Set(positions.filter((p) => !isUsListing(p)).map((p) => p.yahoo || p.symbol))];
    const map = {};
    const jobs = [
      ...chunkSymbols(rest).map((chunk) => fetchYahooSparkChunk(chunk, false)),
      ...chunkSymbols(us).map((chunk) => fetchYahooSparkChunk(chunk, true))
    ];
    const parts = await Promise.all(jobs);
    for (const part of parts) Object.assign(map, part);
    if (!Object.keys(map).length) throw new Error("Yahoo no devolvió cotizaciones");
    return enrichUsCloseSparks(map, positions);
  }

  async function fetchSparkLive(positions) {
    const unique = [...new Set(positions.map((p) => p.yahoo || p.symbol))];
    const usSet = new Set(positions.filter(isUsListing).map((p) => p.yahoo || p.symbol));
    const map = await fetchYahooLive(positions);
    const missing = unique.filter((s) => (map[s]?.spark?.length || 0) < 2);
    if (missing.length) {
      const extras = await Promise.all(missing.map((s) => {
        const pos = positions.find((p) => (p.yahoo || p.symbol) === s);
        if (pos?.utcOpenBaseline) {
          const spec = globalThis.CarteraBtcWeekend.weekendSparkSpec(nowDate());
          return fetchYahooChart(s, { range: spec.range, interval: spec.interval, keepAll: true })
            .then((q) => [s, q])
            .catch(() => null);
        }
        return fetchYahooChart5m(s, "1d", usSet.has(s)).then((q) => [s, q]).catch(() => null);
      }));
      for (const pair of extras) {
        if (pair && pair[1]?.spark?.length >= 2) map[pair[0]] = pair[1];
      }
    }
    return map;
  }

  function dayKey(date, tz) {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: tz || TZ,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(date);
    } catch {
      return date.toISOString().slice(0, 10);
    }
  }

  function sparkIsCurrentSession(spark, timezone, row) {
    if (!spark || spark.length < 2) return false;
    const last = spark[spark.length - 1];
    if (!last || last.t == null) return false;
    if (row?.utcOpenBaseline) {
      return Number(last.t) >= lastUsCloseSec() - 36 * 3600;
    }
    return dayKey(new Date(last.t * 1000), timezone) === dayKey(nowDate(), timezone);
  }

  function isLiveCashSession(row) {
    if (!row || row.missing) return false;
    if (row.utcOpenBaseline || row.alwaysOpen) return true;
    if (isUsListing(row)) return usSessionPhase() === "open";
    return row.session === "market";
  }

  function extractLastRegularSession(spark, timezone, row) {
    if (row?.utcOpenBaseline || row?.alwaysOpen) return null;
    const points = (Array.isArray(spark) ? spark : [])
      .filter((p) => p && p.t != null && p.v != null)
      .map((p) => ({ t: Number(p.t), v: Number(p.v), k: p.k || "regular" }))
      .sort((a, b) => a.t - b.t);
    if (points.length < 2) return null;
    const tz = timezone || row?.timezone || TZ;
    const groups = [];
    for (const point of points) {
      const key = dayKey(new Date(point.t * 1000), tz);
      if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, points: [point] });
      else groups[groups.length - 1].points.push(point);
    }
    const today = dayKey(nowDate(), tz);
    for (let i = groups.length - 1; i >= 0; i -= 1) {
      const group = groups[i];
      let pts = group.points.filter((p) => p.k === "regular" || !p.k);
      if (pts.length < 2) {
        const onlyExt = group.points.every((p) => p.k === "pre" || p.k === "post");
        if (onlyExt) continue;
        pts = group.points.slice();
      }
      const contig = [];
      for (const pt of pts) {
        const prev = contig[contig.length - 1];
        if (prev && pt.t - prev.t > 3 * 3600) contig.length = 0;
        contig.push(pt);
      }
      const use = contig.length >= 2 ? contig : pts;
      if (use.length < 2) continue;
      const liveToday = group.key === today && isLiveCashSession(row);
      const prevPts = groups[i - 1]?.points || [];
      const previousClose = liveToday ? null : (prevPts.length ? prevPts[prevPts.length - 1].v : null);
      return { spark: use, dateKey: group.key, previousClose, prior: !liveToday };
    }
    return null;
  }

  function applyPriorSession(row, session) {
    if (!session?.spark?.length) return row;
    const last = session.spark[session.spark.length - 1].v;
    const previousClose = session.previousClose != null ? session.previousClose : row.previousClose;
    const extra = {
      spark: session.spark,
      sparkSessionDate: session.prior ? session.dateKey : null
    };
    if (session.prior && previousClose != null && previousClose !== 0 && last != null) {
      extra.previousClose = previousClose;
      extra.change = last - previousClose;
      extra.changePct = (extra.change / previousClose) * 100;
    }
    return applyQuoteRules({ ...row, ...extra });
  }

  function clipSparkToRegularSession(spark, row) {
    const points = Array.isArray(spark) ? spark.filter((p) => p && p.t != null && p.v != null) : [];
    if (row?.utcOpenBaseline || row?.alwaysOpen) return points;
    let out = points.filter((p) => !p.k || p.k === "regular");
    const start = Number(row?.regularStart);
    const end = Number(row?.regularEnd);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      const bounded = out.filter((p) => Number(p.t) >= start && Number(p.t) <= end);
      if (bounded.length >= 2) out = bounded;
    }
    out = out.slice().sort((a, b) => a.t - b.t);
    const clipped = [];
    for (const point of out) {
      const prev = clipped[clipped.length - 1];
      if (prev && Number(point.t) - Number(prev.t) > 3 * 3600) break;
      clipped.push(point);
    }
    if (clipped.length >= 2 && isLiveCashSession(row)) return clipped;
    const last = extractLastRegularSession(points, row?.timezone, row);
    if (last?.spark?.length >= 2) return last.spark;
    return clipped.length >= 2 ? clipped : out;
  }

  function appendLivePrice(spark, price, row) {
    const out = Array.isArray(spark) ? spark.slice() : [];
    if (price == null || !Number.isFinite(Number(price))) return out;
    if (row && !row.utcOpenBaseline && !row.alwaysOpen && !isLiveCashSession(row)) return out;
    const last = out[out.length - 1];
    const now = Math.floor(Date.now() / 1000);
    if (!last || Math.abs(last.v - price) > 1e-9) {
      out.push({ t: now, v: price, k: last?.k || "regular" });
    }
    return out;
  }

  function lastSparkOfKind(spark, kind) {
    const matches = (spark || []).filter((p) => p && p.v != null && (p.k || "regular") === kind);
    return matches.length ? matches[matches.length - 1] : null;
  }

  function yahooNum(value) {
    if (value == null) return null;
    if (typeof value === "object") value = value.raw ?? value.fmt;
    const n = Number(String(value).replace("%", "").trim());
    return Number.isFinite(n) ? n : null;
  }

  function applyExtQuote(row, quote, phase) {
    if (!isUsListing(row)) return { ...row, ext: null };
    const src = quote || row;
    const close = yahooNum(src.regularMarketPrice) ?? yahooNum(row.price);
    const kind = phase === "pre" ? "pre" : "post";
    let price = kind === "pre"
      ? (yahooNum(src.preMarketPrice) ?? yahooNum(src.lastPrePrice) ?? yahooNum(row.lastPrePrice))
      : (yahooNum(src.postMarketPrice) ?? yahooNum(src.lastPostPrice) ?? yahooNum(row.lastPostPrice));
    if (price == null && kind === "pre") {
      const pt = lastSparkOfKind(row.spark, "pre");
      if (pt) price = yahooNum(pt.v);
    }
    if (price == null) return { ...row, ext: null };
    let changePct = null;
    if (close != null && Math.abs(close) > 1e-12) {
      const rel = Math.abs(price - close) / Math.abs(close);
      if (rel < 1.5e-4) return { ...row, ext: null };
      changePct = ((price - close) / close) * 100;
    }
    return { ...row, ext: { kind, price, changePct: changePct == null ? null : Number(changePct) } };
  }

  async function enrichUsExtended(list) {
    const phase = usSessionPhase();
    const us = (list || []).filter((row) => !row.missing && isUsListing(row));
    if (!us.length) {
      return (list || []).map((row) => ({ ...row, ext: null }));
    }
    let qmap = {};
    const hasPrint = (row, extra) => {
      const src = { ...row, ...extra };
      return phase === "pre"
        ? yahooNum(src.lastPrePrice) != null || yahooNum(src.preMarketPrice) != null
        : yahooNum(src.lastPostPrice) != null || yahooNum(src.postMarketPrice) != null;
    };
    const need = us.filter((row) => !hasPrint(row));
    try {
      if (need.length) qmap = await fetchYahooQuotes(need.map((row) => row.yahoo || row.symbol));
    } catch (error) {
      console.warn("Yahoo pre/post no disponible", error);
    }
    const missingAfterQuote = us.filter((row) => !hasPrint(row, qmap[row.yahoo || row.symbol]));
    if (missingAfterQuote.length) {
      try {
        const extras = await Promise.all(missingAfterQuote.map((row) => {
          const symbol = row.yahoo || row.symbol;
          return fetchYahooChart5m(symbol, "1d", true).then((q) => [symbol, q]).catch(() => null);
        }));
        for (const pair of extras) {
          if (pair && pair[1]) qmap[pair[0]] = { ...qmap[pair[0]], ...pair[1] };
        }
      } catch (error) {
        console.warn("Yahoo chart pre/post no disponible", error);
      }
    }
    return (list || []).map((row) => {
      const key = row.yahoo || row.symbol;
      return applyExtQuote(row, { ...row, ...qmap[key] }, phase);
    });
  }

  function attachSpark(row, sparkMap) {
    if (row.missing) return row;
    const live = sparkMap ? sparkMap[row.yahoo || row.symbol] : null;
    const snap = snapshot.quotes?.[row.symbol];
    const snapSpark = snap?.spark || [];
    const tz = row.timezone || snap?.timezone || live?.timezone;
    let spark = [];
    let sparkSource = "none";
    let previousClose = row.previousClose;
    if (live?.spark?.length >= 2) {
      spark = live.spark;
      sparkSource = "yahoo-live";
      if (previousClose == null && live.previousClose != null) previousClose = live.previousClose;
    } else if (snapSpark.length >= 2) {
      spark = snapSpark;
      sparkSource = sparkIsCurrentSession(snapSpark, tz, row) ? "snapshot" : "snapshot-prior";
    }
    const extra = {};
    if (live?.regularStart != null) extra.regularStart = live.regularStart;
    if (live?.regularEnd != null) extra.regularEnd = live.regularEnd;
    if (live?.fulldayPrice != null) extra.fulldayPrice = live.fulldayPrice;
    if (live?.fulldayChangePercent != null) extra.fulldayChangePercent = live.fulldayChangePercent;
    if (live?.lastPrePrice != null) extra.lastPrePrice = live.lastPrePrice;
    if (live?.lastPostPrice != null) extra.lastPostPrice = live.lastPostPrice;
    const raw = spark.slice();
    spark = clipSparkToRegularSession(spark, { ...row, ...extra, timezone: tz });
    const session = extractLastRegularSession(spark.length >= 2 ? spark : raw, tz, { ...row, ...extra });
    if (session?.prior && session.spark?.length >= 2) {
      spark = session.spark;
      extra.sparkSessionDate = session.dateKey;
      if (session.previousClose != null) previousClose = session.previousClose;
    } else {
      extra.sparkSessionDate = null;
    }
    spark = appendLivePrice(spark, row.price, { ...row, ...extra });
    let next = applyQuoteRules({ ...row, spark, sparkSource, previousClose, ...extra });
    if (session?.prior) next = applyPriorSession(next, session);
    return next;
  }

  async function fillPriorSessionSparks(list) {
    const need = (list || []).filter((row) =>
      !row.missing && !row.alwaysOpen && !row.utcOpenBaseline && (row.spark || []).length < 2
    );
    if (!need.length) return list;
    const symbols = [...new Set(need.map((row) => row.yahoo || row.symbol))];
    const map = {};
    try {
      const chunks = await Promise.all(chunkSymbols(symbols, 12).map((chunk) =>
        fetchYahooSparkChunk(chunk, false, "5d").catch(() => ({}))
      ));
      for (const part of chunks) Object.assign(map, part);
    } catch (error) {
      console.warn("Serie 5d para última sesión falló", error);
    }
    const still = need.filter((row) => !map[row.yahoo || row.symbol]?.spark);
    if (still.length) {
      const extras = await Promise.all(still.map((row) => {
        const symbol = row.yahoo || row.symbol;
        return fetchYahooChart(symbol, { range: "5d", interval: "5m", keepAll: true })
          .then((q) => [symbol, q])
          .catch(() => null);
      }));
      for (const pair of extras) {
        if (pair && pair[1]) map[pair[0]] = pair[1];
      }
    }
    return (list || []).map((row) => {
      if ((row.spark || []).length >= 2 || row.alwaysOpen || row.utcOpenBaseline) return row;
      const quoted = map[row.yahoo || row.symbol];
      const session = extractLastRegularSession(quoted?.spark, quoted?.timezone || row.timezone, row);
      if (!session?.spark || session.spark.length < 2) return row;
      return applyPriorSession({
        ...row,
        sparkSource: "yahoo-last-session",
        timezone: quoted?.timezone || row.timezone
      }, session);
    });
  }

  function mergeQuote(position, tvMap, yahooMap) {
    const snap = fromSnapshot(position);
    const yahoo = yahooMap ? yahooMap[position.yahoo || position.symbol] : null;
    const liveTv = tvMap ? fromTv(position, tvMap) : null;
    const live = yahoo || liveTv;
    const quote = live || snap;
    if (!quote) {
      return {
        ...position,
        missing: true,
        error: "No se pudo resolver este ticker."
      };
    }

    const spark = yahoo?.spark?.length >= 2 ? [...yahoo.spark] : [];

    return applyQuoteRules({
      ...position,
      ...quote,
      spark,
      name: position.name || live?.tvName || position.symbol,
      missing: false,
      usedSnapshot: !live
    });
  }

  function zonedLocalToUnixSec(year, month, day, hour, minute, tz) {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
    const parts = tzParts(new Date(utcGuess), tz);
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
    return Math.floor((utcGuess - (asUtc - utcGuess)) / 1000);
  }

  function lastUsCloseSec(date = nowDate()) {
    return globalThis.CarteraBtcWeekend.btcOpenBaselineSec(date);
  }

  function usCloseSessionFromSpark(spark, start) {
    const points = (spark || [])
      .filter((p) => p && p.t != null && p.v != null)
      .sort((a, b) => a.t - b.t);
    let before = null;
    for (const point of points) {
      if (Number(point.t) <= start) before = point;
    }
    const session = points.filter((p) => Number(p.t) >= start);
    let baseline = before ? Number(before.v) : (session[0] ? Number(session[0].v) : null);
    let clipped = session;
    if (before && (!clipped.length || Number(clipped[0].t) > start)) {
      clipped = [{ t: start, v: before.v }, ...clipped];
    }
    return { spark: clipped, open: baseline };
  }

  function applyQuoteRules(row) {
    if (!row || row.missing) return row;
    const next = { ...row };
    if (row.alwaysOpen) {
      next.session = "market";
      if (!next.timezone) next.timezone = "Etc/UTC";
    }
    if (row.utcOpenBaseline) {
      const start = lastUsCloseSec();
      const session = usCloseSessionFromSpark(next.spark, start);
      if (session.spark.length) next.spark = session.spark;
      const open = session.open;
      if (open != null && Number.isFinite(open) && open !== 0 && next.price != null) {
        next.previousClose = open;
        next.change = next.price - open;
        next.changePct = (next.change / open) * 100;
      }
    }
    if (isUsListing(next) && usSessionPhase() === "closed") {
      next.session = "out_of_session";
    }
    return next;
  }

  function isUsListing(row) {
    if (row?.alwaysOpen || row?.utcOpenBaseline) return false;
    const yahoo = String(row?.yahoo || row?.symbol || "").toUpperCase();
    if (yahoo === "BTC-USD" || yahoo.startsWith("BTC-")) return false;
    const prefix = String(row.tv || "").split(":")[0].toUpperCase();
    if (prefix === "BITSTAMP" || prefix === "COINBASE" || prefix === "BINANCE") return false;
    if (prefix === "NASDAQ" || prefix === "NYSE" || prefix === "AMEX") return true;
    const exchange = String(row.exchange || "").toUpperCase();
    return /\b(NASDAQ|NYSE|AMEX)\b/.test(exchange);
  }

  function benchSpec(row) {
    const raw = row?.benchmark;
    if (!raw) return null;
    if (typeof raw === "string") {
      const meta = (config.benchmarks || {})[raw] || {};
      return {
        id: raw,
        symbol: meta.symbol || raw,
        yahoo: meta.yahoo || raw,
        tv: meta.tv || ""
      };
    }
    const id = raw.symbol || raw.yahoo;
    if (!id) return null;
    return { id, symbol: raw.symbol || id, yahoo: raw.yahoo || id, tv: raw.tv || "" };
  }

  function uniqueBenchSpecs() {
    const seen = new Set();
    const specs = [];
    for (const position of config.positions || []) {
      const spec = benchSpec(position);
      if (!spec || !spec.yahoo || seen.has(spec.yahoo)) continue;
      seen.add(spec.yahoo);
      specs.push(spec);
    }
    return specs;
  }

  function quotePctFromYahoo(quoted) {
    if (!quoted || quoted.changePct == null || Number.isNaN(Number(quoted.changePct))) return null;
    return Number(quoted.changePct);
  }

  function quotePctFromTv(quoted) {
    if (!quoted || quoted.change == null || Number.isNaN(Number(quoted.change))) return null;
    return Number(quoted.change);
  }

  function reuseHoldingPct(spec) {
    const match = rows.find((row) =>
      !row.missing
      && ((row.yahoo || row.symbol) === spec.yahoo || row.symbol === spec.symbol || row.symbol === spec.id)
    );
    if (match && match.changePct != null && Number.isFinite(match.changePct)) return Number(match.changePct);
    return null;
  }

  async function fetchBenchQuotes(existingYahooMap, existingTvMap) {
    const specs = uniqueBenchSpecs();
    const out = {};
    const missing = [];
    for (const spec of specs) {
      const reused = reuseHoldingPct(spec);
      if (reused != null) {
        out[spec.yahoo] = { changePct: reused, symbol: spec.symbol };
        continue;
      }
      const fromYahoo = quotePctFromYahoo(existingYahooMap?.[spec.yahoo]);
      if (fromYahoo != null) {
        out[spec.yahoo] = { changePct: fromYahoo, symbol: spec.symbol };
        continue;
      }
      const fromTv = spec.tv ? quotePctFromTv(existingTvMap?.[spec.tv]) : null;
      if (fromTv != null) {
        out[spec.yahoo] = { changePct: fromTv, symbol: spec.symbol };
        continue;
      }
      missing.push(spec);
    }
    if (missing.length) {
      try {
        const tvs = missing.map((spec) => spec.tv).filter(Boolean);
        if (tvs.length) {
          const tvMap = await fetchTradingView(tvs);
          for (const spec of missing) {
            const pct = spec.tv ? quotePctFromTv(tvMap?.[spec.tv]) : null;
            if (pct != null) out[spec.yahoo] = { changePct: pct, symbol: spec.symbol };
          }
        }
      } catch (error) {
        console.warn("Benchmarks TradingView falló", error);
      }
      const still = missing.filter((spec) => out[spec.yahoo] == null);
      if (still.length) {
        try {
          const ymap = await fetchYahooLive(still.map((spec) => ({ yahoo: spec.yahoo, symbol: spec.yahoo })));
          for (const spec of still) {
            const pct = quotePctFromYahoo(ymap?.[spec.yahoo]);
            if (pct != null) out[spec.yahoo] = { changePct: pct, symbol: spec.symbol };
          }
        } catch (error) {
          console.warn("Benchmarks Yahoo falló", error);
        }
      }
    }
    return out;
  }

  async function refreshBenchmarks(existingYahooMap, existingTvMap) {
    if (!sectorView) return;
    const run = fetchBenchQuotes(existingYahooMap, existingTvMap).then((map) => {
      benchQuotes = map;
      return map;
    }).catch((error) => {
      console.warn("Benchmarks no disponibles", error);
      return benchQuotes;
    });
    benchFetch = run;
    await run;
    renderList();
  }

  function extHtml(row) {
    const ext = row?.ext;
    if (!ext || ext.price == null || !Number.isFinite(Number(ext.price))) return "";
    const label = ext.kind === "post" ? "Post" : "Pre";
    const klass = dirClass(ext.changePct);
    const pct = ext.changePct == null || Number.isNaN(Number(ext.changePct))
      ? ""
      : ` <span class="${klass}">${signedPct(ext.changePct)}</span>`;
    return `<div class="ext-line">${label} <span class="${klass}">${nf(ext.price, priceDigits(ext.price))}</span>${pct}</div>`;
  }

  function benchHtml(row) {
    if (!sectorView) return "";
    const spec = benchSpec(row);
    if (!spec) return "";
    const quoted = benchQuotes[spec.yahoo];
    const pct = quoted && quoted.changePct != null && Number.isFinite(quoted.changePct)
      ? `<span class="${dirClass(quoted.changePct)}">${signedPct(quoted.changePct)}</span>`
      : '<span class="flat">—</span>';
    return `<div class="bench">${spec.symbol} ${pct}</div>`;
  }

  function applySector() {
    if (!els.sector) return;
    els.sector.setAttribute("aria-pressed", sectorView ? "true" : "false");
    els.sector.setAttribute("aria-label", sectorView ? "Ocultar sector" : "Mostrar sector");
    els.sector.setAttribute("title", sectorView ? "Ocultar sector" : "Mostrar sector");
    els.app.classList.toggle("show-sector", sectorView);
  }

  function categoryId(row) {
    const raw = row && row.category != null ? String(row.category).trim() : "";
    return CATEGORY_IDS.includes(raw) ? raw : "";
  }

  function categoryTag(row) {
    const id = categoryId(row);
    return id ? `<span class="cat-tag">${escapeHtml(id)}</span>` : "";
  }

  function allCategoriesOn() {
    return CATEGORY_IDS.every((id) => categoryFilter.has(id));
  }

  function scopedRows(kind = "primary") {
    const catsOpen = categoryOpen();
    return rows.filter((row) => {
      const secondary = isSecondaryList(row);
      if (kind === "primary" && secondary) return false;
      if (kind === "secondary" && !secondary) return false;
      if (hideUs && isUsListing(row)) return false;
      if (!catsOpen) {
        const id = categoryId(row);
        if (!id || !categoryFilter.has(id)) return false;
      }
      return true;
    });
  }

  function sortVisibleRows(list) {
    if (filter === "up") list = list.filter((row) => globalThis.CarteraDayMoves.dayDirection(row) === "up");
    else if (filter === "down") list = list.filter((row) => globalThis.CarteraDayMoves.dayDirection(row) === "down");
    else if (filter === "flat") list = list.filter((row) => globalThis.CarteraDayMoves.dayDirection(row) === "flat");

    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sort === "name") return dir * a.name.localeCompare(b.name, "es");
      if (sort === "volume") return dir * ((a.relVolume ?? -1) - (b.relVolume ?? -1));
      if (sort === "category") {
        const ia = CATEGORY_IDS.indexOf(categoryId(a));
        const ib = CATEGORY_IDS.indexOf(categoryId(b));
        const ra = ia === -1 ? 99 : ia;
        const rb = ib === -1 ? 99 : ib;
        if (ra !== rb) return dir * (ra - rb);
        return a.name.localeCompare(b.name, "es");
      }
      return dir * ((a.changePct ?? -999) - (b.changePct ?? -999));
    });
  }

  function visibleRows(kind = "primary") {
    return sortVisibleRows(scopedRows(kind));
  }

  function sparkSamples(points) {
    const now = Date.now() / 1000 + 90;
    const all = (points || [])
      .filter((p) => p && p.v != null && p.t != null && Number.isFinite(Number(p.t)) && Number.isFinite(Number(p.v)))
      .map((p) => ({ t: Number(p.t), v: Number(p.v), k: p.k || "regular" }))
      .filter((p) => p.t <= now)
      .sort((a, b) => a.t - b.t);
    const regular = all.filter((p) => p.k === "regular");
    return regular.length >= 2 ? regular : all;
  }

  function sparkXScale(samples, w) {
    const t0 = samples[0].t;
    const t1 = samples[samples.length - 1].t;
    const spanT = t1 - t0;
    const x = (t) => (spanT <= 0 ? w / 2 : 1 + ((t - t0) / spanT) * (w - 2));
    return { t0, t1, spanT, x };
  }

  function nearestSparkSample(samples, t) {
    let best = samples[0];
    let bestD = Math.abs(samples[0].t - t);
    for (let i = 1; i < samples.length; i += 1) {
      const d = Math.abs(samples[i].t - t);
      if (d < bestD) {
        best = samples[i];
        bestD = d;
      }
    }
    return best;
  }

  function chartHtml(points, previousClose, wide, currency, tipMode, unit) {
    const samples = sparkSamples(points);
    const w = wide ? WIDE_CHART_W : 72;
    const h = wide ? WIDE_CHART_H : 36;
    const klass = wide ? "chart chart-wide" : "chart chart-mini";
    if (samples.length < 2) {
      return `<div class="${klass}" aria-hidden="true"><svg viewBox="0 0 ${w} ${h}"></svg></div>`;
    }
    const values = samples.map((p) => p.v);
    const min = Math.min(...values, previousClose ?? values[0]);
    const max = Math.max(...values, previousClose ?? values[0]);
    const span = max - min || 1;
    const { x } = sparkXScale(samples, w);
    const y = (v) => h - 3 - ((v - min) / span) * (h - 6);
    const lineSamples = samples;
    const d = lineSamples.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.t)} ${y(p.v)}`).join(" ");
    const yPrev = previousClose == null ? h : y(previousClose);
    const lastX = x(lineSamples[lineSamples.length - 1].t);
    const firstX = x(lineSamples[0].t);
    const area = `${d} L ${lastX} ${yPrev} L ${firstX} ${yPrev} Z`;
    const strokeW = wide ? 2 : 1.5;
    const strokeFx = wide ? ` vector-effect="non-scaling-stroke"` : "";
    const uid = `c${chartUid += 1}`;
    const yClip = Math.max(0, Math.min(h, yPrev));
    const defs = previousClose == null ? "" : `
        <defs>
          <clipPath id="${uid}-up" clipPathUnits="userSpaceOnUse"><rect x="0" y="0" width="${w}" height="${yClip}"></rect></clipPath>
          <clipPath id="${uid}-dn" clipPathUnits="userSpaceOnUse"><rect x="0" y="${yClip}" width="${w}" height="${Math.max(0, h - yClip)}"></rect></clipPath>
        </defs>`;
    const split = previousClose == null
      ? `<path d="${area}" fill="#8b95a5" opacity="0.16"></path>
        <path d="${d}" fill="none" stroke="#8b95a5" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"${strokeFx}></path>`
      : `<g clip-path="url(#${uid}-up)">
          <path d="${area}" fill="#30d158" opacity="0.22"></path>
          <path d="${d}" fill="none" stroke="#30d158" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"${strokeFx}></path>
        </g>
        <g clip-path="url(#${uid}-dn)">
          <path d="${area}" fill="#ff453a" opacity="0.22"></path>
          <path d="${d}" fill="none" stroke="#ff453a" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"${strokeFx}></path>
        </g>
        <line x1="0" x2="${w}" y1="${yPrev}" y2="${yPrev}" stroke="#c5cad3" stroke-dasharray="3 3" stroke-width="1" opacity="0.85"${strokeFx}></line>`;
    const payload = encodeURIComponent(JSON.stringify(samples));
    const rangeSel = wide ? `<g class="range-sel" hidden>
          <rect class="range-fill" y="0" height="${h}" x="0" width="0"></rect>
          <line class="range-v range-v0" y1="0" y2="${h}" vector-effect="non-scaling-stroke"></line>
          <line class="range-v range-v1" y1="0" y2="${h}" vector-effect="non-scaling-stroke"></line>
        </g>` : "";
    const label = wide
      ? "Gráfico. Un dedo: precio en un punto. Dos dedos o mantener pulsado y arrastrar: rango. Con ratón, clic y arrastre."
      : "Gráfico. Mantén pulsado o arrastra para ver precio y hora.";
    return `<div class="${klass}" role="img" aria-label="${label}" data-wide="${wide ? 1 : 0}" data-ccy="${currency || ""}" data-prev="${previousClose ?? ""}" data-tip="${tipMode || "time"}" data-unit="${unit || ""}" data-spark="${payload}">
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        ${defs}
        ${split}
        ${rangeSel}
        <g class="xh" hidden>
          <line class="xh-v" y1="0" y2="${h}"${strokeFx}></line>
          <circle class="xh-dot" r="${wide ? 4.2 : 3}"></circle>
        </g>
      </svg>
      <div class="chart-tip" hidden></div>
    </div>`;
  }

  function rangeBar(low, high, price, lowLabel, highLabel, title) {
    if (low == null || high == null || price == null || high === low) return "";
    const pct = Math.max(0, Math.min(100, ((price - low) / (high - low)) * 100));
    return `<div class="bar-wrap">
      <div class="bar-label"><span>${title}</span><span>${lowLabel} → ${highLabel}</span></div>
      <div class="bar"><b style="width:${pct}%"></b><i style="left:${pct}%"></i></div>
    </div>`;
  }

  function renderSummary(list) {
    const priced = list.filter((r) => globalThis.CarteraDayMoves.regularChangePct(r) != null);
    const moves = globalThis.CarteraDayMoves.countDayMoves(list);
    const avg = priced.length
      ? priced.reduce((s, r) => s + globalThis.CarteraDayMoves.regularChangePct(r), 0) / priced.length
      : null;
    const best = priced.reduce((a, b) => (!a || b.changePct > a.changePct ? b : a), null);
    const worst = priced.reduce((a, b) => (!a || b.changePct < a.changePct ? b : a), null);
    const flatBit = moves.flat
      ? `<div class="sub">${moves.flat} plano${moves.flat === 1 ? "" : "s"}</div>`
      : "";

    els.summary.innerHTML = `
      <article class="card"><div class="label">Suben / bajan</div><div class="value">${moves.up} / ${moves.down}</div>${flatBit}</article>
      <article class="card"><div class="label">Media del día</div><div class="value ${dirClass(avg || 0)}">${signedPct(avg)}</div></article>
      <article class="card"><div class="label">Mejor</div><div class="value up">${best ? `${best.symbol} ${signedPct(best.changePct)}` : "n/d"}</div></article>
      <article class="card"><div class="label">Peor</div><div class="value down">${worst ? `${worst.symbol} ${signedPct(worst.changePct)}` : "n/d"}</div></article>
    `;
  }

  function renderMarkets(list) {
    const byTz = new Map();
    for (const row of list) {
      if (!row.timezone) continue;
      if (!byTz.has(row.timezone)) {
        byTz.set(row.timezone, { session: row.session, exchange: row.exchange, count: 0 });
      }
      byTz.get(row.timezone).count += 1;
      if (row.session) byTz.get(row.timezone).session = row.session;
    }
    if (!byTz.size) {
      els.markets.innerHTML = "";
      return;
    }
    const items = [...byTz.entries()].map(([tz, info]) => {
      const label = tz
        .replace("America/New_York", "EE. UU.")
        .replace("Etc/UTC", "Cripto")
        .replace(/^UTC$/, "Cripto")
        .replace("Europe/", "")
        .replace("_", " ");
      const session = info.session || "out_of_session";
      return `<span class="market">${label} <span class="pill ${sessionClass(session)}">${SESSION_LABEL[session] || session}</span></span>`;
    }).join("");
    els.markets.innerHTML = `<article class="card"><div class="market-row">${items}</div></article>`;
  }

  function pnlHtml(row) {
    const qty = Number(row.quantity);
    const avg = Number(row.avgCost);
    if (!Number.isFinite(qty) || !Number.isFinite(avg) || qty <= 0) return "";
    if (row.price == null) return "";
    const value = qty * row.price;
    const pnl = (row.price - avg) * qty;
    const pnlPct = ((row.price - avg) / avg) * 100;
    return `<p class="pnl ${dirClass(pnlPct)}">Posición: <strong>${nf(value, 2)} ${row.currency || ""}</strong>
      · P&amp;L <strong>${pnl >= 0 ? "+" : ""}${nf(pnl, 2)} (${signedPct(pnlPct)})</strong></p>`;
  }

  function formatCierre(dateKey) {
    if (!dateKey) return "";
    const [year, month, day] = String(dateKey).split("-").map(Number);
    if (!year || !month || !day) return "";
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    const label = new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      timeZone: "UTC"
    }).format(date).replace(".", "");
    return `cierre ${label}`;
  }

  function sparkDateHtml(dateKey) {
    const label = formatCierre(dateKey);
    return label ? `<div class="spark-date">${escapeHtml(label)}</div>` : "";
  }

  function sparkTiny(points, previousClose) {
    const samples = sparkSamples(points);
    const w = 42;
    const h = 16;
    if (samples.length < 2) {
      return `<div class="chart chart-tiny" aria-hidden="true"><svg viewBox="0 0 ${w} ${h}"></svg></div>`;
    }
    const values = samples.map((p) => p.v);
    const min = Math.min(...values, previousClose ?? values[0]);
    const max = Math.max(...values, previousClose ?? values[0]);
    const span = max - min || 1;
    const { x } = sparkXScale(samples, w);
    const y = (v) => h - 1.5 - ((v - min) / span) * (h - 3);
    const lineSamples = samples;
    const d = lineSamples.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.t)} ${y(p.v)}`).join(" ");
    const up = (lineSamples[lineSamples.length - 1].v ?? 0) >= (previousClose ?? lineSamples[0].v);
    const color = up ? "#30d158" : "#ff453a";
    return `<div class="chart chart-tiny" aria-hidden="true"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"></path></svg></div>`;
  }

  function applyHideUs(snap = usSessionMeta, override = null) {
    if (!els.hideUs) return;
    const autoHint = snap.phase === "pre"
      ? "Auto: preapertura EE. UU."
      : snap.phase === "post"
        ? "Auto: postcierre EE. UU."
        : snap.open ? "Auto: mercado EE. UU. abierto" : "Auto: mercado EE. UU. cerrado";
    const action = hideUs ? "Mostrar EE. UU." : "Ocultar EE. UU.";
    const manual = override ? " Manual hasta el próximo cambio de sesión." : "";
    const label = `${action} ${autoHint}.${manual}`;
    els.hideUs.setAttribute("aria-pressed", hideUs ? "true" : "false");
    els.hideUs.setAttribute("aria-label", label);
    els.hideUs.setAttribute("title", label);
    els.hideUs.toggleAttribute("data-manual", !!override);
    els.hideUs.dataset.session = snap.session || "";
    els.app.classList.toggle("hide-us", hideUs);
  }

  function syncHideUs({ render = false } = {}) {
    usSessionMeta = usSessionSnapshot();
    const override = activeHideUsOverride(usSessionMeta);
    const next = override ? override.hide : !usSessionMeta.open;
    const changed = next !== hideUs;
    hideUs = next;
    applyHideUs(usSessionMeta, override);
    if (render && changed) {
      renderAll();
      loadAggRange(aggRange);
    }
  }

  function systemTheme() {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function currentTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return systemTheme();
  }

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    if (els.themeColor) els.themeColor.setAttribute("content", next === "light" ? "#f3f5f8" : "#0b0d10");
    const nextLabel = next === "light" ? "Modo noche" : "Modo día";
    for (const btn of [els.theme, els.themeGate]) {
      if (!btn) continue;
      btn.setAttribute("aria-pressed", next === "light" ? "true" : "false");
      btn.setAttribute("aria-label", nextLabel);
      btn.setAttribute("title", nextLabel);
    }
  }

  function toggleTheme() {
    const next = currentTheme() === "light" ? "dark" : "light";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  function postSortPct(row) {
    const post = row.ext?.kind === "post" ? row.ext.changePct : null;
    const pre = row.ext?.kind === "pre" ? row.ext.changePct : null;
    if (post != null && Number.isFinite(Number(post))) return Number(post);
    if (pre != null && Number.isFinite(Number(pre))) return Number(pre);
    return -Infinity;
  }

  function renderPostList() {
    if (!els.postList) return;
    const catsOpen = categoryOpen();
    const list = rows
      .filter((row) => !row.missing && !isSecondaryList(row) && isUsListing(row) && (catsOpen || categoryFilter.has(categoryId(row))))
      .sort((a, b) => postSortPct(b) - postSortPct(a));
    if (!list.length) {
      els.postList.innerHTML = '<div class="state">No hay valores USA para esta vista.</div>';
      return;
    }
    els.postList.innerHTML = list.map((row) => {
      const ext = row.ext;
      const extBlock = ext && ext.price != null
        ? `<div class="post-ext"><span class="kind">${ext.kind === "pre" ? "Pre" : "Post"}</span><span class="${dirClass(ext.changePct)}">${signedPct(ext.changePct)}</span><div class="${dirClass(ext.changePct)}">${nf(ext.price, priceDigits(ext.price))}</div></div>`
        : `<div class="post-ext"><span class="kind">—</span></div>`;
      return `<article class="post-row">
        <div>
          <div class="sym">${row.symbol}${categoryTag(row)}</div>
          <div class="name">${escapeHtml(row.name || "")}</div>
        </div>
        <div class="post-price">${row.price != null ? nf(row.price, priceDigits(row.price)) : "n/d"}</div>
        ${extBlock}
      </article>`;
    }).join("");
  }

  function applyPostView() {
    if (!els.app) return;
    els.app.classList.toggle("post-view", postView && !newsView);
    if (els.postBtn) {
      els.postBtn.setAttribute("aria-pressed", postView ? "true" : "false");
      els.postBtn.setAttribute("aria-label", postView ? "Cerrar vista Post" : "Vista Post");
      els.postBtn.setAttribute("title", postView ? "Cerrar vista Post" : "Vista Post");
    }
    if (els.postPanel) els.postPanel.hidden = !(postView && !newsView);
    if (postView && !newsView) renderPostList();
  }

  function applyView() {
    els.app.classList.toggle("dense", denseView);
    els.view.setAttribute("aria-pressed", denseView ? "true" : "false");
    els.view.setAttribute("aria-label", denseView ? "Vista detallada" : "Vista compacta");
    els.view.setAttribute("title", denseView ? "Vista detallada" : "Vista compacta");
    const denseIcon = els.view.querySelector(".icon-dense");
    const listIcon = els.view.querySelector(".icon-list");
    if (denseIcon) denseIcon.toggleAttribute("hidden", denseView);
    if (listIcon) listIcon.toggleAttribute("hidden", !denseView);
  }

  function renderAggRowHtml() {
    const universe = aggUniverse();
    if (!universe.length) return "";
    const day = aggDayView();
    const view = aggView.range === "1d" || !aggView.range ? day : aggView;
    const open = expanded.has(AGG_ID);
    const klass = dirClass(day.changePct || 0);
    const miniSpark = day.spark;
    const tip = view.range === "1d" ? "full" : rangeTipMode(view.range);
    const chart = view.loading
      ? `<p class="note">Cargando evolución de la cartera…</p>`
      : view.spark.length < 2
        ? `<p class="note">No hay suficientes series para este periodo.</p>`
        : chartHtml(view.spark, 0, true, "", tip, "pct");
    const details = `
      <button type="button" class="lookup-close row-close" data-close-row aria-label="Cerrar">✕</button>
      <div class="chart-col chart-col-wide">
        ${rangeChipsHtml(view.range, "data-agg-range")}
        ${chart}
        ${rangePctHtml(view)}
      </div>
      <p class="agg-note">${escapeHtml(view.note || day.note || "Pesos iguales")}</p>
    `;
    return `<article class="row agg-row ${open ? "open" : ""}" data-symbol="${AGG_ID}">
      <div class="row-main">
        <div>
          <div class="sym">Cartera (media)</div>
          <div class="name">${escapeHtml(view.note || "Media de los valores visibles")}</div>
        </div>
        <div>
          ${chartHtml(miniSpark, 0, false, "", "time", "pct")}
        </div>
        <div class="right">
          <div class="badge ${klass}">${day.loading ? "…" : signedPct(day.changePct)}</div>
        </div>
      </div>
      <div class="details">${details}</div>
    </article>`;
  }

  function rowHtml(row) {
    if (denseView) {
      if (row.missing) {
        return `<article class="row" data-symbol="${row.symbol}">
          <div class="row-main">
            <div class="tile-top"><div class="sym">${row.symbol}</div><div class="price">n/d</div></div>
            <div class="tile-bottom"><div></div><div class="badge flat">Sin datos</div></div>
          </div>
        </article>`;
      }
      const klass = dirClass(row.changePct || 0);
      return `<article class="row" data-symbol="${row.symbol}">
        <div class="row-main">
          <div class="tile-top">
            <div class="tile-id">
              <div class="sym">${row.symbol}${categoryTag(row)}</div>
              ${benchHtml(row)}
              ${extHtml(row)}
            </div>
            <div class="price">${nf(row.price, priceDigits(row.price))}</div>
          </div>
          <div class="tile-bottom">
            <div>
              ${sparkTiny(row.spark, row.previousClose)}
              ${sparkDateHtml(row.sparkSessionDate)}
            </div>
            <div class="badge ${klass}">${signedPct(row.changePct)}</div>
          </div>
        </div>
      </article>`;
    }

    const open = expanded.has(row.symbol);
    if (row.missing) {
      return `<article class="row ${open ? "open" : ""}" data-symbol="${row.symbol}">
        <div class="row-main">
          <div><div class="sym">${row.symbol}${categoryTag(row)}</div>
          <div class="name">${row.name}</div></div>
          <div></div>
          <div class="right"><div class="price">n/d</div><div class="badge flat">Sin datos</div></div>
        </div>
        <div class="details"><p class="error">${row.error || "Ticker no resuelto."} ${row.note || ""}</p></div>
      </article>`;
    }

    const klass = dirClass(row.changePct || 0);
    const view = rowChartView(row);
    const delayed = String(row.updateMode || "").includes("delayed");
    const volTxt = row.relVolume != null ? `Vol. ${nf(row.relVolume, 2)}× media 10d` : (row.volume != null ? `Vol. ${nf(row.volume, 0)}` : "");
    const details = `
      <button type="button" class="lookup-close row-close" data-close-row aria-label="Cerrar">✕</button>
      <div class="chart-col chart-col-wide">
        ${rangeChipsHtml(view.range)}
        ${chartHtml(view.spark, view.previousClose, true, row.currency, view.range === "1d" && view.sessionDate ? "full" : view.tip)}
        ${view.range === "1d" ? sparkDateHtml(view.sessionDate) : ""}
        ${rangePctHtml(view)}
      </div>
      <div class="stats">
        ${rangeBar(row.dayLow, row.dayHigh, row.price, nf(row.dayLow ?? 0, priceDigits(row.dayLow || 0)), nf(row.dayHigh ?? 0, priceDigits(row.dayHigh || 0)), "Rango del día")}
        ${rangeBar(row.weekLow, row.weekHigh, row.price, nf(row.weekLow ?? 0, priceDigits(row.weekLow || 0)), nf(row.weekHigh ?? 0, priceDigits(row.weekHigh || 0)), "52 semanas")}
      </div>
      <p class="note">${row.session ? SESSION_LABEL[row.session] || row.session : "Sesión n/d"}
        · ${row.exchange || ""} · ${delayed ? "Retraso ~15 min" : (row.updateMode === "streaming" ? "Streaming" : row.source)}
        ${volTxt ? ` · ${volTxt}` : ""}</p>
      ${pnlHtml(row)}
      ${row.note ? `<p class="note">${row.note}</p>` : ""}
      ${row.usedSnapshot ? '<p class="note">Precio del snapshot de GitHub Actions (la fuente en vivo no respondió para este ticker).</p>' : ""}
    `;

    return `<article class="row ${open ? "open" : ""}" data-symbol="${row.symbol}">
      <div class="row-main">
        <div>
          <div class="sym">${row.symbol}${categoryTag(row)}</div>
          ${benchHtml(row)}
          <div class="name">${row.name}</div>
        </div>
        <div>
          ${chartHtml(row.spark, row.previousClose, false, row.currency, row.sparkSessionDate ? "full" : "time")}
          ${sparkDateHtml(row.sparkSessionDate)}
        </div>
        <div class="right">
          <div class="price">${nf(row.price, priceDigits(row.price))}<span class="ccy">${row.currency || ""}</span></div>
          <div class="badge ${klass}">${signedPct(row.changePct)}</div>
          ${extHtml(row)}
        </div>
      </div>
      <div class="details">${details}</div>
    </article>`;
  }

  function applySecondaryOpen() {
    if (!els.secondaryWrap || !els.secondaryToggle || !els.secondaryList) return;
    els.secondaryToggle.setAttribute("aria-expanded", secondaryOpen ? "true" : "false");
    els.secondaryWrap.classList.toggle("open", secondaryOpen);
    els.secondaryList.hidden = !secondaryOpen;
  }

  function renderSecondaryList() {
    if (!els.secondaryWrap || !els.secondaryList) return;
    const scoped = scopedRows("secondary");
    if (!scoped.length) {
      els.secondaryWrap.hidden = true;
      els.secondaryList.innerHTML = "";
      return;
    }
    const list = visibleRows("secondary");
    els.secondaryWrap.hidden = false;
    if (els.secondaryMeta) {
      els.secondaryMeta.textContent = list.length === 1 ? "1 valor" : `${list.length} valores`;
    }
    applySecondaryOpen();
    if (!secondaryOpen) {
      els.secondaryList.innerHTML = "";
      return;
    }
    if (!list.length) {
      els.secondaryList.innerHTML = '<div class="state">No hay valores para este filtro.</div>';
      return;
    }
    els.secondaryList.innerHTML = list.map(rowHtml).join("");
  }

  function renderList() {
    const list = visibleRows();
    const aggHtml = renderAggRowHtml();
    if (!list.length) {
      els.list.innerHTML = aggHtml
        ? `${aggHtml}<div class="state">No hay valores para este filtro.</div>`
        : '<div class="state">No hay valores para este filtro.</div>';
      renderSecondaryList();
      return;
    }
    els.list.innerHTML = aggHtml + list.map(rowHtml).join("");
    renderSecondaryList();
  }

  function renderChips() {
    const moves = globalThis.CarteraDayMoves.countDayMoves(scopedRows());
    if (filter === "flat" && !moves.flat) filter = "all";
    const filterItems = FILTERS.map((item) => {
      if (item.id === "up") return { id: "up", label: `Suben ${moves.up}` };
      if (item.id === "down") return { id: "down", label: `Bajan ${moves.down}` };
      return item;
    });
    if (moves.flat) filterItems.push({ id: "flat", label: `Planos ${moves.flat}` });
    els.filters.innerHTML = filterItems.map((item) =>
      `<button class="chip ${filter === item.id ? "active" : ""}" data-filter="${item.id}" type="button">${item.label}</button>`
    ).join("");
    if (els.cats) {
      const allOn = allCategoriesOn() || categoryFilter.size === 0;
      els.cats.innerHTML = [
        `<button class="chip ${allOn ? "active" : ""}" data-cat="all" type="button" aria-pressed="${allOn}">Todas</button>`,
        ...CATEGORY_IDS.map((id) => {
          const on = allOn || categoryFilter.has(id);
          return `<button class="chip ${!allOn && on ? "active" : ""}" data-cat="${id}" type="button" aria-pressed="${!allOn && on}">${id}</button>`;
        })
      ].join("");
    }
    els.sorts.innerHTML = SORTS.map((item) => {
      const active = sort === item.id;
      const arrow = active ? (sortDir === "asc" ? "↑" : "↓") : "";
      return `<button class="chip ${active ? "active" : ""}" data-sort="${item.id}" type="button">${item.label}${arrow ? `<span class="dir">${arrow}</span>` : ""}</button>`;
    }).join("");
  }

  function renderAll() {
    renderChips();
    const scoped = scopedRows();
    renderSummary(scoped);
    renderMarkets(scoped);
    renderList();
    renderPostList();
  }

  function setStatus(message) {
    if (newsView) {
      quoteStatus = message;
      return;
    }
    quoteStatus = message;
    els.status.textContent = message;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function normalizeNews(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      if (!item || typeof item !== "object") return null;
      const fecha = String(item.fecha || "").trim();
      const ticker = String(item.ticker || "").trim();
      const tipo = item.tipo === "duro" || item.tipo === "soft" ? item.tipo : "";
      const titular = String(item.titular || "").trim();
      const url = String(item.url || "").trim();
      const porque = String(item.porque || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !ticker || !tipo || !titular || !porque) return null;
      if (!/^https:\/\//i.test(url)) return null;
      const fuente = String(item.fuente || "").trim();
      const idiomaRaw = String(item.idioma || "").trim().toUpperCase();
      const idioma = /^[A-Z]{2,3}$/.test(idiomaRaw) ? idiomaRaw : "";
      return { fecha, ticker, tipo, titular, url, porque, fuente, idioma };
    }).filter(Boolean).sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
      return a.ticker.localeCompare(b.ticker, "es");
    });
  }

  function newsTickers() {
    return [...new Set(newsItems.map((item) => item.ticker))].sort((a, b) => a.localeCompare(b, "es"));
  }

  function newsLangs() {
    return [...new Set(newsItems.map((item) => item.idioma).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  }

  function renderNews() {
    if (!els.newsList || !els.newsChips) return;
    const tickers = newsTickers();
    const langs = newsLangs();
    if (newsTicker !== "all" && !tickers.includes(newsTicker)) newsTicker = "all";
    if (newsLang !== "all" && !langs.includes(newsLang)) newsLang = "all";
    els.newsChips.innerHTML = [
      `<button class="chip ${newsTicker === "all" ? "active" : ""}" type="button" data-news-ticker="all">Todos</button>`,
      ...tickers.map((ticker) => (
        `<button class="chip ${newsTicker === ticker ? "active" : ""}" type="button" data-news-ticker="${escapeHtml(ticker)}">${escapeHtml(ticker)}</button>`
      ))
    ].join("");
    if (els.newsLangChips) {
      if (!langs.length) {
        els.newsLangChips.innerHTML = "";
        els.newsLangChips.hidden = true;
      } else {
        els.newsLangChips.hidden = false;
        els.newsLangChips.innerHTML = [
          `<button class="chip ${newsLang === "all" ? "active" : ""}" type="button" data-news-lang="all">Todos</button>`,
          ...langs.map((lang) => (
            `<button class="chip ${newsLang === lang ? "active" : ""}" type="button" data-news-lang="${escapeHtml(lang)}">${escapeHtml(lang)}</button>`
          ))
        ].join("");
      }
    }
    const list = newsItems.filter((item) => {
      if (newsTicker !== "all" && item.ticker !== newsTicker) return false;
      if (newsLang !== "all" && item.idioma !== newsLang) return false;
      return true;
    });
    if (!list.length) {
      els.newsList.innerHTML = '<div class="state">No hay noticias para este filtro.</div>';
      return;
    }
    els.newsList.innerHTML = list.map((item) => {
      const tipoLabel = item.tipo === "duro" ? "🔴 Duro" : "🟡 Soft";
      const fechaTxt = `${item.fecha.slice(8, 10)}/${item.fecha.slice(5, 7)}/${item.fecha.slice(2, 4)}`;
      const sourceBits = [item.fuente, item.idioma].filter(Boolean);
      const source = sourceBits.length
        ? `<div class="news-source">${escapeHtml(sourceBits.join(" · "))}</div>`
        : "";
      return `<a class="news-item" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
        <div class="news-meta">
          <span class="news-date">${escapeHtml(fechaTxt)}</span>
          <span class="news-ticker">${escapeHtml(item.ticker)}</span>
          <span class="news-tipo ${item.tipo}">${tipoLabel}</span>
        </div>
        <div class="titular">${escapeHtml(item.titular)}</div>
        ${source}
        <p class="porque">${escapeHtml(item.porque)}</p>
      </a>`;
    }).join("");
  }

  function applyNewsView() {
    newsView = location.hash === NEWS_HASH;
    els.app.classList.toggle("news-view", newsView);
    if (els.newsBtn) {
      els.newsBtn.setAttribute("aria-pressed", newsView ? "true" : "false");
      els.newsBtn.setAttribute("aria-label", newsView ? "Volver a la cartera" : "Noticias interesantes");
      els.newsBtn.setAttribute("title", newsView ? "Volver a la cartera" : "Noticias interesantes");
    }
    if (els.newsPanel) els.newsPanel.hidden = !newsView;
    if (newsView && els.postPanel) els.postPanel.hidden = true;
    if (newsView) {
      els.status.textContent = "Noticias interesantes (solo públicas).";
      if (els.delay) els.delay.textContent = "Sin cantidades ni precios. Cada ficha abre la fuente en una pestaña nueva.";
      if (!newsItems.length) loadNews();
      else renderNews();
    } else if (quoteStatus) {
      els.status.textContent = quoteStatus;
    }
    if (!newsView) applyPostView();
  }

  function toggleNewsView() {
    if (location.hash === NEWS_HASH) {
      history.pushState(null, "", `${location.pathname}${location.search}`);
    } else {
      location.hash = "noticias";
    }
    applyNewsView();
  }

  async function refresh({ silent = false } = {}) {
    syncHideUs();
    if (!silent) setStatus("Actualizando cotizaciones…");
    els.refresh.disabled = true;
    try {
      let tvMap = null;
      let yahooMap = null;
      liveSource = "snapshot";
      if (preferredSource === "yahoo") {
        try {
          yahooMap = await fetchYahooLive(config.positions);
          liveSource = "yahoo";
          lastLiveAt = new Date();
        } catch (error) {
          console.warn("Yahoo falló, usando TradingView", error);
          try {
            const tickers = config.positions.map((p) => p.tv).filter(Boolean);
            tvMap = await fetchTradingView(tickers);
            liveSource = "tv-fallback";
            lastLiveAt = new Date();
          } catch (tvError) {
            console.warn("TradingView también falló", tvError);
          }
        }
      } else {
        try {
          const tickers = config.positions.map((p) => p.tv).filter(Boolean);
          tvMap = await fetchTradingView(tickers);
          liveSource = "tradingview";
          lastLiveAt = new Date();
        } catch (error) {
          console.warn("TradingView falló, usando snapshot", error);
        }
        const tvMiss = config.positions.filter((p) => !p.tv || !tvMap?.[p.tv] || tvMap[p.tv].close == null);
        if (tvMiss.length) {
          try {
            yahooMap = await fetchYahooLive(tvMiss);
          } catch (gapError) {
            console.warn("Yahoo para tickers sin TradingView falló", gapError);
          }
        }
      }

      rows = config.positions.map((position) => mergeQuote(position, tvMap, yahooMap));
      syncHideUs();
      const failed = rows.filter((r) => r.missing).map((r) => r.symbol);
      const when = lastLiveAt
        ? dt(lastLiveAt, { dateStyle: "short", timeStyle: "medium" })
        : (snapshot.updatedAt ? dt(new Date(snapshot.updatedAt), { dateStyle: "short", timeStyle: "short" }) : "n/d");
      const snapWhen = snapshot.updatedAt
        ? dt(new Date(snapshot.updatedAt), { dateStyle: "short", timeStyle: "short" })
        : "n/d";

      const sparkFresh = sparkCache.at && (Date.now() - sparkCache.at < SPARK_TTL_MS);
      if (liveSource === "yahoo" && yahooMap) {
        sparkCache = { at: Date.now(), map: yahooMap };
        rows = rows.map((row) => attachSpark(row, yahooMap));
      } else if (yahooMap && Object.keys(yahooMap).length) {
        rows = rows.map((row) => attachSpark(row, yahooMap));
      } else if (sparkFresh) {
        rows = rows.map((row) => attachSpark(row, sparkCache.map));
      }
      rows = await enrichUsExtended(rows);
      rows = await fillPriorSessionSparks(rows);

      function delayBase() {
        if (liveSource === "yahoo") {
          setStatus(`Última actualización (Madrid): ${when}. Fuente en vivo: Yahoo Finance (vía Jina).`);
          return "Yahoo gratuito suele ir con ~15 min de retraso (también en EE. UU.).";
        }
        if (liveSource === "tv-fallback") {
          setStatus(`Última actualización (Madrid): ${when}. Yahoo no respondió; fuente en vivo: TradingView.`);
          return "Reintento automático a TradingView (~15 min de retraso).";
        }
        if (liveSource === "tradingview") {
          setStatus(`Última actualización (Madrid): ${when}. Fuente en vivo: TradingView.`);
          return "Fuente en vivo TradingView (~15 min de retraso).";
        }
        setStatus(`Sin fuente en vivo. Mostrando snapshot de GitHub Actions (${snapWhen}, hora Madrid).`);
        return "El snapshot se genera periódicamente. Revisa la conexión e inténtalo de nuevo con Actualizar.";
      }

      function applySparkNote(base) {
        const liveN = rows.filter((r) => r.sparkSource === "yahoo-live").length;
        const snapN = rows.filter((r) => r.sparkSource === "snapshot").length;
        let note = base;
        if (liveN) {
          const sparkWhen = sparkCache.at
            ? dt(new Date(sparkCache.at), { timeStyle: "short" })
            : when;
          note += ` Gráficos intradía: Yahoo ${sparkWhen} (Madrid).`;
        } else if (snapN) {
          note += ` Gráficos: snapshot ${snapWhen} (sesión de hoy).`;
        } else {
          note += " Gráficos: esperando serie de hoy (no se usa la curva de ayer).";
        }
        if (failed.length) note += ` Sin cotización: ${failed.join(", ")}.`;
        if (!newsView) els.delay.textContent = note;
      }

      applySparkNote(delayBase());
      renderSourceButtons();
      await restoreOpenRowCharts();
      renderAll();
      loadAggRange(aggRange);
      const benchP = refreshBenchmarks(yahooMap, tvMap);

      const needSpark = liveSource !== "yahoo" && (!silent || !sparkFresh);
      if (needSpark) {
        try {
          const map = await fetchSparkLive(config.positions);
          sparkCache = { at: Date.now(), map };
          rows = rows.map((row) => attachSpark(row, map));
          rows = await enrichUsExtended(rows);
          rows = await fillPriorSessionSparks(rows);
        } catch (sparkError) {
          console.warn("Serie intradía en vivo falló", sparkError);
          rows = rows.map((row) => attachSpark(row, {}));
          rows = await enrichUsExtended(rows);
          rows = await fillPriorSessionSparks(rows);
        }
        applySparkNote(delayBase());
        await restoreOpenRowCharts();
        renderAll();
        loadAggRange(aggRange);
      }
      await benchP;
    } catch (error) {
      setStatus(`Error al cargar la cartera. ${error.message}`);
      els.list.innerHTML = '<div class="state">No se pudieron cargar los datos. Toca Actualizar.</div>';
    } finally {
      els.refresh.disabled = false;
    }
  }

  function applyAutoRefresh() {
    const on = els.auto.checked;
    localStorage.setItem(AUTO_KEY, on ? "on" : "off");
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    if (on) {
      autoTimer = setInterval(() => refresh({ silent: true }), 60_000);
    }
  }

  els.filters.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    filter = btn.dataset.filter;
    renderAll();
    loadAggRange(aggRange);
  });

  function loadCategoryPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(CAT_FILTER_KEY) || "null");
      if (!Array.isArray(saved)) return;
      const next = saved.filter((id) => CATEGORY_IDS.includes(id));
      categoryFilter = new Set(next.length ? next : CATEGORY_IDS);
    } catch {
      categoryFilter = new Set(CATEGORY_IDS);
    }
  }

  function saveCategoryPrefs() {
    const ids = allCategoriesOn() || categoryFilter.size === 0
      ? CATEGORY_IDS
      : CATEGORY_IDS.filter((id) => categoryFilter.has(id));
    localStorage.setItem(CAT_FILTER_KEY, JSON.stringify(ids));
  }

  if (els.cats) {
    els.cats.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-cat]");
      if (!btn) return;
      const id = btn.dataset.cat;
      if (id === "all") {
        categoryFilter = new Set(CATEGORY_IDS);
      } else if (CATEGORY_IDS.includes(id)) {
        if (allCategoriesOn() || categoryFilter.size === 0) {
          categoryFilter = new Set([id]);
        } else if (categoryFilter.has(id)) {
          categoryFilter.delete(id);
          if (categoryFilter.size === 0) categoryFilter = new Set(CATEGORY_IDS);
        } else {
          categoryFilter.add(id);
          if (allCategoriesOn()) categoryFilter = new Set(CATEGORY_IDS);
        }
      }
      saveCategoryPrefs();
      renderAll();
      loadAggRange(aggRange);
    });
  }

  function loadSortPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(SORT_KEY) || "null");
      if (saved && SORTS.some((item) => item.id === saved.key) && (saved.dir === "asc" || saved.dir === "desc")) {
        sort = saved.key;
        sortDir = saved.dir;
      }
    } catch {}
  }

  function saveSortPrefs() {
    localStorage.setItem(SORT_KEY, JSON.stringify({ key: sort, dir: sortDir }));
  }

  function renderSourceButtons() {
    document.querySelectorAll(".source-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.source === preferredSource);
    });
  }

  els.sorts.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-sort]");
    if (!btn) return;
    const next = btn.dataset.sort;
    if (sort === next) {
      sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
      sort = next;
      sortDir = SORT_DEFAULT_DIR[next] || "asc";
    }
    saveSortPrefs();
    renderAll();
  });

  let lookupTimer = null;
  let lookupSeq = 0;
  let lookupPick = null;
  let lookupRange = "1d";

  function hideLookupSuggest() {
    if (!els.lookupSuggest) return;
    els.lookupSuggest.hidden = true;
    els.lookupSuggest.innerHTML = "";
    if (els.lookupInput) els.lookupInput.setAttribute("aria-expanded", "false");
  }

  function renderLookupSuggest(quotes) {
    if (!els.lookupSuggest) return;
    if (!quotes.length) {
      hideLookupSuggest();
      return;
    }
    els.lookupSuggest.hidden = false;
    els.lookupInput.setAttribute("aria-expanded", "true");
    els.lookupSuggest.innerHTML = quotes.slice(0, 8).map((item) => {
      const name = item.shortname || item.longname || item.exchDisp || "";
      return `<li role="none"><button type="button" role="option" data-symbol="${escapeHtml(item.symbol)}" data-name="${escapeHtml(item.shortname || item.longname || "")}" data-type="${escapeHtml(item.quoteType || "")}">
        <span class="lookup-sym">${escapeHtml(item.symbol)}</span>
        ${name ? `<span class="lookup-name">${escapeHtml(name)}</span>` : ""}
      </button></li>`;
    }).join("");
  }

  async function runLookupSearch(query) {
    const q = String(query || "").trim();
    if (q.length < 1) {
      hideLookupSuggest();
      return;
    }
    const seq = ++lookupSeq;
    try {
      const quotes = await fetchYahooSearch(q);
      if (seq !== lookupSeq) return;
      renderLookupSuggest(quotes);
      if (!quotes.length && els.lookupHint) {
        els.lookupHint.textContent = "Sin sugerencias. Escribe el símbolo exacto y pulsa Intro.";
      }
    } catch {
      if (seq !== lookupSeq) return;
      hideLookupSuggest();
      if (els.lookupHint) {
        els.lookupHint.textContent = "La búsqueda no respondió. Escribe el símbolo exacto y pulsa Intro.";
      }
    }
  }

  function closeLookupSheet() {
    if (!els.lookupSheet) return;
    els.lookupSheet.hidden = true;
    document.body.style.overflow = "";
    lookupPick = null;
  }

  function renderLookupCard(pick, quoted, rangeId, error) {
    if (!els.lookupBody) return;
    const name = pick.name || quoted?.name || pick.symbol;
    const metrics = quoted ? rangeMetrics(quoted, rangeId) : { price: null, changePct: null, previousClose: null };
    const klass = dirClass(metrics.changePct || 0);
    const sessionDate = rangeId === "1d" ? quoted?.sparkSessionDate : null;
    const body = error
      ? `<p class="lookup-error">${escapeHtml(error)}</p>`
      : `${chartHtml(quoted?.spark || [], metrics.previousClose, true, quoted?.currency || "", sessionDate ? "full" : rangeTipMode(rangeId))}
        ${sparkDateHtml(sessionDate)}
        <p class="note">${quoted?.exchange || ""} · ${quoted?.currency || ""}</p>`;
    els.lookupBody.innerHTML = `
      <div class="lookup-head">
        <div class="sym" id="lookupTitle">${escapeHtml(pick.symbol)}</div>
        <div class="name">${escapeHtml(name)}</div>
      </div>
      <div class="lookup-price-row">
        <div class="price">${metrics.price == null ? "n/d" : `${nf(metrics.price, priceDigits(metrics.price))}<span class="ccy">${escapeHtml(quoted?.currency || "")}</span>`}</div>
        <div class="badge ${klass}">${signedPct(metrics.changePct)}</div>
      </div>
      ${rangeChipsHtml(rangeId, "data-lookup-range")}
      ${body}
    `;
  }

  async function openLookup(pick) {
    if (!pick?.symbol || !els.lookupSheet) return;
    lookupPick = {
      symbol: String(pick.symbol).trim(),
      name: pick.name || pick.shortname || pick.longname || "",
      quoteType: pick.quoteType || pick.type || ""
    };
    lookupRange = "1d";
    hideLookupSuggest();
    els.lookupSheet.hidden = false;
    document.body.style.overflow = "hidden";
    await loadLookupRange(lookupRange);
  }

  async function loadLookupRange(rangeId) {
    if (!lookupPick) return;
    lookupRange = rangeId;
    const spec = chartRangeSpec(rangeId, lookupPick);
    renderLookupCard(lookupPick, null, rangeId, "");
    const loading = document.createElement("p");
    loading.className = "note";
    loading.textContent = "Cargando…";
    const ranges = els.lookupBody.querySelector(".lookup-ranges");
    if (ranges) ranges.insertAdjacentElement("afterend", loading);
    try {
      let quoted;
      if (rangeId === "1d" && !isCryptoQuote(lookupPick)) {
        quoted = await fetchYahooChart(lookupPick.symbol, { range: "5d", interval: "5m", includePrePost: false, keepAll: true });
        if (!quoted) throw new Error("Sin datos");
        const session = extractLastRegularSession(quoted.spark, quoted.timezone, quoted);
        if (session?.spark?.length >= 2) quoted = applyPriorSession(quoted, session);
      } else {
        quoted = await fetchYahooChart(lookupPick.symbol, spec);
      }
      if (!quoted) throw new Error("Sin datos");
      if (!lookupPick.name && quoted.name) lookupPick.name = quoted.name;
      renderLookupCard(lookupPick, quoted, rangeId, "");
    } catch (error) {
      renderLookupCard(lookupPick, null, rangeId, `No se pudo cargar ${lookupPick.symbol}. ${error.message || ""}`);
    }
  }

  if (els.lookupInput) {
    els.lookupInput.addEventListener("input", () => {
      const q = els.lookupInput.value;
      clearTimeout(lookupTimer);
      lookupTimer = setTimeout(() => runLookupSearch(q), 280);
    });
    els.lookupInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const first = els.lookupSuggest?.querySelector("[data-symbol]");
      const symbol = first?.dataset.symbol || els.lookupInput.value.trim();
      if (symbol) openLookup({ symbol, name: first?.dataset.name || "", quoteType: first?.dataset.type || "" });
    });
  }

  if (els.lookupSuggest) {
    els.lookupSuggest.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-symbol]");
      if (!btn) return;
      openLookup({ symbol: btn.dataset.symbol, name: btn.dataset.name, quoteType: btn.dataset.type });
    });
  }

  if (els.lookupClose) els.lookupClose.addEventListener("click", closeLookupSheet);
  if (els.lookupSheet) {
    els.lookupSheet.addEventListener("click", (event) => {
      if (event.target === els.lookupSheet) closeLookupSheet();
    });
    els.lookupBody?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-lookup-range]");
      if (!btn) return;
      loadLookupRange(btn.dataset.lookupRange);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.lookupSheet && !els.lookupSheet.hidden) closeLookupSheet();
  });

  let compareTimer = null;
  let compareSeq = 0;
  let compareLoadSeq = 0;
  let compareSymbols = [];
  let compareRange = "1d";
  let compareSeries = [];

  function loadComparePrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(COMPARE_KEY) || "null");
      const list = Array.isArray(saved?.symbols) ? saved.symbols : [];
      compareSymbols = list
        .map((item) => {
          const symbol = String(item?.symbol || item || "").trim();
          if (!symbol) return null;
          return {
            symbol,
            name: String(item?.name || ""),
            quoteType: String(item?.quoteType || item?.type || "")
          };
        })
        .filter(Boolean)
        .slice(0, COMPARE_MAX);
      const rangeId = String(saved?.range || "1d");
      compareRange = CHART_RANGES.some((item) => item.id === rangeId) ? rangeId : "1d";
    } catch {
      compareSymbols = [];
      compareRange = "1d";
    }
  }

  function saveComparePrefs() {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify({
        symbols: compareSymbols.map((item) => ({
          symbol: item.symbol,
          name: item.name || "",
          quoteType: item.quoteType || ""
        })),
        range: compareRange
      }));
    } catch {}
  }

  function hideCompareSuggest() {
    if (!els.compareSuggest) return;
    els.compareSuggest.hidden = true;
    els.compareSuggest.innerHTML = "";
    if (els.compareInput) els.compareInput.setAttribute("aria-expanded", "false");
  }

  function renderCompareSuggest(quotes) {
    if (!els.compareSuggest) return;
    if (!quotes.length) {
      hideCompareSuggest();
      return;
    }
    els.compareSuggest.hidden = false;
    els.compareInput.setAttribute("aria-expanded", "true");
    els.compareSuggest.innerHTML = quotes.slice(0, 8).map((item) => {
      const name = item.shortname || item.longname || item.exchDisp || "";
      return `<li role="none"><button type="button" role="option" data-symbol="${escapeHtml(item.symbol)}" data-name="${escapeHtml(item.shortname || item.longname || "")}" data-type="${escapeHtml(item.quoteType || "")}">
        <span class="lookup-sym">${escapeHtml(item.symbol)}</span>
        ${name ? `<span class="lookup-name">${escapeHtml(name)}</span>` : ""}
      </button></li>`;
    }).join("");
  }

  async function runCompareSearch(query) {
    const q = String(query || "").trim();
    if (q.length < 1) {
      hideCompareSuggest();
      return;
    }
    const seq = ++compareSeq;
    try {
      const quotes = await fetchYahooSearch(q);
      if (seq !== compareSeq) return;
      renderCompareSuggest(quotes);
      if (!quotes.length && els.compareHint) {
        els.compareHint.textContent = "Sin sugerencias. Escribe el símbolo exacto y pulsa Intro.";
      }
    } catch {
      if (seq !== compareSeq) return;
      hideCompareSuggest();
      if (els.compareHint) {
        els.compareHint.textContent = "La búsqueda no respondió. Escribe el símbolo exacto y pulsa Intro.";
      }
    }
  }

  function compareBucket(tSec, rangeId) {
    const parts = tzParts(new Date(Number(tSec) * 1000), TZ);
    if (rangeId === "1d") {
      const minute = Math.floor(parts.minute / 5) * 5;
      return zonedLocalToUnixSec(parts.year, parts.month, parts.day, parts.hour, minute, TZ);
    }
    if (rangeId === "5d") {
      const minute = Math.floor(parts.minute / 15) * 15;
      return zonedLocalToUnixSec(parts.year, parts.month, parts.day, parts.hour, minute, TZ);
    }
    return zonedLocalToUnixSec(parts.year, parts.month, parts.day, 0, 0, TZ);
  }

  function alignCompareSeries(items, rangeId) {
    const maps = items.map((item, index) => {
      const samples = sparkSamples(item.spark);
      const first = samples[0]?.v;
      const map = new Map();
      if (first && samples.length >= 2) {
        for (const point of samples) {
          const t = compareBucket(point.t, rangeId);
          map.set(t, ((point.v - first) / first) * 100);
        }
      }
      return {
        symbol: item.symbol,
        color: COMPARE_COLORS[index % COMPARE_COLORS.length],
        map,
        error: item.error || ""
      };
    });
    const times = [...new Set(maps.flatMap((item) => [...item.map.keys()]))].sort((a, b) => a - b);
    return {
      times,
      series: maps.map((item) => {
        const values = [];
        let last = null;
        for (const t of times) {
          if (item.map.has(t)) last = item.map.get(t);
          values.push(last);
        }
        const own = values.filter((v) => v != null);
        return {
          symbol: item.symbol,
          color: item.color,
          values,
          lastPct: own.length ? own[own.length - 1] : null,
          error: item.error
        };
      })
    };
  }

  function renderCompareChips() {
    if (!els.compareChips) return;
    els.compareChips.innerHTML = compareSymbols.map((item, index) => {
      const color = COMPARE_COLORS[index % COMPARE_COLORS.length];
      return `<span class="compare-chip" style="--cmp:${color}">
        <i class="dot" aria-hidden="true"></i>
        ${escapeHtml(item.symbol)}
        <button type="button" class="compare-chip-x" data-compare-remove="${escapeHtml(item.symbol)}" aria-label="Quitar ${escapeHtml(item.symbol)}">✕</button>
      </span>`;
    }).join("");
    if (els.compareInput) {
      els.compareInput.disabled = compareSymbols.length >= COMPARE_MAX;
      els.compareInput.placeholder = compareSymbols.length >= COMPARE_MAX
        ? "Máximo 6 acciones"
        : "Añadir ticker (p. ej. MSFT)";
    }
  }

  function compareChartHtml(aligned, rangeId) {
    const w = WIDE_CHART_W;
    const h = WIDE_CHART_H;
    const times = aligned.times || [];
    const series = aligned.series || [];
    if (times.length < 2 || !series.some((item) => item.values.filter((v) => v != null).length >= 2)) {
      return `<div class="chart chart-wide chart-compare" aria-hidden="true"><svg viewBox="0 0 ${w} ${h}"></svg></div>
        <p class="note compare-status">No hay suficientes datos para comparar este periodo.</p>`;
    }
    const nums = series.flatMap((item) => item.values.filter((v) => v != null));
    const min = Math.min(0, ...nums);
    const max = Math.max(0, ...nums);
    const span = max - min || 1;
    const t0 = times[0];
    const t1 = times[times.length - 1];
    const spanT = t1 - t0 || 1;
    const x = (t) => 1 + ((t - t0) / spanT) * (w - 2);
    const y = (v) => h - 3 - ((v - min) / span) * (h - 6);
    const y0 = y(0);
    const paths = series.map((item) => {
      const pts = times.map((t, i) => (item.values[i] == null ? null : `${x(t)} ${y(item.values[i])}`)).filter(Boolean);
      if (pts.length < 2) return "";
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p}`).join(" ");
      return `<path d="${d}" fill="none" stroke="${item.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>`;
    }).join("");
    const dots = series.map((item, i) => (
      `<circle class="xh-dot" data-cmp="${i}" r="4.2" fill="${item.color}" stroke="var(--xh-ring)"></circle>`
    )).join("");
    const legend = series.map((item) => (
      `<span style="--cmp:${item.color}"><i class="dot" aria-hidden="true"></i>${escapeHtml(item.symbol)} <span class="${dirClass(item.lastPct || 0)}">${signedPct(item.lastPct)}</span></span>`
    )).join("");
    const payloadTimes = encodeURIComponent(JSON.stringify(times));
    const payloadSeries = encodeURIComponent(JSON.stringify(series.map((item) => ({
      symbol: item.symbol,
      color: item.color,
      values: item.values
    }))));
    return `<div class="compare-legend">${legend}</div>
      <div class="chart chart-wide chart-compare" role="img" aria-label="Comparación. Un dedo: % en un punto. Dos dedos o mantener pulsado y arrastrar: rango. Con ratón, clic y arrastre." data-compare="1" data-wide="1" data-tip="${rangeTipMode(rangeId)}" data-times="${payloadTimes}" data-series="${payloadSeries}">
        <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
          <line x1="0" x2="${w}" y1="${y0}" y2="${y0}" stroke="#c5cad3" stroke-dasharray="3 3" stroke-width="1" opacity="0.85" vector-effect="non-scaling-stroke"></line>
          ${paths}
          <g class="range-sel" hidden>
            <rect class="range-fill" y="0" height="${h}" x="0" width="0"></rect>
            <line class="range-v range-v0" y1="0" y2="${h}" vector-effect="non-scaling-stroke"></line>
            <line class="range-v range-v1" y1="0" y2="${h}" vector-effect="non-scaling-stroke"></line>
          </g>
          <g class="xh" hidden>
            <line class="xh-v" y1="0" y2="${h}" vector-effect="non-scaling-stroke"></line>
            ${dots}
          </g>
        </svg>
        <div class="chart-tip" hidden></div>
      </div>`;
  }

  function renderCompareBody(status, error) {
    if (!els.compareBody) return;
    if (compareSymbols.length < 2) {
      els.compareBody.innerHTML = `<p class="note compare-status">Añade al menos dos acciones para dibujar la gráfica.</p>`;
      return;
    }
    const ranges = rangeChipsHtml(compareRange, "data-compare-range");
    let extra;
    if (error) extra = `<p class="lookup-error">${escapeHtml(error)}</p>`;
    else if (status) extra = `<p class="note compare-status">${escapeHtml(status)}</p>`;
    else if (!compareSeries.some((item) => item.spark?.length >= 2)) {
      extra = `<p class="note compare-status">Cargando…</p>`;
    } else extra = compareChartHtml(alignCompareSeries(compareSeries, compareRange), compareRange);
    els.compareBody.innerHTML = `${ranges}${extra}`;
  }

  function addCompareSymbol(pick) {
    const symbol = String(pick?.symbol || "").trim();
    if (!symbol) return;
    if (compareSymbols.some((item) => item.symbol.toUpperCase() === symbol.toUpperCase())) {
      hideCompareSuggest();
      if (els.compareInput) els.compareInput.value = "";
      return;
    }
    if (compareSymbols.length >= COMPARE_MAX) {
      if (els.compareHint) els.compareHint.textContent = "Máximo 6 acciones.";
      return;
    }
    compareSymbols.push({
      symbol,
      name: pick.name || pick.shortname || pick.longname || "",
      quoteType: pick.quoteType || pick.type || ""
    });
    hideCompareSuggest();
    if (els.compareInput) els.compareInput.value = "";
    if (els.compareHint) {
      els.compareHint.textContent = "Máximo 6. Misma búsqueda que arriba. Pulsa Intro si no hay sugerencias.";
    }
    saveComparePrefs();
    renderCompareChips();
    loadCompareRange(compareRange);
  }

  function removeCompareSymbol(symbol) {
    compareSymbols = compareSymbols.filter((item) => item.symbol !== symbol);
    compareSeries = compareSeries.filter((item) => item.symbol !== symbol);
    saveComparePrefs();
    renderCompareChips();
    loadCompareRange(compareRange);
  }

  async function loadCompareRange(rangeId) {
    if (!CHART_RANGES.some((item) => item.id === rangeId)) return;
    compareRange = rangeId;
    saveComparePrefs();
    renderCompareChips();
    if (compareSymbols.length < 2) {
      compareSeries = [];
      renderCompareBody();
      return;
    }
    const seq = ++compareLoadSeq;
    renderCompareBody("Cargando…");
    try {
      const fetched = await Promise.all(compareSymbols.map(async (pick) => {
        const spec = chartRangeSpec(rangeId, pick);
        try {
          const quoted = await fetchYahooChart(pick.symbol, spec);
          if (!quoted?.spark || quoted.spark.length < 2) {
            return { symbol: pick.symbol, spark: [], error: "sin datos" };
          }
          if (!pick.name && quoted.name) pick.name = quoted.name;
          return { symbol: pick.symbol, spark: quoted.spark, error: "" };
        } catch (error) {
          return { symbol: pick.symbol, spark: [], error: error.message || "error" };
        }
      }));
      if (seq !== compareLoadSeq) return;
      compareSeries = fetched;
      const failed = fetched.filter((item) => item.error || item.spark.length < 2).map((item) => item.symbol);
      const ok = fetched.filter((item) => item.spark.length >= 2);
      if (ok.length < 2) {
        renderCompareBody("", failed.length
          ? `No se pudieron cargar suficientes series (${failed.join(", ")}).`
          : "No hay suficientes datos para comparar este periodo.");
        return;
      }
      renderCompareBody();
    } catch (error) {
      if (seq !== compareLoadSeq) return;
      renderCompareBody("", `No se pudo cargar la comparación. ${error.message || ""}`);
    }
  }

  function showCompareTip(chart, clientX) {
    let times = [];
    let series = [];
    try {
      times = JSON.parse(decodeURIComponent(chart.dataset.times || "")) || [];
      series = JSON.parse(decodeURIComponent(chart.dataset.series || "")) || [];
    } catch {
      return;
    }
    if (times.length < 2) return;
    const w = WIDE_CHART_W;
    const h = WIDE_CHART_H;
    const nums = series.flatMap((item) => (item.values || []).filter((v) => v != null));
    if (!nums.length) return;
    const min = Math.min(0, ...nums);
    const max = Math.max(0, ...nums);
    const span = max - min || 1;
    const t0 = times[0];
    const t1 = times[times.length - 1];
    const spanT = t1 - t0 || 1;
    const xAt = (t) => 1 + ((t - t0) / spanT) * (w - 2);
    const yAt = (v) => h - 3 - ((v - min) / span) * (h - 6);
    const rect = chart.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)));
    const t = t0 + ratio * spanT;
    let idx = 0;
    let bestD = Math.abs(times[0] - t);
    for (let i = 1; i < times.length; i += 1) {
      const d = Math.abs(times[i] - t);
      if (d < bestD) {
        bestD = d;
        idx = i;
      }
    }
    const x = xAt(times[idx]);
    const xh = chart.querySelector(".xh");
    const vLine = chart.querySelector(".xh-v");
    const tip = chart.querySelector(".chart-tip");
    if (!xh || !vLine || !tip) return;
    if (chart.dataset.rangeOn) return;
    xh.removeAttribute("hidden");
    tip.classList.remove("range-tip");
    vLine.setAttribute("x1", x);
    vLine.setAttribute("x2", x);
    series.forEach((item, i) => {
      const dot = chart.querySelector(`.xh-dot[data-cmp="${i}"]`);
      if (!dot) return;
      const value = item.values?.[idx];
      if (value == null) {
        dot.setAttribute("hidden", "");
        return;
      }
      dot.removeAttribute("hidden");
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", yAt(value));
    });
    const tipOpts = chart.dataset.tip === "full"
      ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
      : chart.dataset.tip === "date"
        ? { day: "2-digit", month: "short", year: "2-digit" }
        : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    const time = dt(new Date(times[idx] * 1000), tipOpts);
    tip.hidden = false;
    tip.replaceChildren();
    const timeEl = document.createElement("span");
    timeEl.className = "compare-tip-time";
    timeEl.textContent = time;
    tip.append(timeEl);
    series.forEach((item) => {
      const row = document.createElement("div");
      row.className = "compare-tip-row";
      const name = document.createElement("span");
      name.textContent = item.symbol;
      name.style.color = item.color;
      const pctEl = document.createElement("span");
      const value = item.values?.[idx];
      pctEl.className = `chart-tip-pct ${dirClass(value || 0)}`;
      pctEl.textContent = signedPctAtClose(value);
      row.append(name, pctEl);
      tip.append(row);
    });
    const leftPct = (x / w) * 100;
    tip.style.left = `${leftPct}%`;
    const shift = leftPct > 72 ? "-100%" : leftPct < 28 ? "0" : "-50%";
    tip.style.transform = `translate(${shift}, -110%)`;
  }

  function nearestTimeIndex(times, t) {
    let idx = 0;
    let bestD = Math.abs(times[0] - t);
    for (let i = 1; i < times.length; i += 1) {
      const d = Math.abs(times[i] - t);
      if (d < bestD) {
        bestD = d;
        idx = i;
      }
    }
    return idx;
  }

  function showCompareRange(chart, clientX0, clientX1) {
    let times = [];
    let series = [];
    try {
      times = JSON.parse(decodeURIComponent(chart.dataset.times || "")) || [];
      series = JSON.parse(decodeURIComponent(chart.dataset.series || "")) || [];
    } catch {
      return;
    }
    if (times.length < 2) return;
    const { w } = chartBox(chart);
    const t0 = times[0];
    const t1 = times[times.length - 1];
    const spanT = t1 - t0 || 1;
    const xAt = (t) => 1 + ((t - t0) / spanT) * (w - 2);
    const rect = chart.getBoundingClientRect();
    const ratio = (clientX) => Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)));
    let i0 = nearestTimeIndex(times, t0 + ratio(clientX0) * spanT);
    let i1 = nearestTimeIndex(times, t0 + ratio(clientX1) * spanT);
    if (i0 === i1) {
      if (i1 < times.length - 1) i1 += 1;
      else if (i0 > 0) i0 -= 1;
    }
    if (i0 > i1) {
      const tmp = i0;
      i0 = i1;
      i1 = tmp;
    }
    hideChartTip(chart);
    const xA = xAt(times[i0]);
    const xB = xAt(times[i1]);
    paintRangeOverlay(chart, xA, xB);
    const tip = chart.querySelector(".chart-tip");
    if (!tip) return;
    const spanDays = dayKey(new Date(times[i0] * 1000), TZ) !== dayKey(new Date(times[i1] * 1000), TZ);
    const needTime = chart.dataset.tip !== "date";
    const needDate = spanDays || chart.dataset.tip !== "time";
    const startL = formatChartTime(times[i0], chart.dataset.tip, needDate, needTime);
    const endL = formatChartTime(times[i1], chart.dataset.tip, needDate, needTime);
    tip.replaceChildren();
    const timeEl = document.createElement("span");
    timeEl.className = "range-tip-time compare-tip-time";
    timeEl.textContent = `${startL} → ${endL}`;
    tip.append(timeEl);
    series.forEach((item) => {
      const v0 = item.values?.[i0];
      const v1 = item.values?.[i1];
      const row = document.createElement("div");
      row.className = "compare-tip-row";
      const name = document.createElement("span");
      name.textContent = item.symbol;
      name.style.color = item.color;
      const pctEl = document.createElement("span");
      const pct = v0 == null || v1 == null ? null : pctWindowFromIndex(v0, v1);
      pctEl.className = `chart-tip-pct ${dirClass(pct || 0)}`;
      pctEl.textContent = v0 == null || v1 == null
        ? "n/d"
        : `${signedPctAtClose(v0)} → ${signedPctAtClose(v1)} · ${signedPctAtClose(pct)}`;
      row.append(name, pctEl);
      tip.append(row);
    });
    placeRangeTip(chart, xA, xB);
  }

  function showSparkRange(chart, clientX0, clientX1) {
    const samples = sparkSamples(chartSamples(chart));
    if (samples.length < 2) return;
    const { w } = chartBox(chart);
    const { t0, t1, spanT, x: xAt } = sparkXScale(samples, w);
    const rect = chart.getBoundingClientRect();
    const atT = (clientX) => {
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)));
      return t0 + ratio * spanT;
    };
    let a = nearestSparkSample(samples, atT(clientX0));
    let b = nearestSparkSample(samples, atT(clientX1));
    if (a.t === b.t) {
      const ia = samples.indexOf(a);
      if (ia < samples.length - 1) b = samples[ia + 1];
      else if (ia > 0) a = samples[ia - 1];
    }
    if (a.t > b.t) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    hideChartTip(chart);
    const xA = xAt(a.t);
    const xB = xAt(b.t);
    paintRangeOverlay(chart, xA, xB);
    const tip = chart.querySelector(".chart-tip");
    if (!tip) return;
    const spanDays = dayKey(new Date(a.t * 1000), TZ) !== dayKey(new Date(b.t * 1000), TZ);
    const needTime = chart.dataset.tip !== "date";
    const needDate = spanDays || chart.dataset.tip !== "time";
    const startL = formatChartTime(a.t, chart.dataset.tip, needDate, needTime);
    const endL = formatChartTime(b.t, chart.dataset.tip, needDate, needTime);
    const unitPct = chart.dataset.unit === "pct";
    const ccy = chart.dataset.ccy || "";
    const abs = b.v - a.v;
    const pct = unitPct ? pctWindowFromIndex(a.v, b.v) : windowPct(a.v, b.v);
    tip.replaceChildren();
    const timeEl = document.createElement("span");
    timeEl.className = "range-tip-time";
    timeEl.textContent = `${startL} → ${endL}`;
    tip.append(timeEl);
    const prices = document.createElement("span");
    prices.className = "range-tip-prices";
    if (unitPct) {
      prices.textContent = `${signedPctAtClose(a.v)} → ${signedPctAtClose(b.v)}`;
    } else {
      const d = priceDigits(Math.max(Math.abs(a.v), Math.abs(b.v), Math.abs(abs)));
      prices.textContent = `${nf(a.v, d)} → ${nf(b.v, d)}${ccy ? ` ${ccy}` : ""}`;
    }
    tip.append(prices);
    if (unitPct) {
      appendChg(tip, `${signedAbs(abs, 2)} pp`, pct);
    } else {
      const d = priceDigits(Math.abs(abs) || Math.abs(a.v));
      appendChg(tip, `${signedAbs(abs, d)}${ccy ? ` ${ccy}` : ""}`, pct);
    }
    placeRangeTip(chart, xA, xB);
  }

  function showChartRange(chart, clientX0, clientX1) {
    if (chart.dataset.compare === "1") showCompareRange(chart, clientX0, clientX1);
    else showSparkRange(chart, clientX0, clientX1);
  }

  if (els.compareInput) {
    els.compareInput.addEventListener("input", () => {
      const q = els.compareInput.value;
      clearTimeout(compareTimer);
      compareTimer = setTimeout(() => runCompareSearch(q), 280);
    });
    els.compareInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const first = els.compareSuggest?.querySelector("[data-symbol]");
      const symbol = first?.dataset.symbol || els.compareInput.value.trim();
      if (symbol) addCompareSymbol({ symbol, name: first?.dataset.name || "", quoteType: first?.dataset.type || "" });
    });
  }

  if (els.compareSuggest) {
    els.compareSuggest.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-symbol]");
      if (!btn) return;
      addCompareSymbol({ symbol: btn.dataset.symbol, name: btn.dataset.name, quoteType: btn.dataset.type });
    });
  }

  if (els.compareChips) {
    els.compareChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-compare-remove]");
      if (!btn) return;
      removeCompareSymbol(btn.dataset.compareRemove);
    });
  }

  if (els.compareBody) {
    els.compareBody.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-compare-range]");
      if (!btn) return;
      loadCompareRange(btn.dataset.compareRange);
    });
  }

  let chartGesture = null;
  let stickyRangeChart = null;
  let ignoreRowClick = false;
  const RANGE_HOLD_MS = 300;
  const AXIS_LOCK_PX = 12;

  function chartSamples(chart) {
    try {
      return JSON.parse(decodeURIComponent(chart.dataset.spark || "")) || [];
    } catch {
      return [];
    }
  }

  function isWideChart(chart) {
    return chart?.classList.contains("chart-wide") && (chart.dataset.spark || chart.dataset.compare === "1");
  }

  function chartBox(chart) {
    return {
      w: chart.dataset.wide === "1" || chart.dataset.compare === "1" ? WIDE_CHART_W : 72,
      h: chart.dataset.wide === "1" || chart.dataset.compare === "1" ? WIDE_CHART_H : 36
    };
  }

  function tipTimeOpts(tipMode, withDate, withTime) {
    if (tipMode === "date" && !withTime) {
      return { day: "2-digit", month: "short", year: "2-digit" };
    }
    if (withDate && withTime) {
      return { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    }
    if (withDate) return { day: "2-digit", month: "short", year: "2-digit" };
    return { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  }

  function formatChartTime(ts, tipMode, withDate, withTime) {
    return dt(new Date(Number(ts) * 1000), tipTimeOpts(tipMode, withDate, withTime));
  }

  function hideChartTip(chart) {
    const xh = chart.querySelector(".xh");
    const tip = chart.querySelector(".chart-tip");
    if (xh) xh.setAttribute("hidden", "");
    if (tip && !chart.dataset.rangeOn) {
      tip.hidden = true;
      tip.classList.remove("range-tip");
    }
  }

  function hideChartRange(chart) {
    if (!chart) return;
    const g = chart.querySelector(".range-sel");
    if (g) g.setAttribute("hidden", "");
    delete chart.dataset.rangeOn;
    const tip = chart.querySelector(".chart-tip");
    if (tip && !chart.querySelector(".xh:not([hidden])")) {
      tip.hidden = true;
      tip.classList.remove("range-tip");
    }
    if (stickyRangeChart === chart) stickyRangeChart = null;
  }

  function hideOtherCharts(chart) {
    document.querySelectorAll(".chart").forEach((el) => {
      if (el === chart) return;
      hideChartRange(el);
      hideChartTip(el);
    });
  }

  function paintRangeOverlay(chart, x0, x1) {
    const g = chart.querySelector(".range-sel");
    const fill = chart.querySelector(".range-fill");
    const v0 = chart.querySelector(".range-v0");
    const v1 = chart.querySelector(".range-v1");
    if (!g || !fill || !v0 || !v1) return;
    const left = Math.min(x0, x1);
    const right = Math.max(x0, x1);
    g.removeAttribute("hidden");
    fill.setAttribute("x", left);
    fill.setAttribute("width", Math.max(right - left, 1));
    v0.setAttribute("x1", left);
    v0.setAttribute("x2", left);
    v1.setAttribute("x1", right);
    v1.setAttribute("x2", right);
    chart.dataset.rangeOn = "1";
    stickyRangeChart = chart;
  }

  function placeRangeTip(chart, x0, x1) {
    const tip = chart.querySelector(".chart-tip");
    if (!tip) return;
    const { w } = chartBox(chart);
    const mid = (x0 + x1) / 2;
    const leftPct = (mid / w) * 100;
    tip.hidden = false;
    tip.classList.add("range-tip");
    tip.style.left = `${leftPct}%`;
    const shift = leftPct > 68 ? "-100%" : leftPct < 32 ? "0" : "-50%";
    tip.style.transform = `translate(${shift}, -110%)`;
  }

  function signedAbs(value, digits) {
    if (value == null || Number.isNaN(value)) return "n/d";
    const sign = value > 0 ? "+" : value < 0 ? "−" : "";
    return `${sign}${nf(Math.abs(value), digits)}`;
  }

  function windowPct(v0, v1) {
    if (v0 == null || v1 == null || !Number.isFinite(v0) || !Number.isFinite(v1) || v0 === 0) return null;
    return ((v1 - v0) / Math.abs(v0)) * 100;
  }

  function pctWindowFromIndex(v0, v1) {
    const base = 100 + v0;
    if (!Number.isFinite(base) || base === 0) return v1 - v0;
    return ((v1 - v0) / Math.abs(base)) * 100;
  }

  function appendChg(tip, absText, pct) {
    const wrap = document.createElement("span");
    wrap.className = `range-tip-chg chart-tip-pct ${dirClass(pct || 0)}`;
    wrap.textContent = `${absText} (${signedPctAtClose(pct)})`;
    tip.append(wrap);
  }

  function showChartTip(chart, clientX) {
    if (chart.dataset.compare === "1") {
      showCompareTip(chart, clientX);
      return;
    }
    const samples = sparkSamples(chartSamples(chart));
    if (samples.length < 2) return;
    const prevRaw = chart.dataset.prev;
    const previousClose = prevRaw === "" ? null : Number(prevRaw);
    const wide = chart.dataset.wide === "1";
    const w = wide ? WIDE_CHART_W : 72;
    const h = wide ? WIDE_CHART_H : 36;
    const values = samples.map((p) => p.v);
    const min = Math.min(...values, previousClose ?? values[0]);
    const max = Math.max(...values, previousClose ?? values[0]);
    const span = max - min || 1;
    const { t0, t1, spanT, x: xAt } = sparkXScale(samples, w);
    const rect = chart.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)));
    const t = t0 + ratio * spanT;
    const pt = nearestSparkSample(samples, t);
    const x = xAt(pt.t);
    const y = h - 3 - ((pt.v - min) / span) * (h - 6);
    const xh = chart.querySelector(".xh");
    const vLine = chart.querySelector(".xh-v");
    const dot = chart.querySelector(".xh-dot");
    const tip = chart.querySelector(".chart-tip");
    if (!xh || !vLine || !dot || !tip) return;
    if (chart.dataset.rangeOn) return;
    xh.removeAttribute("hidden");
    tip.classList.remove("range-tip");
    vLine.setAttribute("x1", x);
    vLine.setAttribute("x2", x);
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
    const tipOpts = chart.dataset.tip === "full"
      ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
      : chart.dataset.tip === "date"
        ? { day: "2-digit", month: "short", year: "2-digit" }
        : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    const time = dt(new Date(pt.t * 1000), tipOpts);
    const ccy = chart.dataset.ccy || "";
    tip.hidden = false;
    tip.replaceChildren();
    if (chart.dataset.unit === "pct") {
      tip.append(`${time} · `);
      const pctEl = document.createElement("span");
      pctEl.className = `chart-tip-pct ${dirClass(pt.v)}`;
      pctEl.textContent = signedPctAtClose(pt.v);
      tip.append(pctEl);
    } else {
      tip.append(`${time} · ${nf(pt.v, priceDigits(pt.v))}${ccy ? ` ${ccy}` : ""}`);
      if (previousClose != null && Number.isFinite(previousClose) && previousClose !== 0) {
        const pct = ((pt.v - previousClose) / previousClose) * 100;
        tip.append(" · ");
        const pctEl = document.createElement("span");
        pctEl.className = `chart-tip-pct ${dirClass(pct)}`;
        pctEl.textContent = signedPctAtClose(pct);
        tip.append(pctEl);
      }
    }
    const leftPct = (x / w) * 100;
    tip.style.left = `${leftPct}%`;
    const shift = leftPct > 72 ? "-100%" : leftPct < 28 ? "0" : "-50%";
    tip.style.transform = `translate(${shift}, -110%)`;
  }

  function clearHoldTimer() {
    if (chartGesture?.holdTimer) {
      clearTimeout(chartGesture.holdTimer);
      chartGesture.holdTimer = 0;
    }
  }

  function lockChart(chart, on) {
    chart.classList.toggle("is-chart-lock", !!on);
  }

  function capturePointer(chart, id) {
    try { chart.setPointerCapture(id); } catch {}
  }

  function endGesture(keepRange) {
    if (!chartGesture) return;
    const chart = chartGesture.chart;
    clearHoldTimer();
    lockChart(chart, false);
    if (!keepRange && chartGesture.mode !== "range") {
      /* point tip stays until another interaction, matching previous behaviour */
    }
    chartGesture = null;
  }

  function pointerXs(gesture) {
    return [...gesture.pointers.values()].map((p) => p.x);
  }

  function startRange(gesture) {
    gesture.mode = "range";
    ignoreRowClick = true;
    lockChart(gesture.chart, true);
    hideChartTip(gesture.chart);
    const xs = pointerXs(gesture);
    if (xs.length >= 2) {
      gesture.anchorX = xs[0];
      showChartRange(gesture.chart, xs[0], xs[xs.length - 1]);
    } else {
      const x = xs[0] ?? gesture.anchorX;
      gesture.anchorX = gesture.anchorX ?? x;
      showChartRange(gesture.chart, gesture.anchorX, x);
    }
  }

  function onChartPointerDown(event) {
    const chart = event.target.closest(".chart");
    if (!chart || (!chart.dataset.spark && chart.dataset.compare !== "1")) return;
    const wide = isWideChart(chart);
    hideOtherCharts(chart);

    if (!wide) {
      ignoreRowClick = true;
      chartGesture = {
        chart,
        mode: "point",
        pointers: new Map([[event.pointerId, { x: event.clientX, y: event.clientY }]]),
        pointerType: event.pointerType
      };
      capturePointer(chart, event.pointerId);
      event.preventDefault();
      showChartTip(chart, event.clientX);
      return;
    }

    if (chartGesture && chartGesture.chart === chart && event.pointerType !== "mouse") {
      chartGesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      capturePointer(chart, event.pointerId);
      if (chartGesture.pointers.size >= 2) {
        clearHoldTimer();
        event.preventDefault();
        const xs = pointerXs(chartGesture);
        chartGesture.anchorX = xs[0];
        startRange(chartGesture);
      }
      return;
    }

    const pointers = new Map([[event.pointerId, { x: event.clientX, y: event.clientY }]]);
    chartGesture = {
      chart,
      mode: event.pointerType === "mouse" ? "range-pending" : "undecided",
      pointers,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      anchorX: event.clientX,
      holdTimer: 0,
      moved: false
    };
    if (event.pointerType === "mouse") {
      capturePointer(chart, event.pointerId);
      ignoreRowClick = true;
    } else {
      chartGesture.holdTimer = setTimeout(() => {
        if (!chartGesture || chartGesture.chart !== chart) return;
        chartGesture.anchorX = [...chartGesture.pointers.values()][0]?.x ?? chartGesture.anchorX;
        startRange(chartGesture);
      }, RANGE_HOLD_MS);
    }
  }

  function onChartPointerMove(event) {
    if (!chartGesture || !chartGesture.pointers.has(event.pointerId)) return;
    const g = chartGesture;
    g.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;

    if (g.mode === "point") {
      event.preventDefault();
      showChartTip(g.chart, event.clientX);
      return;
    }

    if (g.mode === "range") {
      event.preventDefault();
      const xs = pointerXs(g);
      if (xs.length > 1) showChartRange(g.chart, xs[0], xs[xs.length - 1]);
      else showChartRange(g.chart, g.anchorX, event.clientX);
      return;
    }

    if (g.pointerType === "mouse" && g.mode === "range-pending") {
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        g.moved = true;
        startRange(g);
        event.preventDefault();
      }
      return;
    }

    if (g.mode === "undecided") {
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      if (adx < AXIS_LOCK_PX && ady < AXIS_LOCK_PX) return;
      if (ady > adx) {
        endGesture(false);
        return;
      }
      clearHoldTimer();
      g.mode = "point";
      ignoreRowClick = true;
      lockChart(g.chart, true);
      capturePointer(g.chart, event.pointerId);
      event.preventDefault();
      hideChartRange(g.chart);
      showChartTip(g.chart, event.clientX);
    }
  }

  function onChartPointerUp(event) {
    if (!chartGesture || !chartGesture.pointers.has(event.pointerId)) return;
    const g = chartGesture;
    g.pointers.delete(event.pointerId);

    if (g.mode === "range") {
      const xs = pointerXs(g);
      if (xs.length >= 2) showChartRange(g.chart, xs[0], xs[xs.length - 1]);
      else if (xs.length === 1) showChartRange(g.chart, g.anchorX, xs[0]);
      else showChartRange(g.chart, g.anchorX, event.clientX);
      if (g.pointers.size === 0) endGesture(true);
      return;
    }

    if (g.mode === "range-pending" && g.pointerType === "mouse") {
      if (!g.chart.dataset.rangeOn) showChartTip(g.chart, event.clientX);
      endGesture(false);
      return;
    }

    if (g.mode === "point") {
      showChartTip(g.chart, event.clientX);
      if (g.pointers.size === 0) endGesture(false);
      return;
    }

    if (g.mode === "undecided") {
      clearHoldTimer();
      if (g.pointers.size === 0) {
        if (!g.chart.dataset.rangeOn) showChartTip(g.chart, event.clientX);
        endGesture(false);
      }
    }
  }

  function onChartTouchGuard(event) {
    if (!chartGesture) return;
    if (chartGesture.mode === "range" || chartGesture.mode === "point") {
      event.preventDefault();
    }
    if (event.touches && event.touches.length >= 2) {
      event.preventDefault();
    }
  }

  function onDocPointerDown(event) {
    if (!stickyRangeChart) return;
    if (event.target.closest(".chart-wide") === stickyRangeChart) return;
    hideChartRange(stickyRangeChart);
    hideChartTip(stickyRangeChart);
  }

  function bindQuoteList(el) {
    if (!el) return;
    el.addEventListener("pointerdown", onChartPointerDown);
    el.addEventListener("pointermove", onChartPointerMove);
    el.addEventListener("pointerup", onChartPointerUp);
    el.addEventListener("pointercancel", onChartPointerUp);
    el.addEventListener("touchstart", onChartTouchGuard, { passive: false });
    el.addEventListener("touchmove", onChartTouchGuard, { passive: false });
    el.addEventListener("click", onQuoteListClick);
  }

  bindQuoteList(els.list);
  bindQuoteList(els.secondaryList);
  if (els.lookupBody) {
    els.lookupBody.addEventListener("pointerdown", onChartPointerDown);
    els.lookupBody.addEventListener("pointermove", onChartPointerMove);
    els.lookupBody.addEventListener("pointerup", onChartPointerUp);
    els.lookupBody.addEventListener("pointercancel", onChartPointerUp);
    els.lookupBody.addEventListener("touchstart", onChartTouchGuard, { passive: false });
    els.lookupBody.addEventListener("touchmove", onChartTouchGuard, { passive: false });
  }
  if (els.compareBody) {
    els.compareBody.addEventListener("pointerdown", onChartPointerDown);
    els.compareBody.addEventListener("pointermove", onChartPointerMove);
    els.compareBody.addEventListener("pointerup", onChartPointerUp);
    els.compareBody.addEventListener("pointercancel", onChartPointerUp);
    els.compareBody.addEventListener("touchstart", onChartTouchGuard, { passive: false });
    els.compareBody.addEventListener("touchmove", onChartTouchGuard, { passive: false });
  }
  document.addEventListener("pointerdown", onDocPointerDown, true);
  function onQuoteListClick(event) {
    const aggRangeBtn = event.target.closest("[data-agg-range]");
    if (aggRangeBtn) {
      event.preventDefault();
      event.stopPropagation();
      loadAggRange(aggRangeBtn.dataset.aggRange);
      return;
    }
    const rangeBtn = event.target.closest("[data-chart-range]");
    if (rangeBtn) {
      event.preventDefault();
      event.stopPropagation();
      const article = rangeBtn.closest("[data-symbol]");
      if (article) setRowChartRange(article.dataset.symbol, rangeBtn.dataset.chartRange);
      return;
    }
    if (event.target.closest("[data-close-row]")) {
      event.preventDefault();
      event.stopPropagation();
      const article = event.target.closest("[data-symbol]");
      if (article) {
        expanded.delete(article.dataset.symbol);
        renderList();
      }
      return;
    }
    if (denseView) {
      const article = event.target.closest("[data-symbol]");
      if (article?.dataset.symbol === AGG_ID) {
        const symbol = AGG_ID;
        if (expanded.has(symbol)) expanded.delete(symbol);
        else expanded.add(symbol);
        if (expanded.has(symbol) && aggRange !== "1d") loadAggRange(aggRange);
        else renderList();
        return;
      }
      const row = rows.find((item) => item.symbol === article?.dataset.symbol);
      if (row && !row.missing) {
        openLookup({
          symbol: row.yahoo || row.symbol,
          name: row.name,
          alwaysOpen: row.alwaysOpen,
          utcOpenBaseline: row.utcOpenBaseline
        });
      }
      return;
    }
    if (event.target.closest(".chart-mini")) {
      ignoreRowClick = false;
      return;
    }
    if (ignoreRowClick) {
      ignoreRowClick = false;
      return;
    }
    const main = event.target.closest(".row-main");
    const row = event.target.closest("[data-symbol]");
    if (!main || !row) return;
    const symbol = row.dataset.symbol;
    if (expanded.has(symbol)) expanded.delete(symbol);
    else expanded.add(symbol);
    if (expanded.has(symbol) && chartRangeOf(symbol) !== "1d") {
      setRowChartRange(symbol, chartRangeOf(symbol));
    } else {
      renderList();
    }
  }

  if (els.secondaryToggle) {
    els.secondaryToggle.addEventListener("click", () => {
      secondaryOpen = !secondaryOpen;
      try { localStorage.setItem(SECONDARY_KEY, secondaryOpen ? "1" : "0"); } catch {}
      renderSecondaryList();
    });
  }

  els.refresh.addEventListener("click", () => refresh());
  els.auto.addEventListener("change", applyAutoRefresh);
  if (els.newsBtn) els.newsBtn.addEventListener("click", toggleNewsView);
  if (els.newsChips) {
    els.newsChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-news-ticker]");
      if (!btn) return;
      newsTicker = btn.dataset.newsTicker || "all";
      renderNews();
    });
  }
  if (els.newsLangChips) {
    els.newsLangChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-news-lang]");
      if (!btn) return;
      newsLang = btn.dataset.newsLang || "all";
      renderNews();
    });
  }
  window.addEventListener("hashchange", applyNewsView);

  els.view.addEventListener("click", () => {
    denseView = !denseView;
    localStorage.setItem(VIEW_KEY, denseView ? "dense" : "list");
    applyView();
    renderList();
  });

  for (const btn of [els.theme, els.themeGate]) {
    if (btn) btn.addEventListener("click", toggleTheme);
  }

  const themeMq = window.matchMedia("(prefers-color-scheme: light)");
  const onSystemTheme = () => {
    if (localStorage.getItem(THEME_KEY) === "light" || localStorage.getItem(THEME_KEY) === "dark") return;
    applyTheme(systemTheme());
  };
  if (themeMq.addEventListener) themeMq.addEventListener("change", onSystemTheme);
  else if (themeMq.addListener) themeMq.addListener(onSystemTheme);

  if (els.postBtn) {
    els.postBtn.addEventListener("click", () => {
      postView = !postView;
      localStorage.setItem(POST_KEY, postView ? "1" : "0");
      if (postView && newsView) {
        history.pushState(null, "", `${location.pathname}${location.search}`);
        applyNewsView();
      }
      applyPostView();
      renderPostList();
    });
  }

  els.hideUs.addEventListener("click", () => {
    usSessionMeta = usSessionSnapshot();
    hideUs = !hideUs;
    const override = { hide: hideUs, session: usSessionMeta.session, date: usSessionMeta.date };
    localStorage.setItem(HIDE_US_OVERRIDE_KEY, JSON.stringify(override));
    applyHideUs(usSessionMeta, override);
    renderAll();
    loadAggRange(aggRange);
  });

  els.sector.addEventListener("click", async () => {
    sectorView = !sectorView;
    localStorage.setItem(SECTOR_KEY, sectorView ? "1" : "0");
    applySector();
    renderList();
    if (sectorView) await refreshBenchmarks();
  });

  document.addEventListener("visibilitychange", () => {
    if (!started || document.visibilityState !== "visible") return;
    syncHideUs({ render: true });
    refresh({ silent: true });
  });

  document.querySelectorAll(".source-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      preferredSource = btn.dataset.source === "yahoo" ? "yahoo" : "tv";
      localStorage.setItem(SOURCE_KEY, preferredSource);
      renderSourceButtons();
      refresh();
    });
  });

  function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return bytes;
  }

  function bytesToHex(buffer) {
    return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function derivePassword(password) {
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(AUTH.saltHex), iterations: AUTH.iterations },
      material,
      AUTH.bits
    );
    return bytesToHex(bits);
  }

  async function loadNews() {
    try {
      newsItems = normalizeNews(await loadJson("../data/noticias.json"));
    } catch (error) {
      console.warn("No se pudieron leer las noticias", error);
      newsItems = [];
    }
    if (newsView) renderNews();
  }

  function isUnlocked() {
    return localStorage.getItem(UNLOCK_KEY) === AUTH.hashHex;
  }

  function showApp() {
    els.gate.hidden = true;
    els.app.hidden = false;
  }

  function showGate() {
    els.app.hidden = true;
    els.gate.hidden = false;
    els.gateError.hidden = true;
    els.gatePassword.value = "";
  }

  async function init() {
    if (started) return;
    started = true;
    preferredSource = localStorage.getItem(SOURCE_KEY) === "yahoo" ? "yahoo" : "tv";
    loadSortPrefs();
    loadCategoryPrefs();
    denseView = localStorage.getItem(VIEW_KEY) === "dense";
    sectorView = localStorage.getItem(SECTOR_KEY) === "1";
    postView = localStorage.getItem(POST_KEY) === "1";
    secondaryOpen = localStorage.getItem(SECONDARY_KEY) === "1";
    loadComparePrefs();
    renderCompareChips();
    renderCompareBody();
    applyTheme(currentTheme());
    applyView();
    applySector();
    syncHideUs();
    applyPostView();
    els.auto.checked = localStorage.getItem(AUTO_KEY) === "on";
    renderSourceButtons();
    renderChips();
    try {
      config = await loadJson("../data/cartera.json");
    } catch (error) {
      setStatus("No se pudo leer data/cartera.json");
      return;
    }
    try {
      snapshot = await loadJson("../data/cartera-snapshot.json");
    } catch {
      snapshot = { quotes: {} };
    }
    try {
      newsItems = normalizeNews(await loadJson("../data/noticias.json"));
    } catch {
      newsItems = [];
    }
    applyNewsView();
    applyAutoRefresh();
    await refresh();
    applyNewsView();
    loadCompareRange(compareRange);
  }

  els.gateForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.gateError.hidden = true;
    els.gateSubmit.disabled = true;
    els.gateSubmit.textContent = "Comprobando…";
    try {
      const derived = await derivePassword(els.gatePassword.value);
      if (derived !== AUTH.hashHex) {
        els.gateError.hidden = false;
        return;
      }
      localStorage.setItem(UNLOCK_KEY, derived);
      els.gatePassword.value = "";
      showApp();
      applyNewsView();
      loadNews();
      await init();
    } catch (error) {
      els.gateError.hidden = false;
      els.gateError.textContent = "No se pudo comprobar la contraseña.";
    } finally {
      els.gateSubmit.disabled = false;
      els.gateSubmit.textContent = "Entrar";
    }
  });

  els.logout.addEventListener("click", () => {
    localStorage.removeItem(UNLOCK_KEY);
    started = false;
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    showGate();
  });

  globalThis.__carteraSyncUs = () => syncHideUs({ render: true });

  applyTheme(currentTheme());

  if (isUnlocked()) {
    showApp();
    applyNewsView();
    loadNews();
    init();
  }
})();
