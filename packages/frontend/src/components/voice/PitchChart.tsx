import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Area, AreaChart,
} from 'recharts';
import type { VoiceRecord } from '../../api.ts';

interface Props {
  records: VoiceRecord[];
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const FEMALE_RANGE = { min: 165, max: 255 };
const ANDROGYNOUS_RANGE = { min: 145, max: 185 };

export default function PitchChart({ records }: Props) {
  if (records.length === 0) return null;

  const data = [...records]
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
    .map((r) => ({
      date: formatDate(r.recordedAt),
      hz: Math.round(r.medianHz),
      label: r.label || undefined,
    }));

  return (
    <div>
      {/* Reference bands legend */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 12, color: 'var(--color-muted)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ display: 'inline-block', width: 12, height: 3, background: 'rgba(245,169,184,0.6)', borderRadius: 2 }}></span>
          Feminine range (165–255 Hz)
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ display: 'inline-block', width: 12, height: 3, background: 'rgba(115,194,251,0.4)', borderRadius: 2 }}></span>
          Androgynous zone (145–185 Hz)
        </span>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
            axisLine={{ stroke: 'var(--color-border)' }}
            tickLine={false}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(v) => `${v} Hz`}
          />
          <Tooltip
            contentStyle={{
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 12,
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
            }}
            formatter={(value: number) => [`${value} Hz`, 'Median pitch']}
          />

          {/* Reference lines */}
          <ReferenceLine y={FEMALE_RANGE.min} stroke="rgba(245,169,184,0.5)" strokeDasharray="4 4" />
          <ReferenceLine y={FEMALE_RANGE.max} stroke="rgba(245,169,184,0.5)" strokeDasharray="4 4" />
          <ReferenceLine y={ANDROGYNOUS_RANGE.min} stroke="rgba(115,194,251,0.4)" strokeDasharray="4 4" />

          <Line
            type="monotone"
            dataKey="hz"
            stroke="var(--color-blue)"
            strokeWidth={2}
            dot={{ r: 4, fill: 'var(--color-blue)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
