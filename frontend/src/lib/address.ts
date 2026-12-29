export interface AddressParts {
  line: string;
  village: string;
  union: string;
  policeStation: string;
  district: string;
  division: string;
}

export const EMPTY_ADDRESS: AddressParts = {
  line: '',
  village: '',
  union: '',
  policeStation: '',
  district: '',
  division: '',
};

const ADDR_KEYS = ['line', 'village', 'union', 'policeStation', 'district', 'division'] as const;

export function parseStoredAddress(raw?: string | null): AddressParts {
  if (!raw) return { ...EMPTY_ADDRESS };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object' && ADDR_KEYS.some((k) => typeof parsed[k] === 'string')) {
      return {
        line: String(parsed.line ?? ''),
        village: String(parsed.village ?? ''),
        union: String(parsed.union ?? ''),
        policeStation: String(parsed.policeStation ?? ''),
        district: String(parsed.district ?? ''),
        division: String(parsed.division ?? ''),
      };
    }
  } catch {
    // not JSON — legacy free-text address
  }
  return { ...EMPTY_ADDRESS, line: raw };
}

export function serializeAddress(parts: AddressParts): string {
  return JSON.stringify({
    line: parts.line.trim(),
    village: parts.village.trim(),
    union: parts.union.trim(),
    policeStation: parts.policeStation.trim(),
    district: parts.district.trim(),
    division: parts.division.trim(),
  });
}

export function isAddressComplete(parts: AddressParts): boolean {
  return Boolean(parts.policeStation && parts.district && parts.division);
}

export function formatStoredAddress(raw?: string | null): string {
  if (!raw) return '';
  const parts = parseStoredAddress(raw);
  const structured = [parts.line, parts.village, parts.union, parts.policeStation, parts.district, parts.division]
    .map((v) => v.trim())
    .filter(Boolean);
  if (structured.length > 1 || (structured.length === 1 && parts.line !== raw.trim())) {
    return structured.join(', ');
  }
  return raw;
}
