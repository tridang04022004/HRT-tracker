import React, { useState } from 'react';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import type { ApiDose } from '../api.ts';
import DoseForm from './DoseForm.tsx';

interface Props {
  doses: ApiDose[];
  onUpdate: (id: string, dose: Omit<ApiDose, 'id' | 'createdAt'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatTime(timeH: number): string {
  return new Date(timeH * 3_600_000).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function routeLabel(route: string): string {
  const map: Record<string, string> = {
    injection: 'Inj', oral: 'Oral', sublingual: 'SL',
    gel: 'Gel', patchApply: 'Patch (Apply)', patchRemove: 'Patch (Remove)',
  };
  return map[route] ?? route;
}

function formatMonthYear(timeH: number): string {
  const date = new Date(timeH * 3_600_000);
  return date.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}

const PAGE_SIZE = 30;

export default function DoseList({ doses, onUpdate, onDelete }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  if (doses.length === 0) {
    return (
      <p style={{ color: 'var(--color-muted)', fontSize: 14, padding: '20px 0', lineHeight: 1.6 }}>
        No doses logged yet.
      </p>
    );
  }

  // 1. Sort newest first
  const sortedDoses = [...doses].sort((a, b) => b.timeH - a.timeH);
  
  // 2. Take only visible chunk
  const visibleDoses = sortedDoses.slice(0, visibleCount);

  // 3. Group by Month/Year
  const groupedDoses: { monthYear: string; items: ApiDose[] }[] = [];
  let currentGroup: { monthYear: string; items: ApiDose[] } | null = null;

  for (const dose of visibleDoses) {
    const monthYear = formatMonthYear(dose.timeH);
    if (!currentGroup || currentGroup.monthYear !== monthYear) {
      currentGroup = { monthYear, items: [] };
      groupedDoses.push(currentGroup);
    }
    currentGroup.items.push(dose);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* View Toggle */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: -12 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--color-border-soft)', padding: 4, borderRadius: 8 }}>
          <button 
            title="List view"
            onClick={() => setViewMode('list')}
            style={{ 
              padding: '6px', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: viewMode === 'list' ? 'var(--color-surface)' : 'transparent', 
              color: viewMode === 'list' ? 'var(--color-text)' : 'var(--color-muted)', 
              boxShadow: viewMode === 'list' ? 'var(--shadow)' : 'none' 
            }}
          >
            <ListIcon size={16} />
          </button>
          <button 
            title="Grid view"
            onClick={() => setViewMode('grid')}
            style={{ 
              padding: '6px', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: viewMode === 'grid' ? 'var(--color-surface)' : 'transparent', 
              color: viewMode === 'grid' ? 'var(--color-text)' : 'var(--color-muted)', 
              boxShadow: viewMode === 'grid' ? 'var(--shadow)' : 'none' 
            }}
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {groupedDoses.map((group) => (
        <div key={group.monthYear} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Sticky header for the month */}
          <div style={{ 
            position: 'sticky', 
            top: 0, 
            background: 'rgba(247, 249, 252, 0.85)', // matches var(--color-bg) with some transparency
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            padding: '12px 0 8px', 
            zIndex: 10,
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: 'var(--color-muted)',
            borderBottom: '1px solid var(--color-border)',
            marginBottom: 4
          }}>
            {group.monthYear}
          </div>
          
          <div style={
            viewMode === 'grid' 
              ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }
              : { display: 'flex', flexDirection: 'column', gap: 8 }
          }>
            {group.items.map((dose) => (
              <div key={dose.id} className="card" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {editingId === dose.id ? (
                  <>
                    <p style={{ fontSize: 13, color: 'var(--color-muted)', marginBottom: 12 }}>
                      Edit dose
                    </p>
                    <DoseForm
                      initial={dose}
                      onSave={async (updated) => {
                        await onUpdate(dose.id, updated);
                        setEditingId(null);
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  </>
                ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {/* Route badge */}
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        background: 'var(--color-blue-soft)',
                        color: 'var(--color-blue)',
                        borderRadius: 20,
                        padding: '3px 10px',
                        flexShrink: 0,
                        letterSpacing: '0.03em',
                        border: '1px solid rgba(91, 206, 250, 0.25)',
                      }}
                    >
                      {routeLabel(dose.route)}
                    </span>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, marginRight: 6 }}>{dose.compound}</span>
                      {dose.route !== 'patchRemove' && (
                        <span style={{ color: 'var(--color-muted)', fontSize: 13 }}>
                          {dose.doseMG} mg
                        </span>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 2 }}>
                        {formatTime(dose.timeH)}
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button className="btn-ghost" style={{ fontSize: 12, padding: '3px 10px' }} onClick={() => setEditingId(dose.id)}>
                        Edit
                      </button>
                      <button
                        className="btn-danger"
                        style={{ fontSize: 12, padding: '3px 10px' }}
                        disabled={deletingId === dose.id}
                        onClick={async () => {
                          setDeletingId(dose.id);
                          await onDelete(dose.id);
                          setDeletingId(null);
                        }}
                      >
                        {deletingId === dose.id ? '…' : 'Delete'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {visibleCount < doses.length && (
        <button 
          className="btn-ghost" 
          style={{ 
            alignSelf: 'center', 
            marginTop: 8, 
            padding: '10px 24px',
            borderRadius: 20,
            background: 'var(--color-surface)'
          }}
          onClick={() => setVisibleCount(v => v + PAGE_SIZE)}
        >
          Load older doses ({doses.length - visibleCount} more)
        </button>
      )}
    </div>
  );
}
