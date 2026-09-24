import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  date: string;
}

const LEADERBOARD_FILE = path.join(process.cwd(), 'leaderboard.json');

const DEFAULT_GLOBAL: LeaderboardEntry[] = [];

function getStoredLeaderboard(): LeaderboardEntry[] {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const data = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf-8'));
      if (Array.isArray(data)) {
        // Filter out legacy mock data if any
        const cleaned = data.filter((e) => !['NEO', 'TET', 'FLP', 'BLK', 'ACE'].includes(e.name));
        return cleaned;
      }
    }
  } catch (e) {
    console.error('Error reading leaderboard file:', e);
  }
  return [];
}

function saveLeaderboard(entries: LeaderboardEntry[]) {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving leaderboard file:', e);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes FIRST
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Digital Asset Links for Android TWA (removes URL bar / "link sa taas ng app")
  const serveAssetLinks = (req: express.Request, res: express.Response) => {
    const paths = [
      path.join(process.cwd(), 'public/.well-known/assetlinks.json'),
      path.join(process.cwd(), 'dist/.well-known/assetlinks.json'),
      path.join(process.cwd(), 'public/assetlinks.json'),
    ];
    const assetlinksPath = paths.find((p) => fs.existsSync(p));
    if (assetlinksPath) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(assetlinksPath);
    } else {
      res.status(404).json({ error: 'assetlinks.json not found' });
    }
  };

  app.get('/.well-known/assetlinks.json', serveAssetLinks);
  app.get('/assetlinks.json', serveAssetLinks);

  // Allow updating assetlinks if needed
  app.post('/api/assetlinks', (req, res) => {
    try {
      const data = req.body;
      const assetlinksPath = path.join(process.cwd(), 'public/.well-known/assetlinks.json');
      fs.writeFileSync(assetlinksPath, JSON.stringify(data, null, 2), 'utf-8');
      res.json({ success: true, message: 'assetlinks.json updated successfully' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Server error';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // GET Global Top 5 High Scores
  app.get('/api/leaderboard', (req, res) => {
    const list = getStoredLeaderboard()
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    res.json({ success: true, leaderboard: list });
  });

  // POST new High Score
  app.post('/api/leaderboard', (req, res) => {
    try {
      const { name, score } = req.body;
      const cleanName = (typeof name === 'string' ? name.trim().toUpperCase().slice(0, 3) : 'AAA') || 'AAA';
      const cleanScore = typeof score === 'number' && !isNaN(score) && score >= 0 ? Math.floor(score) : 0;

      const current = getStoredLeaderboard();
      const newEntry: LeaderboardEntry = {
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        name: cleanName,
        score: cleanScore,
        date: new Date().toISOString().slice(0, 10),
      };

      current.push(newEntry);
      current.sort((a, b) => b.score - a.score);
      const top5 = current.slice(0, 5);
      saveLeaderboard(top5);

      const rankIndex = top5.findIndex((e) => e.id === newEntry.id);
      const rank = rankIndex !== -1 ? rankIndex + 1 : null;

      res.json({
        success: true,
        rank,
        leaderboard: top5,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Server error';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // POST / DELETE Clear Global High Scores
  app.post('/api/leaderboard/clear', (req, res) => {
    saveLeaderboard([]);
    res.json({ success: true, leaderboard: [] });
  });

  app.delete('/api/leaderboard', (req, res) => {
    saveLeaderboard([]);
    res.json({ success: true, leaderboard: [] });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
