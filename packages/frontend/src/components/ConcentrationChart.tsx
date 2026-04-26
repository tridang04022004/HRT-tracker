import React, { useMemo, useState, useEffect } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceDot, ReferenceArea,
} from 'recharts';
import type { SimulationResult } from '@hrt/pk-engine';
import type { ApiDose } from '../api.ts';

interface Props {
  result: SimulationResult | null;
  doses: ApiDose[];
  unit: string;
  hormone: 'estradiol' | 'testosterone';
}

// ── Time formatting ───────────────────────────────────────────────────────────

/** Consistent: hours when span < 48h, days otherwise. */
function formatRelativeTick(h: number, baseH: number, spanH: number): string {
  const diff = h - baseH;
  const sign = diff >= 0 ? '+' : '-';
  const abs = Math.abs(diff);
  if (spanH < 48) {
    return `${sign}${Math.round(abs)}h`;
  }
  return `${sign}${(abs / 24).toFixed(1).replace(/\.0$/, '')}d`;
}

function formatAbsoluteTick(h: number): string {
  return new Date(h * 3_600_000).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatRelativeHuman(diffH: number): string {
  const abs = Math.abs(diffH);
  if (abs < 1) return `${Math.round(abs * 60)}m`;
  if (abs < 48) return `${abs.toFixed(1).replace(/\.0$/, '')}h`;
  return `${(abs / 24).toFixed(1).replace(/\.0$/, '')}d`;
}

function getTicksForRange(minH: number, maxH: number): number[] {
  const spanH = maxH - minH;
  let stepH: number;
  if (spanH <= 24)       stepH = 4;
  else if (spanH <= 48)  stepH = 6;
  else if (spanH <= 120) stepH = 24;
  else if (spanH <= 336) stepH = 48;
  else                   stepH = 168;

  const ticks: number[] = [];
  const start = Math.ceil(minH / stepH) * stepH;
  for (let t = start; t <= maxH + stepH * 0.01; t += stepH) {
    ticks.push(Math.round(t * 100) / 100);
  }
  return ticks;
}

function formatYTick(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  if (v >= 100)  return String(Math.round(v));
  if (v >= 10)   return v.toFixed(1);
  return v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label, unit, baseH, timeMode, spanH, isPeak }: any) {
  if (!active || !payload?.length) return null;
  const value: number = payload[0]?.value ?? 0;
  const timeLabel = timeMode === 'relative'
    ? formatRelativeTick(label, baseH, spanH)
    : formatAbsoluteTick(label);

  return (
    <div style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13,
      boxShadow: 'var(--shadow-md)',
      lineHeight: 1.8,
      minWidth: 140,
    }}>
      <div style={{ color: 'var(--color-muted)', fontSize: 11, marginBottom: 4, fontWeight: 500, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
        {timeMode === 'relative' ? 'Time since first dose' : 'Date & Time'}
      </div>
      <div style={{ fontWeight: 500, color: 'var(--color-muted)', marginBottom: 6 }}>{timeLabel}</div>
      <div style={{ fontWeight: 700, color: 'var(--color-text)', fontSize: 15 }}>
        {value.toFixed(1)}{' '}
        <span style={{ fontWeight: 400, color: 'var(--color-muted)', fontSize: 12 }}>{unit}</span>
      </div>
      {isPeak && (
        <div style={{ marginTop: 4, fontSize: 11, color: 'var(--color-muted)', fontStyle: 'italic' }}>
          Peak level (Cmax)
        </div>
      )}
    </div>
  );
}

// ── Reference ranges (typical targets) ───────────────────────────────────────
// Estradiol (E2): typical HRT range 100–200 pg/mL
// Testosterone: typical range 300–800 ng/dL
const REF_RANGES: Record<string, { lo: number; hi: number; label: string }> = {
  estradiol:    { lo: 100, hi: 200, label: 'Typical range' },
  testosterone: { lo: 300, hi: 800, label: 'Typical range' },
};

// ── Zoom presets ──────────────────────────────────────────────────────────────
type ZoomPreset = '24h' | '3d' | '7d' | 'all';
const ZOOM_LABELS: Record<ZoomPreset, string> = { '24h': '24h', '3d': '3d', '7d': '7d', all: 'All' };

// ── Main component ────────────────────────────────────────────────────────────
type TimeMode = 'relative' | 'absolute';

export default function ConcentrationChart({ result, doses, unit, hormone }: Props) {
  // Reactive nowH — refreshes every minute so the Now marker stays accurate
  const [nowH, setNowH] = useState(() => Date.now() / 3_600_000);
  useEffect(() => {
    const id = setInterval(() => setNowH(Date.now() / 3_600_000), 60_000);
    return () => clearInterval(id);
  }, []);
  const [timeMode, setTimeMode] = useState<TimeMode>('relative');
  const [zoom, setZoom] = useState<ZoomPreset>('all');

  const isEstradiol = unit.includes('pg') || unit.includes('pmol') || hormone === 'estradiol';
  const curveColorHex = isEstradiol ? '#f5a9b8' : '#73c2fb';
  const curveColorDark = isEstradiol ? '#d0607a' : '#4a9fd6';
  const gradientId = `curve-gradient-${isEstradiol ? 'e' : 't'}`;
  const refRange = useMemo(() => {
    // Reference values are in default units (pg/mL for E2, ng/dL for T).
    // When the user switches units, we must convert them to match the Y axis.
    const base = REF_RANGES[hormone];
    if (!base) return null;
    // Conversion factors relative to default unit
    const conversions: Record<string, number> = {
      'pg/mL':   1,
      'pmol/L':  1 / 0.272,   // 1 pg/mL × (1000/272.38 pmol/L) ≈ × 3.671
      'ng/dL':   1,
      'ng/mL':   1 / 100,     // 1 ng/dL = 0.01 ng/mL
      'nmol/L':  1 / 28.842,  // 1 ng/dL ÷ 28.842 = nmol/L
    };
    const factor = conversions[unit] ?? 1;
    return { lo: base.lo * factor, hi: base.hi * factor, label: base.label };
  }, [hormone, unit]);

  // Dose markers — computed first so fullData can use them for anchoring
  const doseMarkers = useMemo(
    () => doses.filter((d) => d.route !== 'patchRemove'),
    [doses],
  );

  // Full simulation data, with anchor points injected at each dose event time.
  // Prevents Recharts monotone spline from blending the new dose's rising curve
  // backward past the dose time.
  //
  // The anchor concentration is the ACTUAL simulated value at that instant
  // (contributions from all prior doses), NOT hardcoded to 0.
  // - First dose ever → prior conc is 0, anchor = 0 ✓
  // - Second dose while first is still active → anchor = current level of first dose ✓
  //   This ensures the curve continues smoothly instead of dipping to zero.
  const fullData = useMemo(() => {
    if (!result || result.timeH.length === 0) return [];
    const raw = result.timeH.map((t, i) => ({
      t,
      conc: Math.max(0, result.concentrations[i]),
    }));

    // Inject anchor points at each dose time where no simulation point exists.
    // The anchor concentration = the simulated level at the last point BEFORE the
    // dose time. This represents "prior-dose contributions only, new dose = 0" which
    // is pharmacokinetically correct (tau=0 → new dose contributes nothing yet).
    //
    // This solves both problems:
    // 1. First dose (prior conc = 0): anchor = 0 → curve starts at zero, Now marker aligns ✓
    // 2. Second dose while first is active: anchor = first-dose level → no false zero dip ✓
    //
    // Using the interpolated value between loIdx and loIdx+1 would be WRONG for case 1:
    // the point after doseTimeH already includes the new dose contribution (tau > 0),
    // so interpolating through it would place a non-zero value at doseTimeH and cause
    // Recharts to start the rise before the Now marker.
    const anchors = doseMarkers
      .filter(d => !raw.some(p => Math.abs(p.t - d.timeH) < 1 / 60))
      .map(d => {
        // Find last simulation point strictly before the dose time
        let loIdx = -1;
        for (let i = 0; i < raw.length; i++) {
          if (raw[i].t <= d.timeH) loIdx = i;
          else break;
        }
        // Use that point's concentration — represents prior-dose level at this moment
        const conc = loIdx >= 0 ? raw[loIdx].conc : 0;
        return { t: d.timeH, conc: Math.max(0, conc) };
      });

    if (anchors.length === 0) return raw;
    return [...raw, ...anchors].sort((a, b) => a.t - b.t);
  }, [result, doseMarkers]);

  // Peak across full data
  const peak = useMemo(() => {
    if (!fullData.length) return null;
    let maxVal = -Infinity, maxIdx = 0;
    for (let i = 0; i < fullData.length; i++) {
      if (fullData[i].conc > maxVal) { maxVal = fullData[i].conc; maxIdx = i; }
    }
    return maxVal > 0 ? fullData[maxIdx] : null;
  }, [fullData]);

  // Auto-scale: clip tail where conc < 5% of peak
  const clippedData = useMemo(() => {
    if (!fullData.length || !peak) return fullData;
    const threshold = peak.conc * 0.05;
    let lastMeaningfulIdx = fullData.length - 1;
    for (let i = fullData.length - 1; i >= 0; i--) {
      if (fullData[i].conc >= threshold) { lastMeaningfulIdx = i; break; }
    }
    const buffer = Math.round((lastMeaningfulIdx - 0) * 0.1);
    return fullData.slice(0, Math.min(lastMeaningfulIdx + buffer + 1, fullData.length));
  }, [fullData, peak]);

  // Apply zoom preset focused on the "Now" mark
  const data = useMemo(() => {
    if (!clippedData.length || zoom === 'all') return clippedData;
    const hoursMap: Record<ZoomPreset, number> = { '24h': 24, '3d': 72, '7d': 168, all: Infinity };
    
    const span = hoursMap[zoom];
    // Focus on "Now": show 75% of the span in the past, 25% in the future
    const fromH = nowH - (span * 0.75);
    const limitH = nowH + (span * 0.25);
    
    return clippedData.filter(d => d.t >= fromH && d.t <= limitH);
  }, [clippedData, zoom, nowH]);

  // Last dose info
  const lastDose = useMemo(() => {
    if (!doseMarkers.length) return null;
    return doseMarkers.reduce((latest, d) => d.timeH > latest.timeH ? d : latest);
  }, [doseMarkers]);

  // Current level: linear interpolation between bracketing simulation points
  const currentLevel = useMemo(() => {
    if (!fullData.length) return null;
    // Find the two points bracketing nowH
    let loIdx = -1;
    for (let i = 0; i < fullData.length; i++) {
      if (fullData[i].t <= nowH) loIdx = i;
      else break;
    }
    if (loIdx < 0) return null; // nowH is before all data
    if (loIdx === fullData.length - 1) return fullData[loIdx].conc; // nowH after all data
    const lo = fullData[loIdx];
    const hi = fullData[loIdx + 1];
    const frac = (nowH - lo.t) / (hi.t - lo.t);
    return lo.conc + frac * (hi.conc - lo.conc);
  }, [fullData, nowH]);

  // Trend: computed from the symmetric slope around now using simulation data.
  // Using ±2h from nowH (past AND future) gives the instantaneous rate of change.
  //
  // Why not a pure historical window (e.g. 4h ago → now)?
  // When a new dose is logged while the first is still declining, the past 4h are
  // dominated by the decline. The symmetric approach detects that the curve is
  // about to rise (new dose kicking in) even before a full historical window passes.
  const trend = useMemo((): 'rising' | 'peaking' | 'falling' | null => {
    if (!fullData.length || !peak || currentLevel == null) return null;

    // Helper: interpolate concentration at any time t within fullData
    function interpAt(t: number): number | null {
      let loIdx = -1;
      for (let i = 0; i < fullData.length; i++) {
        if (fullData[i].t <= t) loIdx = i;
        else break;
      }
      if (loIdx < 0) return null;
      if (loIdx === fullData.length - 1) return fullData[loIdx].conc;
      const lo = fullData[loIdx];
      const hi = fullData[loIdx + 1];
      const frac = (t - lo.t) / (hi.t - lo.t);
      return lo.conc + frac * (hi.conc - lo.conc);
    }

    const WINDOW = 2; // hours on each side
    const levelPast   = interpAt(nowH - WINDOW);
    const levelFuture = interpAt(nowH + WINDOW);

    if (levelPast === null || levelFuture === null) return null;

    // Rate of change (pg/mL per hour, or equivalent)
    const rate = (levelFuture - levelPast) / (2 * WINDOW);

    // "Peaking": within 5% of global Cmax AND rate is flat
    if (currentLevel >= peak.conc * 0.95) return 'peaking';

    // Threshold: 1% of current level per hour (relative), minimum 0.1 units/h
    const threshold = Math.max(currentLevel * 0.01, 0.1);
    if (rate > threshold) return 'rising';
    if (rate < -threshold) return 'falling';
    return 'peaking'; // flat near peak
  }, [fullData, nowH, currentLevel, peak]);

  // Ticks for visible range
  const ticks = useMemo(() => {
    if (!data.length) return [];
    return getTicksForRange(data[0].t, data[data.length - 1].t);
  }, [data]);

  const spanH = data.length > 1 ? data[data.length - 1].t - data[0].t : 1;

  // baseH for relative axis = time of FIRST DOSE, not start of simulation
  // (engine prepends historyPaddingH=24h before first dose, so fullData[0].t != firstDoseH)
  const firstDoseH = doseMarkers.length
    ? Math.min(...doseMarkers.map(d => d.timeH))
    : (fullData[0]?.t ?? nowH);
  const baseH = firstDoseH;

  const tickFormatter = timeMode === 'relative'
    ? (h: number) => formatRelativeTick(h, baseH, spanH)
    : (h: number) => formatAbsoluteTick(h);

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (fullData.length === 0) {
    return (
      <div className="card" style={{
        minHeight: 240,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--color-muted)',
        gap: 8,
      }}>
        <div style={{ fontSize: 13 }}>Log a dose to see the concentration curve.</div>
      </div>
    );
  }

  // ── Trend label ─────────────────────────────────────────────────────────────
  const trendDisplay: Record<string, { label: string; color: string }> = {
    rising:   { label: '↑ Rising',   color: '#5ba85b' },
    peaking:  { label: '◉ Peaking',  color: curveColorDark },
    falling:  { label: '↓ Falling',  color: 'var(--color-muted)' },
  };
  const trendInfo = trend ? trendDisplay[trend] : null;

  return (
    <div className="card" style={{ overflow: 'hidden' }}>

      {/* ── Current state summary ── */}
      <div style={{
        display: 'flex',
        gap: 0,
        borderBottom: '1px solid var(--color-border-soft)',
        flexWrap: 'wrap',
      }}>
        {[
          {
            label: 'Current level',
            value: currentLevel != null ? `${currentLevel.toFixed(1)} ${unit}` : '—',
            sub: null,
          },
          {
            label: 'Status',
            value: trendInfo?.label ?? '—',
            valueColor: trendInfo?.color,
            sub: null,
          },
          {
            label: 'Last dose',
            value: lastDose ? `${lastDose.doseMG > 0 ? `${lastDose.doseMG} mg` : 'applied'}` : '—',
            sub: lastDose
              ? `${formatRelativeHuman(nowH - lastDose.timeH)} ago · ${lastDose.compound}`
              : null,
          },
          {
            label: 'Peak (Cmax)',
            value: peak ? `${peak.conc.toFixed(1)} ${unit}` : '—',
            sub: peak
              ? `${formatRelativeHuman(peak.t - baseH)} after first dose`
              : null,
          },
        ].map((stat, i) => (
          <div key={i} style={{
            flex: '1 1 120px',
            padding: '14px 20px',
            borderRight: i < 3 ? '1px solid var(--color-border-soft)' : 'none',
          }}>
            <div style={{ fontSize: 11, color: 'var(--color-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
              {stat.label}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: (stat as any).valueColor ?? 'var(--color-text)', lineHeight: 1.3 }}>
              {stat.value}
            </div>
            {stat.sub && (
              <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 2 }}>
                {stat.sub}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── Controls row ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        padding: '12px 16px 0',
      }}>
        {/* Zoom presets */}
        <div style={{ display: 'flex', gap: 3 }}>
          {(Object.keys(ZOOM_LABELS) as ZoomPreset[]).map((z) => (
            <button
              key={z}
              onClick={() => setZoom(z)}
              title={z === 'all' ? 'Show full meaningful range (auto-clipped)' : `Zoom to first ${ZOOM_LABELS[z]}`}
              style={{
                fontSize: 11,
                padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid var(--color-border)',
                background: zoom === z ? 'var(--color-bg)' : 'transparent',
                color: zoom === z ? 'var(--color-text)' : 'var(--color-muted)',
                fontWeight: zoom === z ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {ZOOM_LABELS[z]}
            </button>
          ))}
        </div>

        {/* Time mode toggle */}
        <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--color-muted)', marginRight: 4 }}>Time:</span>
          {(['relative', 'absolute'] as TimeMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setTimeMode(mode)}
              title={mode === 'relative' ? 'Show time since first dose (e.g. +6h, +2d)' : 'Show actual date & time'}
              style={{
                fontSize: 11,
                padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid var(--color-border)',
                background: timeMode === mode ? 'var(--color-bg)' : 'transparent',
                color: timeMode === mode ? 'var(--color-text)' : 'var(--color-muted)',
                fontWeight: timeMode === mode ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {mode === 'relative' ? 'Relative' : 'Date & Time'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Chart ── */}
      <div style={{ padding: '8px 0 0' }}>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data} margin={{ top: 16, right: 24, left: 8, bottom: 28 }}>

            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={curveColorHex} stopOpacity={0.18} />
                <stop offset="90%" stopColor={curveColorHex} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {/* Horizontal grid only */}
            <CartesianGrid
              horizontal={true}
              vertical={false}
              stroke="var(--color-border-soft)"
            />

            {/* Reference range band */}
            {refRange && (
              <ReferenceArea
                y1={refRange.lo}
                y2={refRange.hi}
                fill={curveColorHex}
                fillOpacity={0.06}
                strokeOpacity={0}
              />
            )}

            <XAxis
              dataKey="t"
              type="number"
              scale="linear"
              domain={['dataMin', 'dataMax']}
              ticks={ticks}
              tickFormatter={tickFormatter}
              tick={{ fontSize: 11, fill: 'var(--color-muted)', fontFamily: 'Inter, sans-serif' }}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-border)' }}
              label={{
                value: timeMode === 'relative' ? 'Time since first dose' : 'Date & Time',
                position: 'insideBottom',
                offset: -18,
                fontSize: 11,
                fill: 'var(--color-muted)',
                fontFamily: 'Inter, sans-serif',
              }}
            />

            <YAxis
              tick={{ fontSize: 11, fill: 'var(--color-muted)', fontFamily: 'Inter, sans-serif' }}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={formatYTick}
              label={{
                value: unit,
                angle: -90,
                position: 'insideLeft',
                offset: 14,
                fontSize: 11,
                fill: 'var(--color-muted)',
                fontFamily: 'Inter, sans-serif',
              }}
            />

            <Tooltip
              content={(props: any) => (
                <CustomTooltip
                  {...props}
                  unit={unit}
                  baseH={baseH}
                  timeMode={timeMode}
                  spanH={spanH}
                  isPeak={props.label === peak?.t}
                />
              )}
              cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }}
            />

            {/* Now line */}
            {nowH >= (data[0]?.t ?? 0) && nowH <= (data[data.length - 1]?.t ?? 0) && (
              <ReferenceLine
                x={nowH}
                stroke="var(--color-pink)"
                strokeDasharray="4 3"
                strokeWidth={1.5}
                label={{
                  value: 'Now',
                  position: 'top',
                  fontSize: 10,
                  fill: 'var(--color-pink)',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 500,
                }}
              />
            )}

            {/* Dose event lines */}
            {doseMarkers.map((d) => (
              <ReferenceLine
                key={d.id}
                x={d.timeH}
                stroke={curveColorHex}
                strokeDasharray="2 4"
                strokeWidth={1}
                strokeOpacity={0.5}
                label={{
                  value: 'Dose',
                  position: 'top',
                  fontSize: 9,
                  fill: curveColorHex,
                  opacity: 0.65,
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            ))}

            {/* Area + line */}
            <Area
              type="monotone"
              dataKey="conc"
              stroke={curveColorHex}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4, fill: curveColorHex, strokeWidth: 0 }}
            />

            {/* Peak dot only (no always-on label — tooltip shows it) */}
            {peak && data.some(d => d.t === peak.t) && (
              <ReferenceDot
                x={peak.t}
                y={peak.conc}
                r={5}
                fill={curveColorHex}
                stroke="var(--color-surface)"
                strokeWidth={2}
              />
            )}

          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── AUC (de-emphasized, below chart) ── */}
      {result && (
        <div style={{
          padding: '4px 20px 14px',
          fontSize: 12,
          color: 'var(--color-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <span>AUC</span>
          <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>
            {result.auc.toFixed(0)}
          </span>
          <span>{unit}·h</span>
          {refRange && (
            <>
              <span style={{ margin: '0 6px', opacity: 0.3 }}>·</span>
              <span>Typical range</span>
              <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                {refRange.lo}–{refRange.hi}
              </span>
              <span>{unit}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
