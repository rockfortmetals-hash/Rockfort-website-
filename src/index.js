import { alreadySentNote, assistantReply, deliveryNote } from "./assistant.js";
import { rewriteHtml } from "./html.js";
import { buildLeadEmail, cleanPage, fingerprint, normalizeMessages } from "./lead.js";
import { normalizePhotos } from "./photos.js";

const MAX_BODY = 6_500_000;

let lastCaptured = null;

function json(body, status = 200, extraHeaders) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  };
  if (extraHeaders) Object.assign(headers, extraHeaders);
  return new Response(JSON.stringify(body), { status, headers });
}

function isLocal(request) {
  const host = new URL(request.url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

function originAllowed(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function rateLimit(request, env) {
  if (!env.CHAT_RATE_LIMIT || typeof env.CHAT_RATE_LIMIT.limit !== "function") return true;
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const result = await env.CHAT_RATE_LIMIT.limit({ key: `chat:${ip}` });
  return Boolean(result && result.success);
}

const SESSION_COOKIE = "rf_desk";
const SESSION_MS = 10 * 60 * 1000;
const BUILTIN_TURNSTILE_HOSTS = [
  "rockfortindustries.com",
  "www.rockfortindustries.com",
  "rockfort-metals.rockfortmetals.workers.dev",
];

function turnstileCodes(result) {
  const codes = result && Array.isArray(result["error-codes"]) ? result["error-codes"] : [];
  return codes.map((code) => String(code).slice(0, 80)).filter(Boolean).slice(0, 8);
}

const TURNSTILE_CONFIG_ERRORS = new Set(["invalid-input-secret", "missing-input-secret"]);

function turnstileConfigError(codes) {
  return codes.some((code) => TURNSTILE_CONFIG_ERRORS.has(code));
}

function turnstileHost(result) {
  const host = result && typeof result.hostname === "string" ? result.hostname.trim().toLowerCase() : "";
  return host.slice(0, 120);
}

function allowedTurnstileHosts(env) {
  const extra = String(env.TURNSTILE_HOSTNAMES || "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return new Set(BUILTIN_TURNSTILE_HOSTS.concat(extra));
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
  }
  return "";
}

function safeEqual(left, right) {
  const a = String(left);
  const b = String(right);
  const length = Math.max(a.length, b.length);
  let diff = a.length === b.length ? 0 : 1;
  for (let i = 0; i < length; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function sessionMac(secret, payload) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function issueSession(secret) {
  const exp = Date.now() + SESSION_MS;
  const payload = `v1.${exp}`;
  const mac = await sessionMac(secret, payload);
  return `${payload}.${mac}`;
}

async function sessionValid(secret, value) {
  if (!secret || typeof value !== "string") return false;
  const match = /^v1\.(\d+)\.([0-9a-f]{64})$/.exec(value);
  if (!match) return false;
  const exp = Number(match[1]);
  if (!Number.isFinite(exp) || exp < Date.now() || exp > Date.now() + SESSION_MS + 5000) return false;
  const expected = await sessionMac(secret, `v1.${match[1]}`);
  return safeEqual(expected, match[2]);
}

function sessionHeader(request, value) {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/chat",
    `Max-Age=${Math.round(SESSION_MS / 1000)}`,
  ];
  if (new URL(request.url).protocol === "https:") parts.push("Secure");
  return parts.join("; ");
}

function turnstileSecret(env) {
  return String(env.TURNSTILE_SECRET || "").trim();
}

async function verifyTurnstile(request, env, token) {
  const secret = turnstileSecret(env);
  if (!secret) {
    return isLocal(request)
      ? { ok: true }
      : { ok: false, status: 503, error: "Chat is not configured yet. Please email connect@rockfortindustries.com.", reason: "not-configured" };
  }
  if (await sessionValid(secret, readCookie(request, SESSION_COOKIE))) {
    return { ok: true, session: true };
  }
  if (typeof token !== "string" || !token.trim() || token.length > 2048) {
    console.log("turnstile missing-token");
    return { ok: false, status: 403, error: "The check didn't finish. Please retry.", reason: "missing-token" };
  }
  try {
    // remoteip is omitted on purpose. iPhone Safari (Private Relay / Hide IP,
    // or IPv6 for the widget and IPv4 for the page) solves Turnstile on a
    // different address than CF-Connecting-IP. Binding that address makes
    // Siteverify reject a token the widget already marked Success.
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: `secret=${encodeURIComponent(secret)}&response=${encodeURIComponent(token.trim())}`,
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    const host = turnstileHost(result);
    if (host && !allowedTurnstileHosts(env).has(host)) {
      console.log("turnstile hostname-mismatch", `host=${host}`);
      return { ok: false, status: 403, error: "This page couldn't be verified. Please retry.", reason: "hostname-mismatch" };
    }
    if (!result.success) {
      const codes = turnstileCodes(result);
      if (turnstileConfigError(codes)) {
        const sitekey = String(env.TURNSTILE_SITEKEY || "");
        console.warn(
          "turnstile config error, allowing the message",
          codes.join(","),
          host ? `host=${host}` : "host=",
          sitekey ? `sitekey=${sitekey}` : "sitekey=",
        );
        return { ok: true, fresh: true };
      }
      const reason = codes.length ? `siteverify-rejected:${codes.join(",")}` : "siteverify-rejected";
      console.log("turnstile", reason, host ? `host=${host}` : "host=");
      return { ok: false, status: 403, error: "The check was rejected. Please retry.", reason };
    }
    return { ok: true, fresh: true };
  } catch {
    console.warn("turnstile siteverify-unreachable, allowing the message");
    return { ok: true, fresh: true };
  }
}

async function deliver(email, env, request) {
  if (env.LEAD_SINK === "capture" && isLocal(request)) {
    lastCaptured = email;
    return { ok: true, captured: true };
  }
  if (!env.EMAIL || typeof env.EMAIL.send !== "function" || !env.LEAD_EMAIL || !env.LEAD_FROM) {
    return { ok: false };
  }
  try {
    const message = {
      to: env.LEAD_EMAIL,
      from: { email: env.LEAD_FROM, name: "Rockfort Front Desk" },
      replyTo: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    };
    if (email.attachments && email.attachments.length) message.attachments = email.attachments;
    await env.EMAIL.send(message);
    return { ok: true };
  } catch (error) {
    const code = error && error.code ? error.code : "send-failed";
    console.error("lead email failed", code);
    return { ok: false };
  }
}

const PART_TYPES = [
  "Shaft",
  "Pump",
  "Motor",
  "Gearbox housing",
  "Roller / drum",
  "Fan / blower",
  "Fabrication",
  "Other",
];

function validMalaysianMobile(value) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  const local = digits.startsWith("60") ? `0${digits.slice(2)}` : digits;
  return /^01\d{8,9}$/.test(local);
}

function quoteTestBypass(request, env, name) {
  const secret = String(env.QUOTE_TEST_SECRET || "").trim();
  const header = String(request.headers.get("x-quote-test") || "");
  if (!secret || !header || header.length !== secret.length) return false;
  if (!/^TEST\b/i.test(String(name || "").trim())) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i += 1) diff |= header.charCodeAt(i) ^ secret.charCodeAt(i);
  return diff === 0;
}

async function handleQuote(request, env) {
  if (!originAllowed(request)) return json({ error: "This form only accepts messages from the website." }, 403);
  if (!(await rateLimit(request, env))) {
    return json({ error: "Too many requests. Please wait a minute, or email connect@rockfortindustries.com." }, 429);
  }
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return json({ error: "The form could not be read." }, 400);
  }
  if (raw.length > MAX_BODY) return json({ error: "That request is too large." }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The form could not be read." }, 400);
  }
  const name = clipField(body.name, 80);
  if (!quoteTestBypass(request, env, name)) {
    const turnstile = await verifyTurnstile(request, env, body.turnstileToken);
    if (!turnstile.ok) {
      const failure = { error: turnstile.error };
      if (turnstile.reason) failure.reason = turnstile.reason;
      return json(failure, turnstile.status);
    }
  }
  const company = clipField(body.company, 80);
  const phone = clipField(body.phone, 24);
  const partType = PART_TYPES.includes(body.partType) ? body.partType : "";
  const problem = clipField(body.problem, 600);
  const size = clipField(body.size, 80);
  const place = clipField(body.place, 80);
  const where = body.where === "On site" || body.where === "Bring to the workshop" ? body.where : "";
  if (!name) return json({ error: "Add your name." }, 400);
  if (!validMalaysianMobile(phone)) return json({ error: "Add a Malaysian WhatsApp number." }, 400);
  if (!partType) return json({ error: "Choose the part or equipment." }, 400);
  if (!problem) return json({ error: "Say what's wrong or what's needed." }, 400);
  if (!where) return json({ error: "Say whether this is on site or at the workshop." }, 400);
  const photos = normalizePhotos(body.photos);
  if (photos.error) return json({ error: photos.error }, 400);
  const location = place ? `${where} — ${place}` : where;
  const lead = {
    name,
    company: company || "not provided",
    phone,
    email: "",
    jobType: partType,
    problem,
    location,
    urgency: "",
    notes: size ? `Size or quantity: ${size}` : "",
    photos: photos.photos,
  };
  const email = buildLeadEmail({
    to: env.LEAD_EMAIL || "",
    from: env.LEAD_FROM || "",
    lead,
    transcript: [{ role: "user", content: `${partType}. ${problem}` }],
    page: cleanPage(body.page),
    language: "en",
    receivedAt: new Date().toISOString(),
  });
  const sent = await deliver(email, env, request);
  if (!sent.ok) return json({ error: "The request could not be sent. Please try again, or email connect@rockfortindustries.com." }, 502);
  return json({ ok: true, delivered: true });
}

function clipField(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

async function handleChat(request, env) {
  if (!originAllowed(request)) return json({ error: "This chat only accepts messages from the website." }, 403);
  if (!(await rateLimit(request, env))) {
    return json({ error: "Too many messages. Please wait a minute, or email connect@rockfortindustries.com." }, 429);
  }
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return json({ error: "The message could not be read." }, 400);
  }
  if (raw.length > MAX_BODY) return json({ error: "That message is too large." }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The message could not be read." }, 400);
  }
  const parsed = normalizeMessages(body.messages);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const turnstile = await verifyTurnstile(request, env, body.turnstileToken);
  if (!turnstile.ok) {
    const failure = { error: turnstile.error };
    if (turnstile.reason) failure.reason = turnstile.reason;
    return json(failure, turnstile.status);
  }
  let sessionCookie = "";
  if (turnstile.fresh && turnstileSecret(env)) {
    sessionCookie = sessionHeader(request, await issueSession(turnstileSecret(env)));
  }
  const finish = (response) => {
    if (!sessionCookie) return response;
    const headers = new Headers(response.headers);
    headers.set("Set-Cookie", sessionCookie);
    return new Response(response.body, { status: response.status, headers });
  };
  const photos = normalizePhotos(body.photos);
  if (photos.error) return finish(json({ error: photos.error }, 400));
  const preference = body.language === "en" || body.language === "ms" ? body.language : "auto";
  const result = await assistantReply(parsed.messages, preference, env);
  result.lead.photos = photos.photos;
  const fp = fingerprint(result.lead);
  let emailSent = false;
  let notifiedFingerprint = typeof body.notifiedFingerprint === "string" ? body.notifiedFingerprint.slice(0, 40) : "";
  if (result.leadComplete && notifiedFingerprint === fp) {
    result.reply = alreadySentNote(result.language);
    emailSent = true;
  } else if (result.leadComplete) {
    const email = buildLeadEmail({
      to: env.LEAD_EMAIL || "",
      from: env.LEAD_FROM || "",
      lead: result.lead,
      transcript: parsed.messages.concat([{ role: "assistant", content: result.reply }]),
      page: cleanPage(body.page),
      language: result.language,
      receivedAt: new Date().toISOString(),
    });
    const sent = await deliver(email, env, request);
    emailSent = sent.ok;
    if (emailSent) notifiedFingerprint = fp;
    else result.reply = deliveryNote(result.language, false);
  }
  return finish(json({
    reply: result.reply,
    language: result.language,
    leadComplete: result.leadComplete,
    emailSent,
    notifiedFingerprint,
    choices: Array.isArray(result.choices) ? result.choices : [],
  }));
}

function permanentRedirect(location) {
  return new Response(null, {
    status: 301,
    headers: { location },
  });
}

const LEGACY_PATHS = {
  "/about-us": "/about",
  "/projects": "/gallery",
  "/preview-3d": "/",
  "/preview-about": "/about",
  "/preview-antropi": "/",
  "/preview-contact": "/contact",
  "/preview-dynamic-balancing-klang": "/dynamic-balancing-klang",
  "/preview-fabrication-klang": "/fabrication-klang",
  "/preview-flagship": "/",
  "/preview-gallery": "/gallery",
  "/preview-guide-housing-bore": "/guides/housing-bore",
  "/preview-guide-pump-shaft": "/guides/pump-shaft",
  "/preview-guide-rotor-balancing": "/guides/rotor-balancing",
  "/preview-guide-weld-or-new": "/guides/weld-or-new",
  "/preview-guides": "/guides",
  "/preview-guides/housing-bore": "/guides/housing-bore",
  "/preview-guides/pump-shaft": "/guides/pump-shaft",
  "/preview-guides/rotor-balancing": "/guides/rotor-balancing",
  "/preview-guides/weld-or-new": "/guides/weld-or-new",
  "/preview-johor": "/johor",
  "/preview-klang-port-klang": "/klang-port-klang",
  "/preview-kuala-lumpur": "/kuala-lumpur",
  "/preview-machining-klang": "/machining-klang",
  "/preview-negeri-sembilan-melaka": "/negeri-sembilan-melaka",
  "/preview-on-site-pump-motor-malaysia": "/on-site-pump-motor-malaysia",
  "/preview-pahang-kuantan": "/pahang-kuantan",
  "/preview-penang-kedah": "/penang-kedah",
  "/preview-perak-ipoh": "/perak-ipoh",
  "/preview-petaling-jaya-subang": "/petaling-jaya-subang",
  "/preview-puchong-cyberjaya-nilai": "/puchong-cyberjaya-nilai",
  "/preview-rawang-selayang": "/rawang-selayang",
  "/preview-sabah-sarawak": "/sabah-sarawak",
  "/preview-service-areas": "/service-areas",
  "/preview-services": "/services",
  "/preview-shah-alam": "/shah-alam",
  "/preview-terengganu-kerteh": "/terengganu-kerteh",
  "/preview-thermal-spray-selangor": "/thermal-spray-selangor",
  "/preview-welding-klang": "/welding-klang",
};

// Assets html_handling serves /about from about.html, but a request for the
// .html file itself is a 307. Answer that here as a 301 so the hop is permanent
// and does not chain with the trailing-slash or legacy-address redirects.
function extensionlessPath(pathname) {
  let path = pathname;
  if (path.length > 1) path = path.replace(/\/+$/, "");
  if (/\.html$/i.test(path)) path = path.slice(0, -5);
  if (path === "" || path.toLowerCase() === "/index") path = "/";
  return LEGACY_PATHS[path] || path;
}

function redirectTarget(url) {
  const cleaned = extensionlessPath(url.pathname);
  if (cleaned === url.pathname) return "";
  return `${cleaned}${url.search}`;
}

function canonicalRedirect(url) {
  const pathTarget = redirectTarget(url);
  const www = url.hostname === "www.rockfortindustries.com";
  if (!www && !pathTarget) return "";
  if (www) {
    const dest = new URL(url.href);
    dest.hostname = "rockfortindustries.com";
    if (pathTarget) {
      const split = pathTarget.indexOf("?");
      dest.pathname = split === -1 ? pathTarget : pathTarget.slice(0, split);
      dest.search = split === -1 ? "" : pathTarget.slice(split);
    }
    return dest.toString();
  }
  return pathTarget;
}

const STYLE_LINK = /<link rel="stylesheet" href="\/?css\/style\.css">/i;

let cachedStyleCss = "";

function cacheHeaders(response, pathname) {
  const headers = new Headers(response.headers);
  if (/\.(?:webp|jpe?g|png|gif|ico|svg|css|js|woff2)$/i.test(pathname)) {
    headers.set("cache-control", "public, max-age=31536000, immutable");
  } else if (pathname.endsWith(".html") || !pathname.includes(".")) {
    headers.set("cache-control", "public, max-age=0, must-revalidate");
  }
  return headers;
}

async function readStyleCss(env) {
  if (cachedStyleCss) return cachedStyleCss;
  if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") return "";
  const response = await env.ASSETS.fetch(new Request("https://assets.local/css/style.css"));
  if (!response.ok) return "";
  const text = await response.text();
  if (text) cachedStyleCss = text;
  return text;
}

function inlineStyleCss(html, css) {
  if (!css || !STYLE_LINK.test(html)) return html;
  const safe = css.replace(/<\/style/gi, "<\\/style");
  return html.replace(STYLE_LINK, () => `<style>${safe}</style>`);
}

async function renderHtml(response, env) {
  const page = await rewriteHtml(response);
  if (page.status !== 200) return page;
  let html = await page.text();
  if (STYLE_LINK.test(html)) html = inlineStyleCss(html, await readStyleCss(env));
  const headers = new Headers(page.headers);
  headers.delete("content-length");
  return new Response(html, { status: page.status, headers });
}

function applyWorkersDevRobots(request, response) {
  const host = new URL(request.url).hostname.toLowerCase();
  if (!host.endsWith(".workers.dev")) return response;
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function handleRequest(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat-config" && request.method === "GET") {
      return json({ sitekey: env.TURNSTILE_SITEKEY || "" });
    }
    if (url.pathname === "/api/dev/lead-preview" && request.method === "GET") {
      if (!(env.LEAD_SINK === "capture" && isLocal(request))) return json({ error: "Not found" }, 404);
      return json({ email: lastCaptured });
    }
    if (url.pathname === "/api/chat" && request.method === "POST") return handleChat(request, env);
    if (url.pathname === "/api/quote" && request.method === "POST") return handleQuote(request, env);
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    if (request.method === "GET" || request.method === "HEAD") {
      const target = canonicalRedirect(url);
      if (target) return permanentRedirect(target);
    }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Not found", { status: 404 });
    if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") return new Response("Not found", { status: 404 });
    const asset = await env.ASSETS.fetch(request);
    if (asset.status === 404 && url.pathname !== "/404") {
      const missing = await env.ASSETS.fetch(new Request(new URL("/404", request.url)));
      const page = await renderHtml(missing, env);
      const headers = cacheHeaders(page, "/404");
      headers.delete("location");
      return new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers });
    }
    const headers = cacheHeaders(asset, url.pathname);
    if (request.method === "HEAD") return new Response(null, { status: asset.status, headers });
    if ((asset.headers.get("content-type") || "").includes("text/html")) {
      const page = await renderHtml(asset, env);
      const htmlHeaders = cacheHeaders(page, url.pathname);
      return new Response(page.body, { status: page.status, headers: htmlHeaders });
    }
    return new Response(asset.body, { status: asset.status, headers });
}

export default {
  async fetch(request, env) {
    return applyWorkersDevRobots(request, await handleRequest(request, env));
  },
};
