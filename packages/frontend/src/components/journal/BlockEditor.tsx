import React, { useRef, useCallback } from 'react';
import type { JournalBlock } from '../../api.ts';

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

interface Props {
  blocks: JournalBlock[];
  onChange: (blocks: JournalBlock[]) => void;
}

const BLOCK_STYLES: Record<JournalBlock['type'], React.CSSProperties> = {
  paragraph: { fontSize: 15, lineHeight: '1.6' },
  heading:   { fontSize: 20, fontWeight: 700, lineHeight: '1.3', letterSpacing: '-0.01em' },
  bullet:    { fontSize: 15, lineHeight: '1.6', paddingLeft: 20, position: 'relative' },
};

type BlockMenu = { blockId: string; x: number; y: number } | null;

export default function BlockEditor({ blocks, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = React.useState<BlockMenu>(null);

  const updateBlock = useCallback((id: string, content: string) => {
    onChange(blocks.map((b) => b.id === id ? { ...b, content } : b));
  }, [blocks, onChange]);

  const changeBlockType = useCallback((id: string, type: JournalBlock['type']) => {
    onChange(blocks.map((b) => b.id === id ? { ...b, type, content: b.content.replace(/^\/\w*/, '') } : b));
    setMenu(null);
  }, [blocks, onChange]);

  const addBlockAfter = useCallback((id: string) => {
    const idx = blocks.findIndex((b) => b.id === id);
    const newBlock: JournalBlock = { id: genId(), type: 'paragraph', content: '' };
    const next = [...blocks];
    next.splice(idx + 1, 0, newBlock);
    onChange(next);
    // Focus new block after render
    setTimeout(() => {
      const el = containerRef.current?.querySelector<HTMLElement>(`[data-id="${newBlock.id}"]`);
      el?.focus();
    }, 0);
  }, [blocks, onChange]);

  const removeBlock = useCallback((id: string) => {
    if (blocks.length === 1) {
      onChange([{ ...blocks[0], content: '' }]);
      return;
    }
    const idx = blocks.findIndex((b) => b.id === id);
    const next = blocks.filter((b) => b.id !== id);
    onChange(next);
    // Focus previous block
    setTimeout(() => {
      const prevId = next[Math.max(0, idx - 1)]?.id;
      const el = containerRef.current?.querySelector<HTMLElement>(`[data-id="${prevId}"]`);
      el?.focus();
      // Move cursor to end
      const range = document.createRange();
      const sel = window.getSelection();
      if (el && sel) {
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }, 0);
  }, [blocks, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>, block: JournalBlock) => {
    const el = e.currentTarget;
    const content = el.innerText;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Commit content first
      updateBlock(block.id, content);
      addBlockAfter(block.id);
    } else if (e.key === 'Backspace' && content === '') {
      e.preventDefault();
      removeBlock(block.id);
    }
  }, [updateBlock, addBlockAfter, removeBlock]);

  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>, block: JournalBlock) => {
    const content = e.currentTarget.innerText;
    // Show block type menu when / is typed at start of empty block
    if (content === '/') {
      const rect = e.currentTarget.getBoundingClientRect();
      setMenu({ blockId: block.id, x: rect.left, y: rect.bottom + 4 });
    } else {
      setMenu(null);
      updateBlock(block.id, content);
    }
  }, [updateBlock]);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {blocks.map((block) => (
        <div key={block.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
          {block.type === 'bullet' && (
            <span style={{ marginTop: 4, color: 'var(--color-muted)', flexShrink: 0 }}>•</span>
          )}
          <div
            data-id={block.id}
            contentEditable
            suppressContentEditableWarning
            onKeyDown={(e) => handleKeyDown(e, block)}
            onInput={(e) => handleInput(e, block)}
            style={{
              flex: 1,
              outline: 'none',
              minHeight: '1.5em',
              color: 'var(--color-text)',
              ...BLOCK_STYLES[block.type],
              emptyCells: 'show',
            }}
            data-placeholder={block.type === 'heading' ? 'Heading…' : block.type === 'bullet' ? 'List item…' : "Type '/' for block type, or start writing…"}
          >
            {block.content || undefined}
          </div>
        </div>
      ))}

      {/* Block type menu */}
      {menu && (
        <div
          style={{
            position: 'fixed',
            left: menu.x,
            top: menu.y,
            zIndex: 100,
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            overflow: 'hidden',
          }}
        >
          {(['paragraph', 'heading', 'bullet'] as JournalBlock['type'][]).map((t) => (
            <button
              key={t}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); changeBlockType(menu.blockId, t); }}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '8px 16px',
                fontSize: 14,
                background: 'none',
                border: 'none',
                borderRadius: 0,
                color: 'var(--color-text)',
              }}
            >
              {t === 'paragraph' ? '¶ Paragraph' : t === 'heading' ? 'H Heading' : '• Bullet'}
            </button>
          ))}
        </div>
      )}

      <style>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: var(--color-muted);
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
