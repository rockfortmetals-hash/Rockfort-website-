import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.js";

function tinyJpeg() {
  return Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
}

test("a one-screen quote is delivered on the same lead path and marked as a test", async () => {
  const sends = [];
  const env = {
    LEAD_SINK: "capture",
    LEAD_EMAIL: "lead-inbox@example.test",
    LEAD_FROM: "quotes@rockfortindustries.com",
    EMAIL: { send: async (payload) => { sends.push(payload); } },
  };
  const response = await worker.fetch(new Request("http://127.0.0.1/api/quote", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://127.0.0.1" },
    body: JSON.stringify({
      name: "TEST - please ignore",
      company: "",
      phone: "011-7414 1489",
      partType: "Pump",
      problem: "Worn casing face. TEST - please ignore.",
      size: "1 casing",
      where: "Bring to the workshop",
      place: "Klang",
      photos: [{ data: tinyJpeg(), type: "image/jpeg" }],
      page: "/",
    }),
  }), env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  assert.equal(payload.delivered, true);
  assert.equal(sends.length, 0);

  const preview = await worker.fetch(new Request("http://127.0.0.1/api/dev/lead-preview"), env);
  const saved = await preview.json();
  assert.match(saved.email.subject, /^\[TEST\] Quote request: Pump/);
  assert.match(saved.email.text, /TEST - please ignore/);
  assert.match(saved.email.text, /Worn casing face/);
  assert.match(saved.email.text, /Bring to the workshop — Klang/);
  assert.match(saved.email.text, /Size or quantity: 1 casing/);
  assert.match(saved.email.text, /Photos: 1 attached/);
  assert.equal(saved.email.attachments.length, 1);
  assert.equal(saved.email.attachments[0].filename, "part-1.jpg");
  assert.equal(saved.email.to, "lead-inbox@example.test");
});

test("a guarded test header can deliver one TEST quote without a Turnstile token", async () => {
  const sends = [];
  const env = {
    LEAD_EMAIL: "lead-inbox@example.test",
    LEAD_FROM: "quotes@rockfortindustries.com",
    QUOTE_TEST_SECRET: "test-secret",
    EMAIL: { send: async (payload) => { sends.push(payload); } },
  };
  const body = {
    name: "TEST - please ignore",
    phone: "01174141489",
    partType: "Pump",
    problem: "Worn casing face.",
    where: "Bring to the workshop",
    photos: [{ data: tinyJpeg(), type: "image/jpeg" }],
    page: "/",
  };
  const blocked = await worker.fetch(new Request("https://rockfortindustries.com/api/quote", {
    method: "POST",
    headers: { "content-type": "application/json", "x-quote-test": "nope" },
    body: JSON.stringify(body),
  }), env);
  assert.equal(blocked.status, 503);
  assert.equal(sends.length, 0);

  const sent = await worker.fetch(new Request("https://rockfortindustries.com/api/quote", {
    method: "POST",
    headers: { "content-type": "application/json", "x-quote-test": "test-secret" },
    body: JSON.stringify(body),
  }), env);
  assert.equal(sent.status, 200);
  assert.equal(sends.length, 1);
  assert.equal(sends[0].to, "lead-inbox@example.test");
  assert.match(sends[0].subject, /^\[TEST\] Quote request: Pump/);
  assert.equal(sends[0].attachments.length, 1);
});
