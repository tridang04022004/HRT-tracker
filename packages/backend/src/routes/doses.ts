import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';

const router = Router();

// GET /api/doses — all doses sorted by timeH
router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM doses ORDER BY time_h ASC').all() as any[];

  const doses = rows.map((r) => ({
    id: r.id,
    category: r.category,
    route: r.route,
    compound: r.compound,
    doseMG: r.dose_mg,
    timeH: r.time_h,
    extras: JSON.parse(r.extras),
    createdAt: r.created_at,
  }));

  res.json(doses);
});

// POST /api/doses — create a dose
router.post('/', (req, res) => {
  const { category, route, compound, doseMG, timeH, extras } = req.body;

  if (!route || !compound || doseMG == null || timeH == null) {
    res.status(400).json({ error: 'route, compound, doseMG, timeH are required' });
    return;
  }
  if (Number(doseMG) < 0) {
    res.status(400).json({ error: 'doseMG must be non-negative' });
    return;
  }

  const id = uuidv4();
  db.prepare(
    `INSERT INTO doses (id, category, route, compound, dose_mg, time_h, extras)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, category ?? 'estradiol', route, compound, doseMG, timeH, JSON.stringify(extras ?? {}));

  res.status(201).json({ id });
});

// PUT /api/doses/:id — update a dose
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { category, route, compound, doseMG, timeH, extras } = req.body;

  const existing = db.prepare('SELECT id FROM doses WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Dose not found' });
    return;
  }

  // Build SET clause dynamically for only provided fields
  const updates: string[] = [];
  const values: any[] = [];

  if (category !== undefined)  { updates.push('category = ?');  values.push(category); }
  if (route !== undefined)     { updates.push('route = ?');      values.push(route); }
  if (compound !== undefined)  { updates.push('compound = ?');   values.push(compound); }
  if (doseMG !== undefined)    { updates.push('dose_mg = ?');    values.push(doseMG); }
  if (timeH !== undefined)     { updates.push('time_h = ?');     values.push(timeH); }
  if (extras !== undefined)    { updates.push('extras = ?');     values.push(JSON.stringify(extras)); }

  if (updates.length === 0) {
    res.json({ ok: true });
    return;
  }

  values.push(id);
  db.prepare(`UPDATE doses SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ ok: true });
});

// DELETE /api/doses/:id — delete a dose
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM doses WHERE id = ?').run(id) as { changes: number };
  if (result.changes === 0) {
    res.status(404).json({ error: 'Dose not found' });
    return;
  }
  res.json({ ok: true });
});

export default router;
