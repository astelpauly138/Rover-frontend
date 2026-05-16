// ============================================================
// wizardFieldHighlight — coordinates the "click an optional doc
// in Step 8 → jump to the wizard step that needs filling and
// blink the offending field" UX.
// ============================================================

/** Maps a human-readable missing-field label (from unlockLogic) to a wizard step + DOM marker. */
export interface FieldTarget {
  step       : number;
  fieldKey   : string;   // matches data-wizard-field attribute on the input/section
  label      : string;   // user-facing label (used for the suggestion text)
}

const FIELD_TARGETS: Array<{ match: RegExp; step: number; fieldKey: string; label: string }> = [
  // Step 2
  { match: /project type/i,            step: 2, fieldKey: 'projectType',          label: 'Project Type' },
  { match: /project scope/i,           step: 2, fieldKey: 'projectScope',         label: 'Project Scope' },
  { match: /industry/i,                step: 2, fieldKey: 'industry',             label: 'Industry' },
  { match: /project phase/i,           step: 2, fieldKey: 'projectPhase',         label: 'Project Phase' },

  // Step 3
  { match: /plc platform/i,            step: 3, fieldKey: 'plcPlatforms',         label: 'PLC Platform' },
  { match: /scada/i,                   step: 3, fieldKey: 'scadaPlatforms',       label: 'SCADA / HMI Platform' },
  { match: /communication protocol/i,  step: 3, fieldKey: 'communicationProtocols', label: 'Communication Protocols' },
  { match: /field instrument/i,        step: 3, fieldKey: 'fieldInstrumentList', label: 'Field Instruments' },
  { match: /i\/o count/i,              step: 3, fieldKey: 'fieldInstrumentList', label: 'Field Instruments' },
  { match: /power voltage/i,           step: 3, fieldKey: 'fieldInstrumentList', label: 'Field Instruments (voltage)' },
  { match: /control panel/i,           step: 3, fieldKey: 'controlPanelRequired',label: 'Control Panel Required' },

  // Step 4
  { match: /safety classification/i,   step: 4, fieldKey: 'safetyClassification',label: 'Safety Classification' },
  { match: /sil target/i,              step: 4, fieldKey: 'silTarget',            label: 'SIL Target' },
  { match: /hazardous area/i,          step: 4, fieldKey: 'hazardousAreaPresent',label: 'Hazardous Area' },
  { match: /atex/i,                    step: 4, fieldKey: 'atexRequired',        label: 'ATEX Required' },
  { match: /esd/i,                     step: 4, fieldKey: 'esdRequired',         label: 'ESD Required' },

  // Step 5
  { match: /operating mode/i,          step: 5, fieldKey: 'operatingModes',      label: 'Operating Mode' },
  { match: /control mode/i,            step: 5, fieldKey: 'controlMode',         label: 'Control Mode' },
  { match: /interlock/i,               step: 5, fieldKey: 'interlocksRequired', label: 'Interlocks' },
  { match: /alarm/i,                   step: 5, fieldKey: 'alarmManagement',    label: 'Alarm Management' },

  // Step 6
  { match: /fat/i,                     step: 6, fieldKey: 'fatRequired',         label: 'FAT Required' },
  { match: /sat/i,                     step: 6, fieldKey: 'satRequired',         label: 'SAT Required' },
  { match: /loop check/i,              step: 6, fieldKey: 'loopChecks',          label: 'Loop Checks' },
  { match: /commissioning/i,           step: 6, fieldKey: 'commissioningChecklistRequired', label: 'Commissioning Checklist' },
  { match: /hazop|risk assessment/i,   step: 6, fieldKey: 'riskAssessmentRequired', label: 'Risk Assessment' },
  { match: /method of statement/i,     step: 6, fieldKey: 'methodOfStatementRequired', label: 'Method of Statement' },
  { match: /o&m|manual/i,              step: 6, fieldKey: 'omManualRequired',   label: 'O&M Manual' },

  // Step 7
  { match: /deliverable format/i,      step: 7, fieldKey: 'deliverableFormats', label: 'Deliverable Formats' },
  { match: /language/i,                step: 7, fieldKey: 'language',           label: 'Language' },
  { match: /units/i,                   step: 7, fieldKey: 'units',              label: 'Units' },
];

/** Best-effort mapping from a missingFields label to a wizard target. */
export function findFieldTarget(label: string): FieldTarget | null {
  const t = FIELD_TARGETS.find((entry) => entry.match.test(label));
  if (!t) return null;
  return { step: t.step, fieldKey: t.fieldKey, label: t.label };
}

// ── Highlight orchestration ──────────────────────────────────────────────────

const HIGHLIGHT_EVENT = 'rover-wizard-highlight-field';

/** Fire-and-forget: navigate to step + flag the field to blink. */
export function requestFieldHighlight(fieldKey: string): void {
  // Slight delay so the step component has time to mount
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(HIGHLIGHT_EVENT, { detail: { fieldKey } }));
  }, 250);
}

/** Each step component installs a single listener for incoming highlight requests. */
export function subscribeToHighlights(handler: (fieldKey: string) => void): () => void {
  const listener = (e: Event) => {
    const ce = e as CustomEvent<{ fieldKey: string }>;
    if (ce.detail?.fieldKey) handler(ce.detail.fieldKey);
  };
  window.addEventListener(HIGHLIGHT_EVENT, listener);
  return () => window.removeEventListener(HIGHLIGHT_EVENT, listener);
}

/** Apply the blink class to a `[data-wizard-field=fieldKey]` element and remove it after the animation. */
export function blinkField(fieldKey: string): void {
  const el = document.querySelector<HTMLElement>(`[data-wizard-field="${fieldKey}"]`);
  if (!el) return;
  el.classList.remove('rover-field-blink');
  // Force reflow so the animation restarts when triggered twice in a row
  void el.offsetWidth;
  el.classList.add('rover-field-blink');
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  // Remove the class after the animation finishes (~4.4s)
  setTimeout(() => el.classList.remove('rover-field-blink'), 5000);
}
