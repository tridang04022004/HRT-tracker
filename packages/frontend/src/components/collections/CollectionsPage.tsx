import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Collection } from '../../api.ts';
import {
  fetchCollections, createCollection, updateCollection, deleteCollection,
} from '../../api.ts';
import SchemaEditor from './SchemaEditor.tsx';
import CollectionView from './CollectionView.tsx';
import type { CollectionColumn } from '../../api.ts';
import { ClipboardList, BarChart2, FileText, FolderOpen, Pin, Lightbulb, Microscope, Pill, Calendar, Tag, Clipboard, Pencil } from 'lucide-react';

function genId() { return Math.random().toString(36).slice(2, 10); }

const ICONS = ['Clipboard', 'BarChart', 'FileText', 'Folder', 'Pin', 'Lightbulb', 'Microscope', 'Pill', 'Calendar', 'Tag'];

const ICON_MAP: Record<string, any> = {
  '📋': ClipboardList, 'Clipboard': ClipboardList,
  '📊': BarChart2, 'BarChart': BarChart2,
  '📝': FileText, 'FileText': FileText,
  '🗂️': FolderOpen, 'Folder': FolderOpen,
  '📌': Pin, 'Pin': Pin,
  '💡': Lightbulb, 'Lightbulb': Lightbulb,
  '🔬': Microscope, 'Microscope': Microscope,
  '💊': Pill, 'Pill': Pill,
  '📅': Calendar, 'Calendar': Calendar,
  '🏷️': Tag, 'Tag': Tag,
};

function renderIcon(ic: string, size = 16) {
  const Icon = ICON_MAP[ic] || ClipboardList;
  return <Icon size={size} color="var(--color-pink)" />;
}

export default function CollectionsPage() {
  const { id: routeId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('Clipboard');
  const [newSchema, setNewSchema] = useState<CollectionColumn[]>([]);
  const [creating, setCreating] = useState(false);

  const [editingMeta, setEditingMeta] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');

  useEffect(() => {
    fetchCollections().then((c) => {
      setCollections(c);
      setLoading(false);
      // Auto-navigate to first collection if none selected
      if (!routeId && c.length > 0) {
        navigate(`/collections/${c[0].id}`, { replace: true });
      }
    });
  }, []);

  const activeCollection = collections.find((c) => c.id === routeId);

  const handleCreate = useCallback(async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const { id } = await createCollection({ name: newName.trim(), icon: newIcon, schema: newSchema });
      const fresh = await fetchCollections();
      setCollections(fresh);
      setShowNewForm(false);
      setNewName('');
      setNewIcon('Clipboard');
      setNewSchema([]);
      navigate(`/collections/${id}`);
    } finally {
      setCreating(false);
    }
  }, [newName, newIcon, newSchema, navigate]);

  const handleUpdateMeta = useCallback(async (id: string) => {
    await updateCollection(id, { name: editName, icon: editIcon });
    setCollections(await fetchCollections());
    setEditingMeta(null);
  }, [editName, editIcon]);

  const handleDelete = useCallback(async (id: string) => {
    await deleteCollection(id);
    const fresh = await fetchCollections();
    setCollections(fresh);
    if (routeId === id) {
      navigate(fresh.length > 0 ? `/collections/${fresh[0].id}` : '/collections', { replace: true });
    }
  }, [routeId, navigate]);

  if (loading) return <div className="page-loading">Loading…</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Collections</h1>
        <p className="page-subtitle">Custom data tables for anything you want to track</p>
      </div>

      {/* Collections sub-nav */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20, alignItems: 'center' }}>
        {collections.map((col) => (
          <div key={col.id} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            {editingMeta === col.id ? (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8, padding: '4px 8px' }}>
                <select
                  value={editIcon}
                  onChange={(e) => setEditIcon(e.target.value)}
                  style={{ width: 'auto', padding: '2px 4px', fontSize: 16 }}
                >
                  {ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                </select>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  style={{ width: 120, fontSize: 13 }}
                  autoFocus
                />
                <button className="btn-primary" style={{ fontSize: 12, padding: '3px 8px' }} onClick={() => handleUpdateMeta(col.id)}>Save</button>
                <button className="btn-ghost" style={{ fontSize: 12, padding: '3px 8px' }} onClick={() => setEditingMeta(null)}>×</button>
              </div>
            ) : (
              <button
                onClick={() => navigate(`/collections/${col.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px',
                  borderRadius: 8, border: '1px solid',
                  borderColor: routeId === col.id ? 'var(--color-blue)' : 'var(--color-border)',
                  background: routeId === col.id ? 'rgba(115,194,251,0.1)' : 'var(--color-surface)',
                  color: routeId === col.id ? 'var(--color-text)' : 'var(--color-muted)',
                  fontWeight: routeId === col.id ? 600 : 400,
                  fontSize: 14, cursor: 'pointer',
                }}
              >
                <span>{renderIcon(col.icon)}</span>
                <span>{col.name}</span>
                {routeId === col.id && (
                  <span
                    style={{ marginLeft: 4, display: 'flex', alignItems: 'center', color: 'var(--color-muted)', cursor: 'pointer' }}
                    onClick={(e) => { e.stopPropagation(); setEditingMeta(col.id); setEditName(col.name); setEditIcon(col.icon); }}
                  ><Pencil size={12} /></span>
                )}
              </button>
            )}
          </div>
        ))}
        <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => setShowNewForm(true)}>
          + New collection
        </button>
      </div>

      {/* New collection form */}
      {showNewForm && (
        <div className="card" style={{ padding: 20, marginBottom: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>New collection</h3>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <div style={{ minWidth: 120 }}>
              <label>Icon</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', color: 'var(--color-text)' }}>
                  {renderIcon(newIcon, 18)}
                </div>
                <select value={newIcon} onChange={(e) => setNewIcon(e.target.value)} style={{ flex: 1, fontSize: 14, height: 36, padding: '0 8px' }}>
                  {ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                </select>
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <label>Name</label>
              <input
                type="text"
                placeholder="e.g. Side effects log"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ marginBottom: 8, display: 'block' }}>Columns</label>
            <SchemaEditor schema={newSchema} onChange={setNewSchema} />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-ghost" onClick={() => { setShowNewForm(false); setNewName(''); setNewSchema([]); }}>Cancel</button>
            <button className="btn-primary" onClick={handleCreate} disabled={creating || !newName.trim()}>
              {creating ? 'Creating…' : 'Create collection'}
            </button>
          </div>
        </div>
      )}

      {/* Active collection view */}
      {activeCollection ? (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 600, color: 'var(--color-text)' }}>
              {renderIcon(activeCollection.icon, 20)} {activeCollection.name}
            </h2>
            <button
              className="btn-ghost"
              style={{ fontSize: 12, color: 'var(--color-danger)' }}
              onClick={() => {
                if (window.confirm(`Delete "${activeCollection.name}" and all its rows?`)) {
                  handleDelete(activeCollection.id);
                }
              }}
            >
              Delete collection
            </button>
          </div>

          {activeCollection.schema.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Clipboard size={48} color="var(--color-muted)" /></div>
              <p className="empty-state-text">This collection has no columns yet. Edit the collection to add columns.</p>
            </div>
          ) : (
            <CollectionView collection={activeCollection} />
          )}
        </div>
      ) : collections.length === 0 && !showNewForm ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Clipboard size={48} color="var(--color-muted)" /></div>
          <p className="empty-state-text">No collections yet. Create one to start building custom data tables.</p>
        </div>
      ) : null}
    </div>
  );
}
