import React, { useState } from 'react';
import type { JournalEntry, JournalBlock } from '../../api.ts';
import { Frown, Annoyed, Meh, Smile, Laugh } from 'lucide-react';

const MOOD_ICON: Record<number, React.ReactNode> = { 1: <Frown size={18} />, 2: <Annoyed size={18} />, 3: <Meh size={18} />, 4: <Smile size={18} />, 5: <Laugh size={18} /> };

function renderBlockPreview(blocks: JournalBlock[]): string {
  return blocks
    .map((b) => b.content.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ') || 'No content';
}

interface Props {
  entry: JournalEntry;
  onEdit: () => void;
  onDelete: (id: string) => void;
}

export default function JournalEntryCard({ entry, onEdit, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false);

  const dateObj = new Date(entry.date);
  const dateLabel = dateObj.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div
      className="card"
      style={{ padding: '14px 16px', cursor: 'pointer' }}
      onClick={onEdit}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)' }}>{dateLabel}</span>
          {entry.mood && (
            <span style={{ display: 'flex', alignItems: 'center' }} title={`Mood: ${entry.mood}/5`}>{MOOD_ICON[entry.mood]}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          {confirming ? (
            <>
              <button className="btn-danger" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => onDelete(entry.id)}>Delete</button>
              <button className="btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => setConfirming(false)}>Cancel</button>
            </>
          ) : (
            <button className="btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => setConfirming(true)}>Delete</button>
          )}
        </div>
      </div>

      {entry.tags.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
          {entry.tags.map((tag) => (
            <span key={tag} className="tag-chip" style={{ cursor: 'default', fontSize: 11 }}>{tag}</span>
          ))}
        </div>
      )}

      <p style={{ fontSize: 13, color: 'var(--color-muted)', lineHeight: '1.5', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
        {renderBlockPreview(entry.blocks)}
      </p>
    </div>
  );
}
