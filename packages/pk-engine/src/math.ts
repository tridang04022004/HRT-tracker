// ─── Core PK Math Formulas ────────────────────────────────────────────────────
// Ported from PKcore.swift (ThreeCompartmentModel)

const REPEATED_ROOT_TOL = 1e-9;

/**
 * Three-compartment analytic solution: depot A → ester B → active hormone C.
 *
 *   Amount(t) = dose·F·k1·k2 · [ exp(-k1·t)/((k1-k2)(k1-k3))
 *                                + exp(-k2·t)/(-(k1-k2)(k2-k3))
 *                                + exp(-k3·t)/((k1-k3)(k2-k3)) ]
 *
 * Edge cases (repeated roots) are handled analytically.
 */
export function analytic3C(
  tau: number,
  doseMG: number,
  F: number,
  k1: number,
  k2: number,
  k3: number,
): number {
  if (tau < 0 || k1 <= 0 || k2 <= 0 || k3 <= 0 || doseMG <= 0 || F <= 0) return 0;

  const repeated = analytic3CRepeatedRates(tau, doseMG, F, k1, k2, k3);
  if (repeated !== null) return repeated;

  const k1k2 = k1 - k2;
  const k1k3 = k1 - k3;
  const k2k3 = k2 - k3;

  const term1 = Math.exp(-k1 * tau) / (k1k2 * k1k3);
  const term2 = Math.exp(-k2 * tau) / (-k1k2 * k2k3);
  const term3 = Math.exp(-k3 * tau) / (k1k3 * k2k3);

  return doseMG * F * k1 * k2 * (term1 + term2 + term3);
}

/**
 * Repeated-root closed forms for the 3C chain.
 * Returns null if no degenerate case applies (caller uses the standard formula).
 */
function analytic3CRepeatedRates(
  tau: number,
  doseMG: number,
  F: number,
  k1: number,
  k2: number,
  k3: number,
): number | null {
  const scaledDose = doseMG * F;
  const k1EqK2 = Math.abs(k1 - k2) < REPEATED_ROOT_TOL;
  const k1EqK3 = Math.abs(k1 - k3) < REPEATED_ROOT_TOL;
  const k2EqK3 = Math.abs(k2 - k3) < REPEATED_ROOT_TOL;

  // All three equal
  if (k1EqK2 && k1EqK3) {
    return scaledDose * k1 * k1 * tau * tau * 0.5 * Math.exp(-k1 * tau);
  }

  // k2 == k3 (but k1 different)
  if (k2EqK3) {
    const delta = k1 - k2;
    if (Math.abs(delta) < REPEATED_ROOT_TOL) return null;
    return (
      (scaledDose * k1 * k2 * (Math.exp(-k1 * tau) + Math.exp(-k2 * tau) * (delta * tau - 1))) /
      (delta * delta)
    );
  }

  // k1 == k2 (but k3 different)
  if (k1EqK2) {
    const delta = k1 - k3;
    if (Math.abs(delta) < REPEATED_ROOT_TOL) return null;
    return (
      (scaledDose * k1 * k1 * (Math.exp(-k3 * tau) - Math.exp(-k1 * tau) * (1 + delta * tau))) /
      (delta * delta)
    );
  }

  // k1 == k3 (but k2 different)
  if (k1EqK3) {
    const delta = k2 - k1;
    if (Math.abs(delta) < REPEATED_ROOT_TOL) return null;
    return (
      (scaledDose * k1 * k2 * (Math.exp(-k2 * tau) + Math.exp(-k1 * tau) * (delta * tau - 1))) /
      (delta * delta)
    );
  }

  return null;
}

/**
 * Two-part depot injection: fast + slow depot both feed the 3C chain.
 */
export function injectionAmount(
  tau: number,
  doseMG: number,
  fracFast: number,
  k1Fast: number,
  k1Slow: number,
  k2: number,
  k3: number,
  F: number,
): number {
  const doseFast = doseMG * fracFast;
  const doseSlow = doseMG * (1 - fracFast);
  return (
    analytic3C(tau, doseFast, F, k1Fast, k2, k3) +
    analytic3C(tau, doseSlow, F, k1Slow, k2, k3)
  );
}

/**
 * One-compartment Bateman (oral, gel, patch first-order fallback):
 *
 *   Amount(t) = dose·F·ka/(ka−ke) · [exp(-ke·t) − exp(-ka·t)]
 *
 * Degenerate case (|ka−ke| < 1e-9): dose·F·ka·t·exp(-ke·t)
 */
export function batemanOneComp(
  tau: number,
  doseMG: number,
  F: number,
  ka: number,
  ke: number,
): number {
  if (doseMG <= 0 || ka <= 0) return 0;
  if (Math.abs(ka - ke) < REPEATED_ROOT_TOL) {
    return doseMG * F * ka * tau * Math.exp(-ke * tau);
  }
  return (doseMG * F * ka) / (ka - ke) * (Math.exp(-ke * tau) - Math.exp(-ka * tau));
}

/**
 * Zero-order patch input:
 *   During wear (τ ≤ wearH):  A = (rate/k3) · (1 − exp(-k3·τ))
 *   After removal (τ > wearH): A = A(wearH) · exp(-k3·(τ − wearH))
 */
export function zeroOrderPatch(
  tau: number,
  rateMGh: number,
  wearH: number,
  k3: number,
): number {
  if (tau <= wearH) {
    return (rateMGh / k3) * (1 - Math.exp(-k3 * tau));
  }
  const amtAtRemoval = (rateMGh / k3) * (1 - Math.exp(-k3 * wearH));
  return amtAtRemoval * Math.exp(-k3 * (tau - wearH));
}

/**
 * First-order patch fallback (when no release rate provided).
 * Treats doseMG as a depot with absorption k1, capped at removal time.
 */
export function firstOrderPatch(
  tau: number,
  doseMG: number,
  k1: number,
  k3: number,
  wearH: number,
): number {
  const amtUnderPatch = batemanOneComp(tau, doseMG, 1.0, k1, k3);
  if (tau <= wearH) return amtUnderPatch;
  const amtAtRemoval = batemanOneComp(wearH, doseMG, 1.0, k1, k3);
  return amtAtRemoval * Math.exp(-k3 * (tau - wearH));
}
