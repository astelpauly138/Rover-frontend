// ============================================================
// buildContentHtml — renders the inner body of a project
// document (markdown → HTML, or the IO_LIST tabular layout).
// The cover page, running header, branded footer and shell
// styling all live in the backend template
// (backend/project_studio/pdf_template.py); this file produces
// just the HTML that gets injected into that template's
// content slot.
// ============================================================

import { Marked } from 'marked';
import type { CompanyProfile } from '../types/company-profile';
import type { ProjectDocument } from '../types/project-studio';
import { parseIoListJson } from './ioListExcelGenerator';
import type { IoListData, IoSystem, IoPoint } from './ioListExcelGenerator';

const _md = new Marked({ gfm: true, breaks: false });

/** Produce the inner HTML for a project document. For IO_LIST docs the JSON
 *  payload is rendered as styled tables; everything else is markdown. */
export function buildContentHtml(doc: ProjectDocument, cp: CompanyProfile): string {
  const primary = cp.primaryColor || '#1a3a6e';

  if (doc.documentType === 'IO_LIST') {
    const ioData = parseIoListJson(doc.content);
    if (ioData) return buildIoListHtml(ioData, primary);
  }
  return _md.parse(doc.content) as string;
}

// ── IO List HTML renderer ─────────────────────────────────────────────────────

const IO_COL_HEADERS = [
  'Ref.', 'Qty.', 'Description',
  'DO', 'DI', 'AI/UI', 'TI', 'AO',
  'Air Duct DP Sw.', 'Air Press.', 'Water DP Sw.', 'Water Press.',
  'Air Duct Temp.', 'Water Temp.', 'Air T&RH',
  'Flow SW', 'Level',
  'Dmpr Act.', 'Dmpr Aux', 'CV On/Off', 'CV Mod.',
  'BV On/Off', 'BV Aux', 'FCU Thermo',
];

const IO_CATEGORY_GROUPS = [
  { label: '',                   span: 3 },
  { label: 'I/O Points',        span: 5 },
  { label: 'Pressure',          span: 4 },
  { label: 'T & RH',            span: 3 },
  { label: 'Flow',              span: 1 },
  { label: 'Level',             span: 1 },
  { label: 'Valves & Actuators', span: 6 },
  { label: 'FCU',               span: 1 },
];

function numV(n: number | undefined): string {
  return (n && n > 0) ? String(n) : '';
}

function renderIoPointRow(pt: IoPoint, idx: number, bgColor: string): string {
  const s = pt.sensors ?? {};
  const bg = idx % 2 === 0 ? '#ffffff' : bgColor;
  const td = (v: string, bold = false) =>
    `<td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};${bold ? 'font-weight:600;' : ''}">${esc(v)}</td>`;
  const tdDesc = (v: string) =>
    `<td style="padding:4px 8px;border:1px solid #c8d8ea;background:${bg};font-size:10px;">${esc(v)}</td>`;

  return `<tr>
    ${td('')}${td('')}${tdDesc(pt.description)}
    ${td(numV(pt.DO))}${td(numV(pt.DI))}${td(numV(pt.AI))}${td(numV(pt.TI))}${td(numV(pt.AO))}
    ${td(numV(s.airDuctDiffPressureSwitch))}${td(numV(s.airPressureSensor))}
    ${td(numV(s.waterDiffPressureSensor))}${td(numV(s.waterPressureSensor))}
    ${td(numV(s.airDuctTemperatureSensor))}${td(numV(s.waterTempSensorWithPocket))}${td(numV(s.airDuctTempRHSensor))}
    ${td(numV(s.waterFlowSwitch))}${td(numV(s.waterLevelSensor))}
    ${td(numV(s.onOffDamperActuator))}${td(numV(s.onOffDamperAux))}
    ${td(numV(s.controlValve2WOnOff))}${td(numV(s.controlValve2WMod))}
    ${td(numV(s.butterflyValveOnOff))}${td(numV(s.butterflyValveAuxSwitch))}
    ${td(numV(s.fcuThermostat))}
  </tr>`;
}

function sumPts(pts: IoPoint[]): Record<string, number> {
  const acc: Record<string, number> = {
    DO: 0, DI: 0, AI: 0, TI: 0, AO: 0,
    airDuctDiffPressureSwitch: 0, airPressureSensor: 0,
    waterDiffPressureSensor: 0, waterPressureSensor: 0,
    airDuctTemperatureSensor: 0, waterTempSensorWithPocket: 0, airDuctTempRHSensor: 0,
    waterFlowSwitch: 0, waterLevelSensor: 0,
    onOffDamperActuator: 0, onOffDamperAux: 0,
    controlValve2WOnOff: 0, controlValve2WMod: 0,
    butterflyValveOnOff: 0, butterflyValveAuxSwitch: 0,
    fcuThermostat: 0,
  };
  for (const pt of pts) {
    acc.DO  += pt.DO  ?? 0; acc.DI += pt.DI ?? 0;
    acc.AI  += pt.AI  ?? 0; acc.TI += pt.TI ?? 0; acc.AO += pt.AO ?? 0;
    const s = pt.sensors ?? {};
    acc.airDuctDiffPressureSwitch += s.airDuctDiffPressureSwitch ?? 0;
    acc.airPressureSensor         += s.airPressureSensor         ?? 0;
    acc.waterDiffPressureSensor   += s.waterDiffPressureSensor   ?? 0;
    acc.waterPressureSensor       += s.waterPressureSensor       ?? 0;
    acc.airDuctTemperatureSensor  += s.airDuctTemperatureSensor  ?? 0;
    acc.waterTempSensorWithPocket += s.waterTempSensorWithPocket ?? 0;
    acc.airDuctTempRHSensor       += s.airDuctTempRHSensor       ?? 0;
    acc.waterFlowSwitch           += s.waterFlowSwitch           ?? 0;
    acc.waterLevelSensor          += s.waterLevelSensor          ?? 0;
    acc.onOffDamperActuator       += s.onOffDamperActuator       ?? 0;
    acc.onOffDamperAux            += s.onOffDamperAux            ?? 0;
    acc.controlValve2WOnOff       += s.controlValve2WOnOff       ?? 0;
    acc.controlValve2WMod         += s.controlValve2WMod         ?? 0;
    acc.butterflyValveOnOff       += s.butterflyValveOnOff       ?? 0;
    acc.butterflyValveAuxSwitch   += s.butterflyValveAuxSwitch   ?? 0;
    acc.fcuThermostat             += s.fcuThermostat             ?? 0;
  }
  return acc;
}

function renderTotalsRow(label: string, t: Record<string, number>, bg: string, qty = 1): string {
  const v = (k: string) => { const n = (t[k] ?? 0) * qty; return n > 0 ? String(n) : ''; };
  const tdB = (val: string) =>
    `<td style="padding:4px 5px;border:1px solid #b0c9de;text-align:center;background:${bg};font-weight:700;font-size:10px;">${esc(val)}</td>`;
  return `<tr>
    ${tdB('')}${tdB('')}
    <td style="padding:4px 8px;border:1px solid #b0c9de;background:${bg};font-weight:700;font-size:10px;">${esc(label)}</td>
    ${tdB(v('DO'))}${tdB(v('DI'))}${tdB(v('AI'))}${tdB(v('TI'))}${tdB(v('AO'))}
    ${tdB(v('airDuctDiffPressureSwitch'))}${tdB(v('airPressureSensor'))}
    ${tdB(v('waterDiffPressureSensor'))}${tdB(v('waterPressureSensor'))}
    ${tdB(v('airDuctTemperatureSensor'))}${tdB(v('waterTempSensorWithPocket'))}${tdB(v('airDuctTempRHSensor'))}
    ${tdB(v('waterFlowSwitch'))}${tdB(v('waterLevelSensor'))}
    ${tdB(v('onOffDamperActuator'))}${tdB(v('onOffDamperAux'))}
    ${tdB(v('controlValve2WOnOff'))}${tdB(v('controlValve2WMod'))}
    ${tdB(v('butterflyValveOnOff'))}${tdB(v('butterflyValveAuxSwitch'))}
    ${tdB(v('fcuThermostat'))}
  </tr>`;
}

function renderSystemTable(sys: IoSystem, primary: string): string {
  const unitTotals    = sumPts(sys.points);
  const catRow        = IO_CATEGORY_GROUPS.map(g =>
    g.label
      ? `<th colspan="${g.span}" style="padding:5px;border:1px solid #6fa0c8;background:#1F4E79;color:#fff;text-align:center;font-size:9px;">${esc(g.label)}</th>`
      : `<th colspan="${g.span}" style="background:#1F4E79;border:1px solid #6fa0c8;"></th>`
  ).join('');
  const colRow        = IO_COL_HEADERS.map(h =>
    `<th style="padding:5px 3px;border:1px solid #6fa0c8;background:#2E75B6;color:#fff;text-align:center;font-size:8px;white-space:nowrap;">${esc(h)}</th>`
  ).join('');

  const sysHdrBg = '#2E75B6';
  const sysRow = `<tr>
    <td style="padding:5px;border:1px solid #b0c9de;background:${sysHdrBg};color:#fff;font-weight:700;text-align:center;">${esc(String(sys.ref))}</td>
    <td style="padding:5px;border:1px solid #b0c9de;background:${sysHdrBg};color:#fff;font-weight:700;text-align:center;">${esc(String(sys.qty))}</td>
    <td colspan="22" style="padding:5px 8px;border:1px solid #b0c9de;background:${sysHdrBg};color:#fff;font-weight:700;font-size:11px;">${esc(sys.systemName)}${sys.drawingRef ? ' — ' + esc(sys.drawingRef) : ''}</td>
  </tr>`;

  const pointRows = sys.points.map((pt, i) => renderIoPointRow(pt, i, '#EBF3FB')).join('');

  return `
  <h3 style="margin:20px 0 4px;font-size:12px;color:${primary};">Table ${sys.ref} — ${esc(sys.systemName)}</h3>
  <div style="overflow-x:auto;margin-bottom:24px;">
    <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
      <thead>
        <tr>
          <th colspan="24" style="padding:6px 10px;background:#1F4E79;color:#fff;text-align:center;font-size:11px;border:1px solid #4a7aab;">
            IO Points List
          </th>
        </tr>
        <tr>${catRow}</tr>
        <tr>${colRow}</tr>
      </thead>
      <tbody>
        ${sysRow}
        ${pointRows}
        ${renderTotalsRow('Unit Total',    unitTotals, '#D6E4F0')}
        ${renderTotalsRow('Overall Total', unitTotals, '#BDD7EE', sys.qty)}
      </tbody>
    </table>
  </div>`;
}

function buildIoListHtml(data: IoListData, primary: string): string {
  const grandAcc: Record<string, number> = {};

  const systemTables = data.systems.map(sys => {
    const t = sumPts(sys.points);
    for (const k of Object.keys(t)) {
      grandAcc[k] = (grandAcc[k] ?? 0) + (t[k] ?? 0) * sys.qty;
    }
    return renderSystemTable(sys, primary);
  }).join('');

  // Summary table
  const summaryRows = data.systems.map((sys, idx) => {
    const t  = sumPts(sys.points);
    const bg = idx % 2 === 0 ? '#ffffff' : '#EBF3FB';
    const v  = (k: string) => { const n = (t[k] ?? 0) * sys.qty; return n > 0 ? String(n) : ''; };
    return `<tr>
      <td style="padding:4px 8px;border:1px solid #c8d8ea;background:${bg};">${esc(sys.systemName)}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${sys.qty}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${v('DO')}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${v('DI')}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${v('AI')}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${v('TI')}</td>
      <td style="padding:4px 5px;border:1px solid #c8d8ea;text-align:center;background:${bg};">${v('AO')}</td>
    </tr>`;
  }).join('');

  const gv = (k: string) => { const n = grandAcc[k] ?? 0; return n > 0 ? String(n) : ''; };

  return `
  <h1 style="font-size:17px;font-weight:800;color:#0a0a0a;margin:0 0 4px;padding-bottom:7px;border-bottom:2.5px solid ${primary};">
    IO Points List — ${esc(data.projectName)}
  </h1>

  <h2 style="font-size:13px;font-weight:700;color:#111;margin:16px 0 8px;padding-bottom:4px;border-bottom:1px solid #e0e0e0;">
    IO Summary
  </h2>
  <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:28px;">
    <thead>
      <tr>
        <th style="padding:5px 8px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:left;">System</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">Qty</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">DO</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">DI</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">AI/UI</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">TI</th>
        <th style="padding:5px;border:1px solid #b0c9de;background:#2E75B6;color:#fff;text-align:center;">AO</th>
      </tr>
    </thead>
    <tbody>
      ${summaryRows}
      <tr>
        <td style="padding:4px 8px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;">GRAND TOTAL</td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;"></td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;text-align:center;">${gv('DO')}</td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;text-align:center;">${gv('DI')}</td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;text-align:center;">${gv('AI')}</td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;text-align:center;">${gv('TI')}</td>
        <td style="padding:4px;border:1px solid #b0c9de;background:#BDD7EE;font-weight:700;text-align:center;">${gv('AO')}</td>
      </tr>
    </tbody>
  </table>

  <h2 style="font-size:13px;font-weight:700;color:#111;margin:16px 0 8px;padding-bottom:4px;border-bottom:1px solid #e0e0e0;">
    Detailed IO Tables
  </h2>
  ${systemTables}`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
