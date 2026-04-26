import React, { useState } from 'react';
import type { ApiDose } from '../api.ts';

// ─── Compound / route option maps ─────────────────────────────────────────────

const ROUTE_OPTIONS = [
  { value: 'injection', label: 'Injection' },
  { value: 'oral', label: 'Oral' },
  { value: 'sublingual', label: 'Sublingual' },
  { value: 'gel', label: 'Gel' },
  { value: 'patchApply', label: 'Patch (apply)' },
  { value: 'patchRemove', label: 'Patch (remove)' },
];

const COMPOUNDS_BY_ROUTE: Record<string, { value: string; label: string }[]> = {
  injection:    [
    { value: 'EV', label: 'Estradiol Valerate (EV)' },
    { value: 'EB', label: 'Estradiol Benzoate (EB)' },
    { value: 'EC', label: 'Estradiol Cypionate (EC)' },
    { value: 'EN', label: 'Estradiol Enanthate (EN)' },
    { value: 'TC', label: 'Testosterone Cypionate (TC)' },
    { value: 'TE', label: 'Testosterone Enanthate (TE)' },
    { value: 'TU', label: 'Testosterone Undecanoate (TU)' },
  ],
  oral:         [
    { value: 'E2', label: 'Estradiol (E2)' },
    { value: 'EV', label: 'Estradiol Valerate (EV)' },
    { value: 'TU', label: 'Testosterone Undecanoate (TU)' },
  ],
  sublingual:   [
    { value: 'E2', label: 'Estradiol (E2)' },
    { value: 'EV', label: 'Estradiol Valerate (EV)' },
  ],
  gel:          [
    { value: 'E2', label: 'Estradiol (E2)' },
    { value: 'T',  label: 'Testosterone (T)' },
  ],
  patchApply:   [
    { value: 'E2', label: 'Estradiol (E2)' },
    { value: 'T',  label: 'Testosterone (T)' },
  ],
  patchRemove:  [
    { value: 'E2', label: 'Estradiol (E2)' },
    { value: 'T',  label: 'Testosterone (T)' },
  ],
};

const COMPOUND_CATEGORY: Record<string, string> = {
  E2: 'estradiol', EB: 'estradiol', EV: 'estradiol', EC: 'estradiol', EN: 'estradiol',
  T: 'testosterone', TC: 'testosterone', TE: 'testosterone', TU: 'testosterone',
};

const SL_TIERS = ['quick', 'casual', 'standard', 'strict'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function localDatetimeValue(h: number): string {
  const d = new Date(h * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function datetimeToH(dt: string): number {
  return new Date(dt).getTime() / 3_600_000;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  initial?: Partial<ApiDose>;
  onSave: (dose: Omit<ApiDose, 'id' | 'createdAt'>) => Promise<void>;
  onCancel: () => void;
}

export default function DoseForm({ initial, onSave, onCancel }: Props) {
  const [route, setRoute] = useState(initial?.route ?? 'injection');
  const compoundsForRoute = COMPOUNDS_BY_ROUTE[route] ?? [];
  const defaultCompound = compoundsForRoute[0]?.value ?? 'E2';

  const [compound, setCompound] = useState(initial?.compound ?? defaultCompound);
  const [doseMG, setDoseMG] = useState(String(initial?.doseMG ?? ''));
  const [datetime, setDatetime] = useState(
    localDatetimeValue(initial?.timeH ?? Date.now() / 3_600_000),
  );

  // Extras
  const [releaseRate, setReleaseRate] = useState(
    String(initial?.extras?.releaseRateUGPerDay ?? ''),
  );
  const [areaCM2, setAreaCM2] = useState(String(initial?.extras?.areaCM2 ?? ''));
  const [slTier, setSlTier] = useState(
    (initial?.extras?.sublingualTier as string) ?? 'standard',
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Track whether the user explicitly changed the date/time.
  // If not, we use Date.now() at submit time so the dose aligns exactly with
  // the "Now" marker (the form's default time is stale by the time Save is clicked).
  const [userEditedTime, setUserEditedTime] = useState(!!initial?.timeH);

  // When route changes, reset compound to first valid option
  function handleRouteChange(r: string) {
    setRoute(r);
    const opts = COMPOUNDS_BY_ROUTE[r] ?? [];
    setCompound(opts[0]?.value ?? 'E2');
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const mg = parseFloat(doseMG);
    if (route !== 'patchRemove' && (isNaN(mg) || mg <= 0)) {
      setError('Dose must be a positive number');
      return;
    }
    setSaving(true);
    setError('');

    const extras: Record<string, number | string> = {};
    if (route === 'patchApply' && releaseRate) extras.releaseRateUGPerDay = parseFloat(releaseRate);
    if (route === 'gel' && areaCM2) extras.areaCM2 = parseFloat(areaCM2);
    if (route === 'sublingual') extras.sublingualTier = slTier;

    try {
      await onSave({
        category: COMPOUND_CATEGORY[compound] ?? 'estradiol',
        route,
        compound,
        doseMG: route === 'patchRemove' ? 0 : mg,
        timeH: userEditedTime ? datetimeToH(datetime) : Date.now() / 3_600_000,
        extras,
      });
    } catch (err: any) {
      setError(err.message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle: React.CSSProperties = { marginBottom: 14 };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      <div style={fieldStyle}>
        <label>Route</label>
        <select value={route} onChange={(e) => handleRouteChange(e.target.value)}>
          {ROUTE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div style={fieldStyle}>
        <label>Compound</label>
        <select value={compound} onChange={(e) => setCompound(e.target.value)}>
          {compoundsForRoute.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {route !== 'patchRemove' && (
        <div style={fieldStyle}>
          <label>Dose (mg, active-equivalent)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={doseMG}
            onChange={(e) => setDoseMG(e.target.value)}
            placeholder="e.g. 5"
          />
        </div>
      )}

      <div style={fieldStyle}>
        <label>Date &amp; time</label>
        <input
          type="datetime-local"
          value={datetime}
          onChange={(e) => {
            setDatetime(e.target.value);
            setUserEditedTime(true);
          }}
        />
      </div>

      {route === 'patchApply' && (
        <div style={fieldStyle}>
          <label>Release rate (µg/day, optional)</label>
          <input
            type="number"
            min="0"
            step="1"
            value={releaseRate}
            onChange={(e) => setReleaseRate(e.target.value)}
            placeholder="e.g. 100"
          />
        </div>
      )}

      {route === 'gel' && (
        <div style={fieldStyle}>
          <label>Application area (cm², optional)</label>
          <input
            type="number"
            min="0"
            step="10"
            value={areaCM2}
            onChange={(e) => setAreaCM2(e.target.value)}
            placeholder="e.g. 750"
          />
        </div>
      )}

      {route === 'sublingual' && (
        <div style={fieldStyle}>
          <label>Hold duration</label>
          <select value={slTier} onChange={(e) => setSlTier(e.target.value)}>
            {SL_TIERS.map((t) => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 10 }}>{error}</p>
      )}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
