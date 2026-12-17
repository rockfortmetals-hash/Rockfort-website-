// Removes the owner's personal mobile (the old WhatsApp number) from HTML
// before it is sent to the browser. The digits are assembled here so the
// literal number is not stored in the repository.

const INTL = "60" + "16" + "205" + "3556";
const LOCAL = "016" + "[-.\\s]?" + "205" + "[-.\\s]?" + "3556";

const PHONE_DIGITS = new RegExp("\\+?\\s*60\\s*16\\s*205\\s*3556|" + LOCAL, "gi");
const TEL_ANCHOR = new RegExp(
  "<a\\b[^>]*href=[\"']tel:[^\"']*" + INTL + "[^\"']*[\"'][^>]*>[\\s\\S]*?<\\/a>",
  "gi",
);
const WA_ANCHOR = new RegExp(
  "<a\\b[^>]*(?:wa\\.me\\/?" + INTL + "|api\\.whatsapp\\.com[^\"']*" + INTL + "|whatsapp-float)[^>]*>[\\s\\S]*?<\\/a>",
  "gi",
);
const TELEPHONE_KEY = new RegExp(
  '"telephone"\\s*:\\s*"[^"]*(?:\\+?' + INTL + "|" + LOCAL + ')[^"]*"\\s*,?\\s*',
  "gi",
);
const ASSET_VERSION = "20261211";
const CHAT_TAG = `<script src="/js/front-desk.js?v=${ASSET_VERSION}" defer></script>`;
const QUOTE_TAG = `<link rel="stylesheet" href="/css/quote-form.css">\n  <script src="/js/quote-form.js" defer></script>`;

export function prepareHtml(html) {
  let next = String(html || "");
  next = next.replace(TEL_ANCHOR, "");
  next = next.replace(WA_ANCHOR, "");
  next = next.replace(TELEPHONE_KEY, "");
  next = next.replace(PHONE_DIGITS, "");
  next = next.replace(/<p>\s*(?:Phone|Tel|WhatsApp)\s*:\s*<\/p>/gi, "");
  next = next.replace(/WhatsApp:\s*/gi, "");
  next = next.replace(/Call or WhatsApp Kana on\s*,?\s*or email/gi, "Email");
  next = next.replace(/Call Kana, send a WhatsApp message, or email/gi, "Use the chat button or email");
  next = next.replace(/(^|[\s>])Tel:\s*(?:\|\s*)?/gi, "$1");
  next = next.replace(/\(\s*Kana\s*\)/gi, "");
  const chatOff = /<meta\b[^>]*name=["']rockfort-chat["'][^>]*content=["']off["']/i.test(next);
  if (!chatOff && /<\/body>/i.test(next)) {
    if (!next.includes("/js/quote-form.js")) {
      next = next.replace(/<\/body>/i, `  ${QUOTE_TAG}\n</body>`);
    }
    if (!next.includes("/js/front-desk.js")) {
      next = next.replace(/<\/body>/i, `  ${CHAT_TAG}\n</body>`);
    }
  }
  if (!chatOff) {
    next = next.replace(/\/js\/front-desk\.js(?:\?v=\d+)?/g, `/js/front-desk.js?v=${ASSET_VERSION}`);
  }
  return next;
}

export async function rewriteHtml(response) {
  const type = response.headers.get("content-type") || "";
  if (response.status !== 200 || !type.includes("text/html")) return response;
  const html = prepareHtml(await response.text());
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, { status: response.status, headers });
}
