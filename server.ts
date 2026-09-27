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

  // Dedicated Standalone Web Pages for Google Play Store / App Store compliance
  app.get('/privacy', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Privacy Policy - Blocky Flap</title>
  <style>
    body {
      background-color: #030712;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 24px;
      line-height: 1.6;
    }
    .container {
      max-width: 720px;
      margin: 0 auto;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    h1 { color: #00f0ff; margin-top: 0; font-size: 26px; }
    h2 { color: #facc15; font-size: 18px; margin-top: 24px; border-bottom: 1px solid #334155; padding-bottom: 6px; }
    p, li { color: #cbd5e1; font-size: 14px; }
    ul { padding-left: 20px; }
    .badge { display: inline-block; background: rgba(0, 240, 255, 0.15); color: #00f0ff; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: bold; margin-bottom: 16px; border: 1px solid #00f0ff; }
    .back-btn { display: inline-block; margin-top: 24px; background: #00f0ff; color: #030712; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; font-size: 14px; }
    .back-btn:hover { background: #38bdf8; }
  </style>
</head>
<body>
  <div class="container">
    <span class="badge">BLOCKY FLAP • OFFICIAL LEGAL DOCUMENT</span>
    <h1>Privacy Policy</h1>
    <p><em>Last updated: September 2026</em></p>
    <p>This Privacy Policy describes how <strong>Blocky Flap</strong> ("we", "us", or "the app") handles user data. Blocky Flap is designed with a strict privacy-first architecture.</p>
    
    <h2>1. Information We Do NOT Collect</h2>
    <p>Blocky Flap does <strong>not</strong> collect personally identifiable information. We do not require accounts, logins, email addresses, phone numbers, location data, or payment credentials.</p>

    <h2>2. Data Stored Locally on Your Device</h2>
    <p>The application uses your browser or device's local storage (LocalStorage) solely to preserve your personal gameplay preferences:</p>
    <ul>
      <li>Audio setting (sound effects mute/unmute)</li>
      <li>Selected color theme (Neon themes)</li>
      <li>Preferred language (English, Tagalog, Spanish, Japanese)</li>
      <li>Personal high scores and daily missions progression</li>
    </ul>
    <p>This information never leaves your device unless you explicitly submit a high score.</p>

    <h2>3. Global Leaderboard Submissions</h2>
    <p>If you achieve a high score and choose to submit your score, only the following information is transmitted to our server:</p>
    <ul>
      <li>Your chosen 3-letter arcade initials (e.g., "AAA")</li>
      <li>Numerical high score</li>
      <li>Date of submission</li>
    </ul>
    <p>No IP addresses, hardware identifiers, or tracking tokens are linked to your leaderboard entry.</p>

    <h2>4. Third-Party Tracking & Advertising</h2>
    <p>Blocky Flap contains <strong>no third-party advertising SDKs</strong>, commercial trackers, or marketing cookies. We never sell, rent, or share user data with third parties.</p>

    <h2>5. Children's Privacy (COPPA & GDPR-K Compliance)</h2>
    <p>Because the app does not collect personal data, it is safe for all age groups, including children under 13 (COPPA) and under 16 (GDPR-K).</p>

    <h2>6. User Control & Data Deletion</h2>
    <p>You can erase all your local data at any time by clearing your browser's site data/cache or by using the in-game reset buttons in Settings. Global leaderboard records can also be cleared via the in-game settings panel.</p>

    <h2>7. Contact Information</h2>
    <p>For any questions or inquiries regarding this Privacy Policy, please contact the developer at: <a href="mailto:h73480794@gmail.com" style="color: #00f0ff;">h73480794@gmail.com</a>.</p>

    <a href="/" class="back-btn">← Back to Game</a>
  </div>
</body>
</html>`);
  });

  app.get('/terms', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Terms & Conditions - Blocky Flap</title>
  <style>
    body {
      background-color: #030712;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 24px;
      line-height: 1.6;
    }
    .container {
      max-width: 720px;
      margin: 0 auto;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    h1 { color: #facc15; margin-top: 0; font-size: 26px; }
    h2 { color: #00f0ff; font-size: 18px; margin-top: 24px; border-bottom: 1px solid #334155; padding-bottom: 6px; }
    p, li { color: #cbd5e1; font-size: 14px; }
    ul { padding-left: 20px; }
    .badge { display: inline-block; background: rgba(250, 204, 21, 0.15); color: #facc15; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: bold; margin-bottom: 16px; border: 1px solid #facc15; }
    .back-btn { display: inline-block; margin-top: 24px; background: #facc15; color: #030712; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; font-size: 14px; }
    .back-btn:hover { background: #fde047; }
  </style>
</head>
<body>
  <div class="container">
    <span class="badge">BLOCKY FLAP • OFFICIAL TERMS</span>
    <h1>Terms & Conditions</h1>
    <p><em>Last updated: September 2026</em></p>
    <p>By playing or accessing <strong>Blocky Flap</strong>, you agree to these Terms & Conditions. If you do not agree, please discontinue using the application.</p>

    <h2>1. Free License & Non-Commercial Use</h2>
    <p>Blocky Flap is provided free of charge for personal, non-commercial entertainment. You may not distribute modified APKs, resell the software, or commercially exploit any assets without express written consent.</p>

    <h2>2. Fair Play & Arcade Rules</h2>
    <p>When participating in the Global Leaderboard:</p>
    <ul>
      <li>Do not enter vulgar, abusive, defamatory, or hate-speech initials in your 3-letter player tag.</li>
      <li>Do not use automated bot scripts, memory hack tools, or exploits to generate illegitimate high scores.</li>
    </ul>
    <p>We reserve the right to remove inappropriate or fraudulent score entries at any time.</p>

    <h2>3. Intellectual Property & Arcade Homage</h2>
    <p>Blocky Flap is an original indie implementation paying tribute to classic falling block puzzle and flap-flying arcade genres. Original code, sound design, visual effects, and game assets belong to their respective creators.</p>

    <h2>4. Disclaimer of Warranties</h2>
    <p>The game is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. We do not warrant that gameplay will be uninterrupted, error-free, or compatible with every hardware device.</p>

    <h2>5. Limitation of Liability</h2>
    <p>Under no circumstances shall the developer be liable for any direct, indirect, or incidental damages arising from the use of or inability to use the game, including lost game progress or device performance issues.</p>

    <a href="/" class="back-btn">← Back to Game</a>
  </div>
</body>
</html>`);
  });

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
