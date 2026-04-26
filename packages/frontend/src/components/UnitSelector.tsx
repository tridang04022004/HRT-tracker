import React from 'react';
import type { ConcentrationUnit, SimulatedHormone } from '@hrt/pk-engine';

interface Props {
  hormone: SimulatedHormone;
  unit: ConcentrationUnit;
  onChange: (u: ConcentrationUnit) => void;
}

const E2_UNITS: { value: ConcentrationUnit; label: string }[] = [
  { value: 'pgPerML',  label: 'pg/mL' },
  { value: 'pmolPerL', label: 'pmol/L' },
  { value: 'ngPerML',  label: 'ng/mL' },
];

const T_UNITS: { value: ConcentrationUnit; label: string }[] = [
  { value: 'ngPerDL',  label: 'ng/dL' },
  { value: 'ngPerML',  label: 'ng/mL' },
  { value: 'nmolPerL', label: 'nmol/L' },
];

export default function UnitSelector({ hormone, unit, onChange }: Props) {
  const options = hormone === 'estradiol' ? E2_UNITS : T_UNITS;

  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          style={{
            padding: '4px 10px',
            borderRadius: 20,
            border: '1px solid',
            fontSize: 12,
            borderColor: unit === o.value ? 'var(--color-blue)' : 'var(--color-border)',
            background: unit === o.value ? 'var(--color-blue)' : 'transparent',
            color: unit === o.value ? '#fff' : 'var(--color-muted)',
            cursor: 'pointer',
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
