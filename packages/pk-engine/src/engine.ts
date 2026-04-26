import type { DoseEvent, SimulationResult, SimulatedHormone, PKParams, ConcentrationUnit } from './models.js';
import { getCatalog } from './catalog.js';
import { resolveParams } from './resolver.js';
import {
  injectionAmount,
  batemanOneComp,
  zeroOrderPatch,
  firstOrderPatch,
  analytic3C,
} from './math.js';

// ─── Concentration unit scaling ───────────────────────────────────────────────

/** Scale factor to convert mg·amount / Vd_ml → display unit */
function concentrationScale(unit: ConcentrationUnit): number {
  switch (unit) {
    case 'pgPerML':  return 1e9;
    case 'pmolPerL': return 1e12 / 272.38; // ÷ MW_E2 (caller must adjust for hormone)
    case 'ngPerDL':  return 1e8;
    case 'ngPerML':  return 1e6;
    case 'nmolPerL': return 1e9 / 272.38;
  }
}

/** Convert a value from one unit to another for a given hormone */
export function convertConcentration(
  value: number,
  from: ConcentrationUnit,
  to: ConcentrationUnit,
  hormone: SimulatedHormone,
): number {
  if (from === to) return value;
  const catalog = getCatalog();
  const mw = hormone === 'estradiol' ? 272.38 : 288.42;

  function toBase(v: number, unit: ConcentrationUnit): number {
    switch (unit) {
      case 'pgPerML':  return v;
      case 'pmolPerL': return v * mw / 1000;
      case 'ngPerDL':  return v * 10;
      case 'ngPerML':  return v * 1000;
      case 'nmolPerL': return v * mw;
    }
  }
  function fromBase(v: number, unit: ConcentrationUnit): number {
    switch (unit) {
      case 'pgPerML':  return v;
      case 'pmolPerL': return v / mw * 1000;
      case 'ngPerDL':  return v / 10;
      case 'ngPerML':  return v / 1000;
      case 'nmolPerL': return v / mw;
    }
  }
  return fromBase(toBase(value, from), to);
}

// ─── Per-event amount function builder ───────────────────────────────────────

function buildAmountFn(
  event: DoseEvent,
  allEvents: DoseEvent[],
  params: PKParams,
): (tau: number) => number {
  const dose = event.doseMG;

  switch (event.route) {
    case 'injection':
      return (tau) => injectionAmount(
        tau, dose,
        params.fracFast, params.k1Fast, params.k1Slow,
        params.k2, params.k3, params.F,
      );

    case 'gel':
    case 'oral':
      return (tau) => batemanOneComp(tau, dose, params.F, params.k1Fast, params.k3);

    case 'sublingual': {
      const theta = params.fracFast;
      const doseFast = dose * theta;
      const doseSlow = dose * (1 - theta);
      const hasHydrolysis = params.k2 > 0; // EV

      return (tau) => {
        let amt = 0;
        if (hasHydrolysis) {
          // EV fast branch: 3C chain (mucosal → hydrolysis → clearance)
          amt += analytic3C(tau, doseFast, params.FFast, params.k1Fast, params.k2, params.k3);
        } else {
          // E2 fast branch: one-comp Bateman (no hydrolysis)
          amt += batemanOneComp(tau, doseFast, params.FFast, params.k1Fast, params.k3);
        }
        // Slow branch: swallowed → oral one-comp
        amt += batemanOneComp(tau, doseSlow, params.FSlow, params.k1Slow, params.k3);
        return amt;
      };
    }

    case 'patchApply': {
      const wearH = params.wearH;
      if (params.rateMGh > 0) {
        return (tau) => zeroOrderPatch(tau, params.rateMGh, wearH, params.k3);
      } else {
        return (tau) => firstOrderPatch(tau, dose, params.k1Fast, params.k3, wearH);
      }
    }

    case 'patchRemove':
      return () => 0;
  }
}

// ─── Main simulation function ─────────────────────────────────────────────────

export interface SimulationOptions {
  bodyWeightKG?: number;
  historyPaddingH?: number;
  forecastH?: number;
  steps?: number;
  unit?: ConcentrationUnit;
}

export function runSimulation(
  events: DoseEvent[],
  hormone: SimulatedHormone,
  options: SimulationOptions = {},
): SimulationResult {
  const {
    bodyWeightKG = 70,
    historyPaddingH = 24,
    forecastH = 24 * 14,
    steps = 1000,
  } = options;

  const catalog = getCatalog();
  const hormoneConfig = catalog.hormones[hormone];
  const unit = options.unit ?? hormoneConfig.concentrationUnit;

  // Filter to only simulated events for this hormone
  const simEvents = events.filter((e) => {
    if (e.category === 'antiAndrogen') return false;
    const eHormone = catalog.compounds[e.compound]?.hormone;
    return eHormone === hormone;
  });

  if (simEvents.length === 0) {
    return { timeH: [], concentrations: [], auc: 0, unit, hormone };
  }

  const sorted = [...simEvents].sort((a, b) => a.timeH - b.timeH);
  const startH = sorted[0].timeH - historyPaddingH;
  const endH = sorted[sorted.length - 1].timeH + forecastH;

  // Build amount functions for each non-remove event
  const amountFns: Array<{ startH: number; fn: (tau: number) => number }> = [];
  for (const event of sorted) {
    if (event.route === 'patchRemove') continue;
    const params = resolveParams(event, sorted);
    const fn = buildAmountFn(event, sorted, params);
    amountFns.push({ startH: event.timeH, fn });
  }

  // Vd in mL
  const vdML = hormoneConfig.vdPerKG * bodyWeightKG * 1000;

  // Determine scale: convert mg/mL → display unit
  // Base formula: conc_pgPerML = amountMG * 1e9 / vdML
  // For other units we scale accordingly.
  const baseScale = concentrationScale(hormoneConfig.concentrationUnit as ConcentrationUnit);
  const displayScale = baseScale / vdML;

  // If user requested a different unit, we'll convert after
  const needsConversion = unit !== hormoneConfig.concentrationUnit;

  const stepSize = (endH - startH) / (steps - 1);
  const timeH: number[] = [];
  const concentrations: number[] = [];
  let auc = 0;
  let prevConc = 0;

  for (let i = 0; i < steps; i++) {
    const t = startH + i * stepSize;
    let totalMG = 0;

    for (const { startH: doseStart, fn } of amountFns) {
      const tau = t - doseStart;
      if (tau >= 0) totalMG += fn(tau);
    }

    let conc = totalMG * displayScale;
    if (needsConversion) {
      conc = convertConcentration(conc, hormoneConfig.concentrationUnit as ConcentrationUnit, unit, hormone);
    }

    timeH.push(t);
    concentrations.push(conc);

    if (i > 0) {
      auc += 0.5 * (conc + prevConc) * stepSize;
    }
    prevConc = conc;
  }

  return { timeH, concentrations, auc, unit, hormone };
}
