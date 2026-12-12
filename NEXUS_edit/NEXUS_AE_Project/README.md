# NEXUS: 45s vertical edit, After Effects 2026 project

## Setup (one time)
1. Install the 5 fonts in `fonts/`: Montserrat (Black Italic, ExtraBold) and Inter (Medium, SemiBold, Bold). Both are free under the SIL Open Font License.
2. Restart After Effects after you install them.

## Build the project
1. In After Effects 2026, choose **File > Scripts > Run Script File…** and pick `build_NEXUS_project.jsx`.
   (If the script can't save, turn on *Settings > Scripting & Expressions > Allow Scripts to Write Files and Access Network*.)
2. The script imports `footage/NEXUS_main_footage.mp4` and builds the comp **NEXUS_45s_9x16** (1080x1920, 30 fps, 45 s).
   It then saves `NEXUS_edit.aep` next to the script.

## What's inside
- **14 footage layers** (`FOOTAGE 01-14`), one per cut, each with its own audio. All of your voice comes from these layers. There's no music and no SFX.
  Every cut zooms in on your face (anchor point on the face), so the jump cuts feel seamless.
- **GRADE (Levels)** is an adjustment layer that applies a light lift to the footage only.
- **Captions** are one text layer per word (`CAP 07.2 LAUNCHPAD`, and so on). All captions are live text: there are no images.
- **Scenes and cards** are grouped under `… CTRL` null layers. Move or animate the null to move the whole group.
- **Counters** are text layers with a `Count (K)` slider (2 keyframes) and a small Source Text expression that formats it as `$10,000,000`.
- **Glow**: 6 hero layers get *Deep Glow 2*, kept subtle. If the plugin isn't found, the script uses the built-in Glow instead and names it "fallback".
- **Keyframes**: every move uses exactly 2 keyframes with a plain ease, so you can shape them in the Speed Graph.
  A few layers move twice (in, then out). Those have 2 + 2 keyframes.
- Comp markers show each cut and the line spoken in it.
- Motion blur is on for the graphic layers.

## Palette (sampled from the footage)
| name | hex | from |
|---|---|---|
| Ink | #08070F | room black |
| Panel | #14112A | card body |
| Violet | #6B4BFF | purple backlight |
| Lavender | #B4A4FF | backlight highlight |
| Lime | #CFEA5A | cardigan |
| White | #F4F2FF | text |
| Muted | #8E89A9 | secondary text |
