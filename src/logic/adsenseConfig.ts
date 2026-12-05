const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{16}$/;
const ADSENSE_SLOT_PATTERN = /^\d{6,16}$/;
const ADSENSE_SCRIPT_BASE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

export interface AdSenseRuntimeConfig {
  enabled: boolean;
  clientId: string | null;
  slotId: string | null;
  scriptSrc: string | null;
}

/**
 * Strictly validates a Google AdSense Publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`).
 * Prevents malformed env values or injection characters from ever entering script tags.
 */
export function isValidAdSenseClientId(value: string | undefined | null): value is string {
  if (typeof value !== 'string') return false;
  return ADSENSE_CLIENT_PATTERN.test(value.trim());
}

/**
 * Strictly validates a Google AdSense numeric Ad Unit Slot ID.
 */
export function isValidAdSenseSlotId(value: string | undefined | null): value is string {
  if (typeof value !== 'string') return false;
  return ADSENSE_SLOT_PATTERN.test(value.trim());
}

/**
 * Builds the official allowlisted Google AdSense script URL, or returns null when invalid/unset.
 */
export function buildAdSenseScriptSrc(clientId: string | undefined | null): string | null {
  if (!isValidAdSenseClientId(clientId)) return null;
  return `${ADSENSE_SCRIPT_BASE}?client=${encodeURIComponent(clientId.trim())}`;
}

/**
 * Resolves runtime AdSense configuration from Vite environment values.
 */
export function resolveAdSenseConfig(
  rawClientId?: string | null,
  rawSlotId?: string | null
): AdSenseRuntimeConfig {
  const clientId = isValidAdSenseClientId(rawClientId) ? rawClientId.trim() : null;
  const slotId = isValidAdSenseSlotId(rawSlotId) ? rawSlotId.trim() : null;
  const scriptSrc = clientId ? buildAdSenseScriptSrc(clientId) : null;

  return {
    enabled: Boolean(clientId && scriptSrc),
    clientId,
    slotId,
    scriptSrc,
  };
}

/**
 * Formats the official Google AdSense ads.txt publisher entry for a validated client ID.
 */
export function formatAdsTxtLine(clientId: string | undefined | null): string | null {
  if (!isValidAdSenseClientId(clientId)) return null;
  const publisherNumber = clientId.trim().replace(/^ca-/, '');
  return `google.com, ${publisherNumber}, DIRECT, f08c47fec0942fa0`;
}
