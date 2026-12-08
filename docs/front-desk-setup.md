# Front desk chat — setup before it can go live

The chat widget and `/api/chat` are in this repo. Merging to `main` lets Cloudflare Workers Builds deploy them to the existing **`rockfort-metals`** Worker. Do not rename that Worker. Do not deploy or change **`rockfort-metal-coating`** or **`rockfort-website`**. Do not change DNS. Titan email must keep receiving mail for `rockfortindustries.com`.

Nothing in this list belongs in git.

## What the visitor is asked

The panel opens with a short welcome in English or Bahasa Malaysia. A camera button on the message box opens the phone camera or the photo gallery (`accept="image/*"`, no forced camera capture). Up to 3 photos. Photos are optional.

The first question is one tap: **Repair**, **Fabricate**, or **Service**. In Bahasa Malaysia the buttons are **Baiki**, **Fabrikasi**, and **Servis**. The visitor can type instead of tapping. A typed "repair", "fabricate", "service", or the Bahasa word is saved as the same three types.

Then:

1. The part or problem, in one line. This is skipped when the visitor already described it.
2. Name and company, in one question. The company is required.
3. A phone number or an email address.

Location and how soon the job is needed are saved only when the visitor mentions them. The chat does not ask for those, and it never asks anyone to describe a photo in words.

As soon as the type, the problem, the company, the name, and a phone or email are known, the Worker emails the lead and the visitor sees "Thanks, we'll contact you shortly." The subject and the body both show Repair, Fabricate, or Service. Service answers stay within 2 or 3 sentences.

A message that contains `[TEST]` is still delivered. The subject starts with `[TEST]` so a practice lead is easy to spot.

Every page load starts a new chat. The script does not read or write the conversation, the lead, or the photos in `sessionStorage` or `localStorage`. Opening the page deletes any chat left there by an older version. The header has a New chat button that clears the current conversation and its photos.

## How photos reach the email

The browser draws each photo onto a canvas, limits the long edge to about 1,280 pixels, and encodes JPEG at quality 0.7 before upload. That also drops camera metadata. The Worker then checks the bytes: JPEG, PNG, GIF, or WebP only, at most 3 photos, about 1.2 MB each and about 3 MB together. Anything else is refused.

Photos travel inside `POST /api/chat`, so the same Turnstile check and the same `CHAT_RATE_LIMIT` cover them. They are not saved to the website, R2, KV, or any public URL. Nothing is added to `wrangler.jsonc` for this.

Cloudflare Email Sending accepts file attachments on the `EMAIL` binding (`send_email` in `wrangler.jsonc`). When the lead is complete, the Worker calls `env.EMAIL.send` with those photos in `attachments` (`disposition: "attachment"`, base64 content). The message also has a plain-text body and an HTML body. Both show the type (Repair, Fabricate, or Service), company, name, phone, email, and problem. The private inbox is still the secret `LEAD_EMAIL`. The local capture sink keeps that same message, including the attachments, in memory only at `http://127.0.0.1:8787/api/dev/lead-preview`.

A completed lead looks like this (`To` here is the local stand-in, not the private inbox):

```
Subject: Quote request: Repair — Worn pump shaft — Delta Pumps Sdn Bhd

READY TO QUOTE
Type: Repair
Company: Delta Pumps Sdn Bhd
Name: Amir
Phone: 012-345 6789
Email: not provided
Problem: Worn pump shaft, need metal spray
Photos: 1 attached
```

The photo is a real email attachment named `part-1.jpg`, not a public link.

## 1. Private lead inbox

The address that receives quote emails is the secret `LEAD_EMAIL`. It is the private inbox named in the project brief. Do not write it into HTML, client JavaScript, `wrangler.jsonc`, or any file the site serves.

```bash
npx wrangler secret put LEAD_EMAIL
```

Paste the inbox when prompted. Wrangler does not put the value in the repo.

## 2. Sender address

`LEAD_FROM` is already set in `wrangler.jsonc` to `quotes@rockfortindustries.com`. That is the From address on the company domain, not the private inbox. Change it only if Email Sending is onboarded on a different address:

```bash
# optional, only if quotes@ should not be the sender
npx wrangler secret put LEAD_FROM
```

Replies are directed to the public address `connect@rockfortindustries.com`, which is already on the website.

## 3. Email Sending, without touching Titan

Use **Email Sending**. Do **not** enable **Email Routing** on `rockfortindustries.com`. Routing replaces the domain MX records and would stop Titan.

1. In the Cloudflare dashboard open **Compute → Email Service → Email Sending**.
2. Onboard `rockfortindustries.com` only if the wizard’s DNS preview does **not** delete or replace the existing Titan MX records. Email Sending should add records on the `cf-bounce` subdomain, plus SPF/DKIM (and DMARC if the zone does not already have them). If the preview wants to change the live MX, cancel.
3. Keep any existing SPF `include` for Titan and add Cloudflare’s include beside it, rather than replacing the record.
4. If the account is on the Workers Free plan, arbitrary recipients are blocked. Add the private inbox as a **verified destination address** (account level). A verification message is sent to that inbox. Do not click **Onboard domain** inside Email Routing.

The Worker sends with the `EMAIL` binding (`send_email` in `wrangler.jsonc`). No destination address is stored in the config, because that would commit the private inbox.

## 4. Workers AI

`wrangler.jsonc` binds Workers AI as `AI`. The model is `@cf/google/gemma-4-26b-a4b-it`. No extra secret is required for the binding. The scripted front desk answers from the published site text if the model errors, and it replaces any reply that invents a price.

`npm run dev` uses `wrangler.local.jsonc`, which omits the AI binding because Workers AI has no offline simulator. `.dev.vars` sets `ASSISTANT_MODE=scripted`, so the local demo uses the same published facts and lead rules. Do not set `ASSISTANT_MODE` on the production Worker. A logged-in `npx wrangler dev` against `wrangler.jsonc` calls Workers AI for questions and falls back to the scripted desk if the model fails.

## 5. Turnstile

1. Create a Turnstile widget (Managed or Invisible) for:
   - `rockfortindustries.com`
   - `www.rockfortindustries.com`
   - `rockfort-metals.rockfortmetals.workers.dev`
   - `localhost` only if you want local checks against the real widget

The Worker does not send `remoteip` to Siteverify. iPhone Safari can solve the widget on a different address (Private Relay, Hide IP, or IPv6) than the address on the chat request. Binding those addresses rejects a token the widget already marked Success. After a token passes, the Worker sets a first-party `rf_desk` cookie for 10 minutes so later messages and photo uploads are not a second use of that token. Retry resets the widget with `turnstile.reset` and waits for a new token. Quick replies wait for the token instead of starting a second challenge.
2. Invisible mode needs the Turnstile privacy-policy link. The widget footer already has it.
3. Store the keys:

```bash
npx wrangler secret put TURNSTILE_SECRET
npx wrangler secret put TURNSTILE_SITEKEY
```

`TURNSTILE_SITEKEY` is public by design (the browser has to see it). It is still set as a secret so the test keys are not committed. Optional:

```bash
npx wrangler secret put TURNSTILE_HOSTNAMES
```

Use a comma-separated list if you need an extra host. The Worker already allows `rockfortindustries.com`, `www.rockfortindustries.com`, and `rockfort-metals.rockfortmetals.workers.dev`. Do not include `localhost` in production.

Until `TURNSTILE_SECRET` is set, `/api/chat` refuses requests that are not from localhost.

## 6. Rate limit

`CHAT_RATE_LIMIT` allows 30 chat requests per minute per IP, per Cloudflare location. The namespace id is `482173`. Visitors also cannot send more than 30 messages, or more than 1,500 characters in one message.

## 7. What not to run

Do not `wrangler deploy` from a laptop unless you intend to publish `rockfort-metals`. Workers Builds does that from `main`. Preview builds of other branches fail today; that is an existing project setting.

## Local demo

`.dev.vars` is gitignored. For this checkout it points `LEAD_EMAIL` at `lead-inbox@example.test`, turns on `LEAD_SINK=capture`, and uses Turnstile’s always-pass test keys. A completed lead is kept in memory and shown only at `http://127.0.0.1:8787/api/dev/lead-preview`. That route does not exist on the public hostname.
