import React from 'react';
import { Frown, Annoyed, Meh, Smile, Laugh } from 'lucide-react';

const MOODS = [
  { value: 1, icon: <Frown size={22} />, label: 'Difficult' },
  { value: 2, icon: <Annoyed size={22} />, label: 'Low' },
  { value: 3, icon: <Meh size={22} />, label: 'Okay' },
  { value: 4, icon: <Smile size={22} />, label: 'Good' },
  { value: 5, icon: <Laugh size={22} />, label: 'Great' },
];

interface Props {
  value: number | null;
  onChange: (mood: number | null) => void;
}

export default function MoodPicker({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      {MOODS.map((m) => (
        <button
          key={m.value}
          type="button"
          title={m.label}
          onClick={() => onChange(value === m.value ? null : m.value)}
          style={{
            background: value === m.value ? 'rgba(115,194,251,0.15)' : 'transparent',
            border: value === m.value ? '2px solid var(--color-blue)' : '2px solid transparent',
            borderRadius: 8,
            padding: '4px 8px',
            cursor: 'pointer',
            transition: 'border 0.12s, background 0.12s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: value === m.value ? 'var(--color-blue)' : 'var(--color-muted)'
          }}
        >
          {m.icon}
        </button>
      ))}
      {value && (
        <span style={{ fontSize: 12, color: 'var(--color-muted)', marginLeft: 4 }}>
          {MOODS.find((m) => m.value === value)?.label}
        </span>
      )}
    </div>
  );
}
