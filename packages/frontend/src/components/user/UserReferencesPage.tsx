import React, { useEffect, useState } from 'react';
import { fetchSettings, saveSettings, type Settings } from '../../api.ts';

export default function UserReferencesPage() {
  const [settings, setSettings] = useState<Settings>({ bodyWeightKG: 70, preferredUnit: 'pgPerML' });
  const [weightInput, setWeightInput] = useState('70');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings().then((s) => {
      setSettings(s);
      setWeightInput(String(s.bodyWeightKG));
      setLoading(false);
    });
  }, []);

  const handleSaveWeight = async () => {
    const w = parseFloat(weightInput);
    if (isNaN(w) || w <= 0) return;
    await saveSettings({ bodyWeightKG: w });
    setSettings((s) => ({ ...s, bodyWeightKG: w }));
  };

  if (loading) {
    return <div className="page-loading">Loading…</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">User References</h1>
        <p className="page-subtitle">Manage your personal settings and body profile</p>
      </div>

      <div className="card" style={{ padding: '20px 24px' }}>
        <h2 className="section-title" style={{ marginBottom: 16 }}>Body Profile</h2>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', maxWidth: 320 }}>
          <div style={{ flex: 1 }}>
            <label>Body weight (kg)</label>
            <input
              type="number"
              min="1"
              max="300"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveWeight()}
            />
          </div>
          <button className="btn-primary" onClick={handleSaveWeight} style={{ flexShrink: 0, fontSize: 13, padding: '9px 16px' }}>
            Save
          </button>
        </div>
        <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 12 }}>
          Used to calibrate hormone distribution estimates in the HRT Tracker.
        </p>
      </div>
    </div>
  );
}
