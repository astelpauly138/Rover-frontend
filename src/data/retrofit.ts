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

