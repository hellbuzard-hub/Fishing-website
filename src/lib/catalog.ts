// Shared catalog taxonomy — safe to import from client and server.
// Mirrors the Prisma enums; kept as plain constants so client bundles
// don't pull in the generated Prisma client.

export const CATEGORIES = ["LINE", "BAIT"] as const;
export const LINE_TYPES = ["BRAIDED", "FLUOROCARBON", "MONOFILAMENT"] as const;
export const BAIT_TYPES = ["SOFT_PLASTIC", "CRANKBAIT", "TOPWATER", "LIVE_BAIT_RIG"] as const;
export const PRODUCT_TYPES = [...LINE_TYPES, ...BAIT_TYPES] as const;
export const SPECIES = ["BASS", "TROUT", "WALLEYE", "SALTWATER"] as const;
export const WATER_CLARITY = ["CLEAR", "STAINED", "MUDDY"] as const;
export const POUND_TEST_OPTIONS = [4, 6, 8, 10, 12, 15, 20, 30, 50, 65] as const;

export type Category = (typeof CATEGORIES)[number];
export type ProductTypeKey = (typeof PRODUCT_TYPES)[number];
export type SpeciesKey = (typeof SPECIES)[number];
export type WaterClarityKey = (typeof WATER_CLARITY)[number];

export const LABELS: Record<string, string> = {
  LINE: "Fishing Line",
  BAIT: "Baits & Lures",
  BRAIDED: "Braided",
  FLUOROCARBON: "Fluorocarbon",
  MONOFILAMENT: "Monofilament",
  SOFT_PLASTIC: "Soft Plastics",
  CRANKBAIT: "Crankbaits",
  TOPWATER: "Topwater",
  LIVE_BAIT_RIG: "Live-Bait Rigs",
  BASS: "Bass",
  TROUT: "Trout",
  WALLEYE: "Walleye",
  SALTWATER: "Saltwater",
  CLEAR: "Clear",
  STAINED: "Stained",
  MUDDY: "Muddy",
};

export const label = (key: string) => LABELS[key] ?? key;
