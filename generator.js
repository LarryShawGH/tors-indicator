// ================================================================
// TorS Indicator Configurator — generator.js
// ================================================================

const COLOR_MAP = {
  RED:          '#e05353',
  DARK_RED:     '#8b0000',
  LIGHT_RED:    '#ff9999',
  GREEN:        '#4caf50',
  DARK_GREEN:   '#1b5e20',
  LIGHT_GREEN:  '#a5d6a7',
  BLUE:         '#4488ff',
  CYAN:         '#00bcd4',
  MAGENTA:      '#cc00cc',
  VIOLET:       '#9c27b0',
  PLUM:         '#ad1457',
  YELLOW:       '#ffeb3b',
  ORANGE:       '#ff9800',
  DARK_ORANGE:  '#e65100',
  LIGHT_ORANGE: '#ffcc80',
  PINK:         '#f48fb1',
  WHITE:        '#ffffff',
  LIGHT_GRAY:   '#aaaaaa',
  GRAY:         '#757575',
  DARK_GRAY:    '#424242',
  BLACK:        '#212121',
};

const COLORS = Object.keys(COLOR_MAP);

// ---- Time helpers ----
function addMins(hhmm, mins) {
  const h = Math.floor(hhmm / 100);
  const m = hhmm % 100;
  const total = h * 60 + m + parseInt(mins, 10);
  return Math.floor(total / 60) * 100 + (total % 60);
}

function fmtTime(hhmm) {
  const h = Math.floor(hhmm / 100);
  const m = hhmm % 100;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h > 12 ? h - 12 : (h === 0 ? 12 : h);
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function padHHMM(hhmm) {
  return String(hhmm).padStart(4, '0');
}

function yn(bool) { return bool ? 'yes' : 'no'; }

// ---- Code generation ----
function generateCode(cfg) {
  const orEnd     = addMins(930, cfg.openingRangeMins);
  const orEndPad  = padHHMM(orEnd);
  const orEndDisp = fmtTime(orEnd);
  const now       = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return `# ================================================================
# TorS Intraday Indicator
# Generated: ${now}
# Recommended timeframes: 1-min, 2-min, 5-min
# ================================================================

# ---- Display Toggles ----
input showPrevDayLevels  = ${yn(cfg.showPrevDay)};
input showOvernightLevels = ${yn(cfg.showOvernight)};
input showOpeningRange   = ${yn(cfg.showOR)};
input showPrevDayBox     = ${yn(cfg.showBox)};
input showHalfHourLines  = ${yn(cfg.showHalfHour)};
input openingRangeMins   = ${cfg.openingRangeMins};

# ---- Alert Toggles ----
input alertPrevDayHigh   = ${yn(cfg.alertPrevDayHigh)};
input alertPrevDayLow    = ${yn(cfg.alertPrevDayLow)};
input alertOvernightHigh = ${yn(cfg.alertOvernightHigh)};
input alertOvernightLow  = ${yn(cfg.alertOvernightLow)};
input alertORHigh        = ${yn(cfg.alertORHigh)};
input alertORLow         = ${yn(cfg.alertORLow)};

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
# OVERNIGHT HIGH / LOW  (4:00 PM prior day → 9:30 AM)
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
# OPENING RANGE HIGH / LOW  (9:30 AM → ${orEndDisp})
# ================================================================
def isORBar   = SecondsFromTime(0930) >= 0 and SecondsTillTime(${orEndPad}) > 0;
def orClosed  = SecondsFromTime(${orEndPad}) >= 0 and isRTH;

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
# HALF-HOUR VERTICAL LINES  (9:30 AM – 4:00 PM)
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
# ALERTS — Price Level Crossings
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
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlight(code) {
  return code.split('\n').map(line => {
    const trimmed = line.trim();

    // Section divider comments (=== lines)
    if (trimmed.startsWith('# ===')) {
      return `<span class="hl-section">${esc(line)}</span>`;
    }

    // Regular comments
    if (trimmed.startsWith('#')) {
      return `<span class="hl-comment">${esc(line)}</span>`;
    }

    let s = esc(line);

    // Strings first (preserve content inside quotes)
    s = s.replace(/"([^"]*)"/g, (_, inner) => `<span class="hl-string">"${inner}"</span>`);

    // Color references
    s = s.replace(/\bColor\.\w+/g, m => `<span class="hl-color">${m}</span>`);

    // Known function calls
    s = s.replace(
      /\b(CompoundValue|Max|Min|Highest|Lowest|Round|SecondsFromTime|SecondsTillTime|AddVerticalLine|AddChartBubble|AddCloud|Alert|BarLength|AggregationPeriod|PaintingStrategy|Curve|Sound|Alert\.BAR|Double\.NaN)\b/g,
      '<span class="hl-fn">$1</span>'
    );

    // Keywords
    s = s.replace(
      /\b(if|then|else|and|or|not|crosses above|crosses below)\b/g,
      '<span class="hl-keyword">$1</span>'
    );

    // yes / no booleans
    s = s.replace(/\b(yes|no)\b/g, '<span class="hl-bool">$1</span>');

    // plot declaration
    s = s.replace(/^(\s*)(plot)\s+(\w+)/,
      '$1<span class="hl-plot">plot</span> <span class="hl-plot">$3</span>');

    // def declaration
    s = s.replace(/^(\s*)(def)\s+(\w+)/,
      '$1<span class="hl-keyword">def</span> <span class="hl-def">$3</span>');

    // input declaration
    s = s.replace(/^(\s*)(input)\s+(\w+)/,
      '$1<span class="hl-keyword">input</span> <span class="hl-def">$3</span>');

    // Numbers (standalone — not inside spans already written)
    s = s.replace(/(?<![#"a-zA-Z_])(\b\d+(\.\d+)?\b)/g, '<span class="hl-number">$1</span>');

    return s;
  }).join('\n');
}

// ================================================================
// Color dropdowns
// ================================================================
function populateColorSelects() {
  document.querySelectorAll('select[id$="Color"]').forEach(sel => {
    const defaultVal = sel.dataset.default || 'WHITE';
    COLORS.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name.replace(/_/g, ' ');
      if (name === defaultVal) opt.selected = true;
      sel.appendChild(opt);
    });
    refreshSwatch(sel);
    sel.addEventListener('change', () => refreshSwatch(sel));
  });
}

function refreshSwatch(sel) {
  const swatch = document.getElementById(sel.id + 'Swatch');
  if (swatch) swatch.style.background = COLOR_MAP[sel.value] || '#888';
}

// ================================================================
// Config → object
// ================================================================
function getConfig() {
  const g = id => document.getElementById(id);
  return {
    openingRangeMins:  g('openingRangeMins').value,
    lineWeight:        g('lineWeight').value,

    showPrevDay:       g('showPrevDay').checked,
    showOvernight:     g('showOvernight').checked,
    showOR:            g('showOR').checked,
    showBox:           g('showBox').checked,
    showHalfHour:      g('showHalfHour').checked,

    alertPrevDayHigh:  g('alertPrevDayHigh').checked,
    alertPrevDayLow:   g('alertPrevDayLow').checked,
    alertOvernightHigh:g('alertOvernightHigh').checked,
    alertOvernightLow: g('alertOvernightLow').checked,
    alertORHigh:       g('alertORHigh').checked,
    alertORLow:        g('alertORLow').checked,

    prevDayHighColor:  g('prevDayHighColor').value,
    prevDayLowColor:   g('prevDayLowColor').value,
    overnightHighColor:g('overnightHighColor').value,
    overnightLowColor: g('overnightLowColor').value,
    orHighColor:       g('orHighColor').value,
    orLowColor:        g('orLowColor').value,
    boxUpperColor:     g('boxUpperColor').value,
    boxLowerColor:     g('boxLowerColor').value,
    boxCenterColor:    g('boxCenterColor').value,
    halfHourColor:     g('halfHourColor').value,
  };
}

function id(s) { return document.getElementById(s); }

// ================================================================
// Render
// ================================================================
let _plainCode = '';

function updateCode() {
  const cfg  = getConfig();
  _plainCode = generateCode(cfg);
  id('codeContent').innerHTML = highlight(_plainCode);

  // Dim disabled sections
  [
    ['showPrevDay',   'prevDayBody'],
    ['showOvernight', 'overnightBody'],
    ['showOR',        'orBody'],
    ['showBox',       'boxBody'],
    ['showHalfHour',  'halfHourBody'],
  ].forEach(([chk, body]) => {
    const el = id(body);
    if (id(chk).checked) el.classList.remove('disabled');
    else el.classList.add('disabled');
  });
}

function copyCode() {
  navigator.clipboard.writeText(_plainCode).then(() => {
    ['copyBtn', 'copyBtn2'].forEach(btnId => {
      const btn = id(btnId);
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      btn.classList.add('copied');
      setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 2000);
    });
  });
}

function downloadCode() {
  const blob = new Blob([_plainCode], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'tors_indicator.ts';
  a.click();
  URL.revokeObjectURL(url);
}

// ================================================================
// Init
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
  populateColorSelects();
  updateCode();

  id('configPanel').addEventListener('change', updateCode);
  id('configPanel').addEventListener('input',  updateCode);

  id('copyBtn').addEventListener('click',  copyCode);
  id('copyBtn2').addEventListener('click', copyCode);
  id('downloadBtn').addEventListener('click',  downloadCode);
  id('downloadBtn2').addEventListener('click', downloadCode);
});
