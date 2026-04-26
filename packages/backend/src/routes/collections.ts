import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';

const router = Router();

// ── Collections ────────────────────────────────────────────────────────

// GET /api/collections
router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM collections ORDER BY created_at ASC').all() as any[];
  const collections = rows.map((r) => ({
    id: r.id,
    name: r.name,
    icon: r.icon,
    schema: JSON.parse(r.schema),
    createdAt: r.created_at,
  }));
  res.json(collections);
});

// POST /api/collections
router.post('/', (req, res) => {
  const { name, icon, schema } = req.body;
  if (!name) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  const id = uuidv4();
  db.prepare(
    `INSERT INTO collections (id, name, icon, schema) VALUES (?, ?, ?, ?)`
  ).run(id, name, icon ?? 'Clipboard', JSON.stringify(schema ?? []));
  res.status(201).json({ id });
});

// PUT /api/collections/:id
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT id FROM collections WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Collection not found' });
    return;
  }

  const updates: string[] = [];
  const values: any[] = [];
  const { name, icon, schema } = req.body;

  if (name !== undefined)   { updates.push('name = ?');   values.push(name); }
  if (icon !== undefined)   { updates.push('icon = ?');   values.push(icon); }
  if (schema !== undefined) { updates.push('schema = ?'); values.push(JSON.stringify(schema)); }

  if (updates.length > 0) {
    values.push(id);
    db.prepare(`UPDATE collections SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  }
  res.json({ ok: true });
});

// DELETE /api/collections/:id (cascades to rows)
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM collections WHERE id = ?').run(id) as { changes: number };
  if (result.changes === 0) {
    res.status(404).json({ error: 'Collection not found' });
    return;
  }
  res.json({ ok: true });
});

// ── Rows ───────────────────────────────────────────────────────────────

// GET /api/collections/:id/rows
router.get('/:id/rows', (req, res) => {
  const { id } = req.params;
  const rows = db
    .prepare('SELECT * FROM collection_rows WHERE collection_id = ? ORDER BY created_at ASC')
    .all(id) as any[];
  const result = rows.map((r) => ({
    id: r.id,
    collectionId: r.collection_id,
    data: JSON.parse(r.data),
    createdAt: r.created_at,
  }));
  res.json(result);
});

// POST /api/collections/:id/rows
router.post('/:id/rows', (req, res) => {
  const { id } = req.params;
  const collectionExists = db.prepare('SELECT id FROM collections WHERE id = ?').get(id);
  if (!collectionExists) {
    res.status(404).json({ error: 'Collection not found' });
    return;
  }
  const { data } = req.body;
  const rowId = uuidv4();
  db.prepare(
    `INSERT INTO collection_rows (id, collection_id, data) VALUES (?, ?, ?)`
  ).run(rowId, id, JSON.stringify(data ?? {}));
  res.status(201).json({ id: rowId });
});

// PUT /api/collections/:id/rows/:rowId
router.put('/:id/rows/:rowId', (req, res) => {
  const { rowId } = req.params;
  const existing = db.prepare('SELECT id FROM collection_rows WHERE id = ?').get(rowId);
  if (!existing) {
    res.status(404).json({ error: 'Row not found' });
    return;
  }
  const { data } = req.body;
  db.prepare('UPDATE collection_rows SET data = ? WHERE id = ?').run(JSON.stringify(data ?? {}), rowId);
  res.json({ ok: true });
});

// DELETE /api/collections/:id/rows/:rowId
router.delete('/:id/rows/:rowId', (req, res) => {
  const { rowId } = req.params;
  const result = db.prepare('DELETE FROM collection_rows WHERE id = ?').run(rowId) as { changes: number };
  if (result.changes === 0) {
    res.status(404).json({ error: 'Row not found' });
    return;
  }
  res.json({ ok: true });
});

export default router;
