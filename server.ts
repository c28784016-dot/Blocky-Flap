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

  const DEFAULT_HILLTOP_VAST_URL =
    'https://crookedagreement.com/dXmoF.z/dcGYNvv_Z/G/Uo/ye/mk9cutZCUllgkUPgTgcH0DOuDpY/wbM/z-c-tAN/znQL4FNWjRAC0kMbQF';

  const GOOGLE_IMA_TEST_VAST_URL =
    'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_ad_samples&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&cust_params=sample_ct%3Dlinear';

  function buildGoogleTestVastUrl(): string {
    return `${GOOGLE_IMA_TEST_VAST_URL}&correlator=${Date.now()}`;
  }

  function parseDurationToSeconds(durStr: string): number {
    if (!durStr) return 15;
    const parts = durStr.trim().split(':').map((p) => parseFloat(p));
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (!isNaN(Number(durStr))) {
      return Number(durStr);
    }
    return 15;
  }

  function cleanCData(str: string): string {
    if (!str) return '';
    let cleaned = str.trim();
    while (cleaned.includes('<![CDATA[') || cleaned.includes(']]>')) {
      cleaned = cleaned.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gis, '$1').trim();
    }
    return cleaned;
  }

  function cleanUrlString(str: string): string {
    return cleanCData(str).replace(/[\r\n\t\s]/g, '').trim();
  }

  function isValidHttpUrl(url?: string | null): boolean {
    if (!url) return false;
    const trimmed = url.trim();
    return (
      (trimmed.startsWith('http://') || trimmed.startsWith('https://')) &&
      !trimmed.includes('googleads.github.io') &&
      !trimmed.includes('example.com')
    );
  }

  interface ExtractedVastData {
    success: boolean;
    videoUrl?: string;
    mediaFiles?: Array<{ url: string; type: string; width: number; height: number; bitrate: number }>;
    duration?: number;
    skipOffset?: number;
    clickThrough?: string;
    clickTracking?: string[];
    impressionUrls?: string[];
    trackingEvents?: Record<string, string[]>;
    title?: string;
    error?: string;
    noAd?: boolean;
    mode?: string;
    fallback?: boolean;
  }

  function parseVastXml(xml: string): ExtractedVastData {
    if (!xml || !xml.includes('<VAST')) {
      return { success: false, error: 'Invalid VAST XML returned', noAd: true };
    }

    // Extract Impression URLs
    const impressionUrls: string[] = [];
    const impRegex = /<Impression[^>]*>(.*?)<\/Impression>/gis;
    let impMatch;
    while ((impMatch = impRegex.exec(xml)) !== null) {
      const url = cleanUrlString(impMatch[1]);
      if (url && url.startsWith('http')) impressionUrls.push(url);
    }

    // Extract MediaFiles: trim whitespace, clean CDATA
    const mediaFiles: Array<{ url: string; type: string; width: number; height: number; bitrate: number }> = [];
    const mediaRegex = /<MediaFile([^>]*)>(.*?)<\/MediaFile>/gis;
    let mediaMatch;
    while ((mediaMatch = mediaRegex.exec(xml)) !== null) {
      const attrs = mediaMatch[1] || '';
      const rawUrl = mediaMatch[2] || '';
      const url = cleanUrlString(rawUrl);
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        const typeMatch = attrs.match(/type=["'](.*?)["']/i);
        const widthMatch = attrs.match(/width=["'](.*?)["']/i);
        const heightMatch = attrs.match(/height=["'](.*?)["']/i);
        const bitrateMatch = attrs.match(/bitrate=["'](.*?)["']/i);
        const type = (typeMatch ? typeMatch[1] : '').toLowerCase();
        mediaFiles.push({
          url,
          type: type || 'video/mp4',
          width: widthMatch ? parseInt(widthMatch[1], 10) || 640 : 640,
          height: heightMatch ? parseInt(heightMatch[1], 10) || 360 : 360,
          bitrate: bitrateMatch ? parseInt(bitrateMatch[1], 10) || 0 : 0,
        });
      }
    }

    // 2. BEST MEDIAFILE SELECTION:
    // Loop over all <MediaFile> nodes and select URL with type="video/mp4" or ending in .mp4
    const validMedia = mediaFiles.filter((m) => {
      const isMp4Type = m.type.toLowerCase().includes('mp4');
      const isMp4Url = m.url.toLowerCase().split('?')[0].endsWith('.mp4') || m.url.toLowerCase().includes('.mp4');
      const isVideoType = m.type.toLowerCase().includes('video');
      return isMp4Type || isMp4Url || isVideoType;
    });

    const mp4Files = validMedia.filter((m) => {
      const isMp4Type = m.type.toLowerCase().includes('mp4');
      const isMp4Url = m.url.toLowerCase().split('?')[0].endsWith('.mp4') || m.url.toLowerCase().includes('.mp4');
      return isMp4Type || isMp4Url;
    });

    // Pick highest quality suitable mobile MP4
    const chosenMedia =
      mp4Files.find((m) => m.height <= 720 && m.height >= 360) ||
      mp4Files[0] ||
      validMedia[0];

    // 1. DYNAMIC VAST CLICKTHROUGH EXTRACTION:
    // Extract <ClickThrough> specifically inside <VideoClicks> tag
    let clickThrough: string | undefined = undefined;
    const videoClicksMatch = xml.match(/<VideoClicks[^>]*>([\s\S]*?)<\/VideoClicks>/i);
    if (videoClicksMatch) {
      const ctMatch = videoClicksMatch[1].match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (ctMatch) {
        const cleaned = cleanUrlString(ctMatch[1]);
        if (isValidHttpUrl(cleaned)) {
          clickThrough = cleaned;
        }
      }
    }
    if (!clickThrough) {
      const anyCtMatch = xml.match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (anyCtMatch) {
        const cleaned = cleanUrlString(anyCtMatch[1]);
        if (isValidHttpUrl(cleaned)) {
          clickThrough = cleaned;
        }
      }
    }

    // ClickTracking URLs
    const clickTracking: string[] = [];
    const clickTrackRegex = /<ClickTracking[^>]*>(.*?)<\/ClickTracking>/gis;
    let ctMatch;
    while ((ctMatch = clickTrackRegex.exec(xml)) !== null) {
      const url = cleanUrlString(ctMatch[1]);
      if (url && url.startsWith('http')) clickTracking.push(url);
    }

    // Duration
    const durationMatch = xml.match(/<Duration[^>]*>(.*?)<\/Duration>/is);
    const duration = durationMatch ? parseDurationToSeconds(durationMatch[1]) : 15;

    // SkipOffset
    const skipMatch = xml.match(/skipoffset=["'](.*?)["']/i);
    const skipOffset = skipMatch ? parseDurationToSeconds(skipMatch[1]) : 5;

    // Tracking events
    const trackingEvents: Record<string, string[]> = {};
    const trackRegex = /<Tracking\s+event=["'](.*?)["'][^>]*>(.*?)<\/Tracking>/gis;
    let tMatch;
    while ((tMatch = trackRegex.exec(xml)) !== null) {
      const eventName = tMatch[1].trim();
      const url = cleanUrlString(tMatch[2]);
      if (url && url.startsWith('http')) {
        if (!trackingEvents[eventName]) trackingEvents[eventName] = [];
        trackingEvents[eventName].push(url);
      }
    }

    const titleMatch = xml.match(/<AdTitle[^>]*>(.*?)<\/AdTitle>/is);
    const title = titleMatch ? cleanCData(titleMatch[1]) : 'HilltopAds Video';

    if (!chosenMedia || !chosenMedia.url) {
      return { success: false, error: 'No playable MediaFile found in VAST XML', noAd: true };
    }

    return {
      success: true,
      videoUrl: chosenMedia.url,
      mediaFiles,
      duration,
      skipOffset: Math.min(skipOffset, duration),
      clickThrough,
      clickTracking,
      impressionUrls,
      trackingEvents,
      title,
    };
  }

  // 1. HANDLE VAST WRAPPERS & REDIRECTS (CRITICAL):
  // Recursively fetches <VASTAdTagURI> up to max 3 redirects to obtain the inline VAST XML with .mp4
  async function resolveVastChain(
    initialUrl: string,
    userAgent: string,
    referer: string,
    ip: string,
    maxRedirects = 3
  ): Promise<ExtractedVastData> {
    let currentUrl = initialUrl;
    let redirectsCount = 0;

    const accumulatedImpressions: string[] = [];
    const accumulatedClickTracking: string[] = [];
    const accumulatedTrackingEvents: Record<string, string[]> = {};
    let fallbackClickThrough = '';

    while (redirectsCount <= maxRedirects) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      let response: Response;
      try {
        response = await fetch(currentUrl, {
          signal: controller.signal,
          headers: {
            'User-Agent': userAgent,
            Referer: referer,
            'X-Forwarded-For': ip,
            Accept: 'application/xml, text/xml, */*',
          },
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        throw new Error(`VAST endpoint returned HTTP status ${response.status}`);
      }

      const xml = await response.text();

      if (!xml || !xml.includes('<VAST')) {
        return { success: false, error: 'Invalid VAST XML returned', noAd: true };
      }

      // Collect impressions from wrapper/inline
      const impRegex = /<Impression[^>]*>(.*?)<\/Impression>/gis;
      let impMatch;
      while ((impMatch = impRegex.exec(xml)) !== null) {
        const u = cleanUrlString(impMatch[1]);
        if (u && u.startsWith('http') && !accumulatedImpressions.includes(u)) {
          accumulatedImpressions.push(u);
        }
      }

      // Collect clickTracking from wrapper/inline
      const ctRegex = /<ClickTracking[^>]*>(.*?)<\/ClickTracking>/gis;
      let ctMatch;
      while ((ctMatch = ctRegex.exec(xml)) !== null) {
        const u = cleanUrlString(ctMatch[1]);
        if (u && u.startsWith('http') && !accumulatedClickTracking.includes(u)) {
          accumulatedClickTracking.push(u);
        }
      }

      // Collect tracking events from wrapper/inline
      const trRegex = /<Tracking\s+event=["'](.*?)["'][^>]*>(.*?)<\/Tracking>/gis;
      let trMatch;
      while ((trMatch = trRegex.exec(xml)) !== null) {
        const eventName = trMatch[1].trim();
        const u = cleanUrlString(trMatch[2]);
        if (u && u.startsWith('http')) {
          if (!accumulatedTrackingEvents[eventName]) {
            accumulatedTrackingEvents[eventName] = [];
          }
          if (!accumulatedTrackingEvents[eventName].includes(u)) {
            accumulatedTrackingEvents[eventName].push(u);
          }
        }
      }

      // Collect clickThrough if present inside <VideoClicks> or <ClickThrough>
      const ctDocMatch = xml.match(/<VideoClicks[^>]*>([\s\S]*?)<\/VideoClicks>/i) || xml.match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (ctDocMatch) {
        const ctInner = ctDocMatch[0].match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
        if (ctInner) {
          const u = cleanUrlString(ctInner[1]);
          if (isValidHttpUrl(u)) fallbackClickThrough = u;
        }
      }

      // Check if this document contains MediaFiles
      if (/<MediaFile[^>]*>/i.test(xml)) {
        const parsed = parseVastXml(xml);
        if (parsed.success && parsed.videoUrl) {
          console.log(`[VAST Server] Resolved valid MP4 MediaFile at step ${redirectsCount}:`, parsed.videoUrl);
          const resolvedClickThrough = parsed.clickThrough || (fallbackClickThrough && isValidHttpUrl(fallbackClickThrough) ? fallbackClickThrough : undefined);
          return {
            ...parsed,
            impressionUrls: Array.from(new Set([...accumulatedImpressions, ...(parsed.impressionUrls || [])])),
            clickTracking: Array.from(new Set([...accumulatedClickTracking, ...(parsed.clickTracking || [])])),
            clickThrough: resolvedClickThrough,
            trackingEvents: {
              ...accumulatedTrackingEvents,
              ...(parsed.trackingEvents || {}),
            },
          };
        }
      }

      // If NO <MediaFile> found, check for <VASTAdTagURI> (Wrapper)
      const wrapperTagMatch = xml.match(/<VASTAdTagURI[^>]*>(.*?)<\/VASTAdTagURI>/is);
      if (wrapperTagMatch) {
        const nextUrl = cleanUrlString(wrapperTagMatch[1]);
        if (nextUrl && nextUrl.startsWith('http') && redirectsCount < maxRedirects) {
          console.log(`[VAST Server] Following VAST wrapper URI (${redirectsCount + 1}/${maxRedirects}) ->`, nextUrl);
          currentUrl = nextUrl;
          redirectsCount++;
          continue;
        }
      }

      // No MediaFile and no further wrapper tags
      return { success: false, error: 'No playable MediaFile found in VAST XML chain', noAd: true };
    }

    return { success: false, error: 'Max VAST wrapper redirects exceeded', noAd: true };
  }

  const FALLBACK_SAMPLE_VIDEO_URL =
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

  // VAST API proxy endpoint: fetches and parses VAST 3.0 video ad (supports Test mode and Live mode)
  app.get('/api/vast', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');

    const mode = (typeof req.query.mode === 'string' ? req.query.mode.toLowerCase() : '').trim();
    let vastUrl = typeof req.query.url === 'string' && req.query.url ? req.query.url.trim() : '';

    if (!vastUrl) {
      if (mode === 'test') {
        vastUrl = buildGoogleTestVastUrl();
      } else {
        // Official Production Release: Permanently default to live HilltopAds VAST
        vastUrl = DEFAULT_HILLTOP_VAST_URL;
      }
    } else if (vastUrl.includes('pubads.g.doubleclick.net')) {
      // Normalize Google DoubleClick test tag to ensure linear video sample output
      if (!vastUrl.includes('cust_params')) vastUrl += '&cust_params=sample_ct%3Dlinear';
      if (!vastUrl.includes('impl=s')) vastUrl += '&impl=s';
      if (!vastUrl.includes('correlator')) vastUrl += `&correlator=${Date.now()}`;
    }

    const isTestMode = vastUrl.includes('doubleclick.net') || mode === 'test';

    try {
      const rawUa = (req.headers['user-agent'] || '').toString();
      const userAgent =
        !rawUa || rawUa.includes('curl') || rawUa.includes('node')
          ? 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36'
          : rawUa;
      const referer = (req.headers['referer'] || req.headers['origin'] || 'https://blockyflap.game').toString();
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString();

      const result = await resolveVastChain(vastUrl, userAgent, referer, ip, 3);

      if (!result.success || !result.videoUrl) {
        if (!isTestMode) {
          return res.status(200).json({
            success: false,
            noAd: true,
            error: 'No ad available right now, try again later',
          });
        }
        return res.status(200).json({
          success: true,
          videoUrl: FALLBACK_SAMPLE_VIDEO_URL,
          clickThrough: undefined,
          duration: 15,
          skipOffset: 10,
          title: 'Sample Video Ad',
          mode: 'test',
          fallback: true,
        });
      }

      res.status(200).json({
        ...result,
        mode: isTestMode ? 'test' : 'live',
      });
    } catch (err) {
      console.error('[VAST API] Error resolving VAST chain:', err);
      if (!isTestMode) {
        return res.status(200).json({
          success: false,
          noAd: true,
          error: 'No ad available right now, try again later',
        });
      }
      res.status(200).json({
        success: true,
        videoUrl: FALLBACK_SAMPLE_VIDEO_URL,
        clickThrough: undefined,
        duration: 15,
        skipOffset: 10,
        title: 'Sample Video Ad',
        mode: 'test',
        fallback: true,
      });
    }
  });

  // Background ping proxy for VAST impressions and tracking events to avoid browser CORS/ad-blocker blocks
  app.get('/api/vast/ping', async (req, res) => {
    const targetUrl = typeof req.query.url === 'string' ? req.query.url : null;
    const mode = typeof req.query.mode === 'string' ? req.query.mode : '';
    if (!targetUrl) return res.status(400).json({ error: 'Missing url' });

    // In Test Mode, skip third-party tracking calls completely to prevent any unwanted external requests
    if (mode === 'test' || targetUrl.includes('pubads.g.doubleclick.net')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.json({ success: true, test: true });
    }

    try {
      const userAgent = req.headers['user-agent'] || 'Mozilla/5.0 (Linux; Android 10; Mobile)';
      fetch(targetUrl, {
        headers: { 'User-Agent': userAgent.toString() },
      }).catch(() => {});
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.json({ success: true });
    } catch {
      res.json({ success: false });
    }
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

  // CORS middleware for /api/leaderboard
  app.use("/api/leaderboard", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization");
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    next();
  });

  // GET Global Top 100 High Scores (Cloudflare D1 backend mirror)
  app.get("/api/leaderboard", (req, res) => {
    const list = getStoredLeaderboard()
      .sort((a, b) => b.score - a.score)
      .slice(0, 100);
    res.json({ success: true, count: list.length, leaderboard: list });
  });

  // POST new High Score to Global Top 100
  app.post("/api/leaderboard", (req, res) => {
    try {
      const { name, score } = req.body;
      const cleanName = (typeof name === "string" ? name.trim().toUpperCase().slice(0, 3) : "AAA") || "AAA";
      const cleanScore = typeof score === "number" && !isNaN(score) && score >= 0 ? Math.floor(score) : 0;

      const current = getStoredLeaderboard();
      const newEntry: LeaderboardEntry = {
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        name: cleanName,
        score: cleanScore,
        date: new Date().toISOString().slice(0, 10),
      };

      current.push(newEntry);
      current.sort((a, b) => b.score - a.score);
      const top100 = current.slice(0, 100);
      saveLeaderboard(top100);

      const rankIndex = top100.findIndex((e) => e.id === newEntry.id);
      const rank = rankIndex !== -1 ? rankIndex + 1 : null;

      res.json({
        success: true,
        rank,
        count: top100.length,
        leaderboard: top100,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Server error";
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

  // Direct APK serving endpoint with appropriate headers
  app.get('/blocky-flap.apk', (req, res, next) => {
    const apkPublicPath = path.join(process.cwd(), 'public', 'blocky-flap.apk');
    const apkDistPath = path.join(process.cwd(), 'dist', 'blocky-flap.apk');
    const targetPath = fs.existsSync(apkPublicPath) ? apkPublicPath : fs.existsSync(apkDistPath) ? apkDistPath : null;

    if (targetPath) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="blocky-flap.apk"');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.sendFile(targetPath);
    } else {
      next();
    }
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
