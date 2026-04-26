import React, { useState } from 'react';
import type { CollectionColumn, ColumnType } from '../../api.ts';
import { Type, Hash, Calendar, CheckSquare, List as ListIcon } from 'lucide-react';

function genId() { return Math.random().toString(36).slice(2, 10); }

const TYPE_OPTIONS: { value: ColumnType; label: string; icon: React.ReactNode }[] = [
  { value: 'text',     label: 'Text',     icon: <Type size={14} /> },
  { value: 'number',   label: 'Number',   icon: <Hash size={14} /> },
  { value: 'date',     label: 'Date',     icon: <Calendar size={14} /> },
  { value: 'checkbox', label: 'Checkbox', icon: <CheckSquare size={14} /> },
  { value: 'select',   label: 'Select',   icon: <ListIcon size={14} /> },
];

interface Props {
  schema: CollectionColumn[];
  onChange: (schema: CollectionColumn[]) => void;
}

export default function SchemaEditor({ schema, onChange }: Props) {
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState<ColumnType>('text');

  function addColumn() {
    const name = newColName.trim();
    if (!name) return;
    const col: CollectionColumn = { id: genId(), name, type: newColType };
    if (newColType === 'select') col.options = [];
    onChange([...schema, col]);
    setNewColName('');
  }

  function removeColumn(id: string) {
    onChange(schema.filter((c) => c.id !== id));
  }

  function updateOptions(id: string, optionsStr: string) {
    onChange(schema.map((c) =>
      c.id === id ? { ...c, options: optionsStr.split(',').map((s) => s.trim()).filter(Boolean) } : c
    ));
  }

  return (
    <div>
      {schema.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          {schema.map((col) => (
            <div key={col.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 28, height: 28, borderRadius: 6, background: 'var(--color-bg)',
                border: '1px solid var(--color-border)', fontSize: 12, color: 'var(--color-muted)',
                flexShrink: 0,
              }}>
                {TYPE_OPTIONS.find((t) => t.value === col.type)?.icon}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{col.name}</div>
                <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>{col.type}</div>
                {col.type === 'select' && (
                  <input
                    type="text"
                    placeholder="Options: comma separated"
                    value={(col.options ?? []).join(', ')}
                    onChange={(e) => updateOptions(col.id, e.target.value)}
                    style={{ marginTop: 4, fontSize: 12 }}
                  />
                )}
              </div>
              <button
                className="btn-ghost"
                style={{ fontSize: 12, padding: '4px 8px', flexShrink: 0 }}
                onClick={() => removeColumn(col.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add column */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <label>Column name</label>
          <input
            type="text"
            placeholder="e.g. Notes"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addColumn(); } }}
          />
        </div>
        <div>
          <label>Type</label>
          <select value={newColType} onChange={(e) => setNewColType(e.target.value as ColumnType)}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <button className="btn-ghost" onClick={addColumn}>+ Add column</button>
      </div>
    </div>
  );
}
