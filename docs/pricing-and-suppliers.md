# CastLine & Lure: suppliers and pricing

*Research snapshot taken December 8, 2026. Retail prices come from public retailer listings found by web search. They change often, vary by color and pound test, and some listings carry no date. Check them again before launch, and confirm every supplier term (minimum order, pricing, lead time) directly with the supplier.*

## 1. Recommended pricing strategy

| Lever | Recommendation | Why |
| --- | --- | --- |
| Positioning | House brand priced **10–20% below** comparable name brands | The catalog is private label, so it competes on value against PowerPro, Seaguar, Berkley, Yamamoto, Strike King and Heddon. |
| Free-shipping threshold | **$50** (already set in `FREE_SHIPPING_THRESHOLD_CENTS`) | This matches the market. [Tackle Warehouse](https://www.tacklewarehouse.com/SupportCenter/Shipping/), [Anglers Pro Tackle](https://anglersprotackle.com/policies/shipping-policy) and TackleDirect all offer free shipping over $50, and Bass Pro advertises the same threshold in promotions. |
| Flat shipping under $50 | **$6.99** (already set in `FLAT_SHIPPING_CENTS`) | Small enough that a $40 cart still converts. The free-shipping bar in the bag pushes the order toward $50. |
| Target gross margin | **55–70% on house-brand line and soft plastics, 50–65% on hard baits** | Tackle retailers typically use keystone pricing (cost × 2, about a 50% margin) and mark up small, low-price items even more ([MidCurrent](https://midcurrent.com/?p=4931), [Mr. Checkout benchmarks](https://mrcheckout.net/retail-channel-benchmarks/)). Buying private label direct from the factory with no distributor in the middle is what makes these margins possible at prices below the name brands. |
| Price endings | Use `.99` or `.49` endings | Standard in the category. |
| MAP | Doesn't apply to the house brand. It *does* apply to any third-party brands you resell later ([Pitbull Tackle](https://form.jotform.com/80606810384152) is one distributor that enforces a strict MAP policy). | |

## 2. Competitive benchmarks and new prices

The **New price** column is what the seed catalog now uses (`prisma/data/products.ts`).

### Fishing line

| Our product | Closest competitor and market price | Old price | **New price** |
| --- | --- | --- | --- |
| DeadLock 8 Braid, 150 yd | PowerPro 150 yd: about $14–15 a spool in 2-packs at Walmart, $26.98 for a single 80 lb spool. Sufix 832 150 yd: $16.49–19.99 ([Tackle Warehouse](https://www.tacklewarehouse.com/Sufix_832_Braided_Line_Coastal_Camo/descpage-S83CC.html), [Cabela's](https://www.cabelas.com/shop/en/sufix-832-advanced-superline-braid-%E2%80%93-coastal-camo-15-lb-2470199)) | $24.99–32.99 | **$19.99–23.99** |
| Featherweight 4 Braid, 150 yd | PowerPro 150 yd, about $14–15 a spool ([Walmart](https://www.walmart.com/ip/15564211511)) | $17.99–21.99 | **$14.99–15.99** |
| Bluewater X9 Braid, 300 yd | Sufix 832 300 yd, up to $38.99 ([Tackle Warehouse](https://www.tacklewarehouse.com/Sufix_832_Braided_Line_Coastal_Camo/descpage-S83CC.html)) | $34.99–44.99 | **$32.99–39.99** |
| GhostLine fluorocarbon, 200 yd | Seaguar InvizX 200 yd at Bass Pro: 4 lb $24.99, 10 lb $26.99, 15 lb $32.99, 20 lb $39.99. Also 10 lb $23.99 at Academy ([Bass Pro](https://www.basspro.com/shop/en/92603), [Academy](https://www.academy.com/p/seaguar-invizx-10-lb-200-yards-fluorocarbon-fishing-line)) | $19.99–27.99 | **$19.99–29.99** |
| GhostLine leader, 50 yd | No clean benchmark found for a standalone 50 yd leader | $12.99–19.99 | unchanged; benchmark before launch |
| Trailhead mono, 330 yd | Berkley Trilene XL 330 yd, $8.99–9.99 ([Tackle Warehouse](https://www.tacklewarehouse.com/Berkley_Trilene_XL_Monofilament_Line_Lo-Vis_Green/descpage-FBSG.html), [Sportsman's](https://www.sportsmans.com/fishing/fishing-line/berkley-trilene-xl-fishing-line/p/403252)) | $8.99–12.99 | **$7.49–8.99** |
| SurfLine hi-vis mono, 300 yd | Benchmarked against Trilene-class mono | $11.99–15.99 | **$9.49–11.99** |

### Baits and rigs

| Our product | Closest competitor and market price | Old price | **New price** |
| --- | --- | --- | --- |
| Paddle Shad 3.8", 5 pack | Keitech Fat Swing Impact 3.8", 6 pack: $6.99–7.69, or $8.59 at Sportsman's ([Discount Tackle](https://discounttackle.com/products/keitech-fat-swing-impact-3-8)) | $6.99 | **$5.99** |
| Dropstick 5" stick worm, 10 pack | Yamamoto Senko 5", 10 pack: about $10.91 at Walmart. Pro and Thin Senko: $6.39–7.99 ([Walmart](https://www.walmart.com/ip/Yamamoto-Senko-Bait-Smoke-Pearl-Blue-Laminate-5-Inch-Multi-Colored/37285929), [Discount Tackle](https://discounttackle.com/collections/soft-baits/products/gary-yamamoto-pro-senko-5-inch-thin-tail-soft-stickbait-10-pack)) | $8.49 | **$7.49** |
| Ned Craw, 6 pack | No benchmark found (Z-Man TRD CrawZ was searched) | $7.49 | **$6.99**; check against Z-Man |
| Micro Curly Grub, 15 pack | No benchmark found | $5.49 | **$4.99** |
| RipRap 1.5 squarebill | Strike King KVD 1.5: $7.79–8.99, Elite version $11.99 ([Sportsman's](https://www.sportsmans.com/fishing-gear-supplies/hard-baits/crankbaits/strike-king-kvd-15-square-bill-shallow-diving-crankbait/p/p135681), [Tackle Warehouse](https://www.tacklewarehouse.com/Strike_King_KVD_Elite_15_Squarebill_Crankbaits/descpage-SKECB.html)) | $12.99 | **$8.49** |
| Deep Diver 12 | Rapala Deep Husky Jerk 12: about $7–9.49 ([Tackle Warehouse](https://www.tacklewarehouse.com/Rapala_Down_Deep_Husky_Jerk_12_Jerkbaits/descpage-RDHJ.html)) | $10.99 | **$8.99** |
| Lipless rattle bait, 1/2 and 3/4 oz | Rat-L-Trap 1/2 oz: about $6–8 typical at Walmart ([Walmart](https://www.walmart.com/ip/17130314)) | $9.99 / $10.99 | **$6.99 / $7.49** |
| Dawn Walker pencil, 5/8 oz | Heddon Zara Spook: $7.99–9.99 ([Scheels](https://www.scheels.com/p/heddon-zara-spook/20495-X9255BB), [Discount Tackle](https://discounttackle.com/collections/bass-collection/products/heddon-zara-spook-4-1-2-inch-topwater-walker)) | $13.99 | **$8.99** |
| Chug Bug popper, 1/4 oz | No clean Pop-R benchmark found | $8.99 | **$7.49** |
| Slop hollow-body frog | SPRO Bronzeye: $13.99–18.99 at Walmart ([Walmart](https://www.walmart.com/ip/Spro-SBEPP60NGRN-Natural-Green-Bronzeye-Popper-Soft-Plastic-Fishing-Frog-Lure/39111720)) | $11.99 | **$11.99** (unchanged) |
| Crawler spinner harness, 2 pack | Northland Rainbow harness, 3 per card, $7.99–8.99 ([Northland](https://shop.northlandtackle.com/rigs/rainbow-spinner-harness), [Fleet Farm](https://www.fleetfarm.com/detail/northland-fishing-tackle-rainbow-crawler-harness-parakeet-rainbow/0000000021231)) | $6.99 | **$5.99** |
| Carolina rig kit | No benchmark found | $10.99 / $11.99 | **$9.99 / $10.99** |
| Inshore fish-finder rig and trout drift rig | No benchmark found | — | unchanged |

## 3. Suppliers

### A. Private-label manufacturing (the house brand)

| Category | Where to source | Indicative cost and minimum order |
| --- | --- | --- |
| **Braided line** (4, 8 and 9 strand PE) | Chinese OEM factories in Jiangsu, Shandong, Zhejiang and Jiangmen, found through [Alibaba](https://www.alibaba.com/product-introduction/ECOODA-Secret-Wilds-x8-PE-Line_1600261725658.html) and [Made-in-China](https://www.made-in-china.com/factory/braided-lines.html). One example is [Weihai Honor Fishing Tackle](https://honorfishing.en.alibaba.com/product/60718164915-804258277/30lb_150m_High_Strength_PE_4_Strands_Braided_Fishing_Line.html). | One branded 8-strand 150 m listing is $7 a spool at 50 or more, with a 1,000-piece minimum for a custom logo. Standard SKUs start at 20–500 pieces. Full private label with custom colors and packaging usually starts around 1,000 units ([Alibaba seller guide](https://seller.alibaba.com/blogs/2026/southeast-asia/fishing-tackle/moq-lead-time-guide-alibaba-b2b)). |
| **Fluorocarbon and mono** | The same factory clusters. Several Jiangmen firms make both mono and PE ([Made-in-China](https://www.made-in-china.com/products-search/hot-china-products/Monofilament_Fishing_Line.html)). | Ask for 100% PVDF fluorocarbon certification. A lot of low-cost "fluoro" is really coated nylon. |
| **Soft plastics** | US makers: Gary Yamamoto, Missile Baits and Roboworm are brand owners and may not take private-label work, so ask. OEM: [HK Tackle](https://hktackle.com/product/soft-fishing-lures-plastic-bait-supplier) offers private label, custom colors and scents with low minimums (check where it's based), plus [Made-in-China factories](https://www.made-in-china.com/factory/plastic-soft-baits.html). In-house option: [Do-It](https://www.tacklewarehouse.com/catpage-DOITMADEUSA.html) and [Lurecraft](https://www.tacklewarehouse.com/catpage-LURECRAFT.html) molds and plastisol. | "Made in USA" soft plastics sell at a premium and are a credible story for a small brand. |
| **Hard baits** (crankbaits, topwater) | OEM factories on [Alibaba](https://hunthouse.en.alibaba.com/product/62006125025-823102053/60mm_small_propeller_lure_bass_crankbait.html) and [Made-in-China](https://www.made-in-china.com/factory/crankbaits.html), plus [HK Tackle blanks](https://hktackle.com/product/blank-crankbait-factory) for custom-paint programs. | About $1–4 a piece from the factory. Custom paint or logo minimums run 50–2,000 pieces. Lead times are about 7–20 days. Build mold cost, freight, duty and defect rate into landed cost, not just the factory (FOB) price. |
| **Rigs** (harnesses, Carolina and fish-finder rigs) | Buy hooks, swivels, beads, blades and leader wholesale and tie the rigs in-house, or have a factory pre-tie them. | Rigs have the highest margin in the catalog, because the components cost cents and most of the value is in the labor. |

### B. Wholesale distributors (to add name brands next to the house brand)

| Distributor | Terms found |
| --- | --- |
| [FishUSA Wholesale](https://wholesale.fishusa.com) | Dealer application requiring a business, a physical sales location and a resale tax exemption. EDI integration available. Authorized St. Croix and Seviin distributor ([about](https://wholesale.fishusa.com/about/)). |
| [CWR Wholesale Distribution](https://www.cwrdistribution.com/Tackle_Shops) | Over 300 brands, **no minimum order**, dealers-only website. |
| [Mud Hole B2B](https://MudHole.com/pages/b2b-program) | $500 opening order within 30 days, then $1,000 a year to keep wholesale status. Mostly rod-building components. |
| [Big Bite Baits retailer program](https://bigbitebaits.com/retailers/) | Direct-from-brand program for soft plastics. |
| [Faire](https://faire.com/brand/b_d5wu9cdz26) | Wholesale marketplace with low opening orders from small tackle brands. |

**Before you apply:** get a state resale certificate (almost every distributor asks for one), and register the brand's trademark before ordering private-label packaging.

## 4. Unit economics example (estimates)

| Item | Landed cost (est.) | Price | Gross margin |
| --- | --- | --- | --- |
| DeadLock 8 Braid, 20 lb, 150 yd | about $7 factory + $1.50 freight, duty and packaging ≈ $8.50 | $19.99 | about 57% |
| RipRap squarebill | about $2.50 factory + $1 landed ≈ $3.50 | $8.49 | about 59% |
| Paddle Shad, 5 pack | about $1.50 landed | $5.99 | about 75% |

Landed costs are estimates built from the factory price ranges above. Replace them with real supplier quotes.

## 5. Next steps

1. Request samples and quotes from three or more factories per category, and test them: knot strength, real line diameter against the label, paint durability.
2. Check the "no benchmark found" rows against Tackle Warehouse or Bass Pro by hand before launch.
3. Price changes can be made in `/admin` (step 5) without touching code. The catalog cache refreshes when a product is saved.
