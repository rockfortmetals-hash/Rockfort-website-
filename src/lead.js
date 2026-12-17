const REQUIRED = ["name", "company", "problem"];

export function clip(value, max) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? text.slice(0, max).trim() : text;
}

export function emptyLead() {
  return {
    name: "",
    company: "",
    phone: "",
    email: "",
    jobType: "",
    problem: "",
    location: "",
    urgency: "",
    notes: "",
    photos: [],
  };
}

export function leadComplete(lead) {
  return REQUIRED.every((key) => lead[key] && String(lead[key]).trim()) && Boolean(lead.jobType) && Boolean(lead.phone || lead.email);
}

function photoKey(lead) {
  return (lead.photos || [])
    .map((photo) => `${photo.type || ""}:${photo.bytes || 0}:${String(photo.base64 || "").slice(0, 48)}`)
    .join(",");
}

export function fingerprint(lead) {
  const raw = [lead.jobType, lead.name, lead.company, lead.phone, lead.email, lead.problem, lead.location, lead.urgency, lead.notes, photoKey(lead)]
    .map((value) => String(value || "").trim().toLowerCase())
    .join("|");
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash) ^ raw.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

export function normalizeMessages(input) {
  if (!Array.isArray(input)) return { error: "Send the conversation as a list of messages." };
  if (input.length > 30) {
    return { error: "This chat is too long. Please email connect@rockfortindustries.com." };
  }
  const messages = [];
  let total = 0;
  for (const message of input) {
    if (!message || (message.role !== "user" && message.role !== "assistant") || typeof message.content !== "string") {
      return { error: "A message was not valid." };
    }
    const content = message.content.trim();
    if (!content) continue;
    if (content.length > 1500) return { error: "Please keep each message under 1,500 characters." };
    total += content.length;
    if (total > 16000) return { error: "This chat is too long. Please email connect@rockfortindustries.com." };
    messages.push({ role: message.role, content });
  }
  if (!messages.some((message) => message.role === "user")) return { error: "Type a message to start." };
  return { messages };
}

export function cleanPage(page) {
  if (typeof page !== "string") return "";
  const trimmed = page.trim().slice(0, 200);
  if (!trimmed.startsWith("/") || trimmed.includes("://") || trimmed.includes("\\")) return "";
  return trimmed;
}

function oneLine(value) {
  return clip(String(value || "").replace(/[\r\n\t]+/g, " "), 140);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function extension(type) {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/gif") return "gif";
  return "jpg";
}

function isTestLead(lead, transcript) {
  const parts = [lead.name, lead.company, lead.problem, lead.notes, lead.phone, lead.email];
  for (const message of transcript || []) parts.push(message && message.content);
  const blob = parts.join("\n");
  return /\[TEST\]/i.test(blob) || /^TEST\b/i.test(String(lead.name || "").trim());
}

function filled(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text || text === "—" || /^not provided$/i.test(text)) return "";
  return text;
}

export function buildLeadEmail({ to, from, lead, transcript, page, language, receivedAt }) {
  const photos = Array.isArray(lead.photos) ? lead.photos : [];
  const company = filled(lead.company);
  const phone = filled(lead.phone);
  const emailAddress = filled(lead.email);
  const lines = [
    "New quote request — Rockfort Metal Coating",
    `Received: ${receivedAt}`,
    `Page: ${page || "—"}`,
    `Language: ${language === "ms" ? "Bahasa Malaysia" : "English"}`,
    "",
    "READY TO QUOTE",
    `Type: ${lead.jobType || "—"}`,
  ];
  if (company) lines.push(`Company: ${company}`);
  lines.push(`Name: ${lead.name || "—"}`);
  if (phone) lines.push(`Phone: ${phone}`);
  if (emailAddress) lines.push(`Email: ${emailAddress}`);
  lines.push(`Problem: ${lead.problem || "—"}`);
  if (lead.location) lines.push(`Location: ${lead.location}`);
  if (lead.urgency) lines.push(`Urgency: ${lead.urgency}`);
  lines.push(`Photos: ${photos.length ? `${photos.length} attached` : "none"}`);
  if (lead.notes) lines.push(`Later notes: ${lead.notes}`);
  lines.push("", "TRANSCRIPT");
  for (const message of transcript || []) {
    const who = message.role === "user" ? "Visitor" : "Front desk";
    const content = message.content === "[photo]" ? "(photo attached)" : message.content;
    lines.push(`${who}: ${content}`, "");
  }
  lines.push("Prices were not quoted in this chat. The team should price the job.");
  const text = lines.join("\n");
  const jobType = oneLine(String(lead.jobType || "").replace(/\[TEST\]/gi, " ")) || "Job";
  const problem = oneLine(String(lead.problem || "").replace(/\[TEST\]/gi, " ")) || "job not described";
  const companySubject = oneLine(company.replace(/\[TEST\]/gi, " "));
  const testPrefix = isTestLead(lead, transcript) ? "[TEST] " : "";
  const subjectParts = [jobType, problem];
  if (companySubject) subjectParts.push(companySubject);
  const htmlParts = [
    "<!DOCTYPE html><html><body>",
    "<p><strong>READY TO QUOTE</strong></p>",
    `<p><strong>Type:</strong> ${escapeHtml(lead.jobType || "—")}</p>`,
  ];
  if (company) htmlParts.push(`<p><strong>Company:</strong> ${escapeHtml(company)}</p>`);
  htmlParts.push(`<p><strong>Name:</strong> ${escapeHtml(lead.name || "—")}</p>`);
  if (phone) htmlParts.push(`<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>`);
  if (emailAddress) htmlParts.push(`<p><strong>Email:</strong> ${escapeHtml(emailAddress)}</p>`);
  htmlParts.push(`<p><strong>Problem:</strong> ${escapeHtml(lead.problem || "—")}</p>`);
  if (lead.location) htmlParts.push(`<p><strong>Location:</strong> ${escapeHtml(lead.location)}</p>`);
  if (lead.urgency) htmlParts.push(`<p><strong>Urgency:</strong> ${escapeHtml(lead.urgency)}</p>`);
  htmlParts.push(
    `<p><strong>Photos:</strong> ${photos.length ? `${photos.length} attached` : "none"}</p>`,
    "<pre>",
    escapeHtml(text),
    "</pre></body></html>",
  );
  const html = htmlParts.join("");
  const attachments = photos.map((photo, index) => ({
    content: photo.base64,
    filename: `part-${index + 1}.${extension(photo.type)}`,
    type: photo.type || "image/jpeg",
    disposition: "attachment",
  }));
  return {
    to,
    from,
    replyTo: "connect@rockfortindustries.com",
    subject: `${testPrefix}Quote request: ${subjectParts.join(" — ")}`,
    text,
    html,
    attachments,
  };
}
