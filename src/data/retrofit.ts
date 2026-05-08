export type LifecycleStatus = 'active' | 'end-of-life' | 'discontinued';

export type TerminalType = 'Screw' | 'Push-in' | 'Spring-clamp' | 'Cage-clamp' | 'None';

export interface PhysicalSpec {
  width: number;
  height: number;
  depth: number;
  weight: number;
  dinRail: 'TS35' | 'TS32' | 'None';
  mounting: string;
}

export interface PinAssignment {
  pin: string; // e.g. "1", "A1", "L+", "DI0"
  label: string; // e.g. "24V DC Supply", "Ground", "Digital Input 0"
}

export interface WiringSpec {
  pinCount: number;
  terminalType: TerminalType;
  pinout: PinAssignment[];
}

export interface RetrofitReadiness {
  score: number; // 0-100
  tier: 'drop-in' | 'functional' | 'major-change';
  breakdown: {
    mounting: number; // 0-25
    dimensions: number; // 0-25
    terminal: number; // 0-25
    pinCount: number; // 0-25
  };
}

export interface ROIMetrics {
  energyEfficiencyGain: number; // percentage (e.g., 15 = 15% lower consumption)
  mtbfImprovement: number; // percentage improvement
  powerConsumption: number; // watts
  mtbfHours: number;
  annualSavings: number; // USD
  paybackMonths: number;
}

export interface BOMItem {
  id: string;
  originalPartNumber: string;
  originalName: string;
  manufacturer: string;
  quantity: number;
  lifecycle: LifecycleStatus;
  recommendedPartNumber: string | null;
  recommendedName: string | null;
  recommendedManufacturer: string | null;
  recommendedProductId?: string;
  oldPhysical: PhysicalSpec;
  newPhysical?: PhysicalSpec;
  oldWiring?: WiringSpec;
  newWiring?: WiringSpec;
  roi?: ROIMetrics;
  engineerNote?: string;
  confidence: number; // 0-100
}

/**
 * Compute a retrofit readiness score (0-100) from old → new specs.
 * Four equal-weight axes: mounting, dimensions, terminal type, pin count.
 */
export function computeReadiness(item: BOMItem): RetrofitReadiness | null {
  if (!item.newPhysical || !item.newWiring || !item.oldWiring) return null;
  const { oldPhysical, newPhysical, oldWiring, newWiring } = item;

  // Mounting — exact match or compatible DIN variant
  let mounting = 0;
  if (oldPhysical.mounting === newPhysical.mounting) mounting = 25;
  else if (oldPhysical.dinRail === newPhysical.dinRail && oldPhysical.dinRail !== 'None') mounting = 18;
  else if (oldPhysical.dinRail !== newPhysical.dinRail) mounting = 5;

  // Dimensions — penalize width increase (rail space most critical)
  const widthDelta = Math.abs(newPhysical.width - oldPhysical.width);
  const widthRatio = widthDelta / Math.max(oldPhysical.width, 1);
  let dimensions = 25;
  if (widthRatio > 0.5) dimensions = 5;
  else if (widthRatio > 0.25) dimensions = 12;
  else if (widthRatio > 0.1) dimensions = 20;

  // Terminal compatibility
  let terminal = 0;
  if (oldWiring.terminalType === newWiring.terminalType) terminal = 25;
  else if (
    (oldWiring.terminalType === 'Screw' && newWiring.terminalType === 'Push-in') ||
    (oldWiring.terminalType === 'Push-in' && newWiring.terminalType === 'Spring-clamp') ||
    (oldWiring.terminalType === 'Cage-clamp' && newWiring.terminalType === 'Spring-clamp')
  )
    terminal = 15;
  else terminal = 8;

  // Pin count — exact match is best; delta reduces score
  const pinDelta = Math.abs(newWiring.pinCount - oldWiring.pinCount);
  let pinCount = 25;
  if (pinDelta === 0) pinCount = 25;
  else if (pinDelta <= 2) pinCount = 20;
  else if (pinDelta <= 6) pinCount = 12;
  else pinCount = 4;

  const score = mounting + dimensions + terminal + pinCount;
  const tier: RetrofitReadiness['tier'] =
    score >= 90 ? 'drop-in' : score >= 60 ? 'functional' : 'major-change';

  return {
    score,
    tier,
    breakdown: { mounting, dimensions, terminal, pinCount },
  };
}
