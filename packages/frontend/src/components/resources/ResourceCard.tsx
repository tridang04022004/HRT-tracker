import React, { useState } from 'react';
import type { Resource } from '../../api.ts';
import { Link as LinkIcon } from 'lucide-react';

interface Props {
  resource: Resource;
  onEdit: () => void;
  onDelete: (id: string) => void;
}

function getDomain(url: string): string {
  try { return new URL(url).hostname.replace('www.', ''); } catch { return url; }
}

export default function ResourceCard({ resource, onEdit, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="card resource-card">
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <a
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-text)', textDecoration: 'none', lineHeight: '1.3', flex: 1 }}
          onClick={(e) => e.stopPropagation()}
        >
          {resource.title}
        </a>
        <div style={{ display: 'flex', gap: 6, marginLeft: 10, flexShrink: 0 }}>
          <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={onEdit}>Edit</button>
          {confirming ? (
            <>
              <button className="btn-danger" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => onDelete(resource.id)}>Delete</button>
              <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => setConfirming(false)}>Cancel</button>
            </>
          ) : (
            <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => setConfirming(true)}>Delete</button>
          )}
        </div>
      </div>

      {/* Domain */}
      <p style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <LinkIcon size={12} /> {getDomain(resource.url)}
      </p>

      {/* Description */}
      {resource.description && (
        <p style={{ fontSize: 13, color: 'var(--color-muted)', lineHeight: '1.5', marginBottom: 8, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {resource.description}
        </p>
      )}

      {/* Tags */}
      {resource.tags.length > 0 && (
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {resource.tags.map((tag) => (
            <span key={tag} className="tag-chip" style={{ cursor: 'default', fontSize: 11 }}>{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}
