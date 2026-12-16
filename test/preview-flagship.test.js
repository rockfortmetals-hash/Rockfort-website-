import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { prepareHtml } from "../src/html.js";

const root = join(import.meta.dirname, "..");

test("the flagship preview is a hidden light-mode quote platform", () => {
  const preview = readFileSync(join(root, "preview-flagship.html"), "utf8");
  const css = readFileSync(join(root, "css/preview-flagship.css"), "utf8");
  const script = readFileSync(join(root, "js/preview-flagship.js"), "utf8");
  const home = readFileSync(join(root, "index.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  const twin = readFileSync(join(root, "preview-3d.html"), "utf8");
  const antropi = readFileSync(join(root, "preview-antropi.html"), "utf8");
  const blob = preview + css + script;

  assert.match(preview, /noindex,\s*nofollow/);
  assert.match(preview, /rockfort-chat" content="off"/);
  assert.match(preview, /images\/logo\.webp/);
  assert.match(preview, /Instant repair quotes for critical rotating equipment\./);
  assert.match(preview, /Rockfort Metal Coating Klang \| Thermal Spray, Balancing &amp; Machining/);
  assert.match(preview, /rel="canonical" href="https:\/\/rockfortindustries\.com\/"/);
  assert.match(preview, /og:image/);
  assert.match(preview, /"@type": \["LocalBusiness"/);
  assert.match(preview, /Send Request to Rockfort/);
  assert.match(preview, /From precision shafts to complete industrial fabrication\./);
  assert.doesNotMatch(preview, /Common repair requests/);
  assert.match(preview, /Vacuum pump service and repair/);
  assert.match(preview, /Ceramic coating impeller/);
  assert.match(preview, /Shaft fabrication/);
  assert.match(preview, /on site shaft repair/);
  assert.match(preview, /hydraulic shaft repair/);
  assert.match(preview, /laser alignment during pump and motor installation/);
  assert.match(preview, /name="keywords"/);
  assert.match(preview, /"name": "On-Site Repair & Mechanical Works"/);
  assert.match(preview, /On-site pump servicing/);
  assert.match(preview, /Centrifugal pump servicing and installation/);
  assert.match(preview, /Trilobe blower servicing/);
  assert.match(preview, /Gearbox inspection and servicing/);
  assert.match(preview, /Hydraulic hose replacement/);
  assert.match(preview, /Roller alignment/);
  assert.match(preview, /Vacuum pump servicing/);
  assert.match(preview, /On-site welding \(TIG, MIG\)/);
  assert.match(preview, /Epoxy lining for chemical sumps/);
  assert.match(preview, /CIDB-certified on-site team/);
  assert.match(preview, /Laser alignment for pump and motor installs\./);
  assert.match(preview, /Shutdown and after-hours support\./);
  assert.match(preview, /fabricate shafts, sleeves, blower fans, enclosures and custom parts for plants and all kinds of engineering work/);
  assert.doesNotMatch(preview, /a plant needs next|what your plant needs next/);
  const flagshipBody = preview.replace(/<head[\s\S]*<\/head>/i, "");
  assert.doesNotMatch(flagshipBody, /before-and-after alignment report/);
  assert.doesNotMatch(flagshipBody, /trilobe|epoxy lining|CIDB-certified|hydraulic hose replacement|rotary valve|Hastelloy/i);
  JSON.parse(preview.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
  assert.doesNotMatch(preview, new RegExp(String.fromCharCode(115, 104, 97, 102, 116, 32, 97, 108, 105, 103, 110, 109, 101, 110, 116), "i"));
  assert.match(preview, /We restore worn rotating equipment back to spec/);
  assert.match(preview, /Before &amp; After/);
  assert.match(preview, /Worn parts, restored\./);
  assert.match(preview, /Our Promise/);
  assert.match(preview, /<strong>300\+<\/strong>/);
  assert.match(preview, /Hastelloy/);
  assert.doesNotMatch(preview, /<img\b[^>]*alt=""/);
  assert.match(preview, /id="how"/);
  assert.match(preview, /id="capabilities"/);
  assert.match(preview, /id="workshop"/);
  assert.match(preview, /id="restorations"/);
  assert.ok(preview.indexOf('id="capabilities"') < preview.indexOf('id="workshop"'));
  assert.ok(preview.indexOf('id="workshop"') < preview.indexOf('id="restorations"'));
  assert.match(preview, /data-workshop-stage/);
  assert.match(preview, /\/images\/workshop-clay\.webp/);
  assert.match(preview, /Inside our workshop\./);
  assert.match(preview, /The Klang floor, from the machines along the aisle to the office and welding area\./);
  assert.doesNotMatch(preview, /in clay|concept model|Clay study/i);
  assert.match(script, /\/js\/workshop-clay\.js/);
  assert.match(script, /IntersectionObserver/);
  const clay = readFileSync(join(root, "js/workshop-clay.js"), "utf8");
  assert.doesNotMatch(clay, /fetch\s*\(/);
  assert.doesNotMatch(clay, /\/floor\/api|\/api\/track|thumbUrl|localStorage/);
  assert.doesNotMatch(clay, /\bRF[- ]?\d/);
  assert.doesNotMatch(clay, /customer|plaque|pallet/i);
  assert.equal(home.includes("workshop-clay"), false);
  assert.equal(readFileSync(join(root, "about.html"), "utf8").includes("workshop-clay"), false);
  assert.equal(readFileSync(join(root, "preview-about.html"), "utf8").includes("workshop-clay"), false);
  assert.match(preview, /id="industries"/);
  assert.match(preview, /Oil &amp; Gas &amp; Marine/);
  assert.match(preview, /Food &amp; Beverage Processing/);
  assert.match(preview, /On-Site Repair &amp; Mechanical Works/);
  assert.match(preview, /Inconel/);
  assert.match(preview, /cast iron/);
  assert.match(preview, /ID fans and blowers/);
  assert.match(preview, /Any part size/);
  assert.match(preview, /selective brush plating repair/i);
  assert.match(preview, /on-site brush plating repair/i);
  assert.match(preview, /Brush plating on a shaft/);
  assert.match(preview, /Engine flywheel area/);
  assert.match(preview, /balancing-machine\.webp/);
  assert.match(preview, /Sample and custom fabrication/);
  const fab = preview.slice(preview.indexOf('class="ba-fab"'), preview.indexOf('class="ba-quad"'));
  assert.ok(fab.indexOf("Sample and custom fabrication") < fab.indexOf("<img"));
  assert.match(preview, /gallery-sample-worn-top\.webp/);
  assert.match(preview, /gallery-sample-worn-inside\.webp/);
  assert.match(preview, /gallery-fabrication-block\.webp/);
  assert.match(preview, /gallery-fabrication-curved\.webp/);
  assert.match(preview, /gallery-fabrication-front\.webp/);
  assert.match(preview, /gallery-fabrication-side\.webp/);
  assert.match(preview, /gallery-flange-before-top\.webp/);
  assert.match(preview, /gallery-flange-before-back\.webp/);
  assert.match(preview, /gallery-flange-after-top\.webp/);
  assert.match(preview, /gallery-flange-after-back\.webp/);
  assert.match(preview, /gallery-housing-before\.webp/);
  assert.match(preview, /gallery-housing-after\.webp/);
  assert.match(preview, /gallery-ring-before\.webp/);
  assert.match(preview, /gallery-ring-lathe\.webp/);
  assert.match(preview, /gallery-ring-sparks\.webp/);
  assert.match(preview, /gallery-ring-coated\.webp/);
  assert.match(preview, /gallery-ring-polished\.webp/);
  assert.match(preview, /Before - process - after/);
  assert.match(css, /figure\.ba-fab img/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.ba-fab div \{ grid-template-columns: 1fr 1fr/);
  const liveGallery = readFileSync(join(root, "gallery.html"), "utf8");
  assert.match(preview, /cap-photos/);
  assert.match(preview, /onsite-1-pump-team\.webp/);
  assert.match(preview, /onsite-2-blower\.webp/);
  assert.match(preview, /onsite-5-plating-in-progress\.webp/);
  assert.match(preview, /gallery-drum-bench\.webp/);
  assert.match(preview, /gallery-drum-coated\.webp/);
  assert.match(preview, /gallery-drum-checked\.webp/);
  assert.match(preview, /gallery-pump-casing-before\.webp/);
  assert.match(preview, /gallery-pump-casing\.webp/);
  assert.match(preview, /Large drum/);
  assert.match(preview, /Pump casing, before &amp; after/);
  const previewGallery = readFileSync(join(root, "preview-gallery.html"), "utf8");
  const previewMachining = readFileSync(join(root, "preview-machining-klang.html"), "utf8");
  assert.match(previewGallery, /Pump casing, before and after/);
  assert.match(previewGallery, /gallery-pump-casing-before\.webp/);
  assert.match(previewMachining, /Pump casing, before and after/);
  assert.match(previewMachining, /gallery-pump-casing-before\.webp/);
  for (const file of ["index.html", "gallery.html", "about.html", "services.html", "contact.html"]) {
    assert.equal(readFileSync(join(root, file), "utf8").includes("gallery-pump-casing-before"), false, file);
  }
  for (const token of ["gallery-sample-worn", "gallery-fabrication-", "gallery-flange-", "gallery-housing-", "gallery-ring-", "gallery-drum-", "gallery-pump-casing", "Sample and custom fabrication", "Before - process - after"]) {
    assert.equal(home.includes(token), false, token);
    assert.equal(liveGallery.includes(token), false, token);
  }
  assert.doesNotMatch(preview, /gallery-dynamic-balancing-setup\.webp/);
  assert.doesNotMatch(preview, /Thermal spray on a shaft/);
  assert.doesNotMatch(preview, /Housing bore repair/);
  const visible = preview.replace(/<head[\s\S]*<\/head>/i, "").replace(/Brush plating on a shaft/g, "");
  assert.doesNotMatch(visible, /selective brush plating|brush plating/i);
  assert.match(preview, /sonak\.rockfortmetals\.workers\.dev\/quote/);
  assert.match(preview, /https:\/\/wa\.me\/601174141489/);
  assert.doesNotMatch(preview, /tel:\+60333410644/);
  assert.doesNotMatch(preview, /03-3341 0644/);
  assert.doesNotMatch(preview, /60163513233/);
  assert.match(preview, /shaft-journal-rebuilt-after\.webp/);
  assert.match(preview, /pump-housing-machined-after\.webp/);
  assert.match(script, /shaft-journal-worn-before\.webp/);
  assert.match(script, /pump-impeller-corroded-before\.webp/);
  assert.match(preview, /href="\/preview-thermal-spray-selangor"/);
  assert.match(preview, /href="\/preview-machining-klang"/);
  assert.match(preview, /href="\/preview-dynamic-balancing-klang"/);
  assert.match(preview, /href="\/preview-about"/);
  assert.doesNotMatch(preview, /href="\/about"/);
  assert.match(preview, /href="\/preview-contact"/);
  assert.match(preview, /href="\/preview-guides"/);
  assert.match(css, /max-width:\s*1220px/);
  assert.match(css, /#0f172a/);
  assert.match(css, /#0f766e/);
  assert.match(css, /#0b1320/);
  assert.match(css, /Plus Jakarta Sans/);
  assert.doesNotMatch(preview, /-640\.webp/);
  assert.doesNotMatch(preview, /front-desk\.js/);
  assert.doesNotMatch(preview, /<iframe/);
  assert.doesNotMatch(preview, /<canvas/);
  assert.doesNotMatch(blob, /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
  const banned = new RegExp(
    [
      [104, 118, 111, 102],
      [112, 111, 119, 100, 101, 114],
      [99, 121, 108, 105, 110, 100, 114, 105, 99, 97, 108],
      [99, 110, 99],
      [112, 101, 116, 114, 111, 110, 97, 115],
      [112, 108, 97, 115, 109, 97],
      [104, 97, 114, 100, 32, 99, 104, 114, 111, 109, 101],
    ].map(function (codes) { return String.fromCharCode.apply(null, codes); }).join("|"),
    "i"
  );
  assert.doesNotMatch(blob, banned);
  assert.equal(prepareHtml(preview).includes("front-desk.js"), false);
  assert.equal(home.includes("preview-flagship"), false);
  assert.equal(twin.includes("preview-flagship"), false);
  assert.equal(antropi.includes("preview-flagship"), false);
  assert.equal(sitemap.includes("preview-flagship"), false);
  assert.match(robots, /Disallow:\s*\/preview-flagship/);
});
