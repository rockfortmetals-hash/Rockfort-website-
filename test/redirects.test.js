import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import worker from "../src/index.js";

const root = join(import.meta.dirname, "..");

async function statusOf(path) {
  const response = await worker.fetch(new Request(`http://127.0.0.1${path}`), {});
  return { status: response.status, location: response.headers.get("location") };
}

test("old pages and trailing slashes redirect with 301", async () => {
  const cases = [
    ["/about-us", "/about"],
    ["/about-us/", "/about"],
    ["/projects", "/gallery"],
    ["/projects/", "/gallery"],
    ["/services/", "/services"],
    ["/contact/", "/contact"],
    ["/about/", "/about"],
    ["/gallery/", "/gallery"],
    ["/services/?ref=old", "/services?ref=old"],
    ["/about-us/?ref=old", "/about?ref=old"],
  ];
  for (const [path, location] of cases) {
    const result = await statusOf(path);
    assert.equal(result.status, 301, path);
    assert.equal(result.location, location, path);
  }
  const head = await worker.fetch(new Request("http://127.0.0.1/contact/", { method: "HEAD" }), {});
  assert.equal(head.status, 301);
  assert.equal(head.headers.get("location"), "/contact");
  const home = await worker.fetch(new Request("http://127.0.0.1/"), {});
  assert.notEqual(home.status, 301);
});

test("homepage names Rockfort Metal Coating Klang and does not add a phone or social links", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /<title>Rockfort Metal Coating Klang \| Thermal Spray, Balancing &amp; Machining<\/title>/);
  assert.match(html, /<meta name="description" content="Rockfort Metal Coating in Klang, Selangor\. Thermal spray, dynamic balancing, machining and metal fabrication to save cost and reduce downtime\."/);
  assert.match(html, /<h1>Rockfort Metal Coating Klang<\/h1>/);
  assert.match(html, /Repair &amp; Fabricate Industrial Components\.<br>Save Cost\. Reduce Downtime\./);
  assert.doesNotMatch(html, /HVOF|powder coating/i);

  const json = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1];
  const data = JSON.parse(json);
  assert.deepEqual(data["@type"], ["LocalBusiness", "ProfessionalService", "Organization"]);
  assert.deepEqual(data.alternateName, ["Rockfort", "Rockfort Metal Coating", "Rockfort Metal Coating Klang"]);
  assert.equal(data.geo.latitude, 3.050884);
  assert.equal(data.geo.longitude, 101.472664);
  assert.deepEqual(data.openingHoursSpecification.dayOfWeek, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
  assert.equal(data.openingHoursSpecification.opens, "08:00");
  assert.equal(data.openingHoursSpecification.closes, "17:30");
  assert.equal(data.telephone, "+603-3341 0644");
  assert.match(html, /href="tel:\+60333410644"/);
  assert.match(html, /href="https:\/\/wa\.me\/60163513233"/);
  assert.doesNotMatch(html, /wa\.me\/60333410644/);
  assert.ok(data.areaServed.some((place) => place.name === "Malaysia"));
  assert.ok(data.areaServed.some((place) => place.name === "Selangor"));
  assert.ok(data.areaServed.some((place) => place.name === "Kuala Lumpur"));
  assert.ok(data.areaServed.some((place) => place.name === "Johor"));
  assert.equal(Object.hasOwn(data, "sameAs"), false);
});

test("www redirects to the apex and unknown pages use the 404", async () => {
  const www = await worker.fetch(new Request("https://www.rockfortindustries.com/services/"), {
    ASSETS: { fetch: async () => new Response("no", { status: 404, headers: { "content-type": "text/html" } }) },
  });
  assert.equal(www.status, 301);
  assert.equal(www.headers.get("location"), "https://rockfortindustries.com/services");

  const missing = await worker.fetch(new Request("https://rockfortindustries.com/not-a-page"), {
    ASSETS: {
      fetch: async (request) => {
        const url = new URL(request.url);
        if (url.pathname === "/404") {
          return new Response("<html><body><h1>This page is not here</h1></body></html>", {
            status: 200,
            headers: { "content-type": "text/html" },
          });
        }
        return new Response("missing", { status: 404, headers: { "content-type": "text/plain" } });
      },
    },
  });
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /This page is not here/);
});

test("static assets cache for a year and pages inline style.css", async () => {
  const css = "body{background:#0f766e}/*</style>*/";
  const env = {
    ASSETS: {
      fetch: async (request) => {
        const url = new URL(request.url);
        if (url.pathname === "/css/style.css") {
          return new Response(css, { headers: { "content-type": "text/css" } });
        }
        if (url.pathname === "/images/logo.webp") {
          return new Response("img", { headers: { "content-type": "image/webp" } });
        }
        if (url.pathname === "/contact") {
          return new Response('<html><head><link rel="stylesheet" href="css/style.css"></head><body></body></html>', {
            headers: { "content-type": "text/html; charset=utf-8" },
          });
        }
        return new Response("missing", { status: 404, headers: { "content-type": "text/plain" } });
      },
    },
  };
  const image = await worker.fetch(new Request("https://rockfortindustries.com/images/logo.webp"), env);
  assert.equal(image.headers.get("cache-control"), "public, max-age=31536000, immutable");
  const page = await worker.fetch(new Request("https://rockfortindustries.com/contact"), env);
  const html = await page.text();
  assert.equal(page.headers.get("cache-control"), "public, max-age=0, must-revalidate");
  assert.doesNotMatch(html, /href="css\/style\.css"/);
  assert.match(html, /<style>body\{background:#0f766e\}\/\*<\\\/style>\*\/<\/style>/);
});
