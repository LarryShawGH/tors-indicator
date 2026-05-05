// ================================================================
// TorS Indicator Configurator — generator.js
// ================================================================

// ---- ThinkScript color palette ----
const COLOR_MAP = {
  RED: '#e05353', DARK_RED: '#8b0000', LIGHT_RED: '#ff9999',
  GREEN: '#4caf50', DARK_GREEN: '#1b5e20', LIGHT_GREEN: '#a5d6a7',
  BLUE: '#4488ff', CYAN: '#00bcd4', MAGENTA: '#cc00cc',
  VIOLET: '#9c27b0', PLUM: '#ad1457',
  YELLOW: '#ffeb3b', ORANGE: '#ff9800', DARK_ORANGE: '#e65100', LIGHT_ORANGE: '#ffcc80',
  PINK: '#f48fb1', WHITE: '#ffffff', LIGHT_GRAY: '#aaaaaa',
  GRAY: '#757575', DARK_GRAY: '#424242', BLACK: '#212121',
};
const COLORS = Object.keys(COLOR_MAP);

// Visual preview level colors (distinct, legible on dark bg)
const VIZ_COLORS = {
  pdh:     { stroke: '#ff5252', label: 'PDH', full: 'Prev Day High' },
  pdl:     { stroke: '#69f0ae', label: 'PDL', full: 'Prev Day Low'  },
  onh:     { stroke: '#b9f6ca', label: 'ONH', full: 'Overnight High' },
  onl:     { stroke: '#ff8a80', label: 'ONL', full: 'Overnight Low'  },
  orh:     { stroke: '#00e676', label: 'ORH', full: 'OR High'        },
  orl:     { stroke: '#ff1744', label: 'ORL', full: 'OR Low'         },
  current: { stroke: '#ffd700', label: 'NOW', full: 'Current Price'  },
};

// ================================================================
// EXCEL / CSV IMPORT
// ================================================================

// Maps any reasonable label variation → input element id
const LABEL_MAP = {
  'pdh': 'v-pdh', 'prev day high': 'v-pdh', 'previous day high': 'v-pdh', 'pd high': 'v-pdh',
  'pdl': 'v-pdl', 'prev day low': 'v-pdl', 'previous day low': 'v-pdl', 'pd low': 'v-pdl',
  'onh': 'v-onh', 'overnight high': 'v-onh', 'on high': 'v-onh',
  'onl': 'v-onl', 'overnight low': 'v-onl', 'on low': 'v-onl',
  'orh': 'v-orh', 'opening range high': 'v-orh', 'or high': 'v-orh',
  'orl': 'v-orl', 'opening range low': 'v-orl', 'or low': 'v-orl',
  'current': 'v-current', 'current price': 'v-current', 'price': 'v-current', 'last': 'v-current',
};

// For multi-column headers (PDH, PDL … as column names, one row per day)
const COL_MAP = {
  'pdh': 'v-pdh', 'prevdayhigh': 'v-pdh', 'previousdayhigh': 'v-pdh',
  'pdl': 'v-pdl', 'prevdaylow': 'v-pdl', 'previousdaylow': 'v-pdl',
  'onh': 'v-onh', 'overnighthigh': 'v-onh',
  'onl': 'v-onl', 'overnightlow': 'v-onl',
  'orh': 'v-orh', 'openingrangehigh': 'v-orh',
  'orl': 'v-orl', 'openingrangelow': 'v-orl',
  'current': 'v-current', 'currentprice': 'v-current',
};

function normalizeKey(s) {
  return String(s).toLowerCase().trim().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ');
}

function parseRows(rows) {
  if (!rows || rows.length === 0) { showFileMsg('No data found in the file.', 'error'); return; }

  const first    = rows[0];
  const colKeys  = Object.keys(first);
  const lowerKeys = colKeys.map(k => normalizeKey(k));

  // Detect two-column format: has a "level" or "label" column
  const levelColIdx = lowerKeys.findIndex(k => ['level','label','name','indicator','levels'].includes(k));
  const priceColIdx = lowerKeys.findIndex(k => ['price','value'].includes(k));

  let matched = 0;

  if (levelColIdx !== -1 && priceColIdx !== -1) {
    // Two-column: each row is one level
    const lvlCol = colKeys[levelColIdx];
    const priceCol = colKeys[priceColIdx];
    rows.forEach(row => {
      const label   = normalizeKey(String(row[lvlCol] || ''));
      const price   = parseFloat(row[priceCol]);
      const inputId = LABEL_MAP[label];
      if (inputId && !isNaN(price)) { document.getElementById(inputId).value = price; matched++; }
    });
  } else {
    // Multi-column: headers are PDH, PDL, etc. — use the last data row
    const lastRow = rows[rows.length - 1];
    colKeys.forEach(col => {
      const norm    = normalizeKey(col).replace(/ /g, '');
      const inputId = COL_MAP[norm];
      const price   = parseFloat(lastRow[col]);
      if (inputId && !isNaN(price)) { document.getElementById(inputId).value = price; matched++; }
    });
  }

  if (matched === 0) {
    showFileMsg('No recognizable price levels found. Download the template to see the expected format.', 'error');
    return;
  }

  updateVisual();
  showFileMsg(`✓ Loaded ${matched} price level${matched !== 1 ? 's' : ''}`, 'success');
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = ''; // allow re-uploading same file

  const reader = new FileReader();

  if (file.name.toLowerCase().endsWith('.csv')) {
    reader.onload = e => {
      try {
        const wb   = XLSX.read(e.target.result, { type: 'string' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
        parseRows(rows);
      } catch (err) { showFileMsg('Could not parse CSV: ' + err.message, 'error'); }
    };
    reader.readAsText(file);
  } else {
    reader.onload = e => {
      try {
        const wb   = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
        parseRows(rows);
      } catch (err) { showFileMsg('Could not parse Excel file: ' + err.message, 'error'); }
    };
    reader.readAsArrayBuffer(file);
  }
}

function downloadTemplate() {
  const wb   = XLSX.utils.book_new();
  const data = [
    ['Level', 'Price', 'Description'],
    ['PDH',     524.50, 'Previous Day High'],
    ['PDL',     517.25, 'Previous Day Low'],
    ['ONH',     525.80, 'Overnight High  (4:00 PM prior day – 9:30 AM)'],
    ['ONL',     516.40, 'Overnight Low   (4:00 PM prior day – 9:30 AM)'],
    ['ORH',     521.50, 'Opening Range High  (9:30 AM – 10:00 AM)'],
    ['ORL',     518.75, 'Opening Range Low   (9:30 AM – 10:00 AM)'],
    ['Current', 520.00, 'Current Price'],
  ];
  const ws    = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 46 }];
  XLSX.utils.book_append_sheet(wb, ws, 'TorS Levels');
  XLSX.writeFile(wb, 'tors_template.xlsx');
}

function showFileMsg(msg, type) {
  const el      = document.getElementById('fileMsg');
  el.textContent = msg;
  el.className   = 'file-msg ' + type;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, type === 'error' ? 6000 : 3000);
}

// ================================================================
// TAB SWITCHING
// ================================================================
function initTabs() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });
}

// ================================================================
// VISUAL PREVIEW — SVG renderer
// ================================================================
const SAMPLE_DATA = { pdh: 524.50, pdl: 517.25, onh: 525.80, onl: 516.40, orh: 521.50, orl: 518.75, current: 520.00 };

function getVisualInputs() {
  const n = id => { const v = parseFloat(document.getElementById(id).value); return isNaN(v) ? null : v; };
  return {
    pdh:     n('v-pdh'),
    pdl:     n('v-pdl'),
    onh:     n('v-onh'),
    onl:     n('v-onl'),
    orh:     n('v-orh'),
    orl:     n('v-orl'),
    current: n('v-current'),
    showBox: document.getElementById('v-showBox').checked,
    showOR:  document.getElementById('v-showOR').checked,
  };
}

function setVisualInputs(data) {
  const set = (elemId, val) => { if (val != null) document.getElementById(elemId).value = val; };
  set('v-pdh', data.pdh); set('v-pdl', data.pdl);
  set('v-onh', data.onh); set('v-onl', data.onl);
  set('v-orh', data.orh); set('v-orl', data.orl);
  set('v-current', data.current);
}

function clearVisualInputs() {
  ['v-pdh','v-pdl','v-onh','v-onl','v-orh','v-orl','v-current'].forEach(id => {
    document.getElementById(id).value = '';
  });
}

function buildSVG(inp) {
  const levels = ['pdh','pdl','onh','onl','orh','orl']
    .map(k => ({ key: k, price: inp[k], ...VIZ_COLORS[k] }))
    .filter(l => l.price !== null);

  const hasCurrent = inp.current !== null;
  const allPrices  = levels.map(l => l.price).concat(hasCurrent ? [inp.current] : []);

  if (allPrices.length === 0) return null;

  const minP  = Math.min(...allPrices);
  const maxP  = Math.max(...allPrices);
  const range = maxP - minP || 2;
  const pad   = range * 0.22;
  const lo    = minP - pad;
  const hi    = maxP + pad;

  const W = 680, H = 520;
  const ML = 62, MR = 120, MT = 28, MB = 28;
  const CW = W - ML - MR;
  const CH = H - MT - MB;

  const py = p => MT + (1 - (p - lo) / (hi - lo)) * CH;
  const f2 = v => v.toFixed(2);
  const f1 = v => v.toFixed(1);

  let s = [];
  s.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;display:block">`);

  // Backgrounds
  s.push(`<rect width="${W}" height="${H}" fill="#080810"/>`);
  s.push(`<rect x="${ML}" y="${MT}" width="${CW}" height="${CH}" fill="#0c1020" rx="3"/>`);

  // Subtle grid
  for (let i = 0; i <= 8; i++) {
    const y = MT + (i / 8) * CH;
    const price = hi - (i / 8) * (hi - lo);
    s.push(`<line x1="${ML}" y1="${f1(y)}" x2="${ML+CW}" y2="${f1(y)}" stroke="#1a1e30" stroke-width="1"/>`);
    s.push(`<text x="${ML-6}" y="${f1(y+4)}" text-anchor="end" fill="#3a3a5a" font-size="9" font-family="monospace">$${f2(price)}</text>`);
  }

  // PDH/PDL shaded box
  if (inp.showBox && inp.pdh !== null && inp.pdl !== null) {
    const y1 = py(inp.pdh), y2 = py(inp.pdl);
    s.push(`<rect x="${ML}" y="${f1(y1)}" width="${CW}" height="${f1(y2-y1)}" fill="#6b000018"/>`);
    s.push(`<rect x="${ML}" y="${f1(y1)}" width="${CW}" height="${f1(y2-y1)}" fill="none" stroke="#6b000040" stroke-width="1"/>`);
    const mid = (inp.pdh + inp.pdl) / 2;
    const ym  = py(mid);
    s.push(`<line x1="${ML}" y1="${f1(ym)}" x2="${ML+CW}" y2="${f1(ym)}" stroke="#ffffff40" stroke-width="1" stroke-dasharray="6,5"/>`);
    s.push(`<rect x="${f1(ML+CW/2-38)}" y="${f1(ym-10)}" width="76" height="18" rx="3" fill="#ffffff14"/>`);
    s.push(`<text x="${f1(ML+CW/2)}" y="${f1(ym+4)}" text-anchor="middle" fill="#ffffff88" font-size="10" font-family="monospace">Mid $${f2(mid)}</text>`);
  }

  // OR zone shading
  if (inp.showOR && inp.orh !== null && inp.orl !== null) {
    const y1 = py(Math.max(inp.orh, inp.orl));
    const y2 = py(Math.min(inp.orh, inp.orl));
    s.push(`<rect x="${ML}" y="${f1(y1)}" width="${CW}" height="${f1(y2-y1)}" fill="#00c85314"/>`);
  }

  // Level lines (sorted high → low)
  const sorted = [...levels].sort((a, b) => b.price - a.price);
  sorted.forEach(lv => {
    const y = py(lv.price);
    // Main line
    s.push(`<line x1="${ML}" y1="${f1(y)}" x2="${ML+CW}" y2="${f1(y)}" stroke="${lv.stroke}" stroke-width="2"/>`);
    // Left label pill
    s.push(`<rect x="2" y="${f1(y-11)}" width="${ML-6}" height="22" rx="4" fill="${lv.stroke}25" stroke="${lv.stroke}55" stroke-width="1"/>`);
    s.push(`<text x="${f1(ML/2)}" y="${f1(y+4)}" text-anchor="middle" fill="${lv.stroke}" font-size="11" font-family="monospace" font-weight="bold">${lv.label}</text>`);
    // Right price label
    s.push(`<text x="${ML+CW+10}" y="${f1(y+4)}" fill="${lv.stroke}" font-size="11" font-family="monospace">$${f2(lv.price)}</text>`);
    // End dots
    s.push(`<circle cx="${ML}" cy="${f1(y)}" r="3" fill="${lv.stroke}"/>`);
    s.push(`<circle cx="${ML+CW}" cy="${f1(y)}" r="3" fill="${lv.stroke}"/>`);
  });

  // Current price line
  if (hasCurrent) {
    const y  = py(inp.current);
    const lw = 130, lx = ML + CW / 2 - lw / 2;
    // Glow effect (wider faint line behind)
    s.push(`<line x1="${ML}" y1="${f1(y)}" x2="${ML+CW}" y2="${f1(y)}" stroke="#ffd70033" stroke-width="6"/>`);
    s.push(`<line x1="${ML}" y1="${f1(y)}" x2="${ML+CW}" y2="${f1(y)}" stroke="#ffd700" stroke-width="2" stroke-dasharray="9,5"/>`);
    // Label pill
    s.push(`<rect x="${f1(lx)}" y="${f1(y-13)}" width="${lw}" height="26" rx="5" fill="#ffd700"/>`);
    s.push(`<text x="${f1(ML+CW/2)}" y="${f1(y+5)}" text-anchor="middle" fill="#0a0a0a" font-size="12" font-family="monospace" font-weight="bold">NOW  $${f2(inp.current)}</text>`);
    // Arrow markers
    s.push(`<polygon points="${ML-2},${f1(y-7)} ${ML-2},${f1(y+7)} ${ML-12},${f1(y)}" fill="#ffd700"/>`);
    s.push(`<polygon points="${ML+CW+2},${f1(y-7)} ${ML+CW+2},${f1(y+7)} ${ML+CW+12},${f1(y)}" fill="#ffd700"/>`);
  }

  // Top label
  s.push(`<text x="${f1(ML+CW/2)}" y="18" text-anchor="middle" fill="#3a3a5a" font-size="10" font-family="monospace">PRICE LEVEL MAP</text>`);

  s.push('</svg>');
  return s.join('');
}

function renderZoneAnalysis(inp) {
  const card    = document.getElementById('zoneCard');
  const zZone   = document.getElementById('z-zone');
  const zBias   = document.getElementById('z-bias');
  const zLevels = document.getElementById('z-levels');

  const hasCurrent = inp.current !== null;
  const levels = ['pdh','pdl','onh','onl','orh','orl']
    .map(k => ({ key: k, price: inp[k], ...VIZ_COLORS[k] }))
    .filter(l => l.price !== null);

  if (!hasCurrent || levels.length === 0) { card.style.display = 'none'; return; }

  card.style.display = 'block';
  const cur     = inp.current;
  const sorted  = [...levels].sort((a, b) => b.price - a.price); // high → low
  const above   = sorted.filter(l => l.price > cur);
  const below   = sorted.filter(l => l.price < cur);
  const nearest = above[above.length - 1]; // closest above
  const nearestBelow = below[0];           // closest below

  // Zone string
  if (above.length === 0)      zZone.textContent = `Above all levels`;
  else if (below.length === 0) zZone.textContent = `Below all levels`;
  else                         zZone.textContent = `Between ${nearestBelow.label} and ${nearest.label}`;

  // Bias
  let biasText = 'Neutral', biasColor = '#8888aa';
  if (inp.pdh !== null && inp.pdl !== null) {
    const mid = (inp.pdh + inp.pdl) / 2;
    if (cur > inp.pdh)      { biasText = 'Strong Bullish'; biasColor = '#00e676'; }
    else if (cur > mid)     { biasText = 'Bullish';        biasColor = '#69f0ae'; }
    else if (cur < inp.pdl) { biasText = 'Strong Bearish'; biasColor = '#ff1744'; }
    else if (cur < mid)     { biasText = 'Bearish';        biasColor = '#ff5252'; }
  }
  zBias.textContent = biasText;
  zBias.style.color = biasColor;

  // Levels list (all levels + current, sorted)
  const allRows = [...sorted];
  const curEntry = { key: 'current', price: cur, ...VIZ_COLORS.current };
  let inserted = false;
  const mixed = [];
  allRows.forEach(lv => {
    if (!inserted && lv.price <= cur) { mixed.push(curEntry); inserted = true; }
    mixed.push(lv);
  });
  if (!inserted) mixed.push(curEntry);

  zLevels.innerHTML = mixed.map(lv => {
    const isCur = lv.key === 'current';
    const dist  = isCur ? '' : (() => {
      const d = lv.price - cur;
      const pct = ((d / cur) * 100).toFixed(2);
      const sign = d > 0 ? '+' : '';
      return `${sign}$${Math.abs(d).toFixed(2)} (${sign}${pct}%)`;
    })();
    return `
      <div class="zone-level-row${isCur ? ' current-row' : ''}">
        <span class="zone-level-badge" style="background:${lv.stroke}22;color:${lv.stroke};border:1px solid ${lv.stroke}44">${lv.label}</span>
        <span class="zone-level-price" style="color:${lv.stroke}">$${lv.price.toFixed(2)}</span>
        <span class="zone-level-dist">${dist}</span>
      </div>`;
  }).join('');
}

function updateVisual() {
  const inp   = getVisualInputs();
  const empty = document.getElementById('chartEmpty');
  const wrap  = document.getElementById('svgWrap');
  const allPrices = ['pdh','pdl','onh','onl','orh','orl','current'].map(k => inp[k]).filter(v => v !== null);

  if (allPrices.length === 0) {
    empty.style.display = 'flex';
    wrap.style.display  = 'none';
    document.getElementById('zoneCard').style.display = 'none';
    return;
  }

  empty.style.display = 'none';
  wrap.style.display  = 'block';
  wrap.innerHTML      = buildSVG(inp);
  renderZoneAnalysis(inp);
}

// ================================================================
// CODE GENERATOR
// ================================================================
function addMins(hhmm, mins) {
  const h = Math.floor(hhmm / 100), m = hhmm % 100;
  const t = h * 60 + m + parseInt(mins, 10);
  return Math.floor(t / 60) * 100 + (t % 60);
}

function fmtTime(hhmm) {
  const h = Math.floor(hhmm / 100), m = hhmm % 100;
  const p = h >= 12 ? 'PM' : 'AM', h12 = h > 12 ? h - 12 : (h === 0 ? 12 : h);
  return `${h12}:${String(m).padStart(2,'0')} ${p}`;
}

function padHHMM(hhmm) { return String(hhmm).padStart(4, '0'); }
function yn(b) { return b ? 'yes' : 'no'; }

function generateCode(cfg) {
  const orEnd = addMins(930, cfg.openingRangeMins);
  const orEndPad = padHHMM(orEnd);
  const orEndDisp = fmtTime(orEnd);
  const now = new Date().toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });

  return `# ================================================================
# TorS Intraday Indicator
# Generated: ${now}
# Recommended timeframes: 1-min, 2-min, 5-min
# ================================================================

# ---- Display Toggles ----
input showPrevDayLevels   = ${yn(cfg.showPrevDay)};
input showOvernightLevels = ${yn(cfg.showOvernight)};
input showOpeningRange    = ${yn(cfg.showOR)};
input showPrevDayBox      = ${yn(cfg.showBox)};
input showHalfHourLines   = ${yn(cfg.showHalfHour)};
input openingRangeMins    = ${cfg.openingRangeMins};

# ---- Alert Toggles ----
input alertPrevDayHigh    = ${yn(cfg.alertPrevDayHigh)};
input alertPrevDayLow     = ${yn(cfg.alertPrevDayLow)};
input alertOvernightHigh  = ${yn(cfg.alertOvernightHigh)};
input alertOvernightLow   = ${yn(cfg.alertOvernightLow)};
input alertORHigh         = ${yn(cfg.alertORHigh)};
input alertORLow          = ${yn(cfg.alertORLow)};

# ================================================================
# HELPERS
# ================================================================
def isRTH = SecondsFromTime(0930) >= 0 and SecondsTillTime(1600) >= 0;
def barLen = BarLength;

# ================================================================
# PREVIOUS DAY HIGH / LOW
# ================================================================
def prevHigh = high(period = AggregationPeriod.DAY)[1];
def prevLow  = low(period = AggregationPeriod.DAY)[1];

plot PrevDayHigh = if showPrevDayLevels and isRTH then prevHigh else Double.NaN;
PrevDayHigh.SetDefaultColor(Color.${cfg.prevDayHighColor});
PrevDayHigh.SetLineWeight(${cfg.lineWeight});
PrevDayHigh.SetStyle(Curve.FIRM);
PrevDayHigh.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
PrevDayHigh.HideBubble();

plot PrevDayLow = if showPrevDayLevels and isRTH then prevLow else Double.NaN;
PrevDayLow.SetDefaultColor(Color.${cfg.prevDayLowColor});
PrevDayLow.SetLineWeight(${cfg.lineWeight});
PrevDayLow.SetStyle(Curve.FIRM);
PrevDayLow.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
PrevDayLow.HideBubble();

AddChartBubble(showPrevDayLevels and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen,
    prevHigh, "PDH $" + Round(prevHigh, 2), Color.${cfg.prevDayHighColor}, yes);
AddChartBubble(showPrevDayLevels and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen,
    prevLow, "PDL $" + Round(prevLow, 2), Color.${cfg.prevDayLowColor}, no);

# ================================================================
# OVERNIGHT HIGH / LOW  (4:00 PM prior day -> 9:30 AM)
# ================================================================
def isONBar = (SecondsFromTime(1600) >= 0 or SecondsTillTime(0930) > 0) and !isRTH;

def onHighRun = CompoundValue(1,
    if isONBar then Max(high, onHighRun[1])
    else if !isONBar and !isRTH then 0
    else onHighRun[1], high);
def onLowRun = CompoundValue(1,
    if isONBar then Min(low, onLowRun[1])
    else if !isONBar and !isRTH then 99999
    else onLowRun[1], low);

def capturedONHigh = CompoundValue(1,
    if SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen
    then onHighRun else capturedONHigh[1], high);
def capturedONLow = CompoundValue(1,
    if SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen
    then onLowRun else capturedONLow[1], low);

plot OvernightHigh = if showOvernightLevels and isRTH then capturedONHigh else Double.NaN;
OvernightHigh.SetDefaultColor(Color.${cfg.overnightHighColor});
OvernightHigh.SetLineWeight(${cfg.lineWeight});
OvernightHigh.SetStyle(Curve.FIRM);
OvernightHigh.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
OvernightHigh.HideBubble();

plot OvernightLow = if showOvernightLevels and isRTH then capturedONLow else Double.NaN;
OvernightLow.SetDefaultColor(Color.${cfg.overnightLowColor});
OvernightLow.SetLineWeight(${cfg.lineWeight});
OvernightLow.SetStyle(Curve.FIRM);
OvernightLow.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
OvernightLow.HideBubble();

AddChartBubble(showOvernightLevels and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen,
    capturedONHigh, "ONH $" + Round(capturedONHigh, 2), Color.${cfg.overnightHighColor}, yes);
AddChartBubble(showOvernightLevels and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen,
    capturedONLow, "ONL $" + Round(capturedONLow, 2), Color.${cfg.overnightLowColor}, no);

# ================================================================
# OPENING RANGE HIGH / LOW  (9:30 AM -> ${orEndDisp})
# ================================================================
def isORBar  = SecondsFromTime(0930) >= 0 and SecondsTillTime(${orEndPad}) > 0;
def orClosed = SecondsFromTime(${orEndPad}) >= 0 and isRTH;

def orHighRun = CompoundValue(1,
    if isORBar then Max(high, orHighRun[1])
    else if SecondsFromTime(0930) < 0 then 0
    else orHighRun[1], high);
def orLowRun = CompoundValue(1,
    if isORBar then Min(low, orLowRun[1])
    else if SecondsFromTime(0930) < 0 then 99999
    else orLowRun[1], low);

def capturedORHigh = CompoundValue(1,
    if SecondsFromTime(${orEndPad}) >= 0 and SecondsFromTime(${orEndPad}) < barLen
    then orHighRun else capturedORHigh[1], high);
def capturedORLow = CompoundValue(1,
    if SecondsFromTime(${orEndPad}) >= 0 and SecondsFromTime(${orEndPad}) < barLen
    then orLowRun else capturedORLow[1], low);

plot ORHigh = if showOpeningRange and orClosed then capturedORHigh else Double.NaN;
ORHigh.SetDefaultColor(Color.${cfg.orHighColor});
ORHigh.SetLineWeight(${cfg.lineWeight});
ORHigh.SetStyle(Curve.FIRM);
ORHigh.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
ORHigh.HideBubble();

plot ORLow = if showOpeningRange and orClosed then capturedORLow else Double.NaN;
ORLow.SetDefaultColor(Color.${cfg.orLowColor});
ORLow.SetLineWeight(${cfg.lineWeight});
ORLow.SetStyle(Curve.FIRM);
ORLow.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
ORLow.HideBubble();

AddChartBubble(showOpeningRange and SecondsFromTime(${orEndPad}) >= 0 and SecondsFromTime(${orEndPad}) < barLen,
    capturedORHigh, "ORH $" + Round(capturedORHigh, 2), Color.${cfg.orHighColor}, yes);
AddChartBubble(showOpeningRange and SecondsFromTime(${orEndPad}) >= 0 and SecondsFromTime(${orEndPad}) < barLen,
    capturedORLow, "ORL $" + Round(capturedORLow, 2), Color.${cfg.orLowColor}, no);

# ================================================================
# PREVIOUS DAY BOX  (shaded band + center dividing line)
# ================================================================
def boxMid = (prevHigh + prevLow) / 2;

AddCloud(
    if showPrevDayBox and isRTH then prevHigh else Double.NaN,
    if showPrevDayBox and isRTH then prevLow  else Double.NaN,
    Color.${cfg.boxUpperColor},
    Color.${cfg.boxLowerColor}
);

plot BoxCenter = if showPrevDayBox and isRTH then boxMid else Double.NaN;
BoxCenter.SetDefaultColor(Color.${cfg.boxCenterColor});
BoxCenter.SetLineWeight(1);
BoxCenter.SetStyle(Curve.SHORT_DASH);
BoxCenter.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);
BoxCenter.HideBubble();

AddChartBubble(showPrevDayBox and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen,
    boxMid, "Mid $" + Round(boxMid, 2), Color.${cfg.boxCenterColor}, yes);

# ================================================================
# HALF-HOUR VERTICAL LINES  (9:30 AM - 4:00 PM)
# ================================================================
AddVerticalLine(showHalfHourLines and SecondsFromTime(0930) >= 0 and SecondsFromTime(0930) < barLen, " 9:30 AM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1000) >= 0 and SecondsFromTime(1000) < barLen, "10:00 AM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1030) >= 0 and SecondsFromTime(1030) < barLen, "10:30 AM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1100) >= 0 and SecondsFromTime(1100) < barLen, "11:00 AM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1130) >= 0 and SecondsFromTime(1130) < barLen, "11:30 AM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1200) >= 0 and SecondsFromTime(1200) < barLen, "12:00 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1230) >= 0 and SecondsFromTime(1230) < barLen, "12:30 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1300) >= 0 and SecondsFromTime(1300) < barLen, " 1:00 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1330) >= 0 and SecondsFromTime(1330) < barLen, " 1:30 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1400) >= 0 and SecondsFromTime(1400) < barLen, " 2:00 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1430) >= 0 and SecondsFromTime(1430) < barLen, " 2:30 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1500) >= 0 and SecondsFromTime(1500) < barLen, " 3:00 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1530) >= 0 and SecondsFromTime(1530) < barLen, " 3:30 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);
AddVerticalLine(showHalfHourLines and SecondsFromTime(1600) >= 0 and SecondsFromTime(1600) < barLen, " 4:00 PM", Color.${cfg.halfHourColor}, Curve.SHORT_DASH);

# ================================================================
# ALERTS - Price Level Crossings
# ================================================================
Alert(alertPrevDayHigh and close crosses above prevHigh,
    "ABOVE Prev Day High $" + Round(prevHigh, 2), Alert.BAR, Sound.Ding);
Alert(alertPrevDayLow and close crosses below prevLow,
    "BELOW Prev Day Low $" + Round(prevLow, 2), Alert.BAR, Sound.Ding);
Alert(alertOvernightHigh and close crosses above capturedONHigh,
    "ABOVE Overnight High $" + Round(capturedONHigh, 2), Alert.BAR, Sound.Ding);
Alert(alertOvernightLow and close crosses below capturedONLow,
    "BELOW Overnight Low $" + Round(capturedONLow, 2), Alert.BAR, Sound.Ding);
Alert(alertORHigh and close crosses above capturedORHigh,
    "ABOVE Opening Range High $" + Round(capturedORHigh, 2), Alert.BAR, Sound.Ding);
Alert(alertORLow and close crosses below capturedORLow,
    "BELOW Opening Range Low $" + Round(capturedORLow, 2), Alert.BAR, Sound.Ding);`;
}

// ================================================================
// Syntax Highlighter
// ================================================================
function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function highlight(code) {
  return code.split('\n').map(line => {
    const t = line.trim();
    if (t.startsWith('# ===')) return `<span class="hl-section">${esc(line)}</span>`;
    if (t.startsWith('#'))     return `<span class="hl-comment">${esc(line)}</span>`;
    let s = esc(line);
    s = s.replace(/"([^"]*)"/g, (_, i) => `<span class="hl-string">"${i}"</span>`);
    s = s.replace(/\bColor\.\w+/g, m => `<span class="hl-color">${m}</span>`);
    s = s.replace(/\b(CompoundValue|Max|Min|Highest|Lowest|Round|SecondsFromTime|SecondsTillTime|AddVerticalLine|AddChartBubble|AddCloud|Alert|BarLength|AggregationPeriod|PaintingStrategy|Curve|Sound|Double\.NaN)\b/g, '<span class="hl-fn">$1</span>');
    s = s.replace(/\b(if|then|else|and|or|not)\b/g, '<span class="hl-keyword">$1</span>');
    s = s.replace(/\b(yes|no)\b/g, '<span class="hl-bool">$1</span>');
    s = s.replace(/^(\s*)(plot)\s+(\w+)/, '$1<span class="hl-plot">plot</span> <span class="hl-plot">$3</span>');
    s = s.replace(/^(\s*)(def)\s+(\w+)/,  '$1<span class="hl-keyword">def</span> <span class="hl-def">$3</span>');
    s = s.replace(/^(\s*)(input)\s+(\w+)/, '$1<span class="hl-keyword">input</span> <span class="hl-def">$3</span>');
    return s;
  }).join('\n');
}

// ================================================================
// Code generator — color dropdowns
// ================================================================
function populateColorSelects() {
  document.querySelectorAll('select[id$="Color"]').forEach(sel => {
    const def = sel.dataset.default || 'WHITE';
    COLORS.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name; opt.textContent = name.replace(/_/g,' ');
      if (name === def) opt.selected = true;
      sel.appendChild(opt);
    });
    refreshSwatch(sel);
    sel.addEventListener('change', () => refreshSwatch(sel));
  });
}

function refreshSwatch(sel) {
  const sw = document.getElementById(sel.id + 'Swatch');
  if (sw) sw.style.background = COLOR_MAP[sel.value] || '#888';
}

function getCodeConfig() {
  const g = elemId => document.getElementById(elemId);
  return {
    openingRangeMins:   g('openingRangeMins').value,
    lineWeight:         g('lineWeight').value,
    showPrevDay:        g('showPrevDay').checked,
    showOvernight:      g('showOvernight').checked,
    showOR:             g('showOR').checked,
    showBox:            g('showBox').checked,
    showHalfHour:       g('showHalfHour').checked,
    alertPrevDayHigh:   g('alertPrevDayHigh').checked,
    alertPrevDayLow:    g('alertPrevDayLow').checked,
    alertOvernightHigh: g('alertOvernightHigh').checked,
    alertOvernightLow:  g('alertOvernightLow').checked,
    alertORHigh:        g('alertORHigh').checked,
    alertORLow:         g('alertORLow').checked,
    prevDayHighColor:   g('prevDayHighColor').value,
    prevDayLowColor:    g('prevDayLowColor').value,
    overnightHighColor: g('overnightHighColor').value,
    overnightLowColor:  g('overnightLowColor').value,
    orHighColor:        g('orHighColor').value,
    orLowColor:         g('orLowColor').value,
    boxUpperColor:      g('boxUpperColor').value,
    boxLowerColor:      g('boxLowerColor').value,
    boxCenterColor:     g('boxCenterColor').value,
    halfHourColor:      g('halfHourColor').value,
  };
}

let _plainCode = '';

function updateCode() {
  const cfg  = getCodeConfig();
  _plainCode = generateCode(cfg);
  document.getElementById('codeContent').innerHTML = highlight(_plainCode);
  [['showPrevDay','prevDayBody'],['showOvernight','overnightBody'],
   ['showOR','orBody'],['showBox','boxBody'],['showHalfHour','halfHourBody']].forEach(([chk, body]) => {
    const el = document.getElementById(body);
    document.getElementById(chk).checked ? el.classList.remove('disabled') : el.classList.add('disabled');
  });
}

function copyCode() {
  navigator.clipboard.writeText(_plainCode).then(() => {
    ['copyBtn','copyBtn2'].forEach(btnId => {
      const btn = document.getElementById(btnId);
      const orig = btn.textContent;
      btn.textContent = 'Copied!'; btn.classList.add('copied');
      setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 2000);
    });
  });
}

function downloadCode() {
  const blob = new Blob([_plainCode], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: 'tors_indicator.ts' });
  a.click(); URL.revokeObjectURL(url);
}

function id(s) { return document.getElementById(s); }

// ================================================================
// INIT
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
  initTabs();

  // Visual preview
  id('inputPanel').addEventListener('input',  updateVisual);
  id('inputPanel').addEventListener('change', updateVisual);

  id('fileInput').addEventListener('change', handleFileUpload);
  id('templateBtn').addEventListener('click', downloadTemplate);
  id('sampleBtn').addEventListener('click',  () => { setVisualInputs(SAMPLE_DATA); updateVisual(); });
  id('sampleBtn2').addEventListener('click', () => { setVisualInputs(SAMPLE_DATA); updateVisual(); });
  id('clearBtn').addEventListener('click',   () => { clearVisualInputs(); updateVisual(); });

  // Code generator
  populateColorSelects();
  updateCode();
  id('configPanel').addEventListener('change', updateCode);
  id('configPanel').addEventListener('input',  updateCode);

  id('copyBtn').addEventListener('click',     copyCode);
  id('copyBtn2').addEventListener('click',    copyCode);
  id('downloadBtn').addEventListener('click', downloadCode);
  id('downloadBtn2').addEventListener('click',downloadCode);
});
