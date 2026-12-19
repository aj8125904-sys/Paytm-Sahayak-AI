/**
 * Pure client-side parser for real device contacts exported as .vcf (vCard) or .csv.
 * Runs 100% in the browser — contacts are never uploaded to any external server.
 */

export interface ParsedDeviceContact {
  name: string;
  phone: string;
  upiHandle: string;
}

function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    const trimmed = digits.slice(2);
    return /^[6-9]\d{9}$/.test(trimmed) ? trimmed : null;
  }
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    return /^\d{10}$/.test(last10) ? last10 : null;
  }
  return null;
}

export function parseVCardContacts(text: string): ParsedDeviceContact[] {
  const results: ParsedDeviceContact[] = [];
  const seen = new Set<string>();
  const blocks = text.split(/BEGIN:VCARD/i);

  for (const block of blocks) {
    if (!/END:VCARD/i.test(block)) continue;
    const lines = block.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);

    let name = '';
    const phones: string[] = [];

    for (const line of lines) {
      if (/^FN[;:]/i.test(line)) {
        const val = line.split(':').slice(1).join(':').trim();
        if (val) name = val;
      } else if (/^N[;:]/i.test(line) && !name) {
        const parts = line
          .split(':')
          .slice(1)
          .join(':')
          .split(';')
          .map((p) => p.trim())
          .filter(Boolean);
        if (parts.length > 0) {
          name = [parts[1], parts[0]].filter(Boolean).join(' ').trim() || parts[0];
        }
      } else if (/^TEL[;:]/i.test(line)) {
        const rawPhone = line.split(':').slice(1).join(':').trim();
        const cleaned = normalizeIndianMobile(rawPhone);
        if (cleaned) phones.push(cleaned);
      }
    }

    for (const phone of phones) {
      if (seen.has(phone)) continue;
      seen.add(phone);
      results.push({
        name: name || `Mobile +91 ••••••${phone.slice(-4)}`,
        phone,
        upiHandle: `${phone}@ptsbi`,
      });
    }
  }

  return results;
}

export function parseCsvContacts(text: string): ParsedDeviceContact[] {
  const results: ParsedDeviceContact[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return results;

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i]
      .split(',')
      .map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 2) continue;

    // Skip likely header row
    if (i === 0 && /name|phone|mobile|number/i.test(lines[i]) && !/\d{7,}/.test(lines[i])) {
      continue;
    }

    const phoneCol = cols.find((c) => c.replace(/\D/g, '').length >= 10);
    if (!phoneCol) continue;
    const phone = normalizeIndianMobile(phoneCol);
    if (!phone || seen.has(phone)) continue;
    seen.add(phone);

    const nameCol = cols.find((c) => c !== phoneCol && c.length > 0 && !/^\+?\d+$/.test(c.replace(/[\s-]/g, '')));
    results.push({
      name: nameCol || `Mobile +91 ••••••${phone.slice(-4)}`,
      phone,
      upiHandle: `${phone}@ptsbi`,
    });
  }

  return results;
}

export function parseContactImportFile(fileName: string, content: string): ParsedDeviceContact[] {
  if (/\.vcf$/i.test(fileName) || /BEGIN:VCARD/i.test(content)) {
    return parseVCardContacts(content);
  }
  return parseCsvContacts(content);
}
