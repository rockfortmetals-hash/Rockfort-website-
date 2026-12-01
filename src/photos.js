// Photos stay on the chat request and on the lead email. They are not written
// to the site, R2, KV, or any other public place.

export const PHOTO_LIMITS = {
  count: 3,
  bytes: 1_200_000,
  total: 3_000_000,
};

const TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

function declaredType(type) {
  const value = String(type || "").toLowerCase().split(";")[0].trim();
  if (value === "image/jpg" || value === "image/pjpeg") return "image/jpeg";
  return TYPES.includes(value) ? value : "";
}

function sniff(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes.length >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  return "";
}

function decodeBase64(data) {
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function unwrap(item) {
  if (typeof item === "string") return { data: item, type: "" };
  if (!item || typeof item !== "object") return null;
  const data = typeof item.data === "string" ? item.data : "";
  const type = typeof item.type === "string" ? item.type : "";
  return { data, type };
}

function parsePhoto(item) {
  const unwrapped = unwrap(item);
  if (!unwrapped) return { error: "Please send a photo, not another kind of file." };
  let { data, type } = unwrapped;
  const dataUrl = String(data || "").trim().match(/^data:([^;,]+)?(?:;base64)?,([\s\S]+)$/i);
  if (dataUrl) {
    if (!type) type = dataUrl[1] || "";
    data = dataUrl[2];
  }
  if (type && !declaredType(type)) return { error: "Please send a photo, not another kind of file." };
  data = String(data || "").replace(/\s/g, "");
  if (!data || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return { error: "Please send a photo, not another kind of file." };
  }
  const maxChars = Math.ceil(PHOTO_LIMITS.bytes / 3) * 4 + 4;
  if (data.length > maxChars) return { error: "That photo is too large." };
  const bytes = decodeBase64(data);
  if (!bytes || bytes.length < 4 || bytes.length > PHOTO_LIMITS.bytes) {
    return { error: bytes && bytes.length > PHOTO_LIMITS.bytes ? "That photo is too large." : "Please send a photo, not another kind of file." };
  }
  const sniffed = sniff(bytes);
  const declared = declaredType(type);
  if (!sniffed || (declared && declared !== sniffed)) {
    return { error: "Please send a photo, not another kind of file." };
  }
  return { photo: { type: sniffed, base64: data, bytes: bytes.length } };
}

export function normalizePhotos(input) {
  if (input == null) return { photos: [] };
  if (!Array.isArray(input)) return { error: "Photos must be a list of images." };
  if (input.length > PHOTO_LIMITS.count) return { error: "Please send up to 3 photos." };
  const photos = [];
  let total = 0;
  let declaredChars = 0;
  const maxChars = Math.ceil(PHOTO_LIMITS.total / 3) * 4 + 16;
  for (const item of input) {
    const unwrapped = unwrap(item);
    declaredChars += unwrapped ? String(unwrapped.data || "").length : 0;
    if (declaredChars > maxChars) return { error: "Those photos are too large together." };
    const parsed = parsePhoto(item);
    if (parsed.error) return { error: parsed.error };
    total += parsed.photo.bytes;
    if (total > PHOTO_LIMITS.total) return { error: "Those photos are too large together." };
    photos.push(parsed.photo);
  }
  return { photos };
}
