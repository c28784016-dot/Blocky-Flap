// Cloudflare Pages Function: /api/leaderboard
// Connects directly to Cloudflare D1 Database with full CORS and Top 100 support

interface D1Database {
  prepare(query: string): any;
  batch(statements: any[]): Promise<any[]>;
}

interface Env {
  DB?: D1Database;
  BLOCKY_FLAP_DB?: D1Database;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
};

// Memory fallback if D1 binding is not yet attached
let memoryLeaderboard: Array<{ id: string; name: string; score: number; date: string; timestamp: number }> = [
  { id: "seed-1", name: "NEO", score: 68, date: "2026-10-22", timestamp: Date.now() - 3600000 },
  { id: "seed-2", name: "TET", score: 54, date: "2026-10-22", timestamp: Date.now() - 7200000 },
  { id: "seed-3", name: "CYB", score: 45, date: "2026-10-22", timestamp: Date.now() - 10800000 },
  { id: "seed-4", name: "FLP", score: 38, date: "2026-10-22", timestamp: Date.now() - 14400000 },
  { id: "seed-5", name: "BLK", score: 29, date: "2026-10-22", timestamp: Date.now() - 18000000 },
  { id: "seed-6", name: "ACE", score: 21, date: "2026-10-22", timestamp: Date.now() - 21600000 },
];

function getDb(env: Env): D1Database | null {
  return env.DB || env.BLOCKY_FLAP_DB || null;
}

async function ensureTable(db: D1Database): Promise<void> {
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS leaderboard (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        score INTEGER NOT NULL,
        date TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );
    `).run();
    await db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard (score DESC);
    `).run();
  } catch (e) {
    // Table or index already exists
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function onRequestGet(context: { env: Env }) {
  const db = getDb(context.env);

  if (db) {
    try {
      await ensureTable(db);
      const res = await db.prepare(
        "SELECT id, name, score, date FROM leaderboard ORDER BY score DESC, timestamp ASC LIMIT 100;"
      ).all();

      const list = res?.results || [];
      return new Response(JSON.stringify({ success: true, count: list.length, leaderboard: list }), {
        status: 200,
        headers: CORS_HEADERS,
      });
    } catch (err: any) {
      console.error("[Cloudflare D1] Error fetching leaderboard:", err);
    }
  }

  // In-memory fallback
  const top100 = [...memoryLeaderboard]
    .sort((a, b) => b.score - a.score)
    .slice(0, 100);

  return new Response(JSON.stringify({ success: true, count: top100.length, leaderboard: top100, source: "memory_fallback" }), {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export async function onRequestDelete(context: { env: Env }) {
  const db = getDb(context.env);
  if (db) {
    try {
      await ensureTable(db);
      await db.prepare("DELETE FROM leaderboard;").run();
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, error: e?.message }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }
  }
  memoryLeaderboard = [];
  return new Response(JSON.stringify({ success: true, count: 0, leaderboard: [] }), {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body: any = await context.request.json().catch(() => ({}));

    // Handle clear action
    const url = new URL(context.request.url);
    if (body?.action === "clear" || url.pathname.endsWith("/clear")) {
      const db = getDb(context.env);
      if (db) {
        try {
          await ensureTable(db);
          await db.prepare("DELETE FROM leaderboard;").run();
        } catch (e: any) {
          return new Response(JSON.stringify({ success: false, error: e?.message }), {
            status: 500,
            headers: CORS_HEADERS,
          });
        }
      }
      memoryLeaderboard = [];
      return new Response(JSON.stringify({ success: true, count: 0, leaderboard: [] }), {
        status: 200,
        headers: CORS_HEADERS,
      });
    }

    const rawName = body?.name || "AAA";
    const cleanName = typeof rawName === "string" ? rawName.trim().toUpperCase().slice(0, 3) || "AAA" : "AAA";
    const cleanScore = typeof body?.score === "number" && !isNaN(body.score) && body.score >= 0 ? Math.floor(body.score) : 0;

    const today = new Date().toISOString().slice(0, 10);
    const id = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const timestamp = Date.now();

    const db = getDb(context.env);

    if (db) {
      await ensureTable(db);
      await db.prepare(
        "INSERT INTO leaderboard (id, name, score, date, timestamp) VALUES (?, ?, ?, ?, ?);"
      ).bind(id, cleanName, cleanScore, today, timestamp).run();

      const rankRes: any = await db.prepare(
        "SELECT COUNT(*) + 1 as rank FROM leaderboard WHERE score > ?;"
      ).bind(cleanScore).first();

      const allRes: any = await db.prepare(
        "SELECT id, name, score, date FROM leaderboard ORDER BY score DESC, timestamp ASC LIMIT 100;"
      ).all();

      const top100 = allRes?.results || [];
      return new Response(JSON.stringify({
        success: true,
        rank: rankRes?.rank ?? null,
        leaderboard: top100,
      }), {
        status: 200,
        headers: CORS_HEADERS,
      });
    }

    // Memory fallback
    memoryLeaderboard.push({ id, name: cleanName, score: cleanScore, date: today, timestamp });
    memoryLeaderboard.sort((a, b) => b.score - a.score);
    const rank = memoryLeaderboard.findIndex((e) => e.id === id) + 1;
    const top100 = memoryLeaderboard.slice(0, 100);

    return new Response(JSON.stringify({
      success: true,
      rank: rank > 0 ? rank : null,
      leaderboard: top100,
      source: "memory_fallback",
    }), {
      status: 200,
      headers: CORS_HEADERS,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err?.message || "Invalid payload" }), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }
}
