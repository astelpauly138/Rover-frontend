// ============================================================
// ioListExcelGenerator — browser-side Excel generator for the
// BMS IO Points List document type.
// Uses the `xlsx` (SheetJS) package to produce a .xlsx workbook
// with one sheet per system + a grand Summary sheet.
// ============================================================

import * as XLSX from 'xlsx';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface IoPoint {
  description: string;
  DO?: number;
  DI?: number;
  AI?: number;
  TI?: number;
  AO?: number;
  sensors?: {
    airDuctDiffPressureSwitch?: number;
    airPressureSensor?: number;
    waterDiffPressureSensor?: number;
    waterPressureSensor?: number;
    airDuctTemperatureSensor?: number;
    waterTempSensorWithPocket?: number;
    airDuctTempRHSensor?: number;
    waterFlowSwitch?: number;
    waterLevelSensor?: number;
    onOffDamperActuator?: number;
    onOffDamperAux?: number;
    controlValve2WOnOff?: number;
    controlValve2WMod?: number;
    butterflyValveOnOff?: number;
    butterflyValveAuxSwitch?: number;
    fcuThermostat?: number;
  };
}

export interface IoSystem {
  ref: number;
  qty: number;
  systemName: string;
  drawingRef?: string;
  points: IoPoint[];
}

export interface IoListData {
  projectName: string;
  systems: IoSystem[];
}

// ---------------------------------------------------------------------------
// Column definitions — matches the physical Excel layout
// ---------------------------------------------------------------------------

// Column indices (0-based)
// A=0  B=1  C=2  D=3  E=4  F=5  G=6  H=7  I=8  J=9  K=10 L=11
// M=12 N=13 O=14 P=15 Q=16 R=17 S=18 T=19 U=20 V=21 W=22 X=23

const COL_REF         = 0;   // A — Ref.
const COL_QTY         = 1;   // B — Qty.
const COL_DESC        = 2;   // C — Drawing References / Description
const COL_DO          = 3;   // D
const COL_DI          = 4;   // E
const COL_AI          = 5;   // F — AI/UI
const COL_TI          = 6;   // G
const COL_AO          = 7;   // H
const COL_AIR_DUCT_DP = 8;   // I
const COL_AIR_PRESS   = 9;   // J
const COL_WATER_DP    = 10;  // K
const COL_WATER_PRESS = 11;  // L
const COL_AIR_TEMP    = 12;  // M
const COL_WATER_TEMP  = 13;  // N
const COL_AIR_RH      = 14;  // O
const COL_FLOW        = 15;  // P
const COL_LEVEL       = 16;  // Q
const COL_DAMPER_ACT  = 17;  // R
const COL_DAMPER_AUX  = 18;  // S
const COL_CV_ONOFF    = 19;  // T
const COL_CV_MOD      = 20;  // U
const COL_BV_ONOFF    = 21;  // V
const COL_BV_AUX      = 22;  // W
const COL_FCU_THERMO  = 23;  // X

const TOTAL_COLS = 24;

// Column header labels (Row 3)
const COL_HEADERS = [
  'Ref.',
  'Qty.',
  'Drawing References',
  'DO',
  'DI',
  'AI/UI',
  'TI',
  'AO',
  'Air Duct Diff. Pressure Switch',
  'Air Pressure Sensor',
  'Water Diff. Pressure Sensor',
  'Water Pressure Sensor',
  'Air Duct Temperature Sensor',
  'Water Temp. Sensor w/ Pocket',
  'Air Duct Temp/RH Sensor',
  'Water Flow Switch',
  'Water Level Sensor/Hydrostatic',
  'On/Off Damper Actuator',
  'On/Off Damper Aux',
  'Control Valve 2W w/ On/Off Act',
  'Control Valve 2W w/ Mod. Act.',
  'Butterfly Valve w/ On-Off Act.',
  'Butterfly Valve Act. Aux Switch',
  'FCU Thermostat',
];

// Category groups for Row 2 (label, startCol, endCol inclusive)
const CATEGORY_GROUPS: Array<{ label: string; start: number; end: number }> = [
  { label: '',                    start: 0,  end: 2  }, // Ref / Qty / Drawing (no group label)
  { label: 'I/O Points',          start: 3,  end: 7  },
  { label: 'Pressure',            start: 8,  end: 11 },
  { label: 'T & RH',              start: 12, end: 14 },
  { label: 'Flow',                start: 15, end: 15 },
  { label: 'Level',               start: 16, end: 16 },
  { label: 'Valves & Actuators',  start: 17, end: 22 },
  { label: 'FCU',                 start: 23, end: 23 },
];

// ---------------------------------------------------------------------------
// Colour constants
// ---------------------------------------------------------------------------
const DARK_BLUE   = '1F4E79'; // Row 1 title + row 2 category headers
const MED_BLUE    = '2E75B6'; // Row 3 column headers
const WHITE_TEXT  = 'FFFFFF';
const ROW_EVEN_BG = 'EBF3FB'; // Alternating row fill
const TOTAL_BG    = 'D6E4F0'; // Unit Total row
const GTOTAL_BG   = 'BDD7EE'; // Overall Total row
const SYS_HDR_BG  = '2E75B6'; // System name header row (same as col headers)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function colLetter(col: number): string {
  let result = '';
  let n = col + 1;
  while (n > 0) {
    n--;
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26);
  }
  return result;
}

function cellRef(row: number, col: number): string {
  return `${colLetter(col)}${row + 1}`;
}

function makeCell(
  value: string | number | null,
  opts: {
    bold?   : boolean;
    italic? : boolean;
    bgColor?: string;
    fgColor?: string;
    fontSize?: number;
    align?  : 'left' | 'center' | 'right';
    wrapText?: boolean;
    border? : boolean;
  } = {}
): XLSX.CellObject {
  const cell: XLSX.CellObject = {
    v: value ?? '',
    t: typeof value === 'number' ? 'n' : 's',
  };

  const font: Record<string, unknown> = {};
  if (opts.bold)   font.bold = true;
  if (opts.italic) font.italic = true;
  if (opts.fgColor) font.color = { rgb: opts.fgColor };
  if (opts.fontSize) font.sz = opts.fontSize;

  const fill: Record<string, unknown> = {};
  if (opts.bgColor) {
    fill.fgColor = { rgb: opts.bgColor };
    fill.patternType = 'solid';
  }

  const alignment: Record<string, unknown> = {};
  if (opts.align) alignment.horizontal = opts.align;
  if (opts.wrapText) alignment.wrapText = true;
  alignment.vertical = 'center';

  const border: Record<string, unknown> = {};
  if (opts.border) {
    const thin = { style: 'thin', color: { rgb: 'B8CCE4' } };
    border.top = thin;
    border.bottom = thin;
    border.left = thin;
    border.right = thin;
  }

  cell.s = {
    ...(Object.keys(font).length  ? { font }      : {}),
    ...(Object.keys(fill).length  ? { fill }      : {}),
    ...(Object.keys(alignment).length ? { alignment } : {}),
    ...(Object.keys(border).length ? { border }   : {}),
  };

  return cell;
}

function setCell(
  ws: XLSX.WorkSheet,
  row: number,
  col: number,
  value: string | number | null,
  opts: Parameters<typeof makeCell>[1] = {}
): void {
  ws[cellRef(row, col)] = makeCell(value, opts);
}

function addMerge(
  merges: XLSX.Range[],
  r1: number, c1: number,
  r2: number, c2: number
): void {
  if (r1 !== r2 || c1 !== c2) {
    merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
  }
}

function zeroOrNull(n: number | undefined): number | null {
  return (n && n > 0) ? n : null;
}

function numVal(n: number | undefined): number {
  return (n && n > 0) ? n : 0;
}

// Compute sums for a point
function pointTotals(pt: IoPoint) {
  return {
    DO:   numVal(pt.DO),
    DI:   numVal(pt.DI),
    AI:   numVal(pt.AI),
    TI:   numVal(pt.TI),
    AO:   numVal(pt.AO),
    airDuctDiffPressureSwitch: numVal(pt.sensors?.airDuctDiffPressureSwitch),
    airPressureSensor:         numVal(pt.sensors?.airPressureSensor),
    waterDiffPressureSensor:   numVal(pt.sensors?.waterDiffPressureSensor),
    waterPressureSensor:       numVal(pt.sensors?.waterPressureSensor),
    airDuctTemperatureSensor:  numVal(pt.sensors?.airDuctTemperatureSensor),
    waterTempSensorWithPocket: numVal(pt.sensors?.waterTempSensorWithPocket),
    airDuctTempRHSensor:       numVal(pt.sensors?.airDuctTempRHSensor),
    waterFlowSwitch:           numVal(pt.sensors?.waterFlowSwitch),
    waterLevelSensor:          numVal(pt.sensors?.waterLevelSensor),
    onOffDamperActuator:       numVal(pt.sensors?.onOffDamperActuator),
    onOffDamperAux:            numVal(pt.sensors?.onOffDamperAux),
    controlValve2WOnOff:       numVal(pt.sensors?.controlValve2WOnOff),
    controlValve2WMod:         numVal(pt.sensors?.controlValve2WMod),
    butterflyValveOnOff:       numVal(pt.sensors?.butterflyValveOnOff),
    butterflyValveAuxSwitch:   numVal(pt.sensors?.butterflyValveAuxSwitch),
    fcuThermostat:             numVal(pt.sensors?.fcuThermostat),
  };
}

type TotalsRow = ReturnType<typeof pointTotals>;

function addTotals(a: TotalsRow, b: TotalsRow): TotalsRow {
  return {
    DO:   a.DO  + b.DO,
    DI:   a.DI  + b.DI,
    AI:   a.AI  + b.AI,
    TI:   a.TI  + b.TI,
    AO:   a.AO  + b.AO,
    airDuctDiffPressureSwitch: a.airDuctDiffPressureSwitch + b.airDuctDiffPressureSwitch,
    airPressureSensor:         a.airPressureSensor         + b.airPressureSensor,
    waterDiffPressureSensor:   a.waterDiffPressureSensor   + b.waterDiffPressureSensor,
    waterPressureSensor:       a.waterPressureSensor       + b.waterPressureSensor,
    airDuctTemperatureSensor:  a.airDuctTemperatureSensor  + b.airDuctTemperatureSensor,
    waterTempSensorWithPocket: a.waterTempSensorWithPocket + b.waterTempSensorWithPocket,
    airDuctTempRHSensor:       a.airDuctTempRHSensor       + b.airDuctTempRHSensor,
    waterFlowSwitch:           a.waterFlowSwitch           + b.waterFlowSwitch,
    waterLevelSensor:          a.waterLevelSensor          + b.waterLevelSensor,
    onOffDamperActuator:       a.onOffDamperActuator       + b.onOffDamperActuator,
    onOffDamperAux:            a.onOffDamperAux            + b.onOffDamperAux,
    controlValve2WOnOff:       a.controlValve2WOnOff       + b.controlValve2WOnOff,
    controlValve2WMod:         a.controlValve2WMod         + b.controlValve2WMod,
    butterflyValveOnOff:       a.butterflyValveOnOff       + b.butterflyValveOnOff,
    butterflyValveAuxSwitch:   a.butterflyValveAuxSwitch   + b.butterflyValveAuxSwitch,
    fcuThermostat:             a.fcuThermostat             + b.fcuThermostat,
  };
}

function scaleTotals(t: TotalsRow, qty: number): TotalsRow {
  const keys = Object.keys(t) as Array<keyof TotalsRow>;
  const result = { ...t };
  for (const k of keys) result[k] = (t[k] as number) * qty;
  return result;
}

const ZERO_TOTALS: TotalsRow = {
  DO: 0, DI: 0, AI: 0, TI: 0, AO: 0,
  airDuctDiffPressureSwitch: 0, airPressureSensor: 0,
  waterDiffPressureSensor: 0,  waterPressureSensor: 0,
  airDuctTemperatureSensor: 0, waterTempSensorWithPocket: 0,
  airDuctTempRHSensor: 0, waterFlowSwitch: 0, waterLevelSensor: 0,
  onOffDamperActuator: 0, onOffDamperAux: 0,
  controlValve2WOnOff: 0, controlValve2WMod: 0,
  butterflyValveOnOff: 0, butterflyValveAuxSwitch: 0,
  fcuThermostat: 0,
};

function totalsToRow(t: TotalsRow): Array<number | null> {
  return [
    t.DO                    || null,
    t.DI                    || null,
    t.AI                    || null,
    t.TI                    || null,
    t.AO                    || null,
    t.airDuctDiffPressureSwitch || null,
    t.airPressureSensor         || null,
    t.waterDiffPressureSensor   || null,
    t.waterPressureSensor       || null,
    t.airDuctTemperatureSensor  || null,
    t.waterTempSensorWithPocket || null,
    t.airDuctTempRHSensor       || null,
    t.waterFlowSwitch           || null,
    t.waterLevelSensor          || null,
    t.onOffDamperActuator       || null,
    t.onOffDamperAux            || null,
    t.controlValve2WOnOff       || null,
    t.controlValve2WMod         || null,
    t.butterflyValveOnOff       || null,
    t.butterflyValveAuxSwitch   || null,
    t.fcuThermostat             || null,
  ];
}

// ---------------------------------------------------------------------------
// Write the 3-row header into a worksheet starting at the given row offset
// ---------------------------------------------------------------------------

function writeHeader(
  ws: XLSX.WorkSheet,
  merges: XLSX.Range[],
  startRow: number,
  projectName: string
): void {
  // --- Row 1: Title ---
  const title = `IO Points List (${projectName})`;
  setCell(ws, startRow, 0, title, {
    bold: true, fontSize: 13, bgColor: DARK_BLUE, fgColor: WHITE_TEXT,
    align: 'center',
  });
  // Merge across all columns
  addMerge(merges, startRow, 0, startRow, TOTAL_COLS - 1);
  // Fill the merged cells with same style (xlsx requires all merged cells to exist)
  for (let c = 1; c < TOTAL_COLS; c++) {
    setCell(ws, startRow, c, '', { bgColor: DARK_BLUE });
  }

  // --- Row 2: Category groups ---
  for (const grp of CATEGORY_GROUPS) {
    if (!grp.label) {
      // No label — still fill with dark blue
      for (let c = grp.start; c <= grp.end; c++) {
        setCell(ws, startRow + 1, c, '', { bgColor: DARK_BLUE });
      }
      continue;
    }
    setCell(ws, startRow + 1, grp.start, grp.label, {
      bold: true, bgColor: DARK_BLUE, fgColor: WHITE_TEXT,
      align: 'center', border: true,
    });
    if (grp.end > grp.start) {
      addMerge(merges, startRow + 1, grp.start, startRow + 1, grp.end);
      for (let c = grp.start + 1; c <= grp.end; c++) {
        setCell(ws, startRow + 1, c, '', { bgColor: DARK_BLUE });
      }
    }
  }

  // --- Row 3: Column headers ---
  for (let c = 0; c < TOTAL_COLS; c++) {
    setCell(ws, startRow + 2, c, COL_HEADERS[c], {
      bold: true, bgColor: MED_BLUE, fgColor: WHITE_TEXT,
      align: 'center', wrapText: true, border: true,
    });
  }
}

// ---------------------------------------------------------------------------
// Write one system table into a worksheet
// Returns the next available row index after writing
// ---------------------------------------------------------------------------

function writeSystemTable(
  ws: XLSX.WorkSheet,
  merges: XLSX.Range[],
  sys: IoSystem,
  projectName: string,
  startRow: number
): { nextRow: number; unitTotals: TotalsRow; overallTotals: TotalsRow } {
  let row = startRow;

  // 3-row header
  writeHeader(ws, merges, row, projectName);
  row += 3;

  // System header row  (ref | qty | SYSTEM NAME  merged across rest)
  setCell(ws, row, COL_REF,  sys.ref,        { bold: true, bgColor: SYS_HDR_BG, fgColor: WHITE_TEXT, align: 'center', border: true });
  setCell(ws, row, COL_QTY,  sys.qty,        { bold: true, bgColor: SYS_HDR_BG, fgColor: WHITE_TEXT, align: 'center', border: true });
  setCell(ws, row, COL_DESC, sys.systemName, { bold: true, bgColor: SYS_HDR_BG, fgColor: WHITE_TEXT, border: true });
  // Drawing ref in col D
  setCell(ws, row, COL_DO,   sys.drawingRef ?? '', { bold: true, bgColor: SYS_HDR_BG, fgColor: WHITE_TEXT, border: true });
  addMerge(merges, row, COL_DESC, row, COL_DO);
  for (let c = COL_DI; c < TOTAL_COLS; c++) {
    setCell(ws, row, c, '', { bgColor: SYS_HDR_BG, border: true });
  }
  row++;

  // IO point rows
  let unitTotals: TotalsRow = { ...ZERO_TOTALS };
  sys.points.forEach((pt, idx) => {
    const t   = pointTotals(pt);
    unitTotals = addTotals(unitTotals, t);
    const bg  = idx % 2 === 0 ? undefined : ROW_EVEN_BG;
    const vals = totalsToRow(t);

    setCell(ws, row, COL_REF,  null,           { bgColor: bg, border: true });
    setCell(ws, row, COL_QTY,  null,           { bgColor: bg, border: true });
    setCell(ws, row, COL_DESC, pt.description, { bgColor: bg, border: true });

    const dataCols = [
      COL_DO, COL_DI, COL_AI, COL_TI, COL_AO,
      COL_AIR_DUCT_DP, COL_AIR_PRESS, COL_WATER_DP, COL_WATER_PRESS,
      COL_AIR_TEMP, COL_WATER_TEMP, COL_AIR_RH,
      COL_FLOW, COL_LEVEL,
      COL_DAMPER_ACT, COL_DAMPER_AUX, COL_CV_ONOFF, COL_CV_MOD,
      COL_BV_ONOFF, COL_BV_AUX, COL_FCU_THERMO,
    ];
    dataCols.forEach((col, i) => {
      setCell(ws, row, col, zeroOrNull(vals[i] ?? undefined) as number | null, {
        bgColor: bg, align: 'center', border: true,
      });
    });
    row++;
  });

  // Unit Total row
  const utVals = totalsToRow(unitTotals);
  setCell(ws, row, COL_REF,  null,         { bold: true, bgColor: TOTAL_BG, border: true });
  setCell(ws, row, COL_QTY,  null,         { bold: true, bgColor: TOTAL_BG, border: true });
  setCell(ws, row, COL_DESC, 'Unit Total', { bold: true, bgColor: TOTAL_BG, border: true });
  const utDataCols = [
    COL_DO, COL_DI, COL_AI, COL_TI, COL_AO,
    COL_AIR_DUCT_DP, COL_AIR_PRESS, COL_WATER_DP, COL_WATER_PRESS,
    COL_AIR_TEMP, COL_WATER_TEMP, COL_AIR_RH,
    COL_FLOW, COL_LEVEL,
    COL_DAMPER_ACT, COL_DAMPER_AUX, COL_CV_ONOFF, COL_CV_MOD,
    COL_BV_ONOFF, COL_BV_AUX, COL_FCU_THERMO,
  ];
  utDataCols.forEach((col, i) => {
    setCell(ws, row, col, utVals[i], { bold: true, bgColor: TOTAL_BG, align: 'center', border: true });
  });
  row++;

  // Overall Total row  (unit × qty)
  const overallTotals = scaleTotals(unitTotals, sys.qty);
  const otVals = totalsToRow(overallTotals);
  setCell(ws, row, COL_REF,  null,             { bold: true, bgColor: GTOTAL_BG, border: true });
  setCell(ws, row, COL_QTY,  null,             { bold: true, bgColor: GTOTAL_BG, border: true });
  setCell(ws, row, COL_DESC, 'Overall Total',  { bold: true, bgColor: GTOTAL_BG, border: true });
  utDataCols.forEach((col, i) => {
    setCell(ws, row, col, otVals[i], { bold: true, bgColor: GTOTAL_BG, align: 'center', border: true });
  });
  row++;

  // Blank spacer row
  row++;

  return { nextRow: row, unitTotals, overallTotals };
}

// ---------------------------------------------------------------------------
// Build Summary sheet
// ---------------------------------------------------------------------------

function buildSummarySheet(
  data: IoListData,
  systemTotals: Array<{ systemName: string; qty: number; overallTotals: TotalsRow }>
): XLSX.WorkSheet {
  const ws: XLSX.WorkSheet = {};
  const merges: XLSX.Range[] = [];
  let row = 0;

  // Title
  setCell(ws, row, 0, `IO Points Summary — ${data.projectName}`, {
    bold: true, fontSize: 14, bgColor: DARK_BLUE, fgColor: WHITE_TEXT, align: 'center',
  });
  addMerge(merges, row, 0, row, TOTAL_COLS - 1);
  for (let c = 1; c < TOTAL_COLS; c++) setCell(ws, row, c, '', { bgColor: DARK_BLUE });
  row++;

  // Blank
  row++;

  // Column headers
  const summaryHeaders = [
    'System', 'Qty',
    'DO', 'DI', 'AI/UI', 'TI', 'AO',
    'Air Duct DP', 'Air Press.', 'Water DP', 'Water Press.',
    'Air Duct T', 'Water T', 'Air T&RH',
    'Flow SW', 'Level',
    'Dmpr Act', 'Dmpr Aux', 'CV On/Off', 'CV Mod',
    'BV On/Off', 'BV Aux', 'FCU Thermo',
  ];
  for (let c = 0; c < summaryHeaders.length; c++) {
    setCell(ws, row, c, summaryHeaders[c], {
      bold: true, bgColor: MED_BLUE, fgColor: WHITE_TEXT,
      align: 'center', wrapText: true, border: true,
    });
  }
  row++;

  // Data rows (one per system)
  const grandTotals: TotalsRow = { ...ZERO_TOTALS };
  systemTotals.forEach(({ systemName, qty, overallTotals }, idx) => {
    const bg = idx % 2 === 0 ? undefined : ROW_EVEN_BG;
    const vals = totalsToRow(overallTotals);

    setCell(ws, row, 0, systemName, { bgColor: bg, border: true });
    setCell(ws, row, 1, qty,        { bgColor: bg, align: 'center', border: true });
    vals.forEach((v, i) => {
      setCell(ws, row, i + 2, v, { bgColor: bg, align: 'center', border: true });
    });

    // Accumulate grand totals
    Object.assign(grandTotals, addTotals(grandTotals, overallTotals));
    row++;
  });

  // Grand Total row
  const gtVals = totalsToRow(grandTotals);
  setCell(ws, row, 0, 'GRAND TOTAL', { bold: true, bgColor: GTOTAL_BG, border: true });
  setCell(ws, row, 1, null,          { bold: true, bgColor: GTOTAL_BG, border: true });
  gtVals.forEach((v, i) => {
    setCell(ws, row, i + 2, v, { bold: true, bgColor: GTOTAL_BG, align: 'center', border: true });
  });
  row++;

  ws['!merges'] = merges;
  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: row - 1, c: summaryHeaders.length - 1 },
  });

  // Column widths
  ws['!cols'] = [
    { wch: 28 }, { wch: 6 },
    ...Array(21).fill({ wch: 10 }),
  ];
  ws['!rows'] = [{ hpt: 24 }, { hpt: 6 }, { hpt: 40 }];

  return ws;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Attempts to parse the LLM-generated content string into an IoListData object.
 * The LLM wraps the JSON in a ```json code block.
 */
export function parseIoListJson(content: string): IoListData | null {
  try {
    // Extract JSON from a ```json ... ``` block
    const blockMatch = content.match(/```json\s*([\s\S]*?)```/i);
    const jsonStr = blockMatch ? blockMatch[1].trim() : content.trim();
    const parsed = JSON.parse(jsonStr) as IoListData;
    if (!parsed || !Array.isArray(parsed.systems)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Generates an .xlsx Blob for the given IoListData.
 * One sheet per system (named "Table 1", "Table 2", …) + a "Summary" sheet.
 */
export function generateIoListExcel(data: IoListData, projectName: string): Blob {
  const wb = XLSX.utils.book_new();
  const systemTotals: Array<{ systemName: string; qty: number; overallTotals: TotalsRow }> = [];

  data.systems.forEach((sys, idx) => {
    const ws: XLSX.WorkSheet = {};
    const merges: XLSX.Range[] = [];

    const { nextRow, overallTotals } = writeSystemTable(ws, merges, sys, projectName, 0);

    ws['!merges'] = merges;
    ws['!ref'] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: nextRow - 1, c: TOTAL_COLS - 1 },
    });

    // Column widths (A, B narrow; C wide; rest medium)
    ws['!cols'] = [
      { wch: 6 },   // A Ref
      { wch: 6 },   // B Qty
      { wch: 35 },  // C Description / Drawing Ref
      ...Array(21).fill({ wch: 10 }),
    ];

    // Row heights: 3-row header
    ws['!rows'] = [{ hpt: 22 }, { hpt: 22 }, { hpt: 50 }];

    const sheetName = `Table ${idx + 1}`;
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    systemTotals.push({ systemName: sys.systemName, qty: sys.qty, overallTotals });
  });

  // Summary sheet
  const summaryWs = buildSummarySheet(data, systemTotals);
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

  // Write to ArrayBuffer and convert to Blob
  const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Parses the document content, generates the Excel file, and triggers a browser download.
 */
export function downloadIoListExcel(data: IoListData, fileName: string): void {
  const blob = generateIoListExcel(data, data.projectName);
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 150);
}
