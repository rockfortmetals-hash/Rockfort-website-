# Rockfort website additions: company profile info + photos

Prepared 15 Dec 2026. For the coding agent. **Hidden preview pages only.**
- Target pages: \`/preview-flagship\` (sample homepage) and \`/preview-about\` (sample About).
- Both must keep \`<meta name="robots" content="noindex, nofollow">\` and stay Disallowed in robots.txt.
- Do NOT touch the live public routes (\`/\`, \`/about\`, others).
- Photos: \`/workspace/rockfort-website-additions/photos/\` (50 JPEGs, long side <= 1600px). Overview: \`contact-sheet.png\`.
- Suggested repo folder: \`public/images/profile/\`.

## Copy style (Kana's instruction)
Visible copy is short, simple lines, a few words each. No long paragraphs and no visible lists of items.
Full detailed lists live ONLY in the hidden SEO section (section 3), for \`<head>\` meta and JSON-LD.

## Hard rules (apply to visible text, alt text, captions, meta and JSON-LD)
- Never mention: HVOF, powder coating, powder fuse / powder fusing, cylindrical grinding, CNC / CNC turning, "shaft alignment".
- No customer names or client logos. "300+ clients served" as a count only.
- No machine sizes, specs or hard size cutoffs (e.g. no "up to 4,000 RPM").
- On-site service name: "On-Site Repair & Mechanical Works".
- Visible text says "on-site plating repair". "Selective brush plating" is allowed only in hidden head/JSON-LD.
- Leave out Chandran's civil/concrete and furnace/refractory work.

---

## 1. /preview-flagship (sample homepage): short and visual

### 1a. Before & After gallery
Placement: extend or follow the existing "Archive / Real workshop restorations" section. Use a swipeable or grid gallery with Before/After pairs first, then single shots. Click to enlarge is optional.

Heading: **Before & After**
Sub-line: **Worn parts, restored.**

| Order | File(s) | Caption (short) |
|---|---|---|
| 1 | gallery-shaft-journal-before.jpg + gallery-shaft-journal-after.jpg | Shaft journal, rebuilt |
| 2 | gallery-housing-plate-before.jpg + gallery-housing-plate-after.jpg | Housing plate, restored |
| 3 | gallery-bearing-flange-before.jpg + gallery-bearing-flange-after.jpg | Bearing flange, renewed |
| 4 | gallery-gear-hubs-before-after.jpg | Gear hubs, before & after |
| 5 | gallery-seal-rings-before-after.jpg | Seal rings, before & after |
| 6 | gallery-bearing-rings-before-after.jpg | Bearing rings, before & after |
| 7 | gallery-coated-sleeves.jpg | Coated sleeves |
| 8 | gallery-babbitt-bearing-halves.jpg | Babbitt bearing halves |
| 9 | gallery-split-bearing-half.jpg | Split bearing halves |
| 10 | gallery-shaft-steps.jpg | Shaft restoration steps |
| 11 | gallery-shaft-journal-coating.jpg | Journal coating |
| 12 | gallery-stainless-spool.jpg | Stainless spool |
| 13 | gallery-shaft-connecting-rod-before.jpg | Connecting rod, before |
| 14 | gallery-housing-bore-work.jpg | Housing bore repair |
| 15 | gallery-impeller-shaft-assembly.jpg | Impeller & shaft assembly |
| 16 | gallery-thermal-spray-shaft.jpg | Thermal spray on a shaft |
| 17 | gallery-dynamic-balancing-setup.jpg | Dynamic balancing |
| 18 | gallery-fan-housing-welding.jpg | Fan housing welding |

Notes:
- The existing archive already shows the pump housing before/after. Don't duplicate it.
- \`gallery-plating-flange-before-after.jpg\` is the same image as \`onsite-6-plating-before-after.jpg\`. Use it once, in the on-site section, captioned "On-site plating repair".
- Pairs: show before and after side by side, or with the existing Before/After compare slider.
- Use lazy loading (\`loading="lazy"\`) and descriptive alt text, e.g. "Worn shaft bearing journal before repair, Rockfort Klang".

### 1b. Promises strip
Placement: a slim horizontal strip under the gallery, or under "How it works". Four short items with simple icons.

Heading: **Our Promise**
- All-in pricing. Zero hidden cost.
- 99% on-time.
- Pick-up & delivery on request.
- After-hours & shutdown support.

### 1c. Clients count
Placement: next to the existing "20+ years in Klang" stats, or inside the promises strip.

- **300+ clients served**

No logos and no names.

### 1d. Optional hero/visual image
- \`cover-polished-shaft.jpg\`: polished shaft from the profile cover. Use it only if the homepage needs a new visual. Don't replace the current hero without approval.

---

## 2. /preview-about (sample About)

### 2a. Who we are (short add-on under the story)
The vision and mission are already on the page. Add one line:
- **One workshop. Every repair.**

Optional line:
- **Facility visits by appointment.**

### 2b. Industries served (merge with the existing list)
Keep the existing six industries. Add the profile's extra ones as short chips/tiles, with no descriptions:
Existing: Electric Motor Overhaul & Rewind Workshops · Industrial Pump Overhaul & Fluid Handling · Gearbox & Power Transmission Specialists · Heavy Manufacturing & M&E Plant Maintenance · Oil & Gas & Marine · Food & Beverage Processing
Add from profile: **Engineering Vendors** · **Power Plants** · **Shipyards**
("Manufacturers" is already covered by Heavy Manufacturing, and Food Industry by Food & Beverage.)

### 2c. Guarantees & maintenance
Heading: **Why Choose Rockfort**
Short lines:
- All-in pricing. Zero hidden cost.
- Money-back guarantee on turnkey projects.
- 99% on-time.
- Shutdown & after-hours support.
- Pick-up & delivery on request.
- **We put you first.**

If the homepage strip already carries the promises, the About page can show the full set, including the money-back guarantee and "We put you first".

### 2d. Service advantages (short lines under each existing capability)
Keep each to 2–3 short lines.

**Thermal Spray & Metalizing**
- Back to OEM size.
- Protective layer. Longer life.
- Repair, don't replace.

**Dynamic Balancing**
- Smoother running.
- Less vibration.
- Longer bearing life.

**Fabrication & Specialist Welding**
- Built from your drawing or sample.
- TIG, MIG & arc welding.
- No minimum order.

**Protective Coating** (optional; profile page 8 "Industrial Coating")
- Fights wear & erosion.
- Handles high heat.
- Longer service life.
Photos: coated-impeller.jpg, coating-*.jpg. Don't call it "Industrial Coating" if that could be confused with banned coating terms. "Protective Coating" is safe.

### 2e. On-Site Repair & Mechanical Works: scope summary
Heading: **On-Site Repair & Mechanical Works**
Short lines:
- Repairs at your plant.
- Shafts & rotors, plated on site.
- Pumps, blowers & gearboxes.
- Welding when needed.
- Laser alignment for pump & motor installs.
- CIDB-certified team.
- Shutdown & after-hours support.

Photos (already blurred): onsite-1-pump-team.jpg, onsite-2-blower.jpg, onsite-3-blower.jpg, onsite-4-seal-air-fan.jpg, onsite-5-plating-in-progress.jpg, onsite-6-plating-before-after.jpg, onsite-7-marine-team.jpg.
Captions: "On-site plating repair", "On-site pump work", "Blower servicing", "Seal air fan service", "Marine on-site team".

### 2f. Team
Heading: **Our Team**

Key positions (name cards with initials are fine; the profile has no portraits):
| Name | Position |
|---|---|
| Perumal Kaliaperumal | Founder & Director |
| Kanapathy Perumal | General Manager |
| Rul Adha | Lead Sales Engineer |
| Imran Aiman | Sales & Marketing |
| Dwayne Donovan | Consultant |
| Chandran | Head of On-Site Works |

Short lines under the cards:
- **20 people. One team.**
- **20+ years of experience.**
- Machinists, spray specialists, welders & coating technicians.
- On-site maintenance team.

### 2g. More workshop photos
Placement: a photo strip or grid on the About page.
| File | Caption |
|---|---|
| thermal-spray-welder-in-housing.jpg | Thermal spray in a housing |
| thermal-spray-flange-bore.jpg | Flange bore spray |
| thermal-spray-shaft-journal.jpg | Shaft journal spray |
| thermal-spray-sparks.jpg | Metal spray in action |
| dynamic-balancing-instrument.jpg | Balancing check |
| fabrication-welding-fan-housing.jpg | Fan housing welding |
| fabrication-impeller-grinding.jpg | Impeller finishing |
| welding-sparks-flange.jpg | Flange welding |
| welding-red-coverall.jpg | Welding repair |
| welding-impeller-helmet.jpg | Impeller welding |
| welding-machine-work.jpg | Machine welding |
| fabrication-gearbox-inspection.jpg | Gearbox inspection |
| coated-impeller.jpg | Coated impeller |
| coating-pump-casing-front.jpg | Coated pump casing |
| coating-pump-casing-open.jpg | Coated casing bore |
| coating-impeller-standing.jpg | Coated impeller |
| coating-impeller-top.jpg | Coated impeller, top view |
| coating-impeller-side-blue.jpg | Coated impeller, side view |
| coating-impeller-edge.jpg | Coated impeller edge |
| coating-pump-assembly-work.jpg | Pump assembly coating |

### 2h. Contact add-on
- **Facility visits by appointment.**

---

## 3. Hidden SEO only (\`<head>\` meta keywords/description and JSON-LD). Never visible on the page.

Use these as \`knowsAbout\` / \`hasOfferCatalog\` items in JSON-LD, and as Google Ads keywords and ad copy. Don't render them as page sections.

**Thermal spray materials:** aluminium, babbitt (white metal), stainless steel, aluminium bronze, Inconel, cast iron, copper alloys, nickel alloys, molybdenum, Hastelloy, carbon steel, chrome steel, brass.

**Thermal spray applications:** repair of damaged or applied layers; restoring worn components to OEM specification and size; protective coating to extend life span and durability; cost saving versus new parts and long order queues. Journals, seal seats, housing bores, flange bores.

**Dynamic balancing components:** rotor and impeller, mechanical turbines, electrical motor rotor shaft, pump rotor shaft, impellers, induced draft (ID) fans, turbines.

**Fabrication & welding:** metal and non-metal parts fabrication and welding based on sample or engineering drawing; shaft impeller; mechanical gears; mechanical parts; welding methods TIG, MIG, arc welding.

**Coating:** impeller coating, pump casing coating, internal pipe coating; benefits: protective layer over the component, resistance against erosion and high temperature, prolonged life span and serviceability.

**On-Site Repair & Mechanical Works scope:**
- Pumps, blowers & gearboxes: pump servicing and installation; air blower (trilobe) servicing; gearbox inspection and servicing; bearing, mechanical seal and oil seal replacement.
- Motors & hydraulics: motor-gearbox servicing; hydraulic pump and valve servicing; hydraulic hose replacement.
- Conveyors & rotary equipment: conveyor and belt replacement; roller repair and replacement; rotary valve servicing.
- Plant equipment: dust collector and ducting repair; vacuum pump servicing; cooling tower fan and fins repair.
- On-site welding & fabrication: vessel and flange weld repair (TIG, MIG); SS tank, pipework and structural fabrication.
- Also available: on-site shaft, hydraulic shaft and rotor repair by plating (selective brush plating repair); On-Site Laser Alignment for Pump & Motor Installation; epoxy lining for chemical sumps; plant shutdown maintenance and inspection.
- CIDB-certified on-site team; shutdown and after-hours support; 25+ years of plant maintenance experience.

**Company / trust:** founded 2003, Klang, Selangor; 20 employees; 300+ clients served; 20+ years combined industry experience; all-in pricing with zero hidden cost; money-back guarantee for turnkey projects; 99% on-time performance; after-hours / shutdown project support; pick-up / delivery support upon request; facility visits by appointment; one-stop solution centre.

**Industries:** engineering vendors, manufacturers, oil and gas, power plant, shipyard industry, food industry, motor rewind workshops, pump overhaul, gearbox specialists, plant maintenance.

**Team roles (JSON-LD employee, optional):** Founder & Director, General Manager, Lead Sales Engineer, Sales & Marketing, Consultant, Head of On-Site Works; skilled machinist, spray specialist, coating technician, welder & balancing specialist, on-site maintenance team.

Left out on purpose: the profile's RPM figure, "Powder Fusing / Powder fuse", client logos and names, and the profile mobile number.

---

## 4. Photo notes
- All faces are blurred except Chandran (onsite-1) and the two centre men in the tug boat photo (onsite-7).
- PhotoRoom watermarks were removed from gallery-gear-hubs-before-after.jpg, gallery-seal-rings-before-after.jpg and gallery-split-bearing-half.jpg.
- Third-party spice-brand text on a cardboard box in coating-pump-assembly-work.jpg is blurred.
- Wall signs were cropped out of coating-impeller-standing.jpg.
- Page 12 (client logos) was skipped entirely.
