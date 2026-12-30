const ARTICLE_IDS = new Set([
  "superman",
  "episode-zero",
  "report-00",
]);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function readCount(env, articleId) {
  const raw = await env.READ_COUNTS.get(`count:${articleId}`);
  const count = Number.parseInt(raw ?? "0", 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

async function handleReadApi(request, env, articleId) {
  if (!ARTICLE_IDS.has(articleId)) {
    return json({ error: "unknown article" }, 404);
  }
  if (!env.READ_COUNTS) {
    return json({ error: "read counter is not configured" }, 503);
  }

  if (request.method === "GET") {
    return json({ articleId, count: await readCount(env, articleId) });
  }

  if (request.method !== "POST" && request.method !== "DELETE") {
    return json({ error: "method not allowed" }, 405);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }

  const voterToken = typeof payload?.voterToken === "string" ? payload.voterToken : "";
  if (voterToken.length < 16 || voterToken.length > 200) {
    return json({ error: "invalid voter token" }, 400);
  }

  // The browser keeps a random token locally. Only its hash is stored, so the
  // same browser cannot keep increasing the count by pressing repeatedly.
  // No IP address, user agent, or analytics event is recorded.
  const voterHash = await sha256(voterToken);
  const voterKey = `voter:${articleId}:${voterHash}`;
  const alreadyCounted = (await env.READ_COUNTS.get(voterKey)) !== null;
  let count = await readCount(env, articleId);

  if (request.method === "POST" && !alreadyCounted) {
    count += 1;
    await env.READ_COUNTS.put(`count:${articleId}`, String(count));
    await env.READ_COUNTS.put(voterKey, "1");
    return json({ articleId, count, counted: true });
  }

  if (request.method === "DELETE" && alreadyCounted) {
    count = Math.max(0, count - 1);
    await env.READ_COUNTS.put(`count:${articleId}`, String(count));
    await env.READ_COUNTS.delete(voterKey);
    return json({ articleId, count, counted: false });
  }

  return json({ articleId, count, counted: alreadyCounted });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/read\/([a-z0-9-]+)$/);
    if (match) {
      return handleReadApi(request, env, match[1]);
    }
    if (url.pathname.startsWith("/api/")) {
      return json({ error: "not found" }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
