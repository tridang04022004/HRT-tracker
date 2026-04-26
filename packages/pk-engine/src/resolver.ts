import type { DoseEvent, PKParams, SimulatedHormone, Compound, SublingualTier } from './models.js';
import { getCatalog, compoundHormone } from './catalog.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hormoneOf(compound: Compound): SimulatedHormone {
  return compoundHormone(compound);
}

function zeroPK(k3 = 0): PKParams {
  return { fracFast: 0, k1Fast: 0, k1Slow: 0, k2: 0, k3, F: 0, FFast: 0, FSlow: 0, rateMGh: 0, wearH: 0 };
}

// ─── Sublingual tier → θ ─────────────────────────────────────────────────────

function thetaFromTier(tier: SublingualTier): number {
  const catalog = getCatalog();
  return catalog.sublingual.recommendedTheta[tier] ?? 0.11;
}

function resolveTheta(extras: DoseEvent['extras']): number {
  if (extras.sublingualTheta !== undefined) {
    return Math.max(0, Math.min(1, extras.sublingualTheta));
  }
  const tier = extras.sublingualTier ?? 'standard';
  return thetaFromTier(tier);
}

// ─── Main resolver ────────────────────────────────────────────────────────────

export function resolveParams(event: DoseEvent, allEvents: DoseEvent[]): PKParams {
  const catalog = getCatalog();
  const hormone = hormoneOf(event.compound);
  const core = catalog.hormones[hormone];
  const k3 = event.route === 'injection' ? core.kClearInjection : core.kClear;

  switch (event.route) {
    // ── Injection ─────────────────────────────────────────────────────────
    case 'injection': {
      const depot = catalog.twoPartDepot[event.compound];
      if (!depot) return zeroPK(k3);
      const k1Corr = core.depotK1Corr;
      const F = catalog.formationFraction[event.compound] ?? 1.0;
      const k2 = catalog.hydrolysisK2[event.compound] ?? 0;
      return {
        fracFast: depot.fracFast,
        k1Fast: depot.k1Fast * k1Corr,
        k1Slow: depot.k1Slow * k1Corr,
        k2,
        k3,
        F,
        FFast: F,
        FSlow: F,
        rateMGh: 0,
        wearH: 0,
      };
    }

    // ── Patch apply ───────────────────────────────────────────────────────
    case 'patchApply': {
      const releaseUGDay = event.extras.releaseRateUGPerDay;
      if (releaseUGDay !== undefined && releaseUGDay > 0) {
        // Zero-order: µg/day → mg/h
        const rateMGh = releaseUGDay / 24_000;
        // Find matching patchRemove
        const remove = allEvents.find(
          (e) => e.route === 'patchRemove' && e.timeH > event.timeH,
        );
        const wearH = remove ? remove.timeH - event.timeH : Number.MAX_VALUE;
        return { fracFast: 1, k1Fast: 0, k1Slow: 0, k2: 0, k3, F: 1, FFast: 1, FSlow: 1, rateMGh, wearH };
      } else {
        // First-order fallback
        const k1 = core.patchFallbackK1;
        const remove = allEvents.find(
          (e) => e.route === 'patchRemove' && e.timeH > event.timeH,
        );
        const wearH = remove ? remove.timeH - event.timeH : Number.MAX_VALUE;
        return { fracFast: 1, k1Fast: k1, k1Slow: 0, k2: 0, k3, F: 1, FFast: 1, FSlow: 1, rateMGh: 0, wearH };
      }
    }

    // ── Patch remove ──────────────────────────────────────────────────────
    case 'patchRemove': {
      return zeroPK(k3);
    }

    // ── Gel ───────────────────────────────────────────────────────────────
    case 'gel': {
      const k1 = core.gelK1;
      const F = core.gelFmax;
      return { fracFast: 1, k1Fast: k1, k1Slow: 0, k2: 0, k3, F, FFast: F, FSlow: F, rateMGh: 0, wearH: 0 };
    }

    // ── Oral ──────────────────────────────────────────────────────────────
    case 'oral': {
      const kAbs = catalog.oral.kAbs[event.compound] ?? 0.32;
      const bioavail = catalog.oral.bioavailability[event.compound] ?? 0.03;
      // EV oral: retain k2 for potential hydrolysis accounting (currently used in one-comp path)
      const k2 = (hormone === 'estradiol' && event.compound === 'EV')
        ? (catalog.hydrolysisK2['EV'] ?? 0)
        : 0;
      return {
        fracFast: 1, k1Fast: kAbs, k1Slow: 0,
        k2, k3, F: bioavail, FFast: bioavail, FSlow: bioavail,
        rateMGh: 0, wearH: 0,
      };
    }

    // ── Sublingual ────────────────────────────────────────────────────────
    case 'sublingual': {
      // Sublingual only implemented for estradiol
      if (hormone !== 'estradiol') return zeroPK(k3);

      const theta = resolveTheta(event.extras);
      const k1Fast = catalog.oral.kAbsSL;          // mucosal fast path
      const k1Slow = catalog.oral.kAbs[event.compound] ?? 0.32; // swallowed slow path
      const FFast = 1.0;                            // mucosal: full active-equiv
      const FSlow = catalog.oral.bioavailability[event.compound] ?? 0.03;
      // EV fast path keeps k2 (3C chain); E2 has no hydrolysis
      const k2 = event.compound === 'EV' ? (catalog.hydrolysisK2['EV'] ?? 0) : 0;

      return {
        fracFast: Math.max(0, Math.min(1, theta)),
        k1Fast, k1Slow, k2, k3,
        F: 1.0, FFast, FSlow,
        rateMGh: 0, wearH: 0,
      };
    }
  }
}
