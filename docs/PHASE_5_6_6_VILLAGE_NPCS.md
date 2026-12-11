# Phase 5.6.6 · Village NPC integration

Village Road has all 18 approved NPC_V2 residents at fixed workplaces and neighborhood positions. Each resident has an independently authored ground location, an approved transparent sprite, a compact nearby interaction marker, and two short dialogue lines. The player approaches through normal pathfinding. All 18 positions are standable and reachable and their sprites resolve to their own interaction targets. The residents are passable so they leave lanes and crossings usable.

| Approved identity | Role | Location |
|---|---|---|
| မမြတ် | Mohinga seller | Mohinga shop |
| ကိုဖုန်း | Carpenter | Workshop |
| ဦးဇင်းပိုင် | Monk | Monastery |
| ကြီးကြီးမို့ | Grocer | Grocery shop |
| ကိုရဲ | Tea shop owner | Tea shop |
| လပြည့် | Schoolboy | School forecourt |
| ဥပျော့ | Playful child | Southwest residences |
| ဖိုးပြည့် | Farm worker | Field houses |
| ရတနာ | Schoolgirl | School forecourt |
| ဒေါ်သန်း | Grandmother | Central residences |
| ဦးဘိုးအောင် | Fisherman | Pondside |
| ဦးမြင့် | Farmer | Rice fields |
| ဒေါ်ခင် | Vegetable seller | Village Market |
| မနွယ် | Rice restaurant owner | Rice restaurant |
| မချို | Snack seller | Snack shop |
| ဆရာမသီရိ | Teacher | School forecourt |
| ကိုနိုင် | Construction worker | East residences |
| ဦးလှ | Boatman | River dock |

Ma Myat and Gyi Gyi Moe use their corrected NPC_V2 files byte for byte. NPC_V2 artwork supplies pose and proportions. Render heights range from 44 to 66 world pixels. Daw Khin’s basket and the boatman’s oar use foot anchors measured independently from their prop bounds.

## Legacy services and saves

Ko Phone takes over U Htun’s workshop, retaining the original workshop and order IDs, prices, shared wallet and next-morning delivery. Ko Ye takes over Ma Thida’s tea shop, preserving the existing recipes, prices and shoulder-bag deposits. Daw Khin links to the existing Village Market information panel. Uncle Ben’s Farmyard cart remains the current trading point. The other residents offer conversation. The four legacy ambient human actors are retired, including Daw Mya and U Aung. Existing ambient wildlife remains.

The game saves no resident-specific data in this phase. Existing slots keep their locations, progression, inventory, relationships and transactions. Story continuity remains with the same world and service IDs.

## Performance and validation

| Measurement | Phase 5.6.5 | Phase 5.6.6 |
|---|---:|---:|
| Normal gameplay frame interval, median / p95 | 16.7 / 17.7 ms | 16.6 / 17.6 ms |
| Overview frame interval, median / p95 | 16.7 / 18.2 ms | 16.6 / 18.2 ms |
| Retained NPC sprite memory, normal / overview | 0 / 0 MiB | 0.80 / 1.06 MiB |
| All retained village sprite memory, normal / overview | 26.09 / 30.87 MiB | 26.89 / 31.93 MiB |
| Estimated scene raster memory, normal / overview | 50.03 / 61.81 MiB | 50.83 / 62.87 MiB |
| NPC texture requests during house startup | 0 | 0 |

Memory estimates cover retained sprite and terrain rasters including the overview river margin. They exclude browser decoding and GPU overhead. Dialogue opened in approximately 0.15–0.81 seconds from the sampled walking approaches in Chrome and Chrome iPad emulation.

The baseline passed 194/194 tests. The final suite passed 196/196 and covers the 18 source mappings, safe approaches, depth sorting, service positions, version-28 decoding and the existing wildlife. In playable Chrome, a milk tea purchase charged 8 coins, deposited one item in Juju’s bag and survived reload. Ko Phone’s workshop charged 10,000 coins for the Rice Mill order. Daw Khin opened the existing market panel. In Chrome iPad emulation, dragging and pinching failed to trigger dialogue by design. A tap on the zoomed portrait opened the panel. The version-28 fixture also loaded in Chrome with the wallet preserved. Physical iPad and Safari were unavailable.

Dialogue uses the game’s English copy with approved Myanmar Unicode names. A future Burmese translation would need native-speaker review. The baked Mohinga and vegetable-market sign defects remain open for visual polish. Phase 5.6.7 awaits approval.

## Changed files

- Resident data, placement and wildlife compatibility · `src/systems/village-npcs.js`, `src/systems/scenes.js`, `src/systems/village-layout.js`, `src/systems/village-life.js`
- Rendering, hit testing and interactions · `src/scenes/village-art.js`, `src/ui/world-targets.js`, `src/ui/household.js`, `src/ui/market.js`, `src/main.js`, `village.css`, `index.html`
- Tests and project records · `tests/day1.cjs`, `tests/engine-foundation.cjs`, `tests/village-assets.cjs`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`
