import React, { useEffect, useState, useCallback } from 'react';
import type { Collection, CollectionRow } from '../../api.ts';
import {
  fetchCollectionRows, createCollectionRow, updateCollectionRow, deleteCollectionRow,
} from '../../api.ts';
import RowForm from './RowForm.tsx';
import { Clipboard, Check, List as ListIcon, LayoutGrid } from 'lucide-react';

type View = 'table' | 'card';

interface Props {
  collection: Collection;
}

function formatValue(value: any, type: string): React.ReactNode {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'checkbox') return value ? <Check size={14} /> : '—';
  return String(value);
}

export default function CollectionView({ collection }: Props) {
  const [rows, setRows] = useState<CollectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('table');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchCollectionRows(collection.id).then((r) => { setRows(r); setLoading(false); });
  }, [collection.id]);

  const handleAddRow = useCallback(async (data: Record<string, any>) => {
    await createCollectionRow(collection.id, data);
    setRows(await fetchCollectionRows(collection.id));
    setShowAddForm(false);
  }, [collection.id]);

  const handleUpdateRow = useCallback(async (rowId: string, data: Record<string, any>) => {
    await updateCollectionRow(collection.id, rowId, data);
    setRows(await fetchCollectionRows(collection.id));
    setEditingRowId(null);
  }, [collection.id]);

  const handleDeleteRow = useCallback(async (rowId: string) => {
    await deleteCollectionRow(collection.id, rowId);
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  }, [collection.id]);

  const schema = collection.schema;
  const titleCol = schema.find((c) => c.type === 'text') ?? schema[0];

  if (loading) return <div style={{ padding: 16, color: 'var(--color-muted)', fontSize: 14 }}>Loading…</div>;

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--color-bg)', borderRadius: 8, padding: 3, border: '1px solid var(--color-border)' }}>
          {(['table', 'card'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 13,
                border: 'none',
                background: view === v ? 'var(--color-surface)' : 'transparent',
                color: view === v ? 'var(--color-text)' : 'var(--color-muted)',
                fontWeight: view === v ? 600 : 400,
                boxShadow: view === v ? 'var(--shadow)' : 'none',
                cursor: 'pointer',
              }}
            >
              {v === 'table' ? <><ListIcon size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Table</> : <><LayoutGrid size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Cards</>}
            </button>
          ))}
        </div>
        {!showAddForm && (
          <button className="btn-primary" onClick={() => setShowAddForm(true)}>+ Add row</button>
        )}
      </div>

      {/* Add row form */}
      {showAddForm && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <RowForm
            schema={schema}
            onSave={handleAddRow}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {rows.length === 0 && !showAddForm ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Clipboard size={48} color="var(--color-muted)" /></div>
          <p className="empty-state-text">No rows yet. Add the first row.</p>
        </div>
      ) : view === 'table' ? (
        /* ── Table view ── */
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                {schema.map((col) => (
                  <th key={col.id} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--color-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {col.name}
                  </th>
                ))}
                <th style={{ width: 80 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) =>
                editingRowId === row.id ? (
                  <tr key={row.id}>
                    <td colSpan={schema.length + 1} style={{ padding: 12 }}>
                      <RowForm
                        schema={schema}
                        initial={row}
                        onSave={(data) => handleUpdateRow(row.id, data)}
                        onCancel={() => setEditingRowId(null)}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={row.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    {schema.map((col) => (
                      <td key={col.id} style={{ padding: '10px 12px', verticalAlign: 'middle' }}>
                        {formatValue(row.data[col.id], col.type)}
                      </td>
                    ))}
                    <td style={{ padding: '8px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        className="btn-ghost"
                        style={{ fontSize: 11, padding: '3px 8px', marginRight: 4 }}
                        onClick={() => setEditingRowId(row.id)}
                      >Edit</button>
                      <button
                        className="btn-ghost"
                        style={{ fontSize: 11, padding: '3px 8px', color: 'var(--color-danger)' }}
                        onClick={() => handleDeleteRow(row.id)}
                      >Del</button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* ── Card view ── */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {rows.map((row) =>
            editingRowId === row.id ? (
              <div key={row.id} className="card" style={{ padding: 14, gridColumn: '1/-1' }}>
                <RowForm
                  schema={schema}
                  initial={row}
                  onSave={(data) => handleUpdateRow(row.id, data)}
                  onCancel={() => setEditingRowId(null)}
                />
              </div>
            ) : (
              <div key={row.id} className="card" style={{ padding: 14 }}>
                {/* Card title = first text column */}
                {titleCol && (
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8, color: 'var(--color-text)' }}>
                    {formatValue(row.data[titleCol.id], titleCol.type) || 'Untitled'}
                  </div>
                )}
                {schema.filter((c) => c !== titleCol).map((col) => (
                  <div key={col.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                    <span style={{ color: 'var(--color-muted)' }}>{col.name}</span>
                    <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>{formatValue(row.data[col.id], col.type)}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 6, marginTop: 10, justifyContent: 'flex-end' }}>
                  <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => setEditingRowId(row.id)}>Edit</button>
                  <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px', color: 'var(--color-danger)' }} onClick={() => handleDeleteRow(row.id)}>Delete</button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
