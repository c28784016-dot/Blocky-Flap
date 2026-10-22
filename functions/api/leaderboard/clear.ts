// Cloudflare Pages Function: /api/leaderboard/clear
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Content-Type": "application/json; charset=utf-8",
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context: { env: any }) {
  const db = context.env.DB || context.env.BLOCKY_FLAP_DB;
  if (db) {
    try {
      await db.prepare("DELETE FROM leaderboard;").run();
      return new Response(JSON.stringify({ success: true, leaderboard: [] }), {
        status: 200,
        headers: CORS_HEADERS,
      });
    } catch (e: any) {
      console.error(e);
    }
  }
  return new Response(JSON.stringify({ success: true, leaderboard: [] }), {
    status: 200,
    headers: CORS_HEADERS,
  });
}
