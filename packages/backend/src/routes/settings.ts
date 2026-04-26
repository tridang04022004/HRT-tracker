import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/settings
router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string | number> = {};
  for (const row of rows) {
    // Coerce numeric values
    const num = Number(row.value);
    settings[row.key] = isNaN(num) ? row.value : num;
  }
  res.json(settings);
});

// PUT /api/settings
router.put('/', (req, res) => {
  const { bodyWeightKG, preferredUnit } = req.body;

  if (bodyWeightKG !== undefined) {
    const w = Number(bodyWeightKG);
    if (isNaN(w) || w <= 0 || w > 500) {
      res.status(400).json({ error: 'bodyWeightKG must be a positive number' });
      return;
    }
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('bodyWeightKG', String(w));
  }

  if (preferredUnit !== undefined) {
    const validUnits = ['pgPerML', 'pmolPerL', 'ngPerDL', 'ngPerML', 'nmolPerL'];
    if (!validUnits.includes(preferredUnit)) {
      res.status(400).json({ error: `preferredUnit must be one of: ${validUnits.join(', ')}` });
      return;
    }
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('preferredUnit', preferredUnit);
  }

  res.json({ ok: true });
});

export default router;
