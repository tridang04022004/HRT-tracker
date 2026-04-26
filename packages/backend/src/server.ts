import express from 'express';
import cors from 'cors';
import dosesRouter from './routes/doses.js';
import settingsRouter from './routes/settings.js';
import collectionsRouter from './routes/collections.js';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.use('/api/doses', dosesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/collections', collectionsRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`HRT backend running on http://localhost:${PORT}`);
});
