/**
 * Local settings, monthly free counter, and optional SnapApp Pro license check
 * for SnapApp Markup in Obsidian.
 *
 * Privacy contract:
 * - Zero screenshots, filenames, vault paths, or note contents ever leave your device.
 * - The only optional network request is POST https://snapapp.im/api/obsidian/account
 *   with a randomly generated per-vault device UUID and 256-bit secret to check optional
 *   SnapApp Pro status and fetch current pricing. If offline, the plugin keeps working locally.
 */
import { requestUrl } from "obsidian";

export const ACCOUNT_URL = "https://snapapp.im/api/obsidian/account";
export const DEFAULT_FREE_LIMIT = 10;

export interface PluginSettings {
  defaultSaveMode: "new" | "replace";
  defaultRedactStyle: "solid" | "pixelate";
  filenamePrefix: string;
  deviceId: string;
  deviceSecret: string;
  proCached: boolean;
  monthlyUsage: Record<string, string[]>;
}

export interface AccountState {
  pro: boolean;
  used: number;
  limit: number;
  prices: {
    currency: string;
    month: number;
    year: number;
    once: number;
    dealCode?: string | null;
    dealEnds?: string | null;
  };
  buy: string;
  code: string;
  offline: boolean;
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

function makeUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const h = randomHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function monthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function createDefaultSettings(): PluginSettings {
  return {
    defaultSaveMode: "new",
    defaultRedactStyle: "solid",
    filenamePrefix: "snapapp-markup",
    deviceId: makeUuid(),
    deviceSecret: randomHex(32),
    proCached: false,
    monthlyUsage: {},
  };
}

export function normalizeSettings(raw: unknown): PluginSettings {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== "object") return defaults;
  const data = raw as Partial<PluginSettings>;
  const deviceId = typeof data.deviceId === "string" && data.deviceId.length >= 32 ? data.deviceId : defaults.deviceId;
  const deviceSecret =
    typeof data.deviceSecret === "string" && data.deviceSecret.length >= 64
      ? data.deviceSecret
      : defaults.deviceSecret;
  return {
    defaultSaveMode: data.defaultSaveMode === "replace" ? "replace" : "new",
    defaultRedactStyle: data.defaultRedactStyle === "pixelate" ? "pixelate" : "solid",
    filenamePrefix:
      typeof data.filenamePrefix === "string" && data.filenamePrefix.trim()
        ? data.filenamePrefix.trim().replace(/[^a-zA-Z0-9_-]/g, "-")
        : defaults.filenamePrefix,
    deviceId,
    deviceSecret,
    proCached: Boolean(data.proCached),
    monthlyUsage: data.monthlyUsage && typeof data.monthlyUsage === "object" ? data.monthlyUsage : {},
  };
}

export function getUsedCount(settings: PluginSettings): number {
  const list = settings.monthlyUsage[monthKey()];
  return Array.isArray(list) ? list.length : 0;
}

export function recordMonthlyExport(settings: PluginSettings, fingerprint: string): number {
  const key = monthKey();
  const current = Array.isArray(settings.monthlyUsage[key]) ? [...settings.monthlyUsage[key]] : [];
  if (!current.includes(fingerprint)) {
    current.push(fingerprint);
  }
  // Keep only the current month's usage keys in data.json
  settings.monthlyUsage = { [key]: current.slice(-200) };
  return current.length;
}

export function fingerprintBlob(width: number, height: number, size: number): string {
  return `${width}x${height}:${size}`;
}

export async function fetchAccountState(
  settings: PluginSettings,
  saved = false,
): Promise<AccountState> {
  const used = getUsedCount(settings);
  const fallback: AccountState = {
    pro: settings.proCached,
    used,
    limit: DEFAULT_FREE_LIMIT,
    prices: { currency: "USD", month: 1.99, year: 9.99, once: 19.99 },
    buy: "https://snapapp.im/pricing#buy",
    code: "",
    offline: true,
  };

  try {
    const res = await requestUrl({
      url: ACCOUNT_URL,
      method: "POST",
      contentType: "application/json",
      body: JSON.stringify({
        device: settings.deviceId,
        secret: settings.deviceSecret,
        saved,
      }),
      throw: false,
    });
    if (res.status < 200 || res.status >= 300) return fallback;
    const data = (res.json ?? JSON.parse(res.text)) as {
      pro?: boolean;
      limit?: number;
      prices?: AccountState["prices"];
      buy?: string;
      code?: string;
    };
    const pro = Boolean(data.pro);
    settings.proCached = pro;
    return {
      pro,
      used,
      limit: typeof data.limit === "number" ? data.limit : DEFAULT_FREE_LIMIT,
      prices: data.prices ?? fallback.prices,
      buy: typeof data.buy === "string" && data.buy ? data.buy : fallback.buy,
      code: typeof data.code === "string" ? data.code : "",
      offline: false,
    };
  } catch {
    return fallback;
  }
}

export function formatPricesLine(prices: AccountState["prices"]): string {
  const m = `$${prices.month.toFixed(2)}/mo`;
  const y = `$${prices.year.toFixed(2)}/yr`;
  const o = `$${prices.once.toFixed(2)} once`;
  const deal = prices.dealCode && prices.dealEnds ? ` (${prices.dealCode} until ${prices.dealEnds})` : "";
  return `SnapApp Pro: ${m}, ${y}, or ${o} USD${deal}.`;
}
