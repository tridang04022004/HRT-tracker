import React, { useState } from 'react';
import type { CollectionColumn, CollectionRow } from '../../api.ts';

interface Props {
  schema: CollectionColumn[];
  initial?: CollectionRow;
  onSave: (data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}

export default function RowForm({ schema, initial, onSave, onCancel }: Props) {
  const [data, setData] = useState<Record<string, any>>(
    initial?.data ?? Object.fromEntries(schema.map((c) => [c.id, c.type === 'checkbox' ? false : '']))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function setValue(colId: string, value: any) {
    setData((prev) => ({ ...prev, [colId]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(data);
    } catch (err: any) {
      setError(err.message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {schema.map((col) => (
        <div key={col.id} style={{ marginBottom: 12 }}>
          <label>{col.name}</label>
          {col.type === 'text' && (
            <input type="text" value={data[col.id] ?? ''} onChange={(e) => setValue(col.id, e.target.value)} />
          )}
          {col.type === 'number' && (
            <input type="number" step="any" value={data[col.id] ?? ''} onChange={(e) => setValue(col.id, e.target.value)} />
          )}
          {col.type === 'date' && (
            <input type="date" value={data[col.id] ?? ''} onChange={(e) => setValue(col.id, e.target.value)} />
          )}
          {col.type === 'checkbox' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <input
                type="checkbox"
                id={`chk-${col.id}`}
                style={{ width: 'auto' }}
                checked={!!data[col.id]}
                onChange={(e) => setValue(col.id, e.target.checked)}
              />
              <label htmlFor={`chk-${col.id}`} style={{ margin: 0, color: 'var(--color-text)' }}>
                {col.name}
              </label>
            </div>
          )}
          {col.type === 'select' && (
            <select value={data[col.id] ?? ''} onChange={(e) => setValue(col.id, e.target.value)}>
              <option value="">— select —</option>
              {(col.options ?? []).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}
        </div>
      ))}

      {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 10 }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save row'}
        </button>
      </div>
    </form>
  );
}
