import { useState, useEffect, useRef } from 'react';
import {
  runSimulation,
  setCatalog,
  type DoseEvent,
  type SimulationResult,
  type SimulatedHormone,
  type ConcentrationUnit,
} from '@hrt/pk-engine';
import type { PKCatalog } from '@hrt/pk-engine';

// Load catalog once on import
let catalogLoaded = false;

async function ensureCatalog() {
  if (catalogLoaded) return;
  const res = await fetch('/PKSharedCatalog.json');
  const data: PKCatalog = await res.json();
  setCatalog(data);
  catalogLoaded = true;
}

export function useSimulation(
  events: DoseEvent[],
  hormone: SimulatedHormone,
  bodyWeightKG: number,
  unit: ConcentrationUnit,
): SimulationResult | null {
  const [result, setResult] = useState<SimulationResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      await ensureCatalog();
      const r = runSimulation(events, hormone, { bodyWeightKG, unit });
      setResult(r);
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [events, hormone, bodyWeightKG, unit]);

  return result;
}
