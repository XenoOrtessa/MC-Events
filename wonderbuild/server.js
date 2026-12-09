const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const NEWS_FILE = path.join(DATA_DIR, 'news.json');
const SITE_FILE = path.join(DATA_DIR, 'site-content.json');

if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
  console.error('FEHLER: ADMIN_USERNAME, ADMIN_PASSWORD und SESSION_SECRET müssen als Umgebungsvariablen gesetzt sein.');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && !process.env.TRUST_PROXY) {
  // Render and many hosted platforms run behind a reverse proxy.
  app.set('trust proxy', 1);
}

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(NEWS_FILE)) fs.writeFileSync(NEWS_FILE, JSON.stringify([
  { id: crypto.randomUUID(), category: 'Sneak Peak', date: 'Dezember 2026', title: 'Vorbereitung auf 2027 läuft', text: 'Die Builder sind zurück am Werk. Erste Ideen für das nächste große Costume-Building nehmen Form an. Mehr Details folgen in den kommenden Monaten.', createdAt: new Date().toISOString() },
  { id: crypto.randomUUID(), category: 'Rückblick', date: '2025', title: 'Summer Games – Ein voller Erfolg', text: 'Das erste Event von WonderBuild war ein großer Spaß. Vielen Dank an alle Teilnehmer, die die Arena mit Leben gefüllt haben!', createdAt: new Date().toISOString() }
], null, 2));
if (!fs.existsSync(SITE_FILE)) fs.writeFileSync(SITE_FILE, JSON.stringify({
  heroTitle: 'Eine Welt voller außergewöhnlicher Bauwerke.',
  nextEventTitle: '2027',
  nextEventText: 'Das nächste große Costume-Building und Event steht bevor. Sei dabei, wenn die Tore wieder öffnen.',
  announcement: ''
}, null, 2));

const appSession = session({
  name: 'wonderbuild_admin',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 1000 * 60 * 60 * 8 }
});
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '100kb' }));
app.use(appSession);

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Zu viele Loginversuche. Bitte später erneut versuchen.' } });
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
const isAdmin = (req, res, next) => req.session && req.session.isAdmin ? next() : res.status(401).json({ error: 'Nicht angemeldet.' });
const safeEqual = (a, b) => {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
};

app.get('/verwaltung', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/api/public/news', (req, res) => res.json(readJson(NEWS_FILE).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))));
app.get('/api/public/content', (req, res) => res.json(readJson(SITE_FILE)));
app.post('/api/admin/login', loginLimiter, (req, res, next) => {
  const { username, password } = req.body || {};
  if (!safeEqual(username || '', process.env.ADMIN_USERNAME) || !safeEqual(password || '', process.env.ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Benutzername oder Passwort ist falsch.' });
  }
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.isAdmin = true;
    req.session.save(err2 => err2 ? next(err2) : res.json({ ok: true }));
  });
});
app.get('/api/admin/me', isAdmin, (req, res) => res.json({ ok: true }));
app.post('/api/admin/logout', isAdmin, (req, res) => req.session.destroy(() => res.clearCookie('wonderbuild_admin').json({ ok: true })));
app.get('/api/admin/news', isAdmin, (req, res) => res.json(readJson(NEWS_FILE)));
app.post('/api/admin/news', isAdmin, (req, res) => {
  const { category, date, title, text } = req.body || {};
  if (![category, date, title, text].every(v => typeof v === 'string' && v.trim()) || title.length > 120 || text.length > 5000 || category.length > 40 || date.length > 40) return res.status(400).json({ error: 'Bitte alle Felder ausfüllen. Titel max. 120, Text max. 5.000 Zeichen.' });
  const items = readJson(NEWS_FILE);
  const item = { id: crypto.randomUUID(), category: category.trim(), date: date.trim(), title: title.trim(), text: text.trim(), createdAt: new Date().toISOString() };
  items.unshift(item); writeJson(NEWS_FILE, items); res.status(201).json(item);
});
app.put('/api/admin/news/:id', isAdmin, (req, res) => {
  const { category, date, title, text } = req.body || {};
  if (![category, date, title, text].every(v => typeof v === 'string' && v.trim()) || title.length > 120 || text.length > 5000 || category.length > 40 || date.length > 40) return res.status(400).json({ error: 'Ungültige Eingaben.' });
  const items = readJson(NEWS_FILE); const index = items.findIndex(x => x.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'News nicht gefunden.' });
  items[index] = { ...items[index], category: category.trim(), date: date.trim(), title: title.trim(), text: text.trim(), updatedAt: new Date().toISOString() };
  writeJson(NEWS_FILE, items); res.json(items[index]);
});
app.delete('/api/admin/news/:id', isAdmin, (req, res) => {
  const items = readJson(NEWS_FILE); const next = items.filter(x => x.id !== req.params.id);
  if (next.length === items.length) return res.status(404).json({ error: 'News nicht gefunden.' });
  writeJson(NEWS_FILE, next); res.json({ ok: true });
});
app.get('/api/admin/content', isAdmin, (req, res) => res.json(readJson(SITE_FILE)));
app.put('/api/admin/content', isAdmin, (req, res) => {
  const allowed = ['heroTitle', 'nextEventTitle', 'nextEventText', 'announcement']; const content = {};
  for (const key of allowed) {
    const value = req.body && req.body[key];
    if (typeof value !== 'string' || value.length > 2000) return res.status(400).json({ error: 'Ungültiger Textinhalt.' });
    content[key] = value.trim();
  }
  writeJson(SITE_FILE, content); res.json(content);
});

app.use(express.static(__dirname, { index: 'index.html', dotfiles: 'ignore' }));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, () => console.log(`WonderBuild läuft auf Port ${PORT}`));
