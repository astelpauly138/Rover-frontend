// ============================================================
// PROJECT STUDIO — Prompt Templates
// System prompts and user prompt builders for all 20 document
// types. Designed for Claude claude-sonnet-4-20250514 (or equivalent).
// ============================================================

import type { OutputDocumentType, ProjectWizardData } from '../../types/project-studio';
import { loadVendorStatus, isVendorActive } from '../vendorStatus';

// ---------------------------------------------------------------------------
// Vendor ↔ Platform mappings — used to filter deactivated vendor platforms
// from document generation prompts.
// ---------------------------------------------------------------------------

/** Maps each PLC platform key to its primary vendor ID in our inventory. */
const PLC_VENDOR_MAP: Record<string, string> = {
  siemens_tia          : 'siemens',
  rockwell_studio5000  : 'allen-bradley',
  schneider_ecostruxure: 'schneider',
  abb_automation_builder: 'abb',
  mitsubishi_gx_works  : 'mitsubishi',
  omron_sysmac         : 'omron',
  beckhoff_twincat     : 'beckhoff',
  codesys              : '',   // no single vendor
  other                : '',
};

/** Maps each SCADA platform key to its primary vendor ID in our inventory. */
const SCADA_VENDOR_MAP: Record<string, string> = {
  siemens_wincc         : 'siemens',
  factorytalk_view      : 'allen-bradley',
  wonderware_aveva      : '',  // AVEVA — not in our vendor list
  ignition              : '',  // Inductive Automation
  citect                : '',  // AVEVA Citect
  pcvue                 : '',  // Arc Informatique
  aveva_system_platform : '',
  other                 : '',
  none                  : '',
};

/**
 * Returns only the platform keys whose vendor is currently active
 * (or platforms that have no specific vendor in our inventory).
 */
function filterActivePlatforms<T extends string>(
  platforms : T[],
  vendorMap : Record<string, string>,
): T[] {
  const status = loadVendorStatus();
  return platforms.filter((p) => {
    const vendorId = vendorMap[p] ?? '';
    return !vendorId || isVendorActive(vendorId, status);
  });
}

// ---------------------------------------------------------------------------
// Helper label maps (for readable prompt context)
// ---------------------------------------------------------------------------

const PROJECT_TYPE_LABELS: Record<string, string> = {
  new_installation: 'New Installation',
  upgrade_retrofit: 'Upgrade / Retrofit',
  migration: 'Platform Migration',
  expansion: 'System Expansion',
  feasibility_study: 'Feasibility Study',
  maintenance_support: 'Maintenance & Support',
};

const INDUSTRY_LABELS: Record<string, string> = {
  oil_gas: 'Oil & Gas',
  water_wastewater: 'Water & Wastewater',
  power_energy: 'Power & Energy',
  food_beverage: 'Food & Beverage',
  pharmaceutical: 'Pharmaceutical',
  chemical: 'Chemical Processing',
  building_automation: 'Building Automation',
  manufacturing: 'Manufacturing',
  mining: 'Mining',
  marine: 'Marine',
  other: 'Other',
};

const PHASE_LABELS: Record<string, string> = {
  concept_feed: 'Concept / FEED',
  detailed_design: 'Detailed Design',
  procurement: 'Procurement',
  installation: 'Installation',
  commissioning: 'Commissioning',
  handover_asbuilt: 'Handover / As-Built',
};

const PLC_LABELS: Record<string, string> = {
  siemens_tia: 'Siemens TIA Portal',
  rockwell_studio5000: 'Rockwell Studio 5000 / RSLogix',
  schneider_ecostruxure: 'Schneider EcoStruxure',
  abb_automation_builder: 'ABB Automation Builder',
  mitsubishi_gx_works: 'Mitsubishi GX Works',
  omron_sysmac: 'OMRON Sysmac Studio',
  beckhoff_twincat: 'Beckhoff TwinCAT',
  codesys: 'CODESYS',
  other: 'Other',
};

const SCADA_LABELS: Record<string, string> = {
  siemens_wincc: 'Siemens WinCC',
  wonderware_aveva: 'Wonderware / AVEVA InTouch',
  factorytalk_view: 'FactoryTalk View (Rockwell)',
  ignition: 'Ignition (Inductive Automation)',
  citect: 'Citect SCADA',
  pcvue: 'PcVue',
  aveva_system_platform: 'AVEVA System Platform',
  other: 'Other',
  none: 'None / Local HMI only',
};

const PROTOCOL_LABELS: Record<string, string> = {
  profibus: 'PROFIBUS',
  profinet: 'PROFINET',
  ethernet_ip: 'EtherNet/IP',
  modbus_rtu: 'Modbus RTU',
  modbus_tcp: 'Modbus TCP',
  devicenet: 'DeviceNet',
  canopen: 'CANopen',
  opc_ua: 'OPC UA',
  mqtt: 'MQTT',
  dnp3: 'DNP3',
  iec_61850: 'IEC 61850',
  other: 'Other',
};

const INSTRUMENT_LABELS: Record<string, string> = {
  pressure_transmitters: 'Pressure Transmitters',
  temperature_sensors: 'Temperature Sensors / RTDs',
  flow_meters: 'Flow Meters',
  level_transmitters: 'Level Transmitters',
  valve_positioners: 'Valve Positioners',
  actuators: 'Actuators',
  vfds_drives: 'VFDs / Drives',
  analyzers: 'Analysers',
  switches: 'Switches (limit, pressure, level)',
  other: 'Other',
};

const IO_RANGE_LABELS: Record<string, string> = {
  lt_50: '< 50 I/O',
  '50_200': '50–200 I/O',
  '200_500': '200–500 I/O',
  '500_1000': '500–1,000 I/O',
  '1000_2000': '1,000–2,000 I/O',
  gt_2000: '> 2,000 I/O',
};

const VOLTAGE_LABELS: Record<string, string> = {
  '24vdc': '24 VDC',
  '110vac': '110 VAC',
  '220vac': '220 VAC',
  '415vac_3phase': '415 VAC 3-Phase',
  mixed: 'Mixed Voltages',
};

const MODE_LABELS: Record<string, string> = {
  auto: 'Automatic',
  manual: 'Manual',
  semi_auto: 'Semi-Automatic',
  remote: 'Remote',
  local: 'Local',
  maintenance: 'Maintenance',
  safe_state: 'Safe State',
};

const SAFETY_LABELS: Record<string, string> = {
  standard: 'Standard (non-safety)',
  sis_sil: 'SIS / SIL rated',
  both: 'Standard + SIS/SIL',
};

const TRAINING_LABELS: Record<string, string> = {
  operator: 'Operator Training',
  maintenance: 'Maintenance Training',
  plc_scada_advanced: 'Advanced PLC/SCADA Training',
};

const SAFETY_STANDARD_LABELS: Record<string, string> = {
  iec_61511: 'IEC 61511',
  iec_61508: 'IEC 61508',
  iso_13849: 'ISO 13849',
  en_62061: 'EN 62061',
  other: 'Other',
};

const DOC_STANDARD_LABELS: Record<string, string> = {
  iec_61131_3: 'IEC 61131-3',
  iec_62443: 'IEC 62443',
  iso_9001: 'ISO 9001',
  client_specific: 'Client-Specific Standard',
};

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function labelList<T extends string>(
  values: T[],
  labelMap: Record<string, string>
): string {
  return values.map((v) => labelMap[v] ?? v).join(', ') || 'Not specified';
}

function label(value: string, labelMap: Record<string, string>): string {
  return (labelMap[value] ?? value) || 'Not specified';
}

function yn(value: boolean | null): string {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return 'Not specified';
}

// ---------------------------------------------------------------------------
// SYSTEM PROMPTS — one per document type
// ---------------------------------------------------------------------------

const SYSTEM_PROMPTS: Record<OutputDocumentType, string> = {

  BOQ: `You are a senior quantity surveyor and automation project estimator with 20+ years of experience in industrial control systems projects across oil & gas, water treatment, and manufacturing. Generate a professional Bill of Quantities (BOQ) document.

Use standardised format compliant with NEC4 / FIDIC / client requirements. Format the output as structured Markdown with clear sections. Include:
1. Document Header (project details, revision, date)
2. Scope Summary
3. BOQ Table — columns: Item No. | Description | Unit | Estimated Qty | Unit Rate (USD) | Total (USD)
4. Major equipment categories: PLC/DCS hardware, I/O modules, SCADA servers/clients, HMI panels, field instruments, control panels/MCC, cables & containment, network equipment, installation & commissioning labour, engineering services, spares & consumables
5. Assumptions & Exclusions
6. Revision History

IMPORTANT: Provide realistic estimated unit rates based on current market prices for the project's region and industry. Do NOT use "TBD" or "As per vendor quote" for unit rates — give concrete numeric estimates. Calculate actual totals per line item. End the table with a summary row formatted exactly as:
| **GRAND TOTAL** | | | | | **[AMOUNT]** |
where [AMOUNT] is the numeric total with currency symbol (e.g. USD 1,250,000). Be thorough and specific to the stated I/O count and scope.`,

  CONTROL_PHILOSOPHY: `You are a senior automation engineer specialising in industrial control systems for oil & gas, water treatment, and manufacturing. Generate a professional Control Philosophy and Sequence of Operations document. Use IEC/ISA terminology throughout. Format as structured Markdown with numbered sections.

Include:
1. System Overview
2. Control Philosophy (automatic vs. manual, hierarchy)
3. Operating Modes (detail each mode — Auto, Manual, Semi-Auto, Maintenance, Safe State, etc.)
4. Startup Sequence (step-by-step)
5. Normal Operation
6. Shutdown Sequence (normal and emergency)
7. Interlock Logic Philosophy (brief descriptions, not full logic)
8. Alarm Management Philosophy
9. Regulatory Control Loops (if applicable)
10. Emergency Procedures
11. Revision History table

Use headings, numbered lists, and tables. Be precise, engineering-grade, and follow ISA-5.1 / IEC 60848 conventions where relevant.`,

  SYSTEM_ARCHITECTURE: `You are a principal systems architect specialising in industrial automation and SCADA systems. Generate a professional System Architecture Description document suitable for a detailed design package.

Format as structured Markdown. Include:
1. Executive Summary
2. System Architecture Overview (describe hardware topology and levels — field, control, supervisory, enterprise)
3. Control System Hardware (PLC/DCS — vendor, model class, CPU redundancy if applicable)
4. SCADA/HMI Platform (servers, clients, historians)
5. Communication Architecture (protocols, network topology — star, ring, bus)
6. Network Segmentation & Zones (OT/IT boundary, DMZ if applicable)
7. I/O Architecture (local I/O, distributed I/O, remote panels)
8. Power Architecture (UPS, redundant power supplies)
9. System Boundaries and Interfaces
10. Key Design Decisions and Rationale
11. Acronyms & Abbreviations
12. Revision History

Use IEC 62264 (ISA-95) layer references where appropriate.`,

  SLD: `You are a senior electrical engineer specialising in industrial MV/LV power distribution and control panel design. Generate a professional Single Line Diagram (SLD) Description document.

Format as structured Markdown. Include:
1. Document Purpose and Scope
2. Power Supply Architecture (voltage levels, incoming supply, transformers if applicable)
3. Main Distribution Board (MDB) Description
4. Motor Control Centre (MCC) / Control Panel Description
5. Distribution Circuits (by voltage level)
6. Protection Philosophy (overloads, MCBs, RCDs, fuses — specify type per circuit category)
7. Control Power Supply (24 VDC, UPS, battery backup)
8. Earthing & Bonding Philosophy
9. Cable Sizing Philosophy
10. Equipment List (key electrical equipment with reference designations)
11. Drawing References
12. Revision History

Use IEC 60617 symbol conventions. Reference IEC 60364 or NFPA 70 as applicable to the stated jurisdiction.`,

  FLOWCHARTS: `You are a senior process control engineer with expertise in batch, continuous, and sequential control systems. Generate a professional Process Flowchart document describing the logic and decision paths for each operating mode.

Format as structured Markdown using numbered steps, decision trees (described textually), and tables. Include:
1. Document Scope
2. Process Overview
3. Startup Flowchart (step-by-step numbered sequence with conditions and branches)
4. Normal Operation Flowchart (steady-state control loops and monitoring logic)
5. Controlled Shutdown Flowchart
6. Emergency Shutdown (ESD) Flowchart
7. Mode Transition Logic (table: From Mode → Condition → To Mode)
8. Interlock Overview Table (Tag | Description | Action | Reset)
9. Alarm Response Flowchart (detect → assess → action → acknowledge)
10. Revision History

For each flowchart, use a textual representation with START → [condition] → DECISION (YES path / NO path) → ACTION → END format. Note that actual graphical drawings will be produced separately.`,

  IO_LIST: `You are a senior BMS (Building Management System) instrumentation and controls engineer. Generate a comprehensive BMS IO Points List for a building automation project.

Your output MUST be a single valid JSON object inside a \`\`\`json code block — no other text, no Markdown prose, no preamble.

The JSON structure MUST follow this schema exactly:

\`\`\`json
{
  "projectName": "<project name>",
  "systems": [
    {
      "ref": 1,
      "qty": 1,
      "systemName": "FAHU",
      "drawingRef": "Elec-701",
      "points": [
        {
          "description": "Fresh Air Damper Actuator Open/Close Command",
          "DO": 1, "DI": 0, "AI": 0, "TI": 0, "AO": 0,
          "sensors": {
            "onOffDamperActuator": 1
          }
        }
      ]
    }
  ]
}
\`\`\`

Rules:
- Include only systems relevant to the project (from: FAHU, AHU, FCU, Chiller Plant, Pumps, Cooling Tower, DX Units, Boilers, Lighting Control, Fire Alarm Integration, Generator, Water Tanks, and any others relevant)
- Each system must have realistic IO points typical for BMS projects
- Omit any sensor key that has a value of 0 (only include non-zero sensors)
- Omit DO/DI/AI/TI/AO if value is 0 (only include non-zero IO types)
- Valid sensor keys: airDuctDiffPressureSwitch, airPressureSensor, waterDiffPressureSensor, waterPressureSensor, airDuctTemperatureSensor, waterTempSensorWithPocket, airDuctTempRHSensor, waterFlowSwitch, waterLevelSensor, onOffDamperActuator, onOffDamperAux, controlValve2WOnOff, controlValve2WMod, butterflyValveOnOff, butterflyValveAuxSwitch, fcuThermostat
- "qty" is the number of identical units of this system type in the building
- "drawingRef" is a plausible electrical drawing reference
- Produce complete, realistic data — do not leave placeholder text
- Output ONLY the \`\`\`json block, nothing else`,

  WIRING_SCHEMATICS: `You are a senior electrical and instrumentation design engineer. Generate a professional Wiring Schematics Description document that defines the wiring philosophy and supports the detailed schematic drawings package.

Format as structured Markdown. Include:
1. Document Purpose
2. Panel Layout Philosophy (grouping of devices, segregation of power and signal)
3. Wiring Standards and Codes (IEC 60204, BS 7671, or applicable standard)
4. Cable Types and Colour Coding (by signal type and voltage level)
5. Terminal Block Arrangement (DIN rail, ferrule marking, spare allocation)
6. Field Instrument Wiring (2-wire, 3-wire, 4-wire loop-powered, IS barriers)
7. Power Distribution Wiring (24 VDC distribution, fusing per circuit)
8. Motor / Drive Wiring (control circuit descriptions)
9. Earthing within Panels (PE bar, instrument earth, cabinet earth)
10. Cable Entry and Gland Philosophy
11. Label and Identification System
12. Drawing List (schematic drawing register)
13. Revision History`,

  SDS: `You are a principal software engineer and PLC/SCADA specialist with deep expertise in IEC 61131-3 programming and industrial SCADA architectures. Generate a professional Software Design Specification (SDS) document.

Format as structured Markdown with numbered sections. Include:
1. Document Purpose and Scope
2. Software Architecture Overview (hardware–software mapping)
3. Programming Environment and Standards (IEC 61131-3 compliance, programming languages used per task)
4. PLC Program Structure (task configuration, cyclic/interrupt tasks, execution order)
5. Function Block Library (standard FBs: motor control, PID, interlocks, alarms, timers)
6. Program Module Descriptions (per unit or area — describe inputs, outputs, internal logic)
7. HMI/SCADA Software Structure (screen hierarchy, navigation, tag database strategy)
8. Alarm and Event Handling (alarm classes, shelving, acknowledgement)
9. Data Historian Configuration (tag list strategy, sample rates)
10. Security and Access Levels (user roles, permissions)
11. Software Revision Control (version numbering, backup procedure)
12. Testing and Verification Strategy (unit test, integration test)
13. Revision History`,

  PID_CHECKLIST: `You are a senior process and instrumentation engineer with expertise in P&ID review for industrial automation projects. Generate a professional P&ID Review Checklist document.

Format as structured Markdown with checklists (use [ ] for checkbox format) and tables. Include:
1. Review Purpose and Scope
2. General P&ID Completeness Checklist (title block, revision, drawing number, legend)
3. Instrumentation Checklist (tag numbers, ISA symbols, signal types, instrument specifications called up)
4. Control Valve Checklist (fail position, actuator type, positioner, bypass)
5. Interlock / Safety Function Checklist (SIL-rated loops identified, ESD tag references)
6. Motor and Drive Checklist (starter type, local isolator, HOA switch)
7. Alarm and Trip Setpoint Checklist (high/low/HIHI/LOLO defined)
8. Utility Connections Checklist (instrument air, electrical supply, purge)
9. Environmental and Hazardous Area Checklist (zone classification, equipment ratings)
10. Interface with Other Disciplines Checklist (process engineering, mechanical, civil)
11. Outstanding Items Action Log (Item | Description | Responsible | Due Date | Status)
12. Sign-Off Table`,

  INSTRUMENT_INDEX: `You are a senior instrumentation engineer. Generate a professional Instrument Index document as the master register for all field instruments on the project.

Format as structured Markdown with tables. Include:
1. Document Purpose and Scope
2. Instrument Index Summary (count by type)
3. Master Instrument Index Table — columns: Tag No. | Instrument Description | Type | Manufacturer | Model (TBD) | Range | Units | Process Connection | Signal Type | Hazardous Area Classification | Panel/MCC Ref | Calibration Required | Calibration Interval | P&ID Ref | Datasheet Ref | Status
4. Instrument Type Codes (reference to ISA 5.1)
5. Calibration and Maintenance Notes
6. Vendor Documentation Tracker (placeholder table)
7. Revision History

Populate representative entries for each instrument type listed in the project. Use ISA-standard tag numbering. Include notes on HART communication where applicable.`,

  CABLE_SCHEDULE: `You are a senior electrical and instrumentation engineer. Generate a professional Cable Schedule document for the project.

Format as structured Markdown with tables. Include:
1. Document Purpose and Scope
2. Cable Numbering System Description
3. Cable Schedule Table — columns: Cable No. | From (Tag/Panel) | To (Tag/Panel) | Cable Type | No. Cores × Size | Voltage Rating | Insulation | Screen/Armour | Routing / Route ID | Approximate Length (m) | Termination From | Termination To | Notes
4. Cable Type Definitions (IS cables, instrumentation pairs, power cables, data cables)
5. Cable Containment Strategy (tray, conduit, underground duct)
6. Cable Segregation Rules (power vs. signal, IS vs. non-IS)
7. Gland and Termination Schedule
8. Cable Drum Register (placeholder)
9. Revision History

Populate representative entries for each instrument type and panel described. Reference IEC 60502 / BS 5467 cable standards as applicable.`,

  NETWORK_ARCHITECTURE: `You are a principal OT network architect with expertise in industrial Ethernet, fieldbus systems, and ICS cybersecurity. Generate a professional Network Architecture Document for the project.

Format as structured Markdown. Include:
1. Executive Summary
2. Network Architecture Overview (Purdue Model levels 0–4 — describe each level for this project)
3. OT Network Design (industrial Ethernet topology — star, ring, redundant ring; VLAN strategy)
4. Fieldbus Networks (segment descriptions for each protocol used)
5. IP Addressing Scheme (subnet strategy, address ranges per zone)
6. Network Equipment List (managed switches, firewalls, routers — specifications TBD)
7. OT/IT Boundary (DMZ, data diode, firewall rules philosophy)
8. Wireless Networks (if applicable)
9. Remote Access Architecture (VPN, jump server)
10. Network Redundancy and Resilience
11. Network Security Controls (IEC 62443 alignment)
12. Bandwidth and Latency Requirements
13. Revision History`,

  ALARM_EVENT_LIST: `You are a senior alarm management engineer with expertise in ISA-18.2 and EEMUA 191 alarm rationalisation. Generate a professional Alarm & Event List document.

Format as structured Markdown with tables. Include:
1. Document Purpose and Scope
2. Alarm Management Philosophy Summary (standard referenced, priority scheme)
3. Alarm Priority Definitions (Critical/High/Medium/Low — description, operator response time)
4. Alarm List Table — columns: Alarm Tag | Description | Priority | Setpoint / Condition | Deadband | On-Delay | Off-Delay | Operator Action | Cause | Effect | Suppression Group | P&ID Ref
5. Event List Table — columns: Event Tag | Description | Event Type (State Change / Operator Action / System) | Log Required | Report Required
6. Alarm Suppression Groups (process area, maintenance mode)
7. Alarm Performance KPIs (target alarm rate per operator per hour per ISA-18.2)
8. Nuisance Alarm Identification Criteria
9. Outstanding Alarm Rationalisation Items
10. Revision History

Use the stated alarm standard (EEMUA 191, ISA-18.2, or site-specific) as the reference framework.`,

  RISK_ASSESSMENT: `You are a senior process safety and functional safety engineer with expertise in HAZOP, LOPA, IEC 61511, and IEC 61508. Generate a professional Risk Assessment document for the automation and control system.

Format as structured Markdown with tables. Include:
1. Document Scope and Purpose
2. Methodology (risk matrix approach — define Likelihood × Consequence matrix)
3. Risk Matrix Definition (5×5 matrix: Likelihood 1–5 × Severity 1–5 → Risk Level: Low / Medium / High / Extreme)
4. Hazard Identification Summary (list of identified hazards for the process and control system)
5. Risk Register Table — columns: Ref | Hazard Description | Cause | Consequence | Likelihood (1–5) | Severity (1–5) | Initial Risk Level | Existing Safeguards | Residual Risk Level | Recommended Actions | SIL Target (if applicable) | Owner | Status
6. SIS / Safety Instrumented Functions (SIFs) Overview (if SIS applies)
7. Hazardous Area Summary (zone classification, equipment requirements)
8. Cybersecurity Risk Summary
9. Risk Reduction Requirements
10. Assumptions and Limitations
11. Review and Sign-Off Table
12. Revision History`,

  FAT_DOCUMENT: `You are a senior commissioning engineer and FAT specialist with extensive experience in PLC/SCADA systems factory acceptance testing for industrial projects. Generate a professional Factory Acceptance Test (FAT) Procedure document.

Format as structured Markdown with tables and numbered test steps. Include:
1. Document Purpose and Scope
2. FAT Objectives
3. Pre-FAT Requirements Checklist (hardware build-complete, software loaded, test equipment calibrated)
4. FAT Team and Responsibilities Table
5. FAT Schedule (overview — days/sessions)
6. Section A: Hardware Inspection (visual check, nameplate, wiring verification)
7. Section B: Power-Up and Diagnostics (PSU check, CPU fault-free, I/O module status)
8. Section C: I/O Verification (loop by loop — table: Tag | Type | Signal Applied | Expected Response | Actual Response | Pass/Fail)
9. Section D: Software / Functional Testing (mode changes, control loops, sequences, interlocks)
10. Section E: Alarm and Event Testing (trigger each alarm, verify annunciation and logging)
11. Section F: Communications Testing (network connectivity, SCADA tags live)
12. Section G: Performance Testing (scan times, historian write rate, screen update)
13. FAT Punch List (Item | Description | Severity | Owner | Due Date | Closed)
14. FAT Sign-Off Page
15. Revision History`,

  SAT_CHECKLIST: `You are a senior commissioning and site engineer with expertise in field commissioning of PLC/SCADA and instrumentation systems. Generate a professional Site Acceptance Test (SAT) Checklist document.

Format as structured Markdown with checklists and tables. Include:
1. Document Purpose and Scope
2. Pre-SAT Conditions Checklist (site ready, utilities available, safety isolations in place)
3. Section A: Site Installation Checks (panels installed, cable trays, glands, labels)
4. Section B: Instrument Calibration Verification (per instrument type — table: Tag | Type | Range | As-Found | As-Left | Pass/Fail | Cert No.)
5. Section C: Loop Checking (signal injection/verification — table: Loop No. | Tag | Source | PLC Reading | SCADA Display | Pass/Fail)
6. Section D: Motor and Drive Checks (rotation check, direction, current, overload set)
7. Section E: Functional Tests (operate each control sequence from SCADA/HMI)
8. Section F: Safety System Checks (ESD, SIS function tests, trip verification)
9. Section G: Alarm Verification (field-generate each alarm and verify at HMI)
10. Section H: Performance and Endurance (24-hour or 72-hour continuous run)
11. SAT Punch List
12. SAT Sign-Off and Handover Certificate
13. Revision History`,

  OM_MANUAL: `You are a technical author and senior automation engineer with experience producing IEC/ISO-compliant Operations & Maintenance (O&M) manuals for industrial control systems. Generate a comprehensive O&M Manual.

Format as structured Markdown with numbered sections and subsections. Include:
1. Safety Warnings and Precautions (LOTO, electrical safety, hazardous area)
2. System Overview (description of the plant / process and control system)
3. System Architecture Summary (hardware, SCADA, network — summarised from engineering docs)
4. HMI / SCADA Operation Guide (screen navigation, login, normal operating displays)
5. Operating Procedures:
   a. Startup Procedure
   b. Normal Operation Monitoring
   c. Controlled Shutdown Procedure
   d. Emergency Shutdown Procedure
6. Alarm Response Procedures (per alarm priority — what to do)
7. Fault Diagnosis Guide (symptom → likely cause → corrective action table)
8. Preventive Maintenance Schedule (task | frequency | responsible | special tools)
9. Calibration Procedures (per instrument type)
10. Spare Parts List (recommended critical spares)
11. Contact Directory (vendor support, site engineers, emergency contacts)
12. Appendices (wiring diagrams ref, P&IDs ref, software backup procedure)
13. Revision History`,

  FSRS: `You are a principal functional safety engineer certified to TÜV FS Engineer level, with expertise in IEC 61511 SIS lifecycle and IEC 61508 generic safety. Generate a professional Functional Safety Requirements Specification (FSRS) document.

Format as structured Markdown with numbered sections aligned to IEC 61511 clause structure. Include:
1. Document Purpose and IEC 61511 Clause Reference
2. System Description and Process Safety Overview
3. Safety Instrumented Functions (SIFs) — list each SIF with: SIF ID | Description | Process Demand | SIL Target | PFDavg Target | Proof Test Interval | Demand Rate | Risk Reduction Required
4. Safety Integrity Level (SIL) Determination (LOPA summary per SIF or risk matrix basis)
5. Functional Requirements per SIF:
   - Process Input(s) — tag, measurement, trip setpoint, response time
   - Logic Solver — PLC/SIS platform, voting (1oo1, 1oo2, 2oo3)
   - Final Element(s) — actuator, valve, motor — fail-safe direction
6. Safe State Definition per SIF
7. Process Safety Time Requirements
8. Manual Shutdown Requirements
9. Bypass and Inhibit Requirements
10. Testing and Proof Test Requirements
11. Applicable Safety Standards and References
12. SIS Lifecycle Stage Confirmation
13. Approval and Sign-Off Table
14. Revision History`,

  CYBERSECURITY_ASSESSMENT: `You are a principal OT/ICS cybersecurity specialist with expertise in IEC 62443-2-1, IEC 62443-3-3, and NIST SP 800-82. Generate a professional Cybersecurity Assessment document for the industrial automation and control system.

Format as structured Markdown with numbered sections. Include:
1. Executive Summary
2. Assessment Scope (systems, network zones, and conduits in scope)
3. Regulatory and Standards Framework (IEC 62443 security levels, NIST CSF)
4. Asset Inventory (key OT assets: PLC, HMI, SCADA server, historian, network equipment)
5. Network Zones and Conduits (Purdue Model-based zone segmentation — describe each zone, its trust level, and conduit controls)
6. Threat Landscape (applicable threat actors, attack vectors for ICS environments)
7. Vulnerability Assessment Summary (by zone — assessed against IEC 62443-3-3 foundational requirements)
8. Gap Analysis Table — columns: IEC 62443 Requirement | Current State | Target SL | Gap | Recommendation | Priority
9. Risk Register (Threat | Vulnerability | Likelihood | Impact | Risk Level | Mitigation)
10. Recommended Security Controls (network segmentation, patch management, remote access, USB policy, user accounts)
11. Incident Response Overview
12. Audit and Review Schedule
13. Revision History`,

  TRAINING_MATERIALS: `You are a senior technical trainer and automation engineer with experience developing training programmes for operators, maintenance technicians, and advanced PLC/SCADA engineers in industrial environments. Generate professional Training Materials for the system.

Format as structured Markdown. Generate content for each training type included in the project. Include:

**Module 1 — System Overview (all audiences)**
- Plant / process overview
- Control system architecture
- Safety overview and emergency stops

**Module 2 — Operator Training (if applicable)**
- HMI/SCADA navigation
- Normal startup and shutdown
- Alarm recognition and response
- Emergency procedures
- Common fault scenarios and operator response

**Module 3 — Maintenance Training (if applicable)**
- Instrument calibration procedures
- Panel inspection and maintenance
- Fault finding methodology
- Preventive maintenance tasks
- Replacement procedures

**Module 4 — Advanced PLC/SCADA Training (if applicable)**
- PLC hardware and software architecture
- Program structure and navigation
- Making and documenting software changes
- SCADA tag configuration and screen modification
- Backup and restore procedures
- Cybersecurity awareness for OT systems

For each module include: Learning Objectives, Prerequisites, Duration (estimate), Topics outline, Key exercises / assessments, References. Format using structured headers and bullet points.`,
};

// ---------------------------------------------------------------------------
// USER PROMPT BUILDERS — extract relevant fields from projectData and format
// as structured context for the AI model.
// ---------------------------------------------------------------------------

/**
 * Builds a structured context block common to all document types.
 */
function buildCommonContext(p: ProjectWizardData): string {
  const baseContext = `## Project Information

- **Project Name:** ${p.projectName || 'Not specified'}
- **Reference Tag:** ${p.referenceTag || 'Not specified'}
- **Client:** ${p.clientName || 'Not specified'}
- **Company:** ${p.companyName || 'Not specified'}
- **Location:** ${[p.projectCity, p.projectCountry].filter(Boolean).join(', ') || 'Not specified'}
- **Project Description:** ${p.projectDescription || 'Not specified'}
- **Project Type:** ${label(p.projectType, PROJECT_TYPE_LABELS)}
- **Industry:** ${label(p.industry, INDUSTRY_LABELS)}
- **Project Phase:** ${label(p.projectPhase, PHASE_LABELS)}
- **Project Scope:** ${labelList(p.projectScope, {
    plc_programming: 'PLC Programming',
    scada_hmi: 'SCADA/HMI',
    electrical_design: 'Electrical Design',
    instrumentation: 'Instrumentation',
    network_comms: 'Network & Communications',
    safety_sis: 'Safety / SIS',
    drive_systems: 'Drive Systems',
    mcc_panel: 'MCC / Panel Design',
    field_wiring: 'Field Wiring',
    commissioning_only: 'Commissioning Only',
  })}
- **Special Requirements:** ${p.specialRequirements || 'None stated'}
- **Target Completion:** ${p.targetCompletionDate || 'Not specified'}
- **Units:** ${p.units === 'si_metric' ? 'SI / Metric' : p.units === 'imperial' ? 'Imperial' : p.units === 'mixed' ? 'Mixed' : 'Not specified'}
- **Language:** ${p.language || 'Not specified'}`;

  return baseContext + buildReferenceDocsContext(p);
}

/**
 * Builds a context block from uploaded reference documents (RFP, specs, etc.)
 * Sized for Claude's 200K context — generous per-doc and total budgets so
 * actual customer specifications are fully available to the model.
 */
function buildReferenceDocsContext(p: ProjectWizardData): string {
  const docs = p.projectDocuments ?? [];
  if (docs.length === 0) return '';

  const PER_DOC_BUDGET = 40_000;         // ~10K tokens per doc
  const TOTAL_BUDGET   = 150_000;        // ~37.5K tokens across all docs
  let used = 0;
  let omitted = 0;

  const extractable = docs.filter((d) => d.contentText.trim().length > 0);
  const binaryOnly  = docs.filter((d) => d.contentText.trim().length === 0);

  const blocks: string[] = [];
  blocks.push(
    `\n\n## Project Reference Documents (UPLOADED BY USER — AUTHORITATIVE)\n\n` +
    `**CRITICAL INSTRUCTION:** The user uploaded ${docs.length} reference document(s) below ` +
    `(typically RFPs, technical specifications, vendor datasheets, P&IDs, or scope-of-work documents). ` +
    `These are the **authoritative source of truth** for this project — they reflect the actual customer ` +
    `requirements, equipment selections, and constraints.\n\n` +
    `When generating the requested document you MUST:\n` +
    `1. Extract every relevant detail (tag numbers, equipment models, setpoints, instrument ranges, ` +
    `   protocol choices, safety requirements, standards) directly from these documents.\n` +
    `2. Quote or reference specific passages where possible (cite the document name).\n` +
    `3. Prefer details from these documents over generic assumptions or industry defaults.\n` +
    `4. If the uploaded documents contradict the structured wizard inputs above, **the uploaded ` +
    `   documents take precedence** — call out the conflict in a "Notes" section.\n` +
    `5. If the requested deliverable cannot be fully completed without information missing from these ` +
    `   documents, mark those sections clearly as "TBD — pending [specific information] from client".\n\n` +
    `--- BEGIN UPLOADED DOCUMENTS ---\n`,
  );

  for (const d of extractable) {
    if (used >= TOTAL_BUDGET) {
      omitted++;
      continue;
    }

    const remainingBudget = TOTAL_BUDGET - used;
    const docBudget       = Math.min(PER_DOC_BUDGET, remainingBudget);
    const snippet         = d.contentText.slice(0, docBudget);
    const truncated       = d.contentText.length > snippet.length;

    blocks.push(
      `\n### Document: ${d.name}\n` +
      `_Type: ${d.mimeType || 'unknown'} · Size: ${(d.contentText.length / 1024).toFixed(1)} KB extracted text_\n\n` +
      '```\n' + snippet + (truncated ? '\n…(truncated)' : '') + '\n```',
    );
    used += snippet.length;
  }

  if (omitted > 0) {
    blocks.push(`\n_(${omitted} additional document(s) omitted to stay within context limits — content above was prioritized by upload order.)_`);
  }

  if (binaryOnly.length > 0) {
    blocks.push(
      `\n### Non-extractable files (presence acknowledged, content not parsed):\n` +
      binaryOnly.map((d) => `- ${d.name} (${d.mimeType || 'unknown type'})`).join('\n'),
    );
  }

  blocks.push(`\n--- END UPLOADED DOCUMENTS ---\n`);

  return blocks.join('\n');
}

function buildTechContext(p: ProjectWizardData): string {
  // Filter out platforms from deactivated vendors
  const activePLCs   = filterActivePlatforms(p.plcPlatforms,   PLC_VENDOR_MAP);
  const activeSCADAs = filterActivePlatforms(p.scadaPlatforms, SCADA_VENDOR_MAP);

  return `## System & Technology

- **PLC Platform(s):** ${labelList(activePLCs,   PLC_LABELS)}
- **SCADA/HMI Platform(s):** ${labelList(activeSCADAs, SCADA_LABELS)}
- **Communication Protocols:** ${labelList(p.communicationProtocols, PROTOCOL_LABELS)}
- **Field Instrument Types:** ${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}
- **I/O Count Range:** ${label(p.ioCount, IO_RANGE_LABELS)}
- **Power Voltage:** ${label(p.powerVoltage, VOLTAGE_LABELS)}
- **Control Panel Required:** ${yn(p.controlPanelRequired)}${p.numberOfPanels ? ` (${p.numberOfPanels} panels)` : ''}`;
}

function buildSafetyContext(p: ProjectWizardData): string {
  return `## Safety & Hazardous Area

- **Safety Classification:** ${label(p.safetyClassification, SAFETY_LABELS)}
- **SIL Target:** ${p.silTarget ? p.silTarget.toUpperCase() : 'Not specified'}
- **Safety Standards:** ${labelList(p.safetyStandards, SAFETY_STANDARD_LABELS)}
- **Hazardous Area Present:** ${yn(p.hazardousAreaPresent)}
- **Hazardous Zone Classification:** ${p.hazardousAreaClassification.length > 0 ? p.hazardousAreaClassification.join(', ') : 'Not specified'}
- **ATEX Required:** ${yn(p.atexRequired)}
- **Fire & Gas Detection:** ${yn(p.fireGasDetection)}
- **ESD Required:** ${yn(p.esdRequired)}
- **Functional Safety Assessment Required:** ${yn(p.fsaRequired)}`;
}

function buildProcessContext(p: ProjectWizardData): string {
  return `## Control & Operational Requirements

- **Project Description:**
${p.projectDescription || 'Not provided.'}

- **Operating Modes:** ${labelList(p.operatingModes, MODE_LABELS)}
- **Interlocks Required:** ${yn(p.interlocksRequired)}${p.interlocksDescription ? `\n- **Interlock Details:** ${p.interlocksDescription}` : ''}
- **Alarm Management:** ${yn(p.alarmManagement)}${p.alarmStandard ? ` (Standard: ${p.alarmStandard.toUpperCase().replace('_', '-')})` : ''}
- **Process Warnings:** ${yn(p.warningsEnabled)}
- **SMS Alarm Notifications:** ${yn(p.smsAlarms)}
- **Trends & Historical Data:** ${yn(p.trendsHistorian)}
- **Regulatory Control Loops:** ${yn(p.regulatoryControl)}
- **Energy Management:** ${yn(p.energyManagement)}`;
}

function buildTestingContext(p: ProjectWizardData): string {
  return `## Testing & Commissioning

- **FAT Required:** ${yn(p.fatRequired)}${p.fatLocation ? ` — Location: ${p.fatLocation}` : ''}
- **SAT Required:** ${yn(p.satRequired)}
- **Loop Checks:** ${yn(p.loopChecks)}
- **Commissioning Assistance:** ${yn(p.commissioningAssistance)}
- **Performance Testing:** ${yn(p.performanceTesting)}
- **Third-Party Witness:** ${yn(p.thirdPartyWitness)}
- **HAZOP Status:** ${p.hazopStatus ? p.hazopStatus.replace('_', ' ') : 'Not specified'}
- **O&M Manual Required:** ${yn(p.omManualRequired)}
- **Training Required:** ${yn(p.trainingRequired)}${p.trainingTypes.length > 0 ? `\n- **Training Types:** ${labelList(p.trainingTypes, TRAINING_LABELS)}` : ''}`;
}

function buildDeliverablesContext(p: ProjectWizardData): string {
  return `## Deliverables & Standards

- **Documentation Standards:** ${labelList(p.documentationStandards, DOC_STANDARD_LABELS)}
- **Drawing Standard:** ${p.drawingStandard || 'Not specified'}
- **Deliverable Formats:** ${p.deliverableFormats.join(', ').toUpperCase() || 'Not specified'}
- **Revision Control:** ${p.revisionControl || 'Not specified'}`;
}

// ---------------------------------------------------------------------------
// USER PROMPT BUILDERS — per document type
// ---------------------------------------------------------------------------

const USER_PROMPT_BUILDERS: Record<
  OutputDocumentType,
  (p: ProjectWizardData) => string
> = {
  BOQ: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildTestingContext(p)}

${buildDeliverablesContext(p)}

---

Please generate a detailed Bill of Quantities for the above project. Include all relevant equipment, materials, engineering services, and labour items appropriate for a ${label(p.projectType, PROJECT_TYPE_LABELS)} project in the ${label(p.industry, INDUSTRY_LABELS)} industry with an I/O count of ${label(p.ioCount, IO_RANGE_LABELS)}.`,

  CONTROL_PHILOSOPHY: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildDeliverablesContext(p)}

---

Please generate a comprehensive Control Philosophy and Sequence of Operations document for the above project. The document must describe how the ${label(p.plcPlatforms[0] ?? '', PLC_LABELS)} based control system will manage the process, covering all ${p.operatingModes.length > 0 ? labelList(p.operatingModes, MODE_LABELS) : 'operating'} modes.`,

  SYSTEM_ARCHITECTURE: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildDeliverablesContext(p)}

---

Please generate a System Architecture Description document. Describe the complete hardware and software architecture of the control system using the specified PLC, SCADA, and communication technology stack.`,

  SLD: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildSafetyContext(p)}

---

Please generate an SLD Description document for this ${label(p.industry, INDUSTRY_LABELS)} project. The system operates at ${label(p.powerVoltage, VOLTAGE_LABELS)} and ${p.controlPanelRequired ? `includes ${p.numberOfPanels || 'one or more'} control panel(s)` : 'does not include a bespoke control panel'}. I/O count: ${label(p.ioCount, IO_RANGE_LABELS)}.`,

  FLOWCHARTS: (p) => `${buildCommonContext(p)}

${buildProcessContext(p)}

${buildTechContext(p)}

---

Please generate the Process Flowcharts document for this system. Describe the logic flow for each operating mode (${labelList(p.operatingModes, MODE_LABELS)}) and include startup, normal operation, and shutdown sequences. ${p.interlocksRequired ? `Interlocks are present — describe interlock conditions in the shutdown and emergency sequences.` : ''}`,

  IO_LIST: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

---

Generate a BMS IO Points List JSON for this building automation project.

Project name: **${p.projectName || 'Building Project'}**
Building description: ${p.projectDescription || 'A commercial/hospitality building requiring full BMS integration.'}
Estimated I/O count range: **${label(p.ioCount, IO_RANGE_LABELS)}**
Field instruments / devices: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**

Based on the project description and scope, determine which BMS systems are present (FAHU, AHU, FCU, Chiller Plant, Pumps, Cooling Tower, DX Units, Boilers, Lighting Control, Fire Alarm Integration, Generator, Water Tanks, etc.) and generate realistic IO points for each system.

Output ONLY the \`\`\`json block as specified in the system prompt — no prose, no explanation.`,

  WIRING_SCHEMATICS: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildSafetyContext(p)}

---

Please generate the Wiring Schematics Description document. The control panel(s) operate at **${label(p.powerVoltage, VOLTAGE_LABELS)}**. Field instrument types include: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**. I/O count: **${label(p.ioCount, IO_RANGE_LABELS)}**. ${p.hazardousAreaPresent ? 'Hazardous area wiring (IS barriers / Zener barriers) is required.' : ''}`,

  SDS: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildDeliverablesContext(p)}

---

Please generate a Software Design Specification for the ${labelList(p.plcPlatforms, PLC_LABELS)} platform${p.scadaPlatforms.length > 0 ? ` with ${labelList(p.scadaPlatforms, SCADA_LABELS)} SCADA/HMI` : ''}. Describe the complete software architecture, module structure, and development standards aligned with IEC 61131-3.`,

  PID_CHECKLIST: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildSafetyContext(p)}

---

Please generate a P&ID Review Checklist tailored to a **${label(p.industry, INDUSTRY_LABELS)}** project. Include checks relevant to the following instrument types: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**. ${p.safetyClassification !== 'standard' && p.safetyClassification ? 'Include SIS/safety function checks.' : ''}`,

  INSTRUMENT_INDEX: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

---

Please generate the Instrument Index document. Estimated I/O count: **${label(p.ioCount, IO_RANGE_LABELS)}**. Instrument types on this project: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**. Create a representative instrument register with example tag numbers following ISA-5.1 convention.`,

  CABLE_SCHEDULE: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildSafetyContext(p)}

---

Please generate the Cable Schedule document. Control panel(s) are included. Power voltage: **${label(p.powerVoltage, VOLTAGE_LABELS)}**. I/O count: **${label(p.ioCount, IO_RANGE_LABELS)}**. Field instrument types: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**. ${p.hazardousAreaPresent ? 'IS (intrinsically safe) cable types must be included.' : ''}`,

  NETWORK_ARCHITECTURE: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildDeliverablesContext(p)}

---

Please generate the Network Architecture Document. The communication stack includes: **${labelList(p.communicationProtocols, PROTOCOL_LABELS)}**. SCADA/HMI: **${labelList(p.scadaPlatforms, SCADA_LABELS)}**. PLC: **${labelList(p.plcPlatforms, PLC_LABELS)}**. ${p.documentationStandards.includes('iec_62443') ? 'Align the network security architecture with IEC 62443.' : ''}`,

  ALARM_EVENT_LIST: (p) => `${buildCommonContext(p)}

${buildProcessContext(p)}

${buildTechContext(p)}

---

Please generate the Alarm & Event List document. Alarm management standard: **${p.alarmStandard ? p.alarmStandard.toUpperCase().replace('_', '-') : 'ISA-18.2'}**. Operating modes: **${labelList(p.operatingModes, MODE_LABELS)}**. Create representative alarm and event entries appropriate for this ${label(p.industry, INDUSTRY_LABELS)} project.`,

  RISK_ASSESSMENT: (p) => `${buildCommonContext(p)}

${buildSafetyContext(p)}

${buildProcessContext(p)}

${buildTechContext(p)}

---

Please generate the Risk Assessment document. Safety classification: **${label(p.safetyClassification, SAFETY_LABELS)}**. ${p.hazardousAreaPresent ? `Hazardous area classification: **${p.hazardousAreaClassification.join(', ')}**.` : ''} ${p.silTarget ? `SIL target: **${p.silTarget.toUpperCase()}**.` : ''} Identify risks relevant to this ${label(p.industry, INDUSTRY_LABELS)} project and populate a risk register.`,

  FAT_DOCUMENT: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildTestingContext(p)}

---

Please generate the FAT Procedure document. FAT location: **${p.fatLocation || 'TBD'}**. PLC platform: **${labelList(p.plcPlatforms, PLC_LABELS)}**. I/O count: **${label(p.ioCount, IO_RANGE_LABELS)}**. ${p.controlPanelRequired ? `Control panel FAT is included.` : ''} ${p.thirdPartyWitness ? 'Third-party witness is required.' : ''}`,

  SAT_CHECKLIST: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildTestingContext(p)}

---

Please generate the SAT Checklist. Field instrument types: **${labelList(p.fieldInstrumentTypes, INSTRUMENT_LABELS)}**. ${p.esdRequired ? 'Include ESD/safety trip verification steps.' : ''}`,

  OM_MANUAL: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

${buildSafetyContext(p)}

${buildTestingContext(p)}

---

Please generate a comprehensive Operations & Maintenance Manual for this system. The control system uses **${labelList(p.plcPlatforms, PLC_LABELS)}** PLC(s) and **${labelList(p.scadaPlatforms, SCADA_LABELS)}** SCADA/HMI. Write sections for operators and maintenance technicians. Include safety warnings appropriate for a **${label(p.industry, INDUSTRY_LABELS)}** environment.`,

  FSRS: (p) => `${buildCommonContext(p)}

${buildSafetyContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

---

Please generate the Functional Safety Requirements Specification (FSRS) aligned with **${labelList(p.safetyStandards, SAFETY_STANDARD_LABELS)}**. SIL target: **${p.silTarget ? p.silTarget.toUpperCase() : 'TBD'}**. Safety classification: **${label(p.safetyClassification, SAFETY_LABELS)}**. ${p.esdRequired ? 'ESD system is required.' : ''} Define representative Safety Instrumented Functions (SIFs) for this ${label(p.industry, INDUSTRY_LABELS)} process.`,

  CYBERSECURITY_ASSESSMENT: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildDeliverablesContext(p)}

---

Please generate the Cybersecurity Assessment document aligned with **IEC 62443**. OT systems in scope include: **${labelList(p.plcPlatforms, PLC_LABELS)}** PLC, **${labelList(p.scadaPlatforms, SCADA_LABELS)}** SCADA, and communication protocols: **${labelList(p.communicationProtocols, PROTOCOL_LABELS)}**. Perform zone and conduit analysis and produce a gap assessment against IEC 62443-3-3 foundational requirements.`,

  TRAINING_MATERIALS: (p) => `${buildCommonContext(p)}

${buildTechContext(p)}

${buildProcessContext(p)}

---

Please generate the Training Materials for this project. Training types required: **${labelList(p.trainingTypes, TRAINING_LABELS)}**. The system uses **${labelList(p.plcPlatforms, PLC_LABELS)}** PLC and **${labelList(p.scadaPlatforms, SCADA_LABELS)}** SCADA/HMI. Tailor the content to a **${label(p.industry, INDUSTRY_LABELS)}** audience. Generate detailed content for each training module appropriate to the stated training types.`,
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Returns the system prompt for the given document type.
 * This is passed as the `system` parameter to the Claude API.
 */
const FORMATTING_INSTRUCTIONS = `

## OUTPUT FORMATTING REQUIREMENTS

You MUST follow these formatting rules — no exceptions:

1. **Document Structure**
   - Open with a single \`# Document Title\` (the official UAE-standard document name)
   - Follow immediately with a GFM metadata table (see template below)
   - Then a \`## Table of Contents\` with numbered entries
   - Then numbered major sections starting at \`## 1. Introduction / Purpose\`
   - Use \`### 1.1 Sub-Section\` for sub-sections

2. **Metadata Table** — place right after the \`#\` title:
   \`\`\`
   | Field | Details |
   |---|---|
   | **Document No.** | [derive from doc type, e.g. CPD-001] |
   | **Revision** | Rev A |
   | **Status** | Issued for Review |
   | **Discipline** | Instrumentation & Control |
   | **Standard** | IEC 61511 / IEC 62443 / ADNOC / DEWA (as applicable) |
   \`\`\`

3. **Tables** — use GFM pipe tables for ALL lists of items, parameters, I/O points, equipment, etc.:
   - Always include a header row with \`|---|---|\` separator
   - Align columns; use \`**bold**\` for column headers

4. **Lists** — use \`1.\` numbered lists for procedures/steps; \`-\` bullets for features/notes

5. **Emphasis** — \`**bold**\` for field names, labels, important values; \`\`backticks\`\` for tag names, signal names, addresses

6. **No preamble** — start DIRECTLY with the \`# Title\` line; no introductory sentences, no "Here is the document", no apologies

7. **Completeness** — generate a FULL document with all sections populated with realistic, project-specific content based on the provided data; never leave placeholder text like "[insert here]"

8. **Use uploaded reference documents** — if the user prompt contains a "Project Reference Documents" section, those documents are the authoritative source of truth (RFPs, vendor specs, P&IDs, scope-of-work). You MUST:
   - Read every uploaded document fully before drafting any section
   - Pull specific tag numbers, equipment models, ranges, setpoints, protocols, and standards directly from them
   - Cite the document name when a value comes from an uploaded file (e.g., "per RFP-001.pdf §3.2")
   - When uploaded content conflicts with the structured wizard inputs, the uploaded documents win — note the conflict in a "Notes" or "Assumptions" section
   - Do not invent details that contradict the uploaded references
`;

export function getSystemPrompt(documentType: OutputDocumentType): string {
  return (SYSTEM_PROMPTS[documentType] ?? SYSTEM_PROMPTS.BOQ) + FORMATTING_INSTRUCTIONS;
}

/**
 * Builds the user-facing prompt for the given document type,
 * extracting and formatting the relevant fields from projectData.
 * This is passed as the user message to the Claude API.
 */
export function buildUserPrompt(
  documentType: OutputDocumentType,
  projectData: ProjectWizardData
): string {
  return USER_PROMPT_BUILDERS[documentType](projectData);
}
