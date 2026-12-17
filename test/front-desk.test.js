import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { scriptedReply, sanitizeReply } from "../src/assistant.js";
import { prepareHtml } from "../src/html.js";
import worker from "../src/index.js";
import { buildLeadEmail, fingerprint, normalizeMessages } from "../src/lead.js";
import { normalizePhotos, PHOTO_LIMITS } from "../src/photos.js";

const root = join(import.meta.dirname, "..");
const personalIntl = "+60" + "16" + "205" + "3556";
const personalLocal = ["016", "205", "3556"].join("-");
const privateInbox = ["rockfortmetals", "gmail.com"].join("@");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git" || name === ".wrangler") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

test("served pages do not contain the personal mobile or WhatsApp links", () => {
  const files = walk(root).filter((path) => /\.(html|css|js)$/.test(path) && !path.includes(`${join("src")}`) && !path.includes(`${join("test")}`));
  const banned = [personalIntl, personalLocal, "6016" + "2053556", "wa.me/60" + "162053556", "whatsapp-float", privateInbox];
  for (const path of files) {
    const text = readFileSync(path, "utf8");
    for (const needle of banned) {
      assert.equal(text.includes(needle), false, `${path} contains ${needle}`);
    }
  }
});

test("html rewrite strips a leftover WhatsApp button and injects the shared script", () => {
  const dirty = [
    "<html><body>",
    `<p>Phone: <a href="tel:${personalIntl}">${personalLocal} (Kana)</a></p>`,
    `<p>WhatsApp: <a href="https://wa.me/${personalIntl.replace("+", "")}">chat</a></p>`,
    `<a class="whatsapp-float" href="https://wa.me/${personalIntl.replace("+", "")}">float</a>`,
    `<script type="application/ld+json">{"telephone":"${personalIntl}","email":"connect@rockfortindustries.com"}</script>`,
    "<p>Call or WhatsApp Kana on , or email the workshop.</p>",
    "</body></html>",
  ].join("");
  const clean = prepareHtml(dirty);
  assert.equal(clean.includes("wa.me"), false);
  assert.equal(clean.includes(personalLocal), false);
  assert.equal(clean.includes(personalIntl), false);
  assert.equal(clean.includes("whatsapp-float"), false);
  assert.equal(clean.includes("telephone"), false);
  assert.match(clean, /\/js\/front-desk\.js\?v=20261211/);
  assert.match(clean, /connect@rockfortindustries.com/);
});

test("html rewrite keeps the office landline in JSON-LD", () => {
  const html = '<html><body><script type="application/ld+json">{"telephone":"+603-3341 0644","email":"connect@rockfortindustries.com"}</script></body></html>';
  const clean = prepareHtml(html);
  assert.match(clean, /"telephone":"\+603-3341 0644"/);
  assert.match(clean, /\/js\/front-desk\.js/);
});

test("a preview can opt out of the injected chat bubble", () => {
  const html = '<html><head><meta name="rockfort-chat" content="off"></head><body><p>Preview</p></body></html>';
  const clean = prepareHtml(html);
  assert.equal(clean.includes("front-desk.js"), false);
  assert.match(clean, /Preview/);
});

test("html rewrite keeps the office call link and the workshop WhatsApp link", () => {
  const html = '<html><body><a href="tel:+60333410644">Call</a><a href="https://wa.me/60163513233">WhatsApp</a></body></html>';
  const clean = prepareHtml(html);
  assert.match(clean, /href="tel:\+60333410644"/);
  assert.match(clean, /href="https:\/\/wa\.me\/60163513233"/);
});

function words(text) {
  return String(text || "").replace(/[?!.]/g, "").trim().split(/\s+/).filter(Boolean).length;
}

function sentences(text) {
  return (String(text || "").match(/[^.!?]+[.!?]+/g) || []).length;
}

function tinyJpeg() {
  return Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
}

const WELCOME = "Hello. Snap or attach a photo if you like. What do you need?";

test("a quote collects the job type, then the problem, name, and contact", () => {
  const turns = [
    "Repair",
    "Worn pump shaft in Port Klang, shutdown this Friday. How much does it cost?",
    "Amir, Delta Pumps Sdn Bhd",
    "012-345 6789",
  ];
  const messages = [{ role: "assistant", content: WELCOME }];
  let result;
  let questions = 0;
  for (const turn of turns) {
    messages.push({ role: "user", content: turn });
    result = scriptedReply(messages, "en");
    if (result.question) {
      questions += 1;
      assert.ok(words(result.question) <= 10, result.question);
      assert.doesNotMatch(result.question, /photo|gambar|skip|where is|how urgent/i);
    }
    messages.push({ role: "assistant", content: result.reply });
  }
  assert.equal(result.leadComplete, true);
  assert.equal(result.lead.jobType, "Repair");
  assert.deepEqual(result.choices, []);
  assert.equal(result.lead.name, "Amir");
  assert.equal(result.lead.company, "Delta Pumps Sdn Bhd");
  assert.match(result.lead.phone, /012-345 6789/);
  assert.equal(result.lead.email, "");
  assert.match(result.lead.problem, /Worn pump shaft/);
  assert.equal(result.lead.location, "Port Klang");
  assert.match(result.lead.urgency, /shutdown/i);
  assert.match(result.reply, /contact you shortly/i);
  assert.match(messages.map((message) => message.content).join("\n"), /do not publish prices/i);
  assert.doesNotMatch(messages.map((message) => message.content).join("\n"), /\bRM\s*\d/);
  assert.doesNotMatch(result.reply, /if you have a photo|say skip|describe it/i);

  const photos = normalizePhotos([{ data: tinyJpeg(), type: "image/jpeg" }]);
  assert.equal(photos.error, undefined);
  result.lead.photos = photos.photos;
  const email = buildLeadEmail({
    to: "lead-inbox@example.test",
    from: "quotes@rockfortindustries.com",
    lead: result.lead,
    transcript: messages,
    page: "/contact",
    language: "en",
    receivedAt: "2026-11-23T14:00:00.000Z",
  });
  assert.equal(email.to, "lead-inbox@example.test");
  assert.equal(email.replyTo, "connect@rockfortindustries.com");
  assert.match(email.subject, /^Quote request: Repair — /);
  assert.match(email.subject, /Worn pump shaft/);
  assert.match(email.subject, /Delta Pumps/);
  assert.match(email.text, /READY TO QUOTE/);
  assert.match(email.text, /Type: Repair/);
  assert.match(email.html, /Type:/);
  assert.match(email.html, /Repair/);
  assert.match(email.text, /Company: Delta Pumps Sdn Bhd/);
  assert.match(email.text, /Name: Amir/);
  assert.match(email.text, /Phone: 012-345 6789/);
  assert.doesNotMatch(email.text, /Email:/);
  assert.doesNotMatch(email.text, /not provided/);
  assert.match(email.text, /Problem: Worn pump shaft/);
  assert.match(email.text, /Location: Port Klang/);
  assert.match(email.text, /Urgency: shutdown this Friday/);
  assert.match(email.text, /Photos: 1 attached/);
  assert.match(email.text, /Prices were not quoted/);
  assert.equal(email.attachments.length, 1);
  assert.equal(email.attachments[0].disposition, "attachment");
  assert.equal(email.attachments[0].type, "image/jpeg");
  assert.equal(email.attachments[0].filename, "part-1.jpg");
  assert.equal(email.text.includes(privateInbox), false);
  assert.match(email.html, /Company:/);
  assert.doesNotMatch(email.html, /<script/i);
  assert.equal(fingerprint(result.lead), fingerprint(result.lead));
  console.log("\n--- sample lead email ---\n" + email.text + "\n--- end sample lead email ---\n");
});

test("Bahasa Malaysia is detected and hard chrome is not claimed", () => {
  const messages = [
    { role: "assistant", content: "Helo. Ambil atau lampirkan gambar komponen, kemudian tulis masalah dalam satu baris." },
    { role: "user", content: "Boleh buat hard chrome untuk aci pam saya?" },
  ];
  const result = scriptedReply(messages, "auto");
  assert.equal(result.language, "ms");
  assert.match(result.reply, /tidak|tiada/i);
  assert.doesNotMatch(result.reply, /kami buat krom keras|we do hard chrome/i);
  assert.match(result.reply, /Apa yang anda perlukan/);
  assert.deepEqual(result.choices, ["Baiki", "Fabrikasi", "Servis"]);
  assert.ok(words(result.question) <= 10);
  const answer = result.reply.split("\n\n")[0];
  assert.ok(sentences(answer) >= 2 && sentences(answer) <= 3, answer);
});

test("service answers stay within two or three sentences", () => {
  const prompts = [
    "Do you do thermal spray?",
    "Can you dynamic balance a rotor?",
    "How much does coating cost?",
  ];
  for (const prompt of prompts) {
    const result = scriptedReply([
      { role: "assistant", content: WELCOME },
      { role: "user", content: prompt },
    ], "en");
    const answer = result.reply.split("\n\n")[0];
    assert.ok(sentences(answer) >= 2 && sentences(answer) <= 3, `${prompt} -> ${answer}`);
    assert.doesNotMatch(answer, /\bRM\s*\d/);
  }
});

test("each lead question is short in English and Bahasa Malaysia", () => {
  const cases = [
    ["en", "hello", "What do you need?", ["Repair", "Fabricate", "Service"]],
    ["ms", "hello", "Apa yang anda perlukan?", ["Baiki", "Fabrikasi", "Servis"]],
  ];
  for (const [language, text, question, choices] of cases) {
    const result = scriptedReply([
      { role: "assistant", content: WELCOME },
      { role: "user", content: text },
    ], language);
    assert.equal(result.question, question);
    assert.deepEqual(result.choices, choices);
    assert.ok(words(result.question) <= 10, result.question);
  }
});

test("free text and Bahasa labels choose the job type, and a described part is not asked again", () => {
  const made = scriptedReply([
    { role: "assistant", content: WELCOME },
    { role: "user", content: "Fabricate a new impeller" },
  ], "en");
  assert.equal(made.lead.jobType, "Fabricate");
  assert.match(made.lead.problem, /impeller/i);
  assert.match(made.question, /name and company/i);
  assert.deepEqual(made.choices, []);

  const labels = [
    ["Baiki", "Repair"],
    ["Fabrikasi", "Fabricate"],
    ["Servis", "Service"],
  ];
  for (const [label, type] of labels) {
    const result = scriptedReply([
      { role: "assistant", content: "Helo. Ambil atau lampirkan gambar jika ada. Apa yang anda perlukan?" },
      { role: "user", content: label },
    ], "ms");
    assert.equal(result.lead.jobType, type, label);
    assert.match(result.question, /Komponen, dalam satu baris/);
    assert.ok(words(result.question) <= 10);
  }
});

test("an email address is enough contact, and a test lead is still delivered", () => {
  const messages = [
    { role: "assistant", content: WELCOME },
    { role: "user", content: "[TEST] Repair a worn pump shaft, need metal spray" },
    { role: "assistant", content: "Your name and company?" },
    { role: "user", content: "Amir from Delta Pumps" },
    { role: "assistant", content: "Phone or email?" },
    { role: "user", content: "amir@delta.test" },
  ];
  const result = scriptedReply(messages, "en");
  assert.equal(result.leadComplete, true);
  assert.equal(result.lead.name, "Amir");
  assert.equal(result.lead.company, "Delta Pumps");
  assert.equal(result.lead.email, "amir@delta.test");
  const email = buildLeadEmail({
    to: "lead-inbox@example.test",
    from: "quotes@rockfortindustries.com",
    lead: result.lead,
    transcript: messages,
    page: "/",
    language: "en",
    receivedAt: "2026-12-01T00:00:00.000Z",
  });
  assert.match(email.subject, /^\[TEST\] Quote request: Repair — /);
  assert.equal(result.lead.jobType, "Repair");
  assert.match(email.subject, /Delta Pumps/);
  assert.match(email.text, /Email: amir@delta.test/);
  assert.match(email.text, /Photos: none/);
  assert.equal(email.attachments.length, 0);
});

test("photos are checked on the server and company names are escaped", () => {
  const good = normalizePhotos([{ data: `data:image/jpeg;base64,${tinyJpeg()}`, type: "image/jpeg" }]);
  assert.equal(good.photos.length, 1);
  assert.equal(good.photos[0].type, "image/jpeg");
  const svg = Buffer.from("<svg></svg>").toString("base64");
  assert.equal(typeof normalizePhotos([{ data: svg, type: "image/svg+xml" }]).error, "string");
  assert.equal(typeof normalizePhotos([{ data: svg, type: "image/jpeg" }]).error, "string");
  assert.equal(typeof normalizePhotos([tinyJpeg(), tinyJpeg(), tinyJpeg(), tinyJpeg()]).error, "string");
  assert.equal(typeof normalizePhotos("nope").error, "string");
  const big = Buffer.alloc(PHOTO_LIMITS.bytes + 1);
  big[0] = 0xff;
  big[1] = 0xd8;
  big[2] = 0xff;
  assert.match(normalizePhotos([{ data: big.toString("base64"), type: "image/jpeg" }]).error, /too large/i);
  const email = buildLeadEmail({
    to: "lead-inbox@example.test",
    from: "quotes@rockfortindustries.com",
    lead: {
      name: "Amir",
      company: "Delta <Pumps>",
      phone: "012-345 6789",
      email: "",
      problem: "Worn shaft",
      photos: good.photos,
    },
    transcript: [],
    page: "/",
    language: "en",
    receivedAt: "2026-12-01T00:00:00.000Z",
  });
  assert.match(email.html, /Delta &lt;Pumps&gt;/);
  assert.doesNotMatch(email.html, /Delta <Pumps>/);
});

function chatRequest(url, body, headers) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(headers || {}) },
    body: JSON.stringify(body),
  });
}

test("the handler delivers a lead with the photo attached after three answers", async () => {
  const sends = [];
  const env = {
    LEAD_EMAIL: "lead-inbox@example.test",
    LEAD_FROM: "quotes@rockfortindustries.com",
    EMAIL: { send: async (payload) => { sends.push(payload); } },
  };
  const messages = [{ role: "assistant", content: WELCOME }];
  const turns = [
    "hello",
    "Repair",
    "Worn pump shaft, need metal spray",
    "Amir, Delta Pumps Sdn Bhd",
    "012-345 6789",
  ];
  const photos = [{ data: tinyJpeg(), type: "image/jpeg" }];
  let notified = "";
  let last;
  for (const turn of turns) {
    messages.push({ role: "user", content: turn });
    const response = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", {
      messages,
      language: "en",
      turnstileToken: "",
      notifiedFingerprint: notified,
      page: "/contact",
      photos,
    }), env);
    last = await response.json();
    assert.equal(response.status, 200, JSON.stringify(last));
    if (turn === "hello") assert.deepEqual(last.choices, ["Repair", "Fabricate", "Service"]);
    if (turn === "Repair") {
      assert.deepEqual(last.choices, []);
      assert.match(last.reply, /Part or problem, in one line/);
    }
    messages.push({ role: "assistant", content: last.reply });
    notified = last.notifiedFingerprint || "";
  }
  assert.equal(last.leadComplete, true);
  assert.equal(last.emailSent, true);
  assert.match(last.reply, /contact you shortly/i);
  assert.doesNotMatch(messages.map((message) => message.content).join("\n"), /if you have a photo|say skip/i);
  assert.equal(sends.length, 1);
  assert.match(sends[0].subject, /Quote request: Repair — /);
  assert.match(sends[0].text, /Type: Repair/);
  assert.match(sends[0].subject, /Delta Pumps Sdn Bhd/);
  assert.match(sends[0].text, /Company: Delta Pumps Sdn Bhd/);
  assert.match(sends[0].text, /Name: Amir/);
  assert.match(sends[0].text, /Phone: 012-345 6789/);
  assert.match(sends[0].text, /Problem: Worn pump shaft/);
  assert.equal(sends[0].attachments.length, 1);
  assert.equal(sends[0].attachments[0].disposition, "attachment");
  const again = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", {
    messages,
    language: "en",
    turnstileToken: "",
    notifiedFingerprint: notified,
    page: "/contact",
    photos,
  }), env);
  assert.equal(again.status, 200);
  assert.equal(sends.length, 1);
});

test("a [TEST] lead is still emailed", async () => {
  const sends = [];
  const env = {
    LEAD_EMAIL: "lead-inbox@example.test",
    LEAD_FROM: "quotes@rockfortindustries.com",
    EMAIL: { send: async (payload) => { sends.push(payload); } },
  };
  const messages = [
    { role: "assistant", content: WELCOME },
    { role: "user", content: "[TEST] Service a worn pump shaft" },
    { role: "assistant", content: "Your name and company?" },
    { role: "user", content: "Amir, Delta Pumps Sdn Bhd" },
    { role: "assistant", content: "Phone or email?" },
    { role: "user", content: "012-345 6789" },
  ];
  const response = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", {
    messages,
    language: "en",
    page: "/",
  }), env);
  const payload = await response.json();
  assert.equal(response.status, 200, JSON.stringify(payload));
  assert.equal(payload.emailSent, true);
  assert.equal(sends.length, 1);
  assert.match(sends[0].subject, /^\[TEST\] Quote request: Service — /);
});

test("chat gates still reject bad photos, other sites, and extra traffic", async () => {
  const sends = [];
  const env = {
    LEAD_EMAIL: "lead-inbox@example.test",
    LEAD_FROM: "quotes@rockfortindustries.com",
    EMAIL: { send: async (payload) => { sends.push(payload); } },
  };
  const messages = [
    { role: "assistant", content: WELCOME },
    { role: "user", content: "Worn pump shaft" },
    { role: "assistant", content: "Your name and company?" },
    { role: "user", content: "Amir, Delta Pumps" },
    { role: "assistant", content: "Phone or email?" },
    { role: "user", content: "012-345 6789" },
  ];
  const badPhoto = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", {
    messages,
    photos: [{ data: Buffer.from("hello").toString("base64"), type: "text/plain" }],
  }), env);
  assert.equal(badPhoto.status, 400);
  assert.equal(sends.length, 0);

  const blocked = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", { messages: [{ role: "user", content: "hello" }] }, {
    Origin: "https://evil.example",
  }), env);
  assert.equal(blocked.status, 403);

  const limited = await worker.fetch(chatRequest("http://127.0.0.1/api/chat", {
    messages: [{ role: "user", content: "hello" }],
  }), {
    CHAT_RATE_LIMIT: { limit: async () => ({ success: false }) },
  });
  assert.equal(limited.status, 429);

  const unconfigured = await worker.fetch(chatRequest("https://rockfortindustries.com/api/chat", {
    messages: [{ role: "user", content: "hello" }],
  }), {});
  assert.equal(unconfigured.status, 503);
});

test("the widget starts clean, offers New chat, and attaches photos from the phone", () => {
  const source = readFileSync(join(root, "js/front-desk.js"), "utf8");
  assert.equal(/sessionStorage\.getItem|sessionStorage\.setItem|localStorage\.setItem|localStorage\.getItem/.test(source), false);
  assert.match(source, /removeItem\(STORAGE_KEY\)/);
  assert.match(source, /data-new-chat/);
  assert.match(source, /accept="image\/\*"/);
  assert.match(source, /type="file"/);
  assert.doesNotMatch(source, /capture\s*=/);
  assert.match(source, /1280/);
  assert.match(source, /0\.7/);
  assert.match(source, /image\/jpeg/);
  assert.match(source, /rf-choices/);
  assert.match(source, /Repair/);
  assert.match(source, /Fabricate/);
  assert.match(source, /Service/);
  assert.match(source, /Baiki/);
  assert.match(source, /Fabrikasi/);
  assert.match(source, /Servis/);
  assert.match(source, /appearance: "always"/);
  assert.match(source, /"rf-retry", "Retry"/);
  assert.match(source, /turnstile\.reset/);
  assert.doesNotMatch(source, /setTimeout\(refreshWidget/);
  assert.match(source, /turnstileIssued/);
  assert.match(source, /credentials:\s*"same-origin"/);
  assert.match(source, /waitForToken/);
  assert.match(source, /function loadTurnstile\(\)/);
  assert.match(source, /function openPanel\(\) \{[\s\S]*?loadTurnstile\(\)/);
  assert.doesNotMatch(source, /interaction-only/);
  assert.doesNotMatch(source, /remoteip/);
});

test("turnstile failures name the reason and keep the secret out of the response", async () => {
  const original = globalThis.fetch;
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => {
    logs.push(args.map((part) => String(part)).join(" "));
  };
  const secret = "super-secret-value";
  const sitekey = "site-key-value";
  const token = "dummy-token-value";
  function chat(body) {
    return worker.fetch(new Request("https://rockfortindustries.com/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "hello" }],
        ...body,
      }),
    }), {
      TURNSTILE_SECRET: secret,
      TURNSTILE_SITEKEY: sitekey,
      TURNSTILE_HOSTNAMES: "rockfortindustries.com",
    });
  }
  try {
    const missing = await (await chat({ turnstileToken: "" })).json();
    assert.equal(missing.reason, "missing-token");
    assert.match(missing.error, /retry/i);

    globalThis.fetch = async () => new Response(JSON.stringify({
      success: false,
      "error-codes": ["timeout-or-duplicate"],
      hostname: "rockfortindustries.com",
    }));
    const rejected = await (await chat({ turnstileToken: token })).json();
    assert.equal(rejected.reason, "siteverify-rejected:timeout-or-duplicate");
    assert.match(rejected.error, /retry/i);

    globalThis.fetch = async () => new Response(JSON.stringify({
      success: true,
      hostname: "preview.example",
    }));
    const mismatch = await (await chat({ turnstileToken: token })).json();
    assert.equal(mismatch.reason, "hostname-mismatch");

    const calls = [];
    globalThis.fetch = async (_url, init) => {
      calls.push(String(init && init.body));
      return new Response(JSON.stringify({
        success: true,
        hostname: "www.rockfortindustries.com",
      }));
    };
    const accepted = await chat({ turnstileToken: token });
    assert.equal(accepted.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].includes("remoteip"), false);
    assert.match(calls[0], /secret=super-secret-value/);
    assert.match(calls[0], /response=dummy-token-value/);
    const setCookie = accepted.headers.get("set-cookie") || "";
    assert.match(setCookie, /rf_desk=/);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.equal(setCookie.includes(secret), false);
    assert.equal(setCookie.includes(token), false);

    const padded = [];
    globalThis.fetch = async (_url, init) => {
      padded.push(String(init.body));
      return new Response(JSON.stringify({ success: true, hostname: "rockfortindustries.com" }));
    };
    const trimmed = await worker.fetch(new Request("https://rockfortindustries.com/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "hello" }],
        turnstileToken: "a+b&c",
      }),
    }), {
      TURNSTILE_SECRET: "  super-secret-value\n",
      TURNSTILE_SITEKEY: sitekey,
      TURNSTILE_HOSTNAMES: "rockfortindustries.com",
    });
    assert.equal(trimmed.status, 200);
    assert.equal(padded[0], "secret=super-secret-value&response=a%2Bb%26c");

    globalThis.fetch = async () => {
      throw new Error("siteverify should not run during the session");
    };
    const replay = await worker.fetch(new Request("https://rockfortindustries.com/api/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: setCookie.split(";")[0],
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: "hello again" }],
      }),
    }), {
      TURNSTILE_SECRET: secret,
      TURNSTILE_SITEKEY: sitekey,
      TURNSTILE_HOSTNAMES: "rockfortindustries.com",
    });
    assert.equal(replay.status, 200);

    const dumped = JSON.stringify({ missing, rejected, mismatch }) + logs.join("\n");
    assert.equal(dumped.includes(secret), false);
    assert.equal(dumped.includes(sitekey), false);
    assert.equal(dumped.includes(token), false);
  } finally {
    globalThis.fetch = original;
    console.log = originalLog;
  }
});

test("a broken Turnstile secret fails open and a bad token does not", async () => {
  const original = globalThis.fetch;
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => {
    warnings.push(args.map((part) => String(part)).join(" "));
  };
  const secret = "super-secret-value";
  const sitekey = "0x4AAAAAAGVvoJiQHL07OfNN";
  function chat(env, token) {
    return worker.fetch(new Request("https://rockfortindustries.com/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Do you repair pump shafts in Klang?" }],
        turnstileToken: token,
      }),
    }), env);
  }
  const env = {
    TURNSTILE_SECRET: secret,
    TURNSTILE_SITEKEY: sitekey,
    TURNSTILE_HOSTNAMES: "rockfortindustries.com",
  };
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({
      success: false,
      "error-codes": ["invalid-input-secret"],
    }));
    const opened = await chat(env, "real-widget-token");
    const openedBody = await opened.json();
    assert.equal(opened.status, 200);
    assert.equal(typeof openedBody.reply, "string");
    assert.ok(openedBody.reply.length > 0);
    assert.doesNotMatch(openedBody.reply, /check was rejected/i);
    assert.match(opened.headers.get("set-cookie") || "", /rf_desk=/);
    assert.match(warnings.join("\n"), /invalid-input-secret/);
    assert.match(warnings.join("\n"), new RegExp(sitekey));
    assert.equal(warnings.join("\n").includes(secret), false);
    assert.equal(JSON.stringify(openedBody).includes(secret), false);

    globalThis.fetch = async () => new Response(JSON.stringify({
      success: false,
      "error-codes": ["invalid-input-response"],
      hostname: "rockfortindustries.com",
    }));
    const badToken = await (await chat(env, "not-a-real-token")).json();
    assert.equal(badToken.reason, "siteverify-rejected:invalid-input-response");

    globalThis.fetch = async () => new Response(JSON.stringify({
      success: false,
      "error-codes": ["missing-input-secret"],
    }));
    assert.equal((await chat(env, "real-widget-token")).status, 200);

    globalThis.fetch = async () => {
      throw new Error("network down");
    };
    assert.equal((await chat(env, "real-widget-token")).status, 200);

    globalThis.fetch = async () => new Response(JSON.stringify({
      success: false,
      "error-codes": ["invalid-input-secret"],
      hostname: "evil.example",
    }));
    const foreign = await (await chat(env, "real-widget-token")).json();
    assert.equal(foreign.reason, "hostname-mismatch");

    let siteverifyCalls = 0;
    globalThis.fetch = async () => {
      siteverifyCalls += 1;
      return new Response(JSON.stringify({
        success: false,
        "error-codes": ["invalid-input-secret"],
      }));
    };
    const limited = await chat({
      ...env,
      CHAT_RATE_LIMIT: { limit: async () => ({ success: false }) },
    }, "real-widget-token");
    assert.equal(limited.status, 429);
    assert.equal(siteverifyCalls, 0);
  } finally {
    globalThis.fetch = original;
    console.warn = originalWarn;
  }
});

test("a made-up price from the model is replaced", () => {
  const safe = sanitizeReply("The coating costs RM 450 per inch.", "en");
  assert.match(safe, /do not publish prices/i);
  assert.doesNotMatch(safe, /450/);
});

test("oversized chats are rejected", () => {
  const huge = { error: true };
  const result = normalizeMessages([{ role: "user", content: "x".repeat(1501) }]);
  assert.equal(typeof result.error, "string");
  assert.equal(huge.error, true);
});
