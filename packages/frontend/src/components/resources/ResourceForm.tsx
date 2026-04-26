import React, { useState } from 'react';
import type { Resource } from '../../api.ts';

interface Props {
  initial?: Partial<Resource>;
  onSave: (resource: Omit<Resource, 'id' | 'createdAt'>) => Promise<void>;
  onCancel: () => void;
}

export default function ResourceForm({ initial, onSave, onCancel }: Props) {
  const [url, setUrl] = useState(initial?.url ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function addTag(tag: string) {
    const t = tag.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t]);
    setTagInput('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || !title.trim()) {
      setError('URL and title are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ url: url.trim(), title: title.trim(), description, tags, thumbnail: '' });
    } catch (err: any) {
      setError(err.message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle: React.CSSProperties = { marginBottom: 14 };

  return (
    <form onSubmit={handleSubmit}>
      <div style={fieldStyle}>
        <label>URL</label>
        <input type="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      <div style={fieldStyle}>
        <label>Title</label>
        <input type="text" placeholder="Page title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div style={fieldStyle}>
        <label>Description (optional)</label>
        <textarea
          rows={2}
          placeholder="Brief description…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ resize: 'vertical' }}
        />
      </div>
      <div style={fieldStyle}>
        <label>Tags</label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
          {tags.map((tag) => (
            <span key={tag} className="tag-chip tag-chip--active" style={{ cursor: 'default' }}>
              {tag}
              <button
                type="button"
                onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                style={{ background: 'none', border: 'none', color: 'inherit', padding: '0 0 0 4px', fontSize: 12, cursor: 'pointer' }}
              >×</button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="Add tag, press Enter"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); } }}
            style={{ flex: 1 }}
          />
          <button type="button" className="btn-ghost" onClick={() => addTag(tagInput)}>Add</button>
        </div>
      </div>

      {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 10 }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
