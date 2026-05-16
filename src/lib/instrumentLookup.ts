// ============================================================
// instrumentLookup — given a manufacturer model number, asks the
// AI to identify the instrument and return structured details
// (brand, I/O signal type, voltage / current rating, comm type).
// Used by Step 3 → Field Instruments table for one-click fill.
// ============================================================

import type { IOSignalType } from '../types/project-studio';
import { env } from '../config/env';
import { authHeaders } from './api';

export interface InstrumentLookupResult {
  brand   : string;
  ioType  : IOSignalType;
  rating  : string;
  comm    : string;
  /** Short description so we can show the user what was found */
  notes   : string;
}

const SYSTEM_PROMPT = `You are a senior industrial instrumentation engineer with deep knowledge of major manufacturers (Siemens, Endress+Hauser, Emerson Rosemount, Yokogawa, ABB, Honeywell, Vega, Krohne, Schneider, Bürkert, IFM, Pepperl+Fuchs, SICK, Turck, Festo, SMC, Rockwell, etc.).

You will receive a single manufacturer model / part number for a field instrument. Identify the device and respond with ONLY a single valid JSON object inside one \`\`\`json fence — no prose, no apologies.

Schema (every key required):

\`\`\`json
{
  "brand":   "<manufacturer name e.g. 'Siemens', 'Endress+Hauser', 'Emerson Rosemount'>",
  "ioType":  "AI" | "AO" | "DI" | "DO" | "COMM",
  "rating":  "<voltage and/or current rating using a value from this exact list — choose the closest match: '4-20 mA / 24 VDC' | '0-10 V / 24 VDC' | '24 VDC' | '110 VAC' | '220 VAC' | '415 VAC 3-phase' | 'PT100 RTD' | 'Thermocouple Type K' | 'Pulse / Frequency' | 'Other'>",
  "comm":    "<communication protocol/medium using a value from this exact list — choose the closest match: 'Hard-wired' | 'HART' | 'Foundation Fieldbus' | 'PROFIBUS PA' | 'PROFIBUS DP' | 'PROFINET' | 'EtherNet/IP' | 'EtherCAT' | 'Modbus RTU' | 'Modbus TCP' | 'IO-Link' | 'OPC UA' | 'Other'>",
  "notes":   "<short one-line description of what the device is, e.g. 'Pressure transmitter, 0-16 bar, HART'>"
}
\`\`\`

Rules:
1. Use the EXACT enum values listed above for ioType, rating, and comm.
2. If the model number is unfamiliar / ambiguous, return your best educated guess based on naming conventions (e.g. "PT" prefix → Pressure Transmitter → AI / 4-20 mA / HART).
3. Output ONLY the JSON inside the \`\`\`json fence — no commentary.`;

function extractJsonBlock(content: string): string {
  const fenceMatch = content.match(/\`\`\`(?:json)?\s*([\s\S]*?)\`\`\`/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const braceMatch = content.match(/\{[\s\S]*\}/);
  if (braceMatch) return braceMatch[0];
  return content.trim();
}

/**
 * Look up a single model number. Always resolves; returns null on any failure.
 */
export async function lookupInstrumentModel(modelNumber: string): Promise<InstrumentLookupResult | null> {
  const cleaned = modelNumber.trim();
  if (!cleaned) return null;

  try {
    // System prompt now lives on the backend. We just send the model number.
    const response = await fetch(`${env.apiUrl}/api/lookup-instrument`, {
      method : 'POST',
      headers: {
        ...(await authHeaders()),
        'Content-Type': 'application/json',
      },
      body   : JSON.stringify({ model_number: cleaned }),
    });

    if (!response.ok) return null;

    const data    = await response.json() as { content?: string };
    const content = data.content ?? '';
    const jsonStr = extractJsonBlock(content);

    let parsed: unknown;
    try { parsed = JSON.parse(jsonStr); } catch { return null; }
    if (typeof parsed !== 'object' || parsed === null) return null;

    const r = parsed as Record<string, unknown>;
    const brand  = String(r.brand  ?? '').trim();
    const ioType = String(r.ioType ?? '').trim() as IOSignalType;
    const rating = String(r.rating ?? '').trim();
    const comm   = String(r.comm   ?? '').trim();
    const notes  = String(r.notes  ?? '').trim();

    if (!brand && !rating && !comm) return null; // useless result
    return { brand, ioType, rating, comm, notes };
  } catch (err) {
    console.warn('[instrumentLookup] failed:', err);
    return null;
  }
}

// ── Common instrumentation brands — used to populate the Brand dropdown ──────

export const INSTRUMENT_BRANDS: string[] = [
  'Siemens',
  'Endress+Hauser',
  'Emerson Rosemount',
  'Yokogawa',
  'ABB',
  'Honeywell',
  'Vega',
  'Krohne',
  'Schneider Electric',
  'Rockwell / Allen-Bradley',
  'Mitsubishi Electric',
  'Omron',
  'Beckhoff',
  'Phoenix Contact',
  'WAGO',
  'Bürkert',
  'IFM',
  'Pepperl+Fuchs',
  'SICK',
  'Turck',
  'Festo',
  'SMC',
  'Banner',
  'Hach',
  'Foxboro',
  'Magnetrol',
  'Other',
];
