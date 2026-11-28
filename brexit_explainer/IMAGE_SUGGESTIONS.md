# Image replacement guide: *Britain: Why the Instability?*

Every image in the video is a **separate layer** loading its own file (see `assets/`).
To replace one, drop a new file over the old one with the same name, or swap the layer.
All text is live text, not part of any image. Keep replacements **cool-toned**: use a blue/navy
duotone (Tint or Gradient Map in AE) on any photo so nothing turns warm.

| # | Time | Current placeholder (file) | Suggested replacement | Notes |
|---|------|----------------------------|-----------------------|-------|
| 1 | 0:00 – 0:06 | `illustrations/westminster_light.svg`: Parliament + Big Ben silhouette | Cut-out photo of the Palace of Westminster / Elizabeth Tower (background removed) | Desaturate + navy duotone; keep the red crack shape layer on top |
| 2 | 0:10 – 0:16 | `maps/uk_closeup.svg`: flat UK map | Vintage engraved map of the UK, or keep the flat map | Same aspect ratio (1000×1200) |
| 3 | 0:10 – 0:16 | `illustrations/ballot_paper.svg`: blank ballot | Scan/photo of the real 2016 EU referendum ballot paper | If the scan has printed text, hide the ballot text layers; keep the red **X** shape |
| 4 | 0:16 – 0:21 | `icons/pawn_grid_*.svg`: 100 pawn icons (52 red / 48 blue) | Keep. Optional: tiny crowd cut-outs | Grids are 3 aligned layers (base / leave / remain) |
| 5 | 0:22 – 0:23 | `icons/eu_star_ring_blue.svg`: EU star ring | Keep, or an EU flag fabric texture | Low opacity in the background |
| 6 | 0:24 – 0:34 | `fig_worker / fig_woman / fig_man_light.svg` (Leave side) | B&W cut-outs of a Leave campaign crowd / ordinary voters | Light-toned on the dark half |
| 7 | 0:29 – 0:34 | `fig_suit / fig_young / fig_woman_ink.svg` (Remain side) | B&W cut-outs: business people, students, Remain marchers | Dark-toned on the light half |
| 8 | 0:26 – 0:28 | Icons: passport, gavel, £ coin, border barrier | Photo cut-outs: blue UK passport, judge's gavel, £1 coin, border checkpoint barrier | Small, about 58 px inside the pills; icons may read better than photos at this size |
| 9 | 0:31 – 0:33 | Icons: ship, chart, shield | Container ship at Dover, rising stock chart, shield | Same as above |
| 10 | 0:35 – 0:37 | `maps/uk_closeup_light.svg`: UK map with crack | Keep, or a textured paper map | The crack is a shape layer (trim path) |
| 11 | 0:38 – 0:40 | `illustrations/rosette_blue.svg`: party rosette (2 split halves) | Photo of a real Conservative rosette, or the party logo | Replace **both** halves (same file; each half is masked by a wipe) |
| 12 | 0:40 – 0:49 | `portrait_cameron.svg`: placeholder bust | Press photo / official portrait of David Cameron | Circle crop, B&W or blue duotone, 400×400 |
| 13 | 0:43 – 0:49 | `portrait_johnson.svg` | Photo of Boris Johnson (2016 Vote Leave campaign) | Same as above |
| 14 | 0:43 – 0:49 | `portrait_gove.svg` | Photo of Michael Gove (2016 Vote Leave campaign) | Same as above |
| 15 | 0:50 – 1:03 | `illustrations/rosette_red.svg`: party rosette | Photo of a Labour rosette (red rose) | |
| 16 | 0:52 – 1:03 | `industrial_town_light.svg`: terraces, chimneys, pit head | Photo of a post-industrial northern English / Midlands town (terraced streets, colliery headframe, old mill) | 45% opacity behind the figures; blue duotone |
| 17 | 0:52 – 1:03 | `fig_worker_light.svg` etc. (working-class voters) | Archive cut-outs of factory workers / miners | |
| 18 | 0:56 – 1:03 | `westminster_light.svg` (small), `fig_suit / fig_young_light.svg` | Photo of Labour MPs in the Commons; young voters at the 2018–19 "People's Vote" marches | |
| 19 | 1:07 – 1:09 | `westminster_ink.svg` | Photo of a packed House of Commons chamber during a Brexit vote | Under the big "HOW?" |
| 20 | 1:09 – 1:12 | Card icons: handshake, passport | Lorries queueing at the Port of Dover; UK Border Force sign | Circle crop inside the navy disc |
| 21 | 1:13 – 1:15 | `maps/ireland_republic.svg` + `northern_ireland.svg` | Keep the maps. Optional extra: photo of the open Irish border (road sign / bridge) | The border line is a shape layer |
| 22 | 1:17 – 1:20 | Timeline portraits: Cameron, May, Johnson | Official portraits of David Cameron, Theresa May, Boris Johnson | 136 px circles |
| 23 | 1:19 – 1:21 | `fig_protester_light.svg` × 5 | Real Brexit protest photos outside Parliament | If the photo already shows signs, hide the sign text layers |
| 24 | 1:21 – 1:24 | `maps/europe_context.svg`, `eu27.svg`, `uk_europe.svg` | Keep (UK drifts away), or a shaded relief map | Keep all 3 aligned (1920×1080) |
| 25 | 1:24 – end | `maps/uk_closeup_light.svg` (finale) | Keep, or a satellite night image of the UK | Crack shape on top |
| 26 | Throughout | Decor: `pattern_fleur_*` (fleur-de-lis), `rose_window_*` (Gothic rose window), `haussmann_rail_*` (Paris iron balcony), `laurel_frame_*`, `nouveau_corner_*` | Optional: toile de Jouy texture, line art of the Notre-Dame rose window, Art Nouveau Métro ironwork (Guimard) | French heritage layer; keep it at low opacity |
| 27 | Throughout | `decor/paper_grain.png` | Real paper / canvas scan | Overlay blend, about 80% |

**Fonts used** (all free Google Fonts, needed for the AE project): Playfair Display (700, 400 italic, 700 italic),
Oswald (500/600), Barlow Condensed (500/600), Parisienne.

**Photo licensing:** official UK government / Parliament portraits are usually under the Open Government Licence or
the Parliamentary Copyright licence (Wikimedia Commons lists the licence for each file). Check each one before publishing.
