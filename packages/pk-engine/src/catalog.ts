import type { Compound, SimulatedHormone, ConcentrationUnit, SublingualTier } from './models.js';

// ─── Catalog types ────────────────────────────────────────────────────────────

export interface HormoneConfig {
  displayName: string;
  concentrationUnit: ConcentrationUnit;
  vdPerKG: number;
  kClear: number;
  kClearInjection: number;
  depotK1Corr: number;
  patchFallbackK1: number;
  gelK1: number;
  gelFmax: number;
}

export interface CompoundConfig {
  fullName: string;
  hormone: SimulatedHormone;
  molecularWeight: number;
  activeMolecularWeight: number;
  isProdrug: boolean;
}

export interface TwoPartDepotConfig {
  fracFast: number;
  k1Fast: number;
  k1Slow: number;
}

export interface OralConfig {
  kAbs: Record<string, number>;
  bioavailability: Record<string, number>;
  kAbsSL: number;
}

export interface SublingualConfig {
  recommendedTheta: Record<SublingualTier, number>;
  holdMinutes: Record<SublingualTier, number>;
  thetaRangeLow: Record<SublingualTier, number>;
  thetaRangeHigh: Record<SublingualTier, number>;
}

export interface PKCatalog {
  hormones: Record<SimulatedHormone, HormoneConfig>;
  compounds: Record<Compound, CompoundConfig>;
  twoPartDepot: Record<string, TwoPartDepotConfig>;
  formationFraction: Record<string, number>;
  hydrolysisK2: Record<string, number>;
  oral: OralConfig;
  sublingual: SublingualConfig;
}

// ─── Loader ───────────────────────────────────────────────────────────────────

let _catalog: PKCatalog | null = null;

export function setCatalog(data: PKCatalog): void {
  _catalog = data;
}

export function getCatalog(): PKCatalog {
  if (!_catalog) throw new Error('PKCatalog not loaded. Call setCatalog() first.');
  return _catalog;
}

// Helper: get hormone config for a given hormone key
export function hormoneConfig(hormone: SimulatedHormone): HormoneConfig {
  return getCatalog().hormones[hormone];
}

// Helper: compound → hormone
export function compoundHormone(compound: Compound): SimulatedHormone {
  return getCatalog().compounds[compound].hormone;
}
