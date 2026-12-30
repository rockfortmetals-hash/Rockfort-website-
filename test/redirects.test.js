import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
    ["/preview-flagship", "/"],
    ["/preview-flagship/", "/"],
    ["/preview-gallery", "/gallery"],
    ["/preview-about", "/about"],
    ["/preview-services", "/services"],
    ["/preview-machining-klang", "/machining-klang"],
    ["/preview-3d", "/"],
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

test("old WordPress posts and archives redirect once with 301", async () => {
  const cases = [
    ["/the-art-of-welding-iron-and-aluminium-creating-strong-and-reliable-structures", "/welding-klang"],
    ["/the-art-of-welding-iron-and-aluminium-exploring-metal-works-and-techniques", "/welding-klang"],
    ["/category/metal-works", "/services"],
    ["/category/uncategorized", "/services"],
    ["/category/metal-works/page/2", "/services"],
    ["/2021", "/"],
    ["/2020", "/"],
    ["/2021/05", "/"],
    ["/2021/05/old-post", "/"],
  ];
  for (const [path, location] of cases) {
    for (const suffix of ["", "/"]) {
      assert.deepEqual(await statusOf(path + suffix), { status: 301, location }, path + suffix);
    }
    assert.deepEqual(await statusOf(path + "?ref=old"), { status: 301, location: location + "?ref=old" });
  }
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(loc).pathname;
    assert.notEqual((await statusOf(path)).status, 301, path);
  }
  for (const path of ["/20210", "/2021-guide", "/categories", "/unknown-old-page"]) {
    assert.notEqual((await statusOf(path)).status, 301, path);
  }
});

test("html addresses redirect once with 301 to the clean URL", async () => {
  const cases = [
    ["/index.html", "/"],
    ["/index.html/", "/"],
    ["/index.html?utm=quote", "/?utm=quote"],
    ["/about.html", "/about"],
    ["/about.html/", "/about"],
    ["/about.html?ref=old", "/about?ref=old"],
    ["/contact.html", "/contact"],
    ["/dynamic-balancing-klang.html", "/dynamic-balancing-klang"],
    ["/services.html/", "/services"],
    ["/about-us.html", "/about"],
    ["/projects.html/", "/gallery"],
    ["/404.html", "/404"],
  ];
  for (const [path, location] of cases) {
    const result = await statusOf(path);
    assert.equal(result.status, 301, path);
    assert.notEqual(result.status, 307, path);
    assert.equal(result.location, location, path);
    const next = await statusOf(location);
    assert.notEqual(next.status, 301, `${path} looped to ${location}`);
    assert.notEqual(next.status, 307, `${path} followed into a 307`);
  }
  const head = await worker.fetch(new Request("http://127.0.0.1/index.html", { method: "HEAD" }), {});
  assert.equal(head.status, 301);
  assert.equal(head.headers.get("location"), "/");

  const www = await worker.fetch(new Request("https://www.rockfortindustries.com/about.html"), {});
  assert.equal(www.status, 301);
  assert.equal(www.headers.get("location"), "https://rockfortindustries.com/about");

  const seen = [];
  const env = {
    ASSETS: {
      fetch: async (request) => {
        const pathname = new URL(request.url).pathname;
        seen.push(pathname);
        if (pathname.endsWith(".html")) {
          return new Response(null, { status: 307, headers: { location: pathname.slice(0, -5) } });
        }
        if (pathname === "/about" || pathname === "/") {
          return new Response("<html><head><title>Rockfort</title></head><body>ok</body></html>", {
            status: 200,
            headers: { "content-type": "text/html; charset=utf-8" },
          });
        }
        return new Response("missing", { status: 404, headers: { "content-type": "text/plain" } });
      },
    },
  };
  const about = await worker.fetch(new Request("https://rockfortindustries.com/about"), env);
  assert.equal(about.status, 200);
  assert.match(await about.text(), /Rockfort/);
  const homePage = await worker.fetch(new Request("https://rockfortindustries.com/"), env);
  assert.equal(homePage.status, 200);
  const htmlRequest = await worker.fetch(new Request("https://rockfortindustries.com/about.html"), env);
  assert.equal(htmlRequest.status, 301);
  assert.equal(htmlRequest.headers.get("location"), "/about");
  assert.deepEqual(seen, ["/about", "/"]);
});

test("public pages link to clean URLs and canonicals match the sitemap", () => {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.doesNotMatch(sitemap, /\.html/);
  assert.doesNotMatch(sitemap, /preview-/);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)];
  assert.ok(locs.length >= 25);
  const expected = new Map(locs.map(([, loc, lastmod]) => {
    const url = new URL(loc);
    assert.equal(lastmod, "2026-12-17");
    assert.equal(url.origin, "https://rockfortindustries.com");
    assert.equal(url.pathname.endsWith("/"), url.pathname === "/");
    return [url.pathname === "/" ? "index.html" : `${url.pathname.slice(1)}.html`, loc];
  }));

  const pages = readdirSync(root).filter((name) => name.endsWith(".html") && !name.startsWith("preview-"));
  for (const name of pages) {
    const html = readFileSync(join(root, name), "utf8");
    const hrefs = [...html.matchAll(/href=(["'])([^"']+)\1/gi)].map((match) => match[2]);
    for (const href of hrefs) {
      if (/^(https?:|mailto:|tel:|\/\/)/i.test(href)) continue;
      assert.doesNotMatch(href, /\.html(?:$|[?#])/i, `${name} ${href}`);
    }
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/);
    assert.ok(canonical, name);
    if (expected.has(name)) assert.equal(canonical[1], expected.get(name), name);
    else assert.equal(canonical[1], `https://rockfortindustries.com/${name.replace(/\.html$/, "")}`, name);
  }
  for (const name of expected.keys()) assert.ok(existsSync(join(root, name)), name);

  for (const preview of ["preview-flagship.html", "preview-about.html"]) {
    const html = readFileSync(join(root, preview), "utf8");
    assert.match(html, /noindex,\s*nofollow/);
    const hrefs = [...html.matchAll(/href=(["'])([^"']+)\1/gi)].map((match) => match[2]);
    for (const href of hrefs) {
      if (/^(https?:|mailto:|tel:|\/\/)/i.test(href)) continue;
      assert.doesNotMatch(href, /\.html(?:$|[?#])/i, `${preview} ${href}`);
    }
  }
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  assert.match(robots, /Allow:\s*\//);
  assert.doesNotMatch(robots, /Disallow:/);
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
  assert.deepEqual(data.openingHoursSpecification[0].dayOfWeek, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  assert.equal(data.openingHoursSpecification[0].opens, "08:00");
  assert.equal(data.openingHoursSpecification[0].closes, "17:00");
  assert.deepEqual(data.openingHoursSpecification[1].dayOfWeek, ["Saturday"]);
  assert.equal(data.openingHoursSpecification[1].opens, "08:00");
  assert.equal(data.openingHoursSpecification[1].closes, "14:00");
  assert.equal(Object.hasOwn(data, "telephone"), false);
  assert.doesNotMatch(html, /tel:/);
  assert.doesNotMatch(html, /60163513233|03-3341|16-351 3233/);
  assert.match(html, /data-open-quote/);
  assert.match(html, /Snap &amp; Quote Now/);
  assert.doesNotMatch(html, /WhatsApp Workshop/);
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
