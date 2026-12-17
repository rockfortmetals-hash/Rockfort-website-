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
  assert.match(saved.email.subject, /^\[TEST\] Quote request: Pump — Worn casing face\. TEST - please ignore\.$/);
  assert.doesNotMatch(saved.email.subject, /not provided|— —/);
  assert.doesNotMatch(saved.email.text, /Company:|Email:|not provided/);
  assert.match(saved.email.text, /TEST - please ignore/);
  assert.match(saved.email.text, /Worn casing face/);
  assert.match(saved.email.text, /Bring to the workshop — Klang/);
  assert.match(saved.email.text, /Size or quantity: 1 casing/);
  assert.match(saved.email.text, /Photos: 1 attached/);
  assert.equal(saved.email.attachments.length, 1);
  assert.equal(saved.email.attachments[0].filename, "part-1.jpg");
  assert.equal(saved.email.to, "lead-inbox@example.test");
});
