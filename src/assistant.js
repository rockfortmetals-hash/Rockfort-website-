import { KNOWLEDGE, PUBLIC_EMAIL } from "./knowledge.js";
import { clip, emptyLead, leadComplete } from "./lead.js";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const BANNED_INBOX = "rockfortmetals" + "@" + "gmail.com";
const PHONE_DIGITS = new RegExp("\\+?\\s*60\\s*16\\s*205\\s*3556|016" + "[-.\\s]?" + "205" + "[-.\\s]?" + "3556", "i");
const PRICE = /\b(rm|myr|usd|sgd)\s*\d|\b\d[\d,]*\s*(rm|ringgit|myr)\b|\$\s*\d|\bprice is\b|\bcosts?\s+\d/i;
const JOB = /shaft|pump|impeller|rotor|bearing|journal|housing|\bfan\b|turbine|weld|\baci\b|\bpam\b|kipas|galas|haus|rosak|worn|scor(?:e|ed)|crack|rebuild|repair|babbitt|coupling|flange|strainer|kimpal/i;

const ASK = [
  ["type", /what do you need\??|apa yang anda perlukan\??/i],
  ["problem", /part or problem, in one line\??|komponen, dalam satu baris\??|what'?s the problem\??|apa masalahnya\??/i],
  ["identity", /your name and company\??|nama dan syarikat\??/i],
  ["contact", /phone or email\??|telefon atau e-mel\??/i],
];

const CHOICES = {
  en: ["Repair", "Fabricate", "Service"],
  ms: ["Baiki", "Fabrikasi", "Servis"],
};

const COPY = {
  en: {
    type: "What do you need?",
    problem: "Part or problem, in one line?",
    identity: "Your name and company?",
    contact: "Phone or email?",
    thanks: "Thanks, we'll contact you shortly.",
    price: "We do not publish prices. The workshop will quote once they know the part and the job.",
    unknown: "I can only answer from the services published on this site. The workshop can confirm anything else when they quote.",
    already: "This request is already with the workshop. Send a correction if something changed.",
    mailFail: `The workshop inbox could not take this automatically. Please email ${PUBLIC_EMAIL}.`,
  },
  ms: {
    type: "Apa yang anda perlukan?",
    problem: "Komponen, dalam satu baris?",
    identity: "Nama dan syarikat?",
    contact: "Telefon atau e-mel?",
    thanks: "Terima kasih. Kami akan hubungi anda sebentar lagi.",
    price: "Kami tidak umumkan harga. Bengkel akan beri sebut harga selepas tahu komponen dan kerja yang diperlukan.",
    unknown: "Saya hanya boleh jawab berdasarkan servis yang disiarkan di laman ini. Bengkel boleh sahkan perkara lain semasa sebut harga.",
    already: "Permintaan ini sudah ada pada bengkel. Taip pembetulan jika ada yang berubah.",
    mailFail: `Peti e-mel bengkel tidak dapat terima ini secara automatik. Sila e-mel ${PUBLIC_EMAIL}.`,
  },
};

const TOPICS = [
  {
    id: "chrome",
    test: /hard chrome|brush plat|saduran krom|krom keras/i,
    en: "Hard chrome and brush plating are not on the published service list. The workshop publishes thermal spray, dynamic balancing, fabrication and machining, and industrial coating. The team can confirm the right process when they quote.",
    ms: "Saduran krom keras dan brush plating tiada dalam senarai servis yang disiarkan. Servis yang disiarkan ialah semburan haba, pengimbangan dinamik, fabrikasi dan pemesinan, serta salutan industri. Pasukan boleh sahkan proses yang sesuai semasa sebut harga.",
  },
  {
    id: "cert",
    test: /certif|iso\b|warranty|jaminan/i,
    en: "Certifications, ISO, and warranties are not published on the site. The workshop can discuss them when they quote.",
    ms: "Pensijilan, ISO, dan jaminan tidak disiarkan di laman ini. Bengkel boleh bincangkannya semasa sebut harga.",
  },
  {
    id: "balancing",
    test: /dynamic balanc|pengimbang|balancing/i,
    en: "Dynamic balancing covers rotating parts up to 4,000 RPM, including rotors, impellers, shafts, and ID fans. It improves running conditions, performance, and service life.",
    ms: "Pengimbangan dinamik dibuat untuk komponen berputar sehingga 4,000 RPM, termasuk rotor, impeller, aci, dan kipas ID. Ia memperbaiki keadaan jalan, prestasi, dan jangka hayat.",
  },
  {
    id: "thermal",
    test: /thermal spray|metal spray|semburan haba|semburan logam/i,
    en: "Yes. Thermal spray, also called metal spray, restores a damaged part or applies a protective layer. Shaft journals are rebuilt by metal spray and then precision-ground in the Klang workshop.",
    ms: "Boleh. Semburan haba, atau metal spray, membaiki komponen yang rosak atau mengenakan lapisan pelindung. Jurnal aci dibina semula dengan metal spray, kemudian dikisar tepat di bengkel Klang.",
  },
  {
    id: "coating",
    test: /industrial coating|ceramic coating|impeller coating|salutan|pump casing/i,
    en: "Industrial coating rebuilds and protects parts against erosion and corrosion. Typical jobs are impeller coating, pump casings, and internal pipes.",
    ms: "Salutan industri membina semula dan melindungi komponen daripada hakisan dan kakisan. Kerja biasa ialah salutan impeller, selongsong pam, dan paip dalaman.",
  },
  {
    id: "fabrication",
    test: /fabricat|machining|kimpalan|fabrikasi|welding|\blathe\b|milling/i,
    en: "Fabrication and machining are done in-house from drawings or samples, with lathe and milling. Welding methods are MIG, TIG, ARC, and powder fusing. Suitable jobs have no minimum order quantity.",
    ms: "Fabrikasi dan pemesinan dibuat sendiri daripada lukisan atau sampel, dengan mesin larik dan pemesinan. Kimpalan: MIG, TIG, ARC, dan powder fusing. Kerja yang sesuai tiada kuantiti pesanan minimum.",
  },
  {
    id: "onsite",
    test: /on-?site|di tapak|site visit/i,
    en: "The gallery shows on-site work, including a stainless steel strainer basket fabricated and installed on site. A visit is confirmed when the workshop quotes.",
    ms: "Galeri menunjukkan kerja di tapak, termasuk bakul penapis keluli tahan karat yang difabrikasi dan dipasang di tapak. Lawatan disahkan semasa bengkel memberi sebut harga.",
  },
  {
    id: "materials",
    test: /inconel|hastelloy|babbitt|what material|bahan apa/i,
    en: "Published materials include carbon steel, aluminium, stainless steel, bronze, Inconel, Babbitt, nickel alloys, and Hastelloy. Other materials are used when they suit the part.",
    ms: "Bahan yang disiarkan termasuk keluli karbon, aluminium, keluli tahan karat, gangsa, Inconel, Babbitt, aloi nikel, dan Hastelloy. Bahan lain digunakan jika sesuai dengan komponen.",
  },
  {
    id: "industries",
    test: /which industr|industries|oil & gas|marine|food industry|sektor/i,
    en: "Published industries include general engineering, power plants, shipyard and marine, food, oil and gas, and water and waste. The homepage also mentions Siemens among more than 300 clients.",
    ms: "Industri yang disiarkan termasuk kejuruteraan am, loji kuasa, limbungan dan marin, makanan, minyak dan gas, serta air dan sisa. Laman utama juga menyebut Siemens antara lebih 300 pelanggan.",
  },
  {
    id: "location",
    test: /where are you|your address|alamat|lokasi bengkel|where is the workshop/i,
    en: `The only workshop is Rockfort Metal Coating Sdn Bhd, No.11, Kawasan Perindustrian Sungai Rasau, Jalan 39/16, Off Connaught Bridge, 41300 Klang, Selangor, Malaysia. The public email is ${PUBLIC_EMAIL}. For a quote, use Snap & Quote Now on the website. There are no other branches.`,
    ms: `Bengkel Rockfort Metal Coating Sdn Bhd ada di No.11, Kawasan Perindustrian Sungai Rasau, Jalan 39/16, Off Connaught Bridge, 41300 Klang, Selangor, Malaysia. E-mel awam ialah ${PUBLIC_EMAIL}.`,
  },
  {
    id: "hours",
    test: /after-?hours|working hours|waktu bekerja|shutdown support|sokongan shutdown/i,
    en: "The workshop is open Monday to Friday, 08:00 to 17:00, and Saturday, 08:00 to 14:00. Sunday is closed. After-hours and shutdown support are offered when a stoppage cannot wait.",
    ms: "Bengkel dibuka Isnin hingga Jumaat, 08:00 hingga 17:00, dan Sabtu, 08:00 hingga 14:00. Ahad tutup. Sokongan luar waktu dan shutdown ditawarkan apabila henti kerja tidak boleh tunggu.",
  },
  {
    id: "about",
    test: /who are you|about the company|tentang syarikat|founded|ditubuhkan/i,
    en: "Rockfort Metal Coating Sdn Bhd was founded in 2003 in Sungai Rasau Industrial Park, Klang. The site describes a team of about 20 people and a one-stop workshop for repair, rebuild, balancing, and coating.",
    ms: "Rockfort Metal Coating Sdn Bhd ditubuhkan pada 2003 di Taman Perindustrian Sungai Rasau, Klang. Laman ini menerangkan pasukan kira-kira 20 orang dan bengkel sehenti untuk baiki, bina semula, pengimbangan, dan salutan.",
  },
  {
    id: "leadtime",
    test: /lead time|how long|berapa lama|masa siap/i,
    en: "A lead time is not published. The workshop will say what is possible when they quote.",
    ms: "Tempoh siap tidak disiarkan. Bengkel akan beritahu apa yang mungkin semasa sebut harga.",
  },
  {
    id: "minimum",
    test: /minimum order|kuantiti minimum/i,
    en: "The fabrication page says there is no minimum order quantity for suitable jobs. The workshop can confirm a job when they quote.",
    ms: "Halaman fabrikasi menyatakan tiada kuantiti pesanan minimum untuk kerja yang sesuai. Bengkel boleh sahkan kerja itu semasa sebut harga.",
  },
];

function copy(lang) {
  return COPY[lang] || COPY.en;
}

export function resolveLanguage(messages, preference) {
  if (preference === "en" || preference === "ms") return preference;
  let language = "en";
  const malay = /\b(saya|anda|boleh|harga|sebut|bengkel|pam|aci|segera|lokasi|syarikat|tolong|berapa|tak|tidak|sila|macam|mana|servis|nak|perlu|rosak|haus|hantar|bahan)\b/gi;
  for (const message of messages) {
    if (message.role !== "user") continue;
    const hits = message.content.match(malay);
    if (hits && hits.length >= 2) language = "ms";
  }
  return language;
}

function isQuestion(text) {
  return /\?|\b(what|how|can you|do you|where|when|why|which|who|berapa|boleh|adakah|apakah|di mana|macam mana)\b/i.test(text);
}

function priceIntent(text) {
  return /\b(how much|price|prices|quotation|cost|harga|sebut harga|berapa)\b/i.test(text);
}

function isPhotoOnly(text) {
  return /^\[photo\]$/i.test(String(text || "").trim());
}

function findEmail(text) {
  const match = String(text || "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match ? match[0] : "";
}

function findPhone(text) {
  const match = String(text || "").match(/\+?\d[\d\s\-()]{7,18}/);
  if (!match) return "";
  const digits = match[0].replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  return match[0].trim();
}

function stripPriceTail(text) {
  return String(text || "").replace(/\s*(how much[\s\S]*|what(?:'s| is) the (?:price|cost)[\s\S]*|berapa[\s\S]*)$/i, "").trim();
}

function tidy(value) {
  return String(value || "")
    .replace(/\b(?:phone|tel|call|email|e-mel|telefon)\b[\s\S]*$/i, "")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function usable(value, max) {
  const text = clip(tidy(value), max);
  if (text.length < 2 || !/[A-Za-z]/.test(text)) return "";
  return text;
}

export function detectAskedField(content) {
  let found = null;
  let at = -1;
  for (const [field, pattern] of ASK) {
    const match = String(content || "").match(pattern);
    if (match && match.index >= at) {
      at = match.index;
      found = field;
    }
  }
  return found;
}

function firstSentences(text, max) {
  const source = String(text || "").trim();
  const parts = source.match(/[^.!?]+[.!?]+/g);
  if (!parts || parts.length <= max) return source;
  return parts.slice(0, max).join("").trim();
}

function answerQuestion(text, lang) {
  if (priceIntent(text)) return copy(lang).price;
  for (const topic of TOPICS) {
    if (topic.test.test(text)) return firstSentences(topic[lang] || topic.en, 3);
  }
  return "";
}

function looksLikeJob(text) {
  if (isPhotoOnly(text)) return false;
  const cleaned = stripPriceTail(text).trim();
  if (cleaned.length < 8) return false;
  if (JOB.test(cleaned)) return true;
  if (!isQuestion(text) && cleaned.split(/\s+/).length >= 4 && !splitIdentity(cleaned)) return true;
  return false;
}

function splitIdentity(text) {
  let raw = tidy(String(text || "").replace(/^(?:i am|i'm|im|my name is|this is|nama saya|saya)\s+/i, ""));
  if (!raw) return null;
  const labelled = raw.match(/^(.*?)\s*(?:,|\s)\s*(?:company|syarikat)\s*[:\-]?\s*(.+)$/i);
  if (labelled) {
    const name = usable(labelled[1], 80);
    const company = usable(labelled[2], 120);
    if (name && company) return { name, company };
  }
  const from = raw.match(/^(.*?)\s+(?:from|dari)\s+([^,\n;]+)/i);
  if (from && !JOB.test(from[1]) && tidy(from[1]).split(/\s+/).length <= 5) {
    const name = usable(from[1], 80);
    const company = usable(from[2], 120);
    if (name && company) return { name, company };
  }
  const pieces = raw.split(/\s*(?:,|\/|\||\s[-–—]\s)\s*/).map((part) => usable(part, 120)).filter(Boolean);
  if (pieces.length >= 2) {
    const companyParts = pieces.slice(1).filter((part) => !findPhone(part) && !findEmail(part));
    const name = usable(pieces[0], 80);
    const company = usable(companyParts.join(", "), 120);
    if (name && company) return { name, company };
  }
  const suffix = raw.match(/^(.*?)\s+((?:\S+\s+){0,8}(?:sdn\.?\s*bhd|sdn\b|bhd\b|ltd|limited|inc\b|pte\b|plc\b|enterprise|industries|engineering)\b[\s\S]*)$/i);
  if (suffix && tidy(suffix[1]).split(/\s+/).length <= 4) {
    const name = usable(suffix[1], 80);
    const company = usable(suffix[2], 120);
    if (name && company && !JOB.test(name)) return { name, company };
  }
  return null;
}

function looksExplicitIdentity(text) {
  return /\b(my name is|i'm|i am|\bim\b|nama saya|syarikat|company name|company is)\b/i.test(text);
}

function applyIdentity(lead, text) {
  const split = splitIdentity(text);
  if (split) {
    lead.name = split.name;
    lead.company = split.company;
    return;
  }
  const value = usable(text, 120);
  if (!value || isQuestion(text)) return;
  if (lead.name && !lead.company) {
    lead.company = value;
    return;
  }
  if (!lead.name && !/\s/.test(value)) lead.name = value;
}

function applyContact(lead, text) {
  const email = findEmail(text);
  const phone = findPhone(text);
  if (email) lead.email = email;
  if (phone) lead.phone = phone;
}

function jobTypeFromText(text) {
  const trimmed = String(text || "").trim();
  const exact = {
    repair: "Repair",
    baiki: "Repair",
    fabricate: "Fabricate",
    fabrication: "Fabricate",
    fabrikasi: "Fabricate",
    service: "Service",
    servis: "Service",
  }[trimmed.toLowerCase()];
  if (exact) return exact;
  const rules = [
    ["Fabricate", /\b(fabricat\w*|fabrikasi|machining|kimpalan)\b/i],
    ["Service", /\b(services?|servis|balancing|pengimbangan)\b/i],
    ["Repair", /\b(repairs?|baiki|rebuild)\b/i],
  ];
  let found = "";
  let at = Number.POSITIVE_INFINITY;
  for (const [type, pattern] of rules) {
    const match = trimmed.match(pattern);
    if (match && match.index < at) {
      at = match.index;
      found = type;
    }
  }
  return found;
}

function applyJobType(lead, text) {
  if (lead.jobType) return;
  const type = jobTypeFromText(text);
  if (type) lead.jobType = type;
}

function applyProblem(lead, text) {
  if (isPhotoOnly(text)) return;
  const cleaned = clip(stripPriceTail(text), 300);
  if (cleaned.length < 2) return;
  if (!looksLikeJob(text)) return;
  lead.problem = cleaned;
}

function extractLocation(text) {
  const match = String(text || "").match(/\b(?:located(?:\s+at|\s+in)?|location\s*[:\-]|lokasi\s*[:\-]?|in|at|near|di)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,3})/);
  if (!match) return "";
  const place = match[1].trim();
  if (/^(the|this|that|and|for|with|your|from|near)$/i.test(place)) return "";
  if (/rockfort|sungai rasau/i.test(place)) return "";
  return clip(place, 80);
}

function extractUrgency(text) {
  const match = String(text || "").match(/\b(shutdown(?:\s+this\s+\w+)?|shut-down|urgent(?:ly)?|asap|emergency|segera|esok|hari ini|tomorrow|this week|next week|(?:this|next|on)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i);
  return match ? clip(match[1], 80) : "";
}

function absorbDetails(lead, text) {
  if (!lead.email) {
    const email = findEmail(text);
    if (email) lead.email = email;
  }
  if (!lead.phone) {
    const phone = findPhone(text);
    if (phone) lead.phone = phone;
  }
  if (!lead.location) {
    const location = extractLocation(text);
    if (location) lead.location = location;
  }
  if (!lead.urgency) {
    const urgency = extractUrgency(text);
    if (urgency) lead.urgency = urgency;
  }
}

export function reconstructLead(messages) {
  const lead = emptyLead();
  let pending = null;
  for (const message of messages) {
    if (message.role === "assistant") {
      pending = detectAskedField(message.content);
      continue;
    }
    if (message.role !== "user") continue;
    const text = message.content.trim();
    if (!text || isPhotoOnly(text)) {
      pending = null;
      continue;
    }
    const wasComplete = leadComplete(lead);
    applyJobType(lead, text);
    if (pending === "identity") applyIdentity(lead, text);
    else if (pending === "contact") applyContact(lead, text);
    else if (pending === "problem" || !lead.problem) applyProblem(lead, text);
    if ((!lead.name || !lead.company) && pending !== "identity" && looksExplicitIdentity(text)) applyIdentity(lead, text);
    absorbDetails(lead, text);
    if (wasComplete) {
      const extra = clip(stripPriceTail(text), 300);
      if (extra) lead.notes = clip(lead.notes ? `${lead.notes}\n${extra}` : extra, 800);
    }
    pending = null;
  }
  return lead;
}

function nextQuestion(lead, lang) {
  const text = copy(lang);
  if (!lead.jobType) return text.type;
  if (!lead.problem) return text.problem;
  if (!lead.name || !lead.company) return text.identity;
  if (!lead.phone && !lead.email) return text.contact;
  return "";
}

export function scriptedReply(messages, preference) {
  const language = resolveLanguage(messages, preference);
  const lead = reconstructLead(messages);
  const lastUser = [...messages].reverse().find((message) => message.role === "user");
  const text = lastUser ? lastUser.content.trim() : "";
  const asked = isQuestion(text) && !isPhotoOnly(text);
  const knowledge = asked ? answerQuestion(text, language) : "";
  const done = leadComplete(lead);
  const question = done ? "" : nextQuestion(lead, language);
  const parts = [];
  if (knowledge) parts.push(knowledge);
  else if (asked && !looksLikeJob(text)) parts.push(copy(language).unknown);
  if (question) parts.push(question);
  else parts.push(copy(language).thanks);
  return {
    reply: parts.filter(Boolean).join("\n\n"),
    question,
    choices: question === copy(language).type ? (CHOICES[language] || CHOICES.en) : [],
    lead,
    leadComplete: done,
    language,
    userAsked: asked,
  };
}

function withoutSolicitation(text) {
  const sentences = String(text || "").split(/(?<=[.!?])\s+/);
  return sentences
    .filter((sentence) => !/(\bphoto\b|\bgambar\b|your name|nama anda|name and company|nama dan syarikat|phone number|nombor telefon)/i.test(sentence))
    .join(" ")
    .trim();
}

export function sanitizeReply(text, language) {
  if (typeof text !== "string") return "";
  let cleaned = text.replace(/```[\s\S]*?```/g, "").trim();
  if (!cleaned) return "";
  if (PRICE.test(cleaned)) return copy(language).price;
  if (PHONE_DIGITS.test(cleaned) || /wa\.me|api\.whatsapp\.com/i.test(cleaned)) return "";
  if (cleaned.toLowerCase().includes(BANNED_INBOX)) return "";
  if (/we (do|offer|provide) hard chrome|brush plating is available/i.test(cleaned)) return "";
  cleaned = firstSentences(withoutSolicitation(cleaned), 3);
  if (!cleaned) return "";
  if (cleaned.length > 1200) cleaned = `${cleaned.slice(0, 1200).trim()}…`;
  return cleaned;
}

export function parseAiText(result) {
  if (!result) return "";
  if (typeof result === "string") return result;
  if (typeof result.response === "string") return result.response;
  if (typeof result.result === "string") return result.result;
  const choice = result.choices && result.choices[0];
  if (choice && choice.message && typeof choice.message.content === "string") return choice.message.content;
  if (choice && typeof choice.text === "string") return choice.text;
  return "";
}

function aiMessages(messages, language) {
  const langName = language === "ms" ? "Bahasa Malaysia" : "English";
  return [
    {
      role: "system",
      content: `You are the front desk for Rockfort Metal Coating Sdn Bhd in Klang, Selangor, Malaysia. Answer only from the facts below. If a fact is not listed, say it is not published and the workshop can confirm it when they quote. Never invent prices, lead times, certifications, warranties, phone numbers, or processes that are not listed. For any price question, say the team will quote and that prices are not published. Reply in ${langName}. Use 2 or 3 short sentences. Never ask for a photo, a name, a company, or contact details.

FACTS:
${KNOWLEDGE}`,
    },
    ...messages.filter((message) => message.role === "user" || message.role === "assistant").slice(-8),
  ];
}

export async function assistantReply(messages, preference, env) {
  const scripted = scriptedReply(messages, preference);
  if (scripted.leadComplete || !scripted.userAsked) return scripted;
  if (!env || env.ASSISTANT_MODE === "scripted" || !env.AI || typeof env.AI.run !== "function") return scripted;
  try {
    const result = await env.AI.run(MODEL, {
      messages: aiMessages(messages, scripted.language),
      max_tokens: 400,
      chat_template_kwargs: { enable_thinking: false },
    });
    const safe = sanitizeReply(parseAiText(result), scripted.language);
    if (!safe) return scripted;
    const reply = scripted.question ? `${safe}\n\n${scripted.question}` : safe;
    return { ...scripted, reply };
  } catch (error) {
    console.error("workers ai fallback", error && error.message ? "failed" : "failed");
    return scripted;
  }
}

export function deliveryNote(language, sent) {
  if (sent) return "";
  return copy(language).mailFail;
}

export function alreadySentNote(language) {
  return copy(language).already;
}
