// ============================================================
// Project Analyzer — sends the project description + uploaded
// reference documents to the AI and asks it to extract
// structured wizard-field suggestions. Result is a partial
// ProjectWizardData object containing only confidently
// inferred fields.
// ============================================================

import type { ProjectWizardData, ProjectReferenceFile } from '../../types/project-studio';
import { env } from '../../config/env';
import { authHeaders } from '../api';

// All the field keys we want the AI to potentially fill in
export type AnalyzableField = Exclude<
  keyof ProjectWizardData,
  // Identity fields are entered manually in Step 1
  | 'projectName'
  | 'referenceTag'
  | 'clientName'
  | 'companyName'
  | 'projectCity'
  | 'projectCountry'
  | 'projectDescription'
  | 'projectDocuments'
  | 'targetCompletionDate'
  | 'revisionControl'
  | 'existingSystemDescription'
  | 'requiredChangesScope'
>;

export type ProjectAnalysisResult = Partial<Pick<ProjectWizardData, AnalyzableField>>;

// ── System prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a senior industrial automation project analyst. Your task is to read a project description and uploaded reference documents, then extract structured wizard-field values that describe the project.

You MUST respond with ONLY a single valid JSON object inside one \`\`\`json code block — no prose, no commentary, no apologies.

The JSON object must use this schema (every key is OPTIONAL — only include keys whose values you can confidently infer from the input):

\`\`\`json
{
  "projectType":            "new_installation" | "upgrade_retrofit" | "migration" | "expansion" | "feasibility_study" | "maintenance_support",
  "industry":               "oil_gas" | "water_wastewater" | "power_energy" | "food_beverage" | "pharmaceutical" | "chemical" | "building_automation" | "manufacturing" | "mining" | "marine" | "entertainment" | "other",
  "projectPhase":           "concept_feed" | "detailed_design" | "procurement" | "installation" | "commissioning" | "handover_asbuilt",
  "estimatedValue":         "lt_50k" | "50k_250k" | "250k_1m" | "1m_5m" | "gt_5m",
  "projectScope":           ["plc_programming" | "scada_hmi" | "electrical_design" | "instrumentation" | "network_comms" | "safety_sis" | "drive_systems" | "mcc_panel" | "field_wiring" | "commissioning_only"],

  "plcPlatforms":           ["siemens_tia" | "rockwell_studio5000" | "schneider_ecostruxure" | "abb_automation_builder" | "mitsubishi_gx_works" | "omron_sysmac" | "beckhoff_twincat" | "codesys" | "other"],
  "scadaPlatforms":         ["siemens_wincc" | "wonderware_aveva" | "factorytalk_view" | "ignition" | "citect" | "pcvue" | "aveva_system_platform" | "other" | "none"],
  "communicationProtocols": ["profibus" | "profinet" | "ethernet_ip" | "modbus_rtu" | "modbus_tcp" | "devicenet" | "canopen" | "opc_ua" | "mqtt" | "dnp3" | "iec_61850" | "other"],
  "fieldInstrumentTypes":   ["pressure_transmitters" | "temperature_sensors" | "flow_meters" | "level_transmitters" | "valve_positioners" | "actuators" | "vfds_drives" | "analyzers" | "switches" | "other"],
  "fieldInstrumentList":    [{
                              "modelNumber": "<manufacturer model/part number e.g. SITRANS P310>",
                              "brand":       "<manufacturer/brand e.g. Siemens, Endress+Hauser>",
                              "ioType":      "AI" | "AO" | "DI" | "DO" | "COMM",
                              "rating":      "<voltage / current rating e.g. 4-20 mA / 24 VDC, 24 VDC, 220 VAC>",
                              "comm":        "<communication protocol/medium e.g. HART, PROFIBUS PA, Hard-wired>",
                              "quantity":    <integer>
                            }],
  "ioCount":                "lt_50" | "50_200" | "200_500" | "500_1000" | "1000_2000" | "gt_2000",
  "powerVoltage":           "24vdc" | "110vac" | "220vac" | "415vac_3phase" | "mixed",
  "controlPanelRequired":   true | false,
  "numberOfPanels":         <integer>,

  "safetyClassification":       "standard" | "sis_sil" | "both",
  "silTarget":                  "sil1" | "sil2" | "sil3",
  "safetyStandards":            ["iec_61511" | "iec_61508" | "iso_13849" | "en_62061" | "other"],
  "hazardousAreaPresent":       true | false,
  "hazardousZonesField":        ["zone_0" | "zone_1" | "zone_2" | "zone_20" | "zone_21" | "zone_22" | "class_i_div_1" | "class_i_div_2" | "nec_cec"],
  "hazardousZonesControl":      ["zone_0" | "zone_1" | "zone_2" | "zone_20" | "zone_21" | "zone_22" | "class_i_div_1" | "class_i_div_2" | "nec_cec"],
  "isBarrierAvailable":         true | false,
  "atexRequired":               true | false,
  "esdRequired":                true | false,

  "operatingModes":         ["auto" | "manual" | "semi_auto" | "remote" | "local" | "maintenance" | "safe_state"],
  "interlocksRequired":     true | false,
  "interlocksDescription":  "<string>",
  "alarmManagement":        true | false,
  "alarmStandard":          "eemua_191" | "isa_18_2" | "site_specific",
  "smsAlarms":              true | false,
  "warningsEnabled":        true | false,
  "trendsHistorian":        true | false,
  "energyManagement":       true | false,
  "regulatoryControl":      true | false,

  "fatRequired":                  true | false,
  "fatLocation":                  "<string>",
  "satRequired":                  true | false,
  "loopChecks":                   true | false,
  "commissioningChecklistRequired": true | false,
  "performanceTesting":           true | false,
  "methodOfStatementRequired":    true | false,
  "riskAssessmentRequired":       true | false,
  "omManualRequired":             true | false,
  "trainingRequired":       true | false,
  "trainingTypes":          ["operator" | "maintenance" | "plc_scada_advanced"],

  "documentationStandards": ["iec_61131_3" | "iec_62443" | "iso_9001" | "client_specific"],
  "drawingStandard":        "iec_iso" | "ansi_ieee" | "bs" | "client_specific" | "not_applicable",
  "deliverableFormats":     ["pdf" | "docx" | "xlsx" | "dwg" | "vsdx" | "native_plc"],
  "language":               "english" | "arabic" | "french" | "german" | "other",
  "units":                  "si_metric" | "imperial" | "mixed",

  "specialRequirements":    "<string>"
}
\`\`\`

Rules:
1. **Only include keys you can confidently infer** from the description or attached documents. Omit any key you are unsure about — do NOT guess.
2. For enum fields, you MUST use one of the listed values exactly (case-sensitive, snake_case).
3. For array fields, return only items you have evidence for.
4. For boolean fields, only include them when there is clear evidence in the input.
5. For free-text fields (interlocksDescription, fatLocation, specialRequirements), keep the answer concise (under 200 characters).
6. Do not include the identity fields (project name, client, etc.) — they are filled separately.
7. Output ONLY the JSON inside one \`\`\`json fence — nothing else.`;

// ── User prompt builder ──────────────────────────────────────────────────────

function buildUserPrompt(description: string, docs: ProjectReferenceFile[]): string {
  const lines: string[] = [];
  lines.push('## Project Description\n');
  lines.push(description.trim() || '(no description provided)');

  if (docs.length > 0) {
    lines.push('\n\n## Uploaded Reference Documents\n');
    let used = 0;
    const TOTAL_BUDGET = 24_000;     // chars
    const PER_DOC      = 8_000;
    for (const d of docs) {
      if (used >= TOTAL_BUDGET) {
        lines.push(`\n_(${docs.length} total documents — additional content omitted to stay within prompt limits.)_`);
        break;
      }
      const remaining = TOTAL_BUDGET - used;
      const budget    = Math.min(PER_DOC, remaining);
      const snippet   = d.contentText.slice(0, budget);
      const truncated = d.contentText.length > snippet.length;

      lines.push(`\n### ${d.name} (${d.mimeType || 'unknown'})`);
      if (snippet.trim()) {
        lines.push('```\n' + snippet + (truncated ? '\n…(truncated)' : '') + '\n```');
        used += snippet.length;
      } else {
        lines.push('_Binary file — name & type acknowledged, content not extractable._');
      }
    }
  }

  lines.push(
    '\n\nNow analyze the above and produce the JSON object as specified. Output ONLY the JSON inside one ```json fence.',
  );
  return lines.join('\n');
}

// ── JSON extraction & parsing ────────────────────────────────────────────────

function extractJsonBlock(content: string): string {
  // Try fenced ```json block first
  const fenceMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  // Fallback: try to extract first {...} object
  const braceMatch = content.match(/\{[\s\S]*\}/);
  if (braceMatch) return braceMatch[0];
  return content.trim();
}

/**
 * Strip any keys whose values are clearly empty / unset so we
 * don't overwrite valid wizard data with zeros.
 */
function pruneEmpty(obj: Record<string, unknown>): ProjectAnalysisResult {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as ProjectAnalysisResult;
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Sends the project description + uploaded documents to the AI and
 * returns suggested wizard-field values. Always resolves — failures
 * return an empty object so callers can degrade gracefully.
 */
export async function analyzeProject(
  description: string,
  docs       : ProjectReferenceFile[],
): Promise<ProjectAnalysisResult> {
  try {
    // Prompts assembled server-side. Frontend just sends description + files;
    // the backend's project_studio/prompts.py builds the analyzer prompt.
    const response = await fetch(`${env.apiUrl}/api/analyze-project`, {
      method : 'POST',
      headers: {
        ...(await authHeaders()),
        'Content-Type': 'application/json',
      },
      body   : JSON.stringify({ description, files: docs }),
    });

    if (!response.ok) {
      console.warn('[projectAnalyzer] HTTP error', response.status);
      return {};
    }

    const data    = await response.json() as { content?: string };
    const content = data.content ?? '';
    const jsonStr = extractJsonBlock(content);

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (err) {
      console.warn('[projectAnalyzer] JSON parse failed', err, jsonStr.slice(0, 200));
      return {};
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    return pruneEmpty(parsed as Record<string, unknown>);
  } catch (err) {
    console.warn('[projectAnalyzer] Request failed', err);
    return {};
  }
}

// ── Helper: detect if a wizard field already has a meaningful value ──────────

export function isFieldEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}
