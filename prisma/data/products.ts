// Seed catalog for CastLine & Lure. Prices in cents.
// Also consumed by scripts/generate-art.ts to draw matching product images.

export type SeedVariant = {
  sku: string;
  name: string;
  priceCents: number;
  stock: number;
  poundTest?: number;
  lengthYds?: number;
  weightOz?: number;
  color?: string;
  colorHex?: string;
};

export type SeedProduct = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: "LINE" | "BAIT";
  type:
    | "BRAIDED"
    | "FLUOROCARBON"
    | "MONOFILAMENT"
    | "SOFT_PLASTIC"
    | "CRANKBAIT"
    | "TOPWATER"
    | "LIVE_BAIT_RIG";
  species: ("BASS" | "TROUT" | "WALLEYE" | "SALTWATER")[];
  waterClarity: ("CLEAR" | "STAINED" | "MUDDY")[];
  featured?: boolean;
  /** Main colour used by the art generator. */
  artColor: string;
  variants: SeedVariant[];
};

/** Build line variants across pound tests for one colour/length. */
function lineVariants(
  prefix: string,
  tests: [lb: number, priceCents: number][],
  opts: { lengthYds: number; color: string; colorHex: string; stock?: number },
): SeedVariant[] {
  return tests.map(([lb, priceCents]) => ({
    sku: `${prefix}-${lb}LB-${opts.lengthYds}`,
    name: `${lb} lb · ${opts.lengthYds} yd`,
    priceCents,
    stock: opts.stock ?? 40,
    poundTest: lb,
    lengthYds: opts.lengthYds,
    color: opts.color,
    colorHex: opts.colorHex,
  }));
}

/** Build lure variants across colours for one weight. */
function colorVariants(
  prefix: string,
  colors: [name: string, hex: string][],
  opts: { weightOz: number; weightLabel: string; priceCents: number; stock?: number },
): SeedVariant[] {
  return colors.map(([color, colorHex]) => ({
    sku: `${prefix}-${color.toUpperCase().replace(/[^A-Z0-9]+/g, "")}-${opts.weightLabel.replace(/[^0-9]/g, "")}`,
    name: `${color} · ${opts.weightLabel}`,
    priceCents: opts.priceCents,
    stock: opts.stock ?? 60,
    weightOz: opts.weightOz,
    color,
    colorHex,
  }));
}

export const products: SeedProduct[] = [
  // ───────────── BRAIDED ─────────────
  {
    slug: "deadlock-8-braid",
    name: "DeadLock 8 Braid",
    tagline: "8-carrier braid that cuts through heavy cover.",
    description:
      "Eight tightly woven PE fibers give DeadLock a round, ultra-smooth profile that casts farther and stays quiet through the guides. Near-zero stretch means instant hooksets at the end of long casts and the backbone to winch bass out of matted grass and timber. Color-locked coating resists fading season after season.",
    category: "LINE",
    type: "BRAIDED",
    species: ["BASS", "SALTWATER"],
    waterClarity: ["STAINED", "MUDDY"],
    featured: true,
    artColor: "#3f6b3a",
    variants: [
      ...lineVariants("DL8-GRN", [[20, 2499], [30, 2699], [50, 2999], [65, 3299]], {
        lengthYds: 150,
        color: "Moss Green",
        colorHex: "#3f6b3a",
      }),
      ...lineVariants("DL8-HV", [[20, 2499], [30, 2699], [50, 2999]], {
        lengthYds: 150,
        color: "Hi-Vis Yellow",
        colorHex: "#e6e033",
      }),
    ],
  },
  {
    slug: "featherweight-4-braid",
    name: "Featherweight 4 Braid",
    tagline: "Thin-diameter 4-carrier for finesse and spinning reels.",
    description:
      "A 4-carrier braid with a slightly textured finish that grips knots and digs into the spool, so it never slips on spinning gear. Diameter-to-strength ratio lets you run 10 lb braid with the thickness of 2 lb mono — perfect for drop-shotting walleye or jigging deep trout.",
    category: "LINE",
    type: "BRAIDED",
    species: ["WALLEYE", "TROUT", "BASS"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#6b7280",
    variants: lineVariants("FW4-GRY", [[6, 1799], [10, 1899], [15, 1999], [20, 2199]], {
      lengthYds: 150,
      color: "Smoke Gray",
      colorHex: "#6b7280",
    }),
  },
  {
    slug: "bluewater-x9-braid",
    name: "Bluewater X9 Braid",
    tagline: "9-carrier braid built for the salt.",
    description:
      "Engineered for inshore and nearshore saltwater: a 9-carrier weave with a salt-resistant fluoropolymer coating that sheds water, resists abrasion on oyster bars and pilings, and holds color. Marked every 10 meters for precise depth control when jigging.",
    category: "LINE",
    type: "BRAIDED",
    species: ["SALTWATER"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#1e5aa8",
    variants: lineVariants("BX9-BLU", [[20, 3499], [30, 3699], [50, 3999], [65, 4499]], {
      lengthYds: 300,
      color: "Ocean Blue",
      colorHex: "#1e5aa8",
      stock: 25,
    }),
  },

  // ───────────── FLUOROCARBON ─────────────
  {
    slug: "ghostline-100-fluoro",
    name: "GhostLine 100% Fluorocarbon",
    tagline: "Practically invisible. Sinks fast. Takes a beating.",
    description:
      "Pure fluorocarbon with a refractive index close to water, so line-shy fish in gin-clear lakes never see it coming. Sinks faster than mono to keep jigs and crankbaits in the strike zone, and a hard outer shell shrugs off rock and dock abrasion.",
    category: "LINE",
    type: "FLUOROCARBON",
    species: ["BASS", "TROUT", "WALLEYE"],
    waterClarity: ["CLEAR"],
    featured: true,
    artColor: "#cfe8f3",
    variants: lineVariants("GHL-CLR", [[4, 1999], [6, 1999], [8, 2199], [10, 2299], [12, 2399], [15, 2599], [20, 2799]], {
      lengthYds: 200,
      color: "Clear",
      colorHex: "#cfe8f3",
    }),
  },
  {
    slug: "ghostline-leader",
    name: "GhostLine Leader Material",
    tagline: "Stiff, abrasion-resistant fluoro leader on a compact spool.",
    description:
      "Thicker, harder-finish fluorocarbon designed specifically as leader material. Ties strong FG, Alberto and double-uni knots to braid main line. Small 50-yard spools fit in any tackle bag.",
    category: "LINE",
    type: "FLUOROCARBON",
    species: ["BASS", "SALTWATER", "WALLEYE"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#d7eef7",
    variants: lineVariants("GHL-LDR", [[10, 1299], [15, 1399], [20, 1499], [30, 1699], [50, 1999]], {
      lengthYds: 50,
      color: "Clear",
      colorHex: "#d7eef7",
    }),
  },

  // ───────────── MONOFILAMENT ─────────────
  {
    slug: "trailhead-mono",
    name: "Trailhead Monofilament",
    tagline: "Forgiving all-purpose mono with just the right stretch.",
    description:
      "Supple, low-memory nylon that comes off the spool without coils. A touch of stretch acts as a shock absorber for treble-hook baits and light-mouthed trout. The everyday line that does everything well — and the price lets you respool often.",
    category: "LINE",
    type: "MONOFILAMENT",
    species: ["TROUT", "WALLEYE", "BASS"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#9fb8a8",
    variants: [
      ...lineVariants("THM-CLR", [[4, 899], [6, 899], [8, 999], [10, 999], [12, 1099]], {
        lengthYds: 330,
        color: "Clear",
        colorHex: "#e8f1f4",
      }),
      ...lineVariants("THM-GRN", [[10, 999], [12, 1099], [15, 1199], [20, 1299]], {
        lengthYds: 330,
        color: "Lo-Vis Green",
        colorHex: "#5d8a6a",
      }),
    ],
  },
  {
    slug: "surfline-hi-vis-mono",
    name: "SurfLine Hi-Vis Mono",
    tagline: "Bright gold mono you can watch tick bottom.",
    description:
      "Fluorescent gold monofilament that glows above the waterline so you can see every bump and twitch — ideal for bottom-bouncing walleye rigs and surf casting. UV-stabilized nylon holds strength under full sun.",
    category: "LINE",
    type: "MONOFILAMENT",
    species: ["WALLEYE", "SALTWATER"],
    waterClarity: ["STAINED", "MUDDY"],
    artColor: "#f0b429",
    variants: lineVariants("SLM-GLD", [[12, 1199], [15, 1299], [20, 1399], [30, 1599]], {
      lengthYds: 300,
      color: "Fluorescent Gold",
      colorHex: "#f0b429",
    }),
  },

  // ───────────── SOFT PLASTICS ─────────────
  {
    slug: "shad-tail-swimbait",
    name: "Paddle Shad Swimbait",
    tagline: "Thumping paddle tail that swims at any speed.",
    description:
      "A soft, salt-impregnated body with a hard-kicking paddle tail that thumps even on a dead-slow retrieve. Rig it on a jighead for walleye, on a weighted swimbait hook for bass, or under a popping cork in the marsh. 5 per pack.",
    category: "BAIT",
    type: "SOFT_PLASTIC",
    species: ["BASS", "WALLEYE", "SALTWATER"],
    waterClarity: ["CLEAR", "STAINED"],
    featured: true,
    artColor: "#c9d6df",
    variants: colorVariants(
      "PSS",
      [
        ["Pearl Shad", "#e9eef2"],
        ["Electric Chicken", "#f5e663"],
        ["Smelt", "#9fb3c8"],
        ["Firetiger", "#9acd32"],
      ],
      { weightOz: 0.25, weightLabel: '3.8" · 5 pk', priceCents: 699 },
    ),
  },
  {
    slug: "stick-worm-senko-style",
    name: "Dropstick Stick Worm",
    tagline: "The do-nothing worm fish can't leave alone.",
    description:
      "Heavily salted stick worm with a subtle, shimmying fall. Wacky rig it, Texas rig it or Neko rig it — it catches bass in every season. Dense enough to cast weightless into the wind. 10 per pack.",
    category: "BAIT",
    type: "SOFT_PLASTIC",
    species: ["BASS"],
    waterClarity: ["CLEAR", "STAINED", "MUDDY"],
    artColor: "#5b4a3a",
    variants: colorVariants(
      "DSW",
      [
        ["Green Pumpkin", "#5b6b3a"],
        ["Watermelon Red", "#4f7a43"],
        ["Black Blue", "#1d2340"],
        ["Junebug", "#3b1f4f"],
      ],
      { weightOz: 0.3, weightLabel: '5" · 10 pk', priceCents: 849 },
    ),
  },
  {
    slug: "ned-craw",
    name: "Ned Craw",
    tagline: "Buoyant, claws-up craw for finesse jigheads.",
    description:
      "ElaZtech-style buoyant material stands the craw up in a defensive posture on the bottom. Incredibly durable — one bait can land a dozen fish. Deadly on a mushroom jighead for pressured smallmouth and walleye. 6 per pack.",
    category: "BAIT",
    type: "SOFT_PLASTIC",
    species: ["BASS", "WALLEYE"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#8a5a2b",
    variants: colorVariants(
      "NCR",
      [
        ["Coffee", "#6b4426"],
        ["Green Pumpkin Orange", "#6b6b2a"],
        ["Molting Craw", "#b8643a"],
      ],
      { weightOz: 0.1, weightLabel: '2.75" · 6 pk', priceCents: 749 },
    ),
  },
  {
    slug: "trout-micro-grub",
    name: "Micro Curly Grub",
    tagline: "Tiny curl-tail grub for trout and panfish.",
    description:
      "A 2-inch curl tail that flutters on the slowest retrieve. Scented with natural-forage attractant. Thread it on a 1/32 or 1/16 oz jighead and swim it through runs and pools. 15 per pack.",
    category: "BAIT",
    type: "SOFT_PLASTIC",
    species: ["TROUT", "WALLEYE"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#f4a6b8",
    variants: colorVariants(
      "MCG",
      [
        ["Bubblegum", "#f4a6b8"],
        ["White Glow", "#f3f6e8"],
        ["Chartreuse", "#c8e63a"],
        ["Olive Fleck", "#6e7d3b"],
      ],
      { weightOz: 0.03, weightLabel: '2" · 15 pk', priceCents: 549 },
    ),
  },

  // ───────────── CRANKBAITS ─────────────
  {
    slug: "riprap-squarebill",
    name: "RipRap 1.5 Squarebill",
    tagline: "Deflects off cover and hunts erratically in shallow water.",
    description:
      "A balsa-composite squarebill that dives 3–5 ft and caroms off rock, wood and docks without hanging. The wide wobble and internal rattle call fish in dirty water. Premium black-nickel trebles.",
    category: "BAIT",
    type: "CRANKBAIT",
    species: ["BASS"],
    waterClarity: ["STAINED", "MUDDY"],
    featured: true,
    artColor: "#e3612a",
    variants: colorVariants(
      "RRS",
      [
        ["Chartreuse Black Back", "#c8e63a"],
        ["Red Craw", "#c0392b"],
        ["Sexy Shad", "#bfc9d3"],
        ["Firetiger", "#e3612a"],
      ],
      { weightOz: 0.5, weightLabel: "1/2 oz", priceCents: 1299, stock: 35 },
    ),
  },
  {
    slug: "deepdiver-walleye-crank",
    name: "Deep Diver 12",
    tagline: "Long-lip trolling crank that reaches 12 ft and holds there.",
    description:
      "A slender minnow profile with a long lip that dives to 12 ft casting and 20+ ft trolling. Tight, natural roll matches baitfish walleye key on. Stable at high trolling speeds and when tuned on planer boards.",
    category: "BAIT",
    type: "CRANKBAIT",
    species: ["WALLEYE", "TROUT"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#9fb3c8",
    variants: colorVariants(
      "DD12",
      [
        ["Purple Tiger", "#6b3fa0"],
        ["Blue Silver", "#4a78b8"],
        ["Perch", "#9aa83a"],
        ["Clown", "#e8d23a"],
      ],
      { weightOz: 0.375, weightLabel: "3/8 oz", priceCents: 1099 },
    ),
  },
  {
    slug: "lipless-rattle-bait",
    name: "Rattle Trap-Shad Lipless",
    tagline: "Loud lipless crank for covering water fast.",
    description:
      "Tungsten-ball rattle chamber produces a loud, high-pitch knock that pulls fish from a distance in muddy water. Yo-yo it over grass, burn it across flats, or slow-roll it in cold water. Sinks about 1 ft per second.",
    category: "BAIT",
    type: "CRANKBAIT",
    species: ["BASS", "SALTWATER"],
    waterClarity: ["STAINED", "MUDDY"],
    artColor: "#c0392b",
    variants: [
      ...colorVariants("LRB", [["Red Crawfish", "#c0392b"], ["Gold Shad", "#d4a72c"], ["Chrome Blue", "#7d9cc0"]], {
        weightOz: 0.5,
        weightLabel: "1/2 oz",
        priceCents: 999,
      }),
      ...colorVariants("LRB", [["Red Crawfish", "#c0392b"], ["Chrome Blue", "#7d9cc0"]], {
        weightOz: 0.75,
        weightLabel: "3/4 oz",
        priceCents: 1099,
      }),
    ],
  },

  // ───────────── TOPWATER ─────────────
  {
    slug: "walker-pencil",
    name: "Dawn Walker Pencil",
    tagline: "Walk-the-dog topwater that draws explosive strikes.",
    description:
      "A long, rear-weighted pencil popper that glides side-to-side with the lightest rod twitches. Casts a mile, sits tail-down on the pause, and draws vicious blowups from schooling bass and inshore stripers alike.",
    category: "BAIT",
    type: "TOPWATER",
    species: ["BASS", "SALTWATER"],
    waterClarity: ["CLEAR", "STAINED"],
    featured: true,
    artColor: "#f3f6e8",
    variants: colorVariants(
      "DWP",
      [
        ["Bone", "#f1ead2"],
        ["Ghost Shad", "#dfe8ee"],
        ["Black", "#1b1b1b"],
        ["Bull Mullet", "#6c7f92"],
      ],
      { weightOz: 0.625, weightLabel: "5/8 oz", priceCents: 1399, stock: 30 },
    ),
  },
  {
    slug: "pop-r-chugger",
    name: "Chug Bug Popper",
    tagline: "Cupped-face popper that spits and gurgles.",
    description:
      "Deep cupped mouth throws water and makes a loud chug on every pop. Feathered rear treble keeps it in the strike zone on the pause. The go-to bait for early morning and evening shad spawns.",
    category: "BAIT",
    type: "TOPWATER",
    species: ["BASS", "TROUT"],
    waterClarity: ["CLEAR", "STAINED", "MUDDY"],
    artColor: "#2f5d3a",
    variants: colorVariants(
      "CBP",
      [
        ["Frog", "#4c7a3a"],
        ["Bone", "#f1ead2"],
        ["Chartreuse Shad", "#d4f53c"],
      ],
      { weightOz: 0.25, weightLabel: "1/4 oz", priceCents: 899 },
    ),
  },
  {
    slug: "hollow-body-frog",
    name: "Slop Hollow-Body Frog",
    tagline: "Weedless frog for thick slop and lily pads.",
    description:
      "Soft, quick-collapse hollow body over a double hook that rides points-up for weedless performance. Skip it under docks or walk it over matted vegetation. Pair with 50 lb+ braid.",
    category: "BAIT",
    type: "TOPWATER",
    species: ["BASS"],
    waterClarity: ["STAINED", "MUDDY"],
    artColor: "#3e6b2f",
    variants: colorVariants(
      "SHF",
      [
        ["Leopard", "#6b8f3a"],
        ["Black", "#1b1b1b"],
        ["White", "#f2f2ec"],
      ],
      { weightOz: 0.625, weightLabel: "5/8 oz", priceCents: 1199 },
    ),
  },

  // ───────────── LIVE-BAIT RIGS ─────────────
  {
    slug: "walleye-spinner-harness",
    name: "Crawler Spinner Harness",
    tagline: "Pre-tied two-hook harness for live nightcrawlers.",
    description:
      "Colorado blade, beads and two snelled octopus hooks on 72 inches of 17 lb fluorocarbon. Thread on a crawler, pair with a bottom-bouncer and slow-troll — the classic walleye presentation, ready to fish. 2 per pack.",
    category: "BAIT",
    type: "LIVE_BAIT_RIG",
    species: ["WALLEYE"],
    waterClarity: ["STAINED", "MUDDY"],
    featured: true,
    artColor: "#e3a72f",
    variants: colorVariants(
      "CSH",
      [
        ["Gold Blade", "#d4a72c"],
        ["Firetiger Blade", "#9acd32"],
        ["Pink Silver Blade", "#f08fb0"],
      ],
      { weightOz: 0.1, weightLabel: "17 lb · 2 pk", priceCents: 699 },
    ).map((v) => ({ ...v, poundTest: 17 })),
  },
  {
    slug: "carolina-rig-kit",
    name: "Carolina Rig Kit",
    tagline: "Everything for a C-rig: weight, bead, swivel and leader.",
    description:
      "Tungsten bullet weight, glass clacker bead, barrel swivel and a pre-tied 36\" fluorocarbon leader with a 3/0 EWG hook. Drag lizards, craws or live shiners along ledges and points.",
    category: "BAIT",
    type: "LIVE_BAIT_RIG",
    species: ["BASS", "WALLEYE"],
    waterClarity: ["CLEAR", "STAINED", "MUDDY"],
    artColor: "#4b5563",
    variants: [
      { sku: "CRK-12-34", name: "3/4 oz · 12 lb leader", priceCents: 1099, stock: 40, poundTest: 12, weightOz: 0.75 },
      { sku: "CRK-15-1", name: "1 oz · 15 lb leader", priceCents: 1199, stock: 40, poundTest: 15, weightOz: 1 },
    ],
  },
  {
    slug: "inshore-fishfinder-rig",
    name: "Inshore Fish-Finder Rig",
    tagline: "Sliding sinker rig with circle hook for live or cut bait.",
    description:
      "Pre-tied fish-finder rig with a sliding egg sinker, 40 lb fluorocarbon leader and a 5/0 inline circle hook for clean lip hooksets and easy release. Built for redfish, black drum and snook on live shrimp or cut mullet. 3 per pack.",
    category: "BAIT",
    type: "LIVE_BAIT_RIG",
    species: ["SALTWATER"],
    waterClarity: ["CLEAR", "STAINED", "MUDDY"],
    artColor: "#1e3a5f",
    variants: [
      { sku: "IFR-40-1", name: "1 oz · 40 lb leader", priceCents: 899, stock: 50, poundTest: 40, weightOz: 1 },
      { sku: "IFR-40-2", name: "2 oz · 40 lb leader", priceCents: 949, stock: 50, poundTest: 40, weightOz: 2 },
    ],
  },
  {
    slug: "trout-drift-rig",
    name: "Steelhead & Trout Drift Rig",
    tagline: "Float-and-bead drift rig for river trout.",
    description:
      "Light 6 lb fluorocarbon leader, a pegged soft bead and a size 8 octopus hook under a slip float. Drift salmon eggs, nightcrawlers or bead imitations through seams and runs. 4 per pack.",
    category: "BAIT",
    type: "LIVE_BAIT_RIG",
    species: ["TROUT"],
    waterClarity: ["CLEAR", "STAINED"],
    artColor: "#f08a5d",
    variants: [
      { sku: "TDR-6-PEACH", name: "Peach Bead · 6 lb", priceCents: 649, stock: 60, poundTest: 6, color: "Peach", colorHex: "#f6b48f" },
      { sku: "TDR-6-ROE", name: "Natural Roe Bead · 6 lb", priceCents: 649, stock: 60, poundTest: 6, color: "Natural Roe", colorHex: "#f08a5d" },
    ],
  },
];
