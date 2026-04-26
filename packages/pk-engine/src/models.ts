// ─── Enums ────────────────────────────────────────────────────────────────────

export type MedicationCategory = 'estradiol' | 'testosterone' | 'antiAndrogen';

export type SimulatedHormone = 'estradiol' | 'testosterone';

export type Route =
  | 'injection'
  | 'patchApply'
  | 'patchRemove'
  | 'gel'
  | 'oral'
  | 'sublingual';

export type Compound =
  // Estradiol
  | 'E2' | 'EB' | 'EV' | 'EC' | 'EN'
  // Testosterone
  | 'T' | 'TC' | 'TE' | 'TU';

export type SublingualTier = 'quick' | 'casual' | 'standard' | 'strict';

export type ConcentrationUnit = 'pgPerML' | 'pmolPerL' | 'ngPerDL' | 'ngPerML' | 'nmolPerL';

// ─── Dose event extras ────────────────────────────────────────────────────────

export interface DoseExtras {
  concentrationMGmL?: number;   // injection vial concentration
  areaCM2?: number;             // gel application area
  releaseRateUGPerDay?: number; // patch nominal release rate
  sublingualTheta?: number;     // explicit mucosal fraction override
  sublingualTier?: SublingualTier;
  wearH?: number;               // patch wear duration (resolved at simulation time)
}

// ─── Dose event ───────────────────────────────────────────────────────────────

export interface DoseEvent {
  id: string;
  category: MedicationCategory;
  route: Route;
  compound: Compound;
  timeH: number;      // hours since Unix epoch
  doseMG: number;     // active-hormone-equivalent mg
  extras: DoseExtras;
}

// ─── PK Parameters ───────────────────────────────────────────────────────────

export interface PKParams {
  // Two-part depot (injection)
  fracFast: number;
  k1Fast: number;
  k1Slow: number;
  // Hydrolysis / oral absorption
  k2: number;
  // Elimination
  k3: number;
  // Bioavailability
  F: number;
  FFast: number;
  FSlow: number;
  // Zero-order patch
  rateMGh: number;
  wearH: number;
}

// ─── Simulation result ────────────────────────────────────────────────────────

export interface SimulationResult {
  timeH: number[];
  concentrations: number[];    // in display unit
  auc: number;
  unit: ConcentrationUnit;
  hormone: SimulatedHormone;
}
