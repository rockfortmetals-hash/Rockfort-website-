# Rockfort Metal Coating – New Website

A clean, SEO-friendly static website based on the existing rockfortindustries.com site and company details.

## Pages
- index.html – Homepage
- about.html – Company overview
- services.html – Detailed services (including fabrication & machining)
- gallery.html – Before and after repairs, fabrication, and workshop photos
- contact.html – Contact details

## How to use
1. Download the entire `rockfort-new-website` folder.
2. Upload it to any web host (or open index.html locally to preview).
3. Project photos are WebP files in `images/projects/` and are shown on the homepage and gallery.
4. Later, this content can be migrated into WordPress if preferred.

All content is ready to copy-paste into your current WordPress site as well.

## Front desk chat
Visitors ask questions and leave a quote in the chat button, which is added to every page with:

```html
<script src="/js/front-desk.js" defer></script>
```

The same line is in `partials/front-desk.html`. The Worker injects it when a page does not have it, including the SEO landing pages, and strips old direct-message buttons. The chat can take up to 3 photos from the camera button, then asks Repair, Fabricate, or Service, the problem, the name and company, and a phone or email. A refreshed page starts a new chat. Run `npm test` and `npm run dev` locally. The inbox, Turnstile keys, and Email Sending steps are in `docs/front-desk-setup.md`. Do not commit secrets.