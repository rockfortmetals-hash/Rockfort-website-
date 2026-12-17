import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { prepareHtml } from "../src/html.js";

const root = join(import.meta.dirname, "..");

test("the about page is public and uses the light workshop design", () => {
  const about = readFileSync(join(root, "preview-about.html"), "utf8");
  const css = readFileSync(join(root, "css/about.css"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  const blob = about + css;
  const banned = new RegExp(
    [
      [104, 118, 111, 102],
      [112, 111, 119, 100, 101, 114],
      [99, 121, 108, 105, 110, 100, 114, 105, 99, 97, 108],
      [99, 110, 99],
      [112, 101, 116, 114, 111, 110, 97, 115],
    ].map(function (codes) { return String.fromCharCode.apply(null, codes); }).join("|"),
    "i"
  );

  assert.match(about, /noindex,\s*nofollow/);
  assert.match(about, /href="\/preview-services"/);
  assert.match(about, /href="\/preview-gallery"/);
  assert.match(about, /href="\/preview-guides"/);
  assert.match(about, /href="\/preview-contact"/);
  assert.match(robots, /Allow:\s*\//);
  assert.doesNotMatch(robots, /Disallow:/);
  assert.match(about, /rockfort-chat" content="off"/);
  assert.match(about, /rel="canonical" href="https:\/\/rockfortindustries\.com\/about"/);
  assert.match(about, /"@type": "AboutPage"/);
  assert.match(about, /"@type": "LocalBusiness"/);
  assert.match(about, /og:title/);
  assert.match(about, /<h1>/);
  assert.match(about, /sonak\.rockfortmetals\.workers\.dev\/quote/);
  assert.match(about, /Request for Quote/);
  assert.match(about, /https:\/\/wa\.me\/601174141489/);
  assert.match(about, />Contact on WhatsApp</);
  assert.doesNotMatch(about, /\+60 16-351 3233/);
  assert.doesNotMatch(about, /03-3341 0644/);
  assert.doesNotMatch(about, /60163513233/);
  assert.doesNotMatch(about, /tel:/);
  assert.match(about, /Oil &amp; Gas &amp; Marine/);
  assert.match(about, /Food &amp; Beverage Processing/);
  assert.match(about, /On-Site Repair &amp; Mechanical Works/);
  assert.match(about, /Inconel/);
  assert.match(about, /cast iron/);
  assert.match(about, /ID fans and blowers/);
  assert.match(about, /Any part size/);
  assert.match(about, /selective brush plating repair/i);
  assert.match(about, /on-site brush plating repair/i);
  assert.doesNotMatch(about.replace(/<head[\s\S]*<\/head>/i, ""), /selective brush plating|brush plating/i);
  assert.match(about, /Sungai Rasau/);
  assert.match(about, /From precision shafts to complete industrial fabrication\./);
  assert.doesNotMatch(about, /Common repair requests/);
  assert.match(about, /Vacuum pump service and repair/);
  assert.match(about, /Ceramic coating impeller/);
  assert.match(about, /Shaft fabrication/);
  assert.match(about, /on site shaft repair/);
  assert.match(about, /hydraulic shaft repair/);
  assert.match(about, /laser alignment during pump and motor installation/);
  assert.match(about, /name="keywords"/);
  assert.match(about, /"name": "On-Site Repair & Mechanical Works"/);
  assert.match(about, /On-site pump servicing/);
  assert.match(about, /Centrifugal pump servicing and installation/);
  assert.match(about, /Trilobe blower servicing/);
  assert.match(about, /Gearbox inspection and servicing/);
  assert.match(about, /Hydraulic hose replacement/);
  assert.match(about, /Roller alignment/);
  assert.match(about, /Vacuum pump servicing/);
  assert.match(about, /On-site welding \(TIG, MIG\)/);
  assert.match(about, /Epoxy lining for chemical sumps/);
  assert.match(about, /CIDB-certified on-site team/);
  assert.match(about, /Laser alignment for pump and motor installs\./);
  assert.match(about, /Shutdown and after-hours support\./);
  assert.match(about, /fabricate shafts, sleeves, blower fans, enclosures and custom parts for plants and all kinds of engineering work/);
  assert.match(about, /id="onsite"/);
  assert.doesNotMatch(about, /a plant needs next|what your plant needs next/);
  const aboutBody = about.replace(/<head[\s\S]*<\/head>/i, "");
  assert.doesNotMatch(aboutBody, /before-and-after alignment report/);
  assert.doesNotMatch(aboutBody, /trilobe|epoxy lining|CIDB-certified on-site team|hydraulic hose replacement|rotary valve/i);
  assert.match(about, /CIDB-certified team/);
  assert.match(about, /Repair or replace\. We do both\./);
  assert.match(about, /Our Team/);
  assert.match(about, /Engineering Vendors/);
  assert.doesNotMatch(about, /Repair, don't replace/);
  JSON.parse(about.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
  assert.doesNotMatch(about, new RegExp(String.fromCharCode(115, 104, 97, 102, 116, 32, 97, 108, 105, 103, 110, 109, 101, 110, 116), "i"));
  assert.match(css, /#0f172a/);
  assert.match(css, /#0f766e/);
  assert.match(css, /\.photo-grid img \{[^}]*height:\s*auto[^}]*aspect-ratio:\s*4\s*\/\s*3[^}]*object-fit:\s*cover/);
  assert.match(css, /#0b1320/);
  assert.match(css, /Plus Jakarta Sans/);
  assert.doesNotMatch(about, /<img\b[^>]*alt=""/);
  assert.doesNotMatch(about, /front-desk\.js/);
  assert.doesNotMatch(about, /-640\.webp/);
  assert.doesNotMatch(blob, banned);
  assert.equal(prepareHtml(about).includes("front-desk.js"), false);
  assert.equal(home.includes("about-light"), false);
  assert.match(robots, /Allow:\s*\//);
  assert.doesNotMatch(robots, /Disallow:/);
  assert.equal(readFileSync(join(root, "sitemap.xml"), "utf8").includes("preview-about"), false);
});

test("the public about page uses the preview design on the live URL", () => {
  const about = readFileSync(join(root, "about.html"), "utf8");
  assert.match(about, /<title>About Rockfort Metal Coating Sdn Bhd \| Klang, Selangor<\/title>/);
  assert.match(about, /Rockfort Metal Coating, in Klang since 2003\./);
  assert.match(about, /css\/about\.css/);
  assert.match(about, /https:\/\/wa\.me\/60163513233\?text=Hi%20Rockfort%2C%20I%27d%20like%20a%20quote\.%20I%27ll%20send%20photos%20of%20the%20part\./);
  assert.match(about, /target="_blank" rel="noopener"/);
  assert.match(about, /front-desk\.js/);
  assert.doesNotMatch(about, /noindex/);
  assert.doesNotMatch(about, /preview-flagship/);
  assert.doesNotMatch(about, /601174141489/);
});
