import type { DoseEvent, ConcentrationUnit } from '@hrt/pk-engine';

const BASE = '/api';

// ── Types ──────────────────────────────────────────────────────────────────

export interface ApiDose {
  id: string;
  category: string;
  route: string;
  compound: string;
  doseMG: number;
  timeH: number;
  extras: Record<string, number | string>;
  createdAt: string;
}

export interface Settings {
  bodyWeightKG: number;
  preferredUnit: ConcentrationUnit;
}

// ── Doses ──────────────────────────────────────────────────────────────────

export async function fetchDoses(): Promise<ApiDose[]> {
  const res = await fetch(`${BASE}/doses`);
  if (!res.ok) throw new Error('Failed to fetch doses');
  return res.json();
}

export async function createDose(
  dose: Omit<ApiDose, 'id' | 'createdAt'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/doses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dose),
  });
  if (!res.ok) throw new Error('Failed to create dose');
  return res.json();
}

export async function updateDose(
  id: string,
  dose: Partial<Omit<ApiDose, 'id' | 'createdAt'>>,
): Promise<void> {
  const res = await fetch(`${BASE}/doses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dose),
  });
  if (!res.ok) throw new Error('Failed to update dose');
}

export async function deleteDose(id: string): Promise<void> {
  const res = await fetch(`${BASE}/doses/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete dose');
}

// ── Settings ───────────────────────────────────────────────────────────────

export async function fetchSettings(): Promise<Settings> {
  const res = await fetch(`${BASE}/settings`);
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
  const res = await fetch(`${BASE}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  if (!res.ok) throw new Error('Failed to save settings');
}

// ── Journal ────────────────────────────────────────────────────────────────

export interface JournalBlock {
  id: string;
  type: 'paragraph' | 'heading' | 'bullet';
  content: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  mood: number | null;
  tags: string[];
  blocks: JournalBlock[];
  createdAt: string;
}

export async function fetchJournal(): Promise<JournalEntry[]> {
  const res = await fetch(`${BASE}/journal`);
  if (!res.ok) throw new Error('Failed to fetch journal');
  return res.json();
}

export async function createJournalEntry(
  entry: Omit<JournalEntry, 'id' | 'createdAt'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/journal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error('Failed to create journal entry');
  return res.json();
}

export async function updateJournalEntry(
  id: string,
  entry: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>,
): Promise<void> {
  const res = await fetch(`${BASE}/journal/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error('Failed to update journal entry');
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const res = await fetch(`${BASE}/journal/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete journal entry');
}

// ── Voice ──────────────────────────────────────────────────────────────────

export interface VoiceRecord {
  id: string;
  recordedAt: string;
  label: string;
  medianHz: number;
  minHz: number | null;
  maxHz: number | null;
  durationS: number | null;
  note: string;
  createdAt: string;
}

export async function fetchVoiceRecords(): Promise<VoiceRecord[]> {
  const res = await fetch(`${BASE}/voice`);
  if (!res.ok) throw new Error('Failed to fetch voice records');
  return res.json();
}

export async function createVoiceRecord(
  record: Omit<VoiceRecord, 'id' | 'createdAt'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/voice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  });
  if (!res.ok) throw new Error('Failed to save voice record');
  return res.json();
}

export async function deleteVoiceRecord(id: string): Promise<void> {
  const res = await fetch(`${BASE}/voice/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete voice record');
}

// ── Resources ──────────────────────────────────────────────────────────────

export interface Resource {
  id: string;
  url: string;
  title: string;
  description: string;
  tags: string[];
  thumbnail: string;
  createdAt: string;
}

export async function fetchResources(): Promise<Resource[]> {
  const res = await fetch(`${BASE}/resources`);
  if (!res.ok) throw new Error('Failed to fetch resources');
  return res.json();
}

export async function createResource(
  resource: Omit<Resource, 'id' | 'createdAt'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resource),
  });
  if (!res.ok) throw new Error('Failed to create resource');
  return res.json();
}

export async function updateResource(
  id: string,
  resource: Partial<Omit<Resource, 'id' | 'createdAt'>>,
): Promise<void> {
  const res = await fetch(`${BASE}/resources/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resource),
  });
  if (!res.ok) throw new Error('Failed to update resource');
}

export async function deleteResource(id: string): Promise<void> {
  const res = await fetch(`${BASE}/resources/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete resource');
}

// ── Collections ────────────────────────────────────────────────────────────

export type ColumnType = 'text' | 'number' | 'date' | 'checkbox' | 'select';

export interface CollectionColumn {
  id: string;
  name: string;
  type: ColumnType;
  options?: string[];   // for select type
}

export interface Collection {
  id: string;
  name: string;
  icon: string;
  schema: CollectionColumn[];
  createdAt: string;
}

export interface CollectionRow {
  id: string;
  collectionId: string;
  data: Record<string, any>;
  createdAt: string;
}

export async function fetchCollections(): Promise<Collection[]> {
  const res = await fetch(`${BASE}/collections`);
  if (!res.ok) throw new Error('Failed to fetch collections');
  return res.json();
}

export async function createCollection(
  col: Omit<Collection, 'id' | 'createdAt'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/collections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(col),
  });
  if (!res.ok) throw new Error('Failed to create collection');
  return res.json();
}

export async function updateCollection(
  id: string,
  col: Partial<Omit<Collection, 'id' | 'createdAt'>>,
): Promise<void> {
  const res = await fetch(`${BASE}/collections/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(col),
  });
  if (!res.ok) throw new Error('Failed to update collection');
}

export async function deleteCollection(id: string): Promise<void> {
  const res = await fetch(`${BASE}/collections/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete collection');
}

export async function fetchCollectionRows(collectionId: string): Promise<CollectionRow[]> {
  const res = await fetch(`${BASE}/collections/${collectionId}/rows`);
  if (!res.ok) throw new Error('Failed to fetch rows');
  return res.json();
}

export async function createCollectionRow(
  collectionId: string,
  data: Record<string, any>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/collections/${collectionId}/rows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) throw new Error('Failed to create row');
  return res.json();
}

export async function updateCollectionRow(
  collectionId: string,
  rowId: string,
  data: Record<string, any>,
): Promise<void> {
  const res = await fetch(`${BASE}/collections/${collectionId}/rows/${rowId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) throw new Error('Failed to update row');
}

export async function deleteCollectionRow(
  collectionId: string,
  rowId: string,
): Promise<void> {
  const res = await fetch(`${BASE}/collections/${collectionId}/rows/${rowId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete row');
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Convert ApiDose → DoseEvent for PK engine */
export function apiDoseToDoseEvent(d: ApiDose): DoseEvent {
  return {
    id: d.id,
    category: d.category as DoseEvent['category'],
    route: d.route as DoseEvent['route'],
    compound: d.compound as DoseEvent['compound'],
    timeH: d.timeH,
    doseMG: d.doseMG,
    extras: d.extras as DoseEvent['extras'],
  };
}
