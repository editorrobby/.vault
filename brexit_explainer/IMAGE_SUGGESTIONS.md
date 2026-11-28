# Image replacement guide: *Britain: Why the Instability?* (v2)

Every image is a **separate layer** loading its own file (see `assets/`); replace a file with the same name to swap it.
All text is live text. **Characters are not images:** they are rigs built from shape layers (head, torso, arms, legs, hats, props)
parented to nulls, so they can be animated and recoloured. Keep photos **cool-toned** (navy tint / gradient map).

| # | Time | Current placeholder (file) | Suggested replacement | Notes |
|---|------|----------------------------|-----------------------|-------|
| 1 | 0:00 – 0:07 | `illustrations/westminster_light.svg`: Parliament + Big Ben | Cut-out photo of the Palace of Westminster | Navy duotone; storm cloud, rain and crack stay on top |
| 2 | 0:00 – 0:07 | `decor/bigben_dial_dark.svg` + hour/minute hands | Line-art trace of the real Elizabeth Tower clock face | Hands are separate layers and rotate |
| 3 | 0:00 – 0:07 | `illustrations/phone_box.svg`, `decor/railings_dark.svg` | Photo cut-out of a K6 red phone box; Westminster iron railings | |
| 4 | 0:07 – 0:09 | `illustrations/bus_body.svg` + `bus_wheel.svg` | Side-on photo of a red Routemaster / New Routemaster | Keep wheels as separate layers so they spin; "BREXIT" is a text layer |
| 5 | 0:09 – 0:12 | `illustrations/polling_station.svg` + `sign_board.svg` | Photo of a UK polling station (church hall / school) with its real sign | The sign text is a text layer |
| 6 | 0:09 – 0:16 | `decor/postmark_navy.svg`, `decor/bunting.svg`, `icons/union_flag.svg` | Keep (graphic). Optional: real Union Jack bunting photo | |
| 7 | 0:12 – 0:16 | `illustrations/ballot_paper.svg` + pencil shape | Scan of the real 2016 referendum ballot | Hide the ballot text layers if the scan has printed text |
| 8 | 0:16 – 0:21 | `icons/pawn_grid_*.svg` | Keep, or tiny crowd cut-outs | |
| 9 | 0:21 – 0:34 | Icons: passport, gavel, £ coin, barrier, ship, chart, shield | Photo cut-outs: blue UK passport, gavel, £1 coin, Dover border barrier, container ship | Small (about 58 px), so icons may read better |
| 10 | 0:35 – 0:37 | `maps/uk_closeup.svg` (two halves split by a crack) | Textured / engraved UK map | Replace both halves (same file) |
| 11 | 0:38 – 0:40 | `illustrations/rosette_blue.svg` (two halves) | Photo of a real Conservative rosette | |
| 12 | 0:40 – 0:49 | `portrait_cameron / johnson / gove.svg` inside `decor/stamp_frame.svg` | 2016 campaign press photos, black-and-white or navy tint, square crop | They sit inside postage-stamp frames |
| 13 | 0:47 – 0:50 | `illustrations/newspaper.svg` | Keep (masthead "The Daily Briton" is fictional, as text), or a real 24 June 2016 front page | Use a real paper's name only with permission |
| 14 | 0:50 – 1:03 | `illustrations/rosette_red.svg` | Labour rose rosette photo | |
| 15 | 0:52 – 1:03 | `illustrations/industrial_town_ink.svg` | Photo of a northern / Midlands ex-industrial town: terraced streets, colliery headframe | 26% opacity behind the characters |
| 16 | 0:56 – 1:03 | `illustrations/london_skyline_ink.svg` + `london_eye_wheel_ink.svg` | London skyline silhouette photo | The Eye wheel is separate and rotates |
| 17 | 1:07 – 1:09 | Commons benches (shape layers) | Photo of the green benches of the House of Commons | MPs are character rigs that bob up and down |
| 18 | 1:09 – 1:15 | Card icons: handshake, passport; `maps/ireland_*.svg` | Lorries at Dover; UK Border Force sign; keep the Ireland map | Border line is a shape layer |
| 19 | 1:16 – 1:21 | `decor/bigben_dial_light.svg`, `illustrations/door_no10.svg` | Photo of the No.10 Downing Street door | "10" is a text layer |
| 20 | 1:17 – 1:20 | `portrait_cameron / may / johnson.svg` | Official portraits of Cameron, May, Johnson | Circle crop |
| 21 | 1:19 – 1:21 | `illustrations/rain_cloud_light.svg` + protest signs | Keep; or real Brexit protest photos outside Parliament | Sign texts are text layers |
| 22 | 1:21 – 1:24 | `maps/europe_context.svg`, `eu27.svg`, `uk_europe.svg` | Keep (UK drifts away) | |
| 23 | 1:24 – end | `illustrations/fingerpost_post.svg` + `fingerpost_arm.svg`, `maps/uk_closeup_light.svg` | Photo of a traditional white British fingerpost | Arm texts are text layers |
| 24 | Throughout | `decor/pattern_check_light.svg` (Prince of Wales check), `decor/pattern_tudor_dark.svg` (Tudor-rose damask), `decor/roundel_badge.svg` | Optional: real tweed / Prince of Wales check fabric scan; William Morris wallpaper scan | Low opacity |
| 25 | Throughout | `decor/paper_grain.png` | Real paper scan | Overlay blend |

**Fonts** (free Google Fonts): Libre Caslon Display, Libre Baskerville (700, italics), Oswald, Barlow Condensed, Pinyon Script.

**Photo licensing:** official UK government / Parliament portraits are usually under the Open Government Licence or the
Parliamentary Copyright licence (Wikimedia Commons lists the licence for each file). Check each one before publishing.
