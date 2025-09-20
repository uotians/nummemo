import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

async function ensureData() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try { await fs.access(USERS_FILE); } catch { await fs.writeFile(USERS_FILE, JSON.stringify({ users: [] }, null, 2)); }
}

type User = { id: string; username: string; passwordHash: string; createdAt: string };

async function readUsers(): Promise<{ users: User[] }> {
  await ensureData();
  const raw = await fs.readFile(USERS_FILE, 'utf8');
  return JSON.parse(raw || '{"users":[]}');
}

async function writeUsers(data: { users: User[] }) {
  await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
}

function signSession(userId: string) {
  return jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: '7d' });
}

function authMiddleware(req: any, res: any, next: any) {
  const token = req.cookies['session'];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    req.userId = payload.uid;
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

function mappingPath(userId: string) {
  return path.join(DATA_DIR, 'mappings', `${userId}.json`);
}

async function readMappings(userId: string): Promise<Record<string, string>> {
  await fs.mkdir(path.join(DATA_DIR, 'mappings'), { recursive: true });
  const p = mappingPath(userId);
  try { const raw = await fs.readFile(p, 'utf8'); return JSON.parse(raw || '{}'); } catch { return {}; }
}

async function writeMappings(userId: string, data: Record<string, string>) {
  await fs.mkdir(path.join(DATA_DIR, 'mappings'), { recursive: true });
  await fs.writeFile(mappingPath(userId), JSON.stringify(data, null, 2));
}

app.post('/api/auth/signup', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Invalid' });
  const uname = username.trim();
  if (!/^[a-zA-Z0-9_\-]{3,20}$/.test(uname)) return res.status(400).json({ error: 'Username constraints' });
  if (password.length < 6 || password.length > 128) return res.status(400).json({ error: 'Password length' });
  const db = await readUsers();
  if (db.users.some(u => u.username.toLowerCase() === uname.toLowerCase())) return res.status(409).json({ error: 'Taken' });
  const user: User = { id: nanoid(12), username: uname, passwordHash: await bcrypt.hash(password, 10), createdAt: new Date().toISOString() };
  db.users.push(user);
  await writeUsers(db);
  const token = signSession(user.id);
  res.cookie('session', token, { httpOnly: true, sameSite: 'lax' });
  res.json({ id: user.id, username: user.username });
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  const db = await readUsers();
  const user = db.users.find(u => u.username.toLowerCase() === String(username||'').toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(String(password||''), user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = signSession(user.id);
  res.cookie('session', token, { httpOnly: true, sameSite: 'lax' });
  res.json({ id: user.id, username: user.username });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('session');
  res.json({ ok: true });
});

app.get('/api/mappings', authMiddleware, async (req: any, res) => {
  const data = await readMappings(req.userId);
  res.json(data);
});

app.put('/api/mappings/:num', authMiddleware, async (req: any, res) => {
  const num = Number(req.params.num);
  const explanation = String((req.body?.explanation ?? '')).trim();
  if (!Number.isInteger(num) || num < 1 || num > 999) return res.status(400).json({ error: 'Number 1-999' });
  if (explanation.length < 1 || explanation.length > 120) return res.status(400).json({ error: 'Explanation 1-120 chars' });
  const data = await readMappings(req.userId);
  data[String(num)] = explanation;
  await writeMappings(req.userId, data);
  res.json({ ok: true });
});

app.delete('/api/mappings/:num', authMiddleware, async (req: any, res) => {
  const num = Number(req.params.num);
  if (!Number.isInteger(num) || num < 1 || num > 999) return res.status(400).json({ error: 'Number 1-999' });
  const data = await readMappings(req.userId);
  delete data[String(num)];
  await writeMappings(req.userId, data);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`NumMemo API listening on http://localhost:${PORT}`);
});

