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
  assert.deepEqual(data["@type"], ["LocalBusiness", "Organization"]);
  assert.deepEqual(data.alternateName, ["Rockfort", "Rockfort Metal Coating", "Rockfort Metal Coating Klang"]);
  assert.equal(data.geo.latitude, 3.050884);
  assert.equal(data.geo.longitude, 101.472664);
  assert.deepEqual(data.openingHoursSpecification.dayOfWeek, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
  assert.equal(data.openingHoursSpecification.opens, "08:00");
  assert.equal(data.openingHoursSpecification.closes, "17:30");
  assert.deepEqual(data.areaServed.map((place) => place.name), ["Klang", "Selangor"]);
  assert.equal(Object.hasOwn(data, "telephone"), false);
  assert.equal(Object.hasOwn(data, "sameAs"), false);
});
