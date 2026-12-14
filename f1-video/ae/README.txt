THE F1 BOOM - After Effects 2026 project   (v3)
================================================

1. INSTALL THE FONTS (before anything else)
   /fonts  ->  install all 8 .ttf files (Exo 2, Titillium Web, JetBrains Mono).
   If AE is open, restart it afterwards.

2. BUILD THE PROJECT
   Keep this folder structure exactly as it is (the script finds /assets next to itself).
   After Effects 2026  >  File > Scripts > Run Script File...  >  F1_Boom_build.jsx
   It starts its own new, empty project (if one is open, AE asks whether to save it first),
   takes ~10-30 s, opens F1_BOOM_MAIN and saves F1_Boom.aep in this folder.
   When it finishes it shows a message. Each shot is built on its own: if anything goes
   wrong in one shot, the rest still builds and the message lists it under "Notes".
   Send me a photo of that message.

   Ran an older version before? Delete any F1_Boom.aep made by it and run this one.

3. WHAT YOU GET
   3840 x 2160, 30 fps, 26.5 s (795 frames)

   01_COMPS        F1_BOOM_MAIN  (the edit)  +  HUD_frame_and_chapters
   02_SHOTS        SH01 ... SH12, one precomp per shot, placed at its time in MAIN
   03_PARTS        tower rows, TV screen, driver line-art, start-light gantry
   04_PLACEHOLDERS PH_...  = real footage to find,  LOGO_... = logos to drop in
   05_YOUR_FOOTAGE your 3 clips      06_IMAGES  dotted maps      07_AUDIO  voice, music stems, SFX

   Layer stack in F1_BOOM_MAIN (top to bottom):
     GRAIN (overlay 7%)  >  HUD  >  SH12 ... SH01  >  BG
     A1  VOICEOVER (yours, untouched, starts at 1.5 s)
     A2-A4  MUSIC drums / bass / synths  (stems)
     A5-A23 SFX, one layer per sound
   All audio files start at 0 s, so they are already in sync.

4. KEYFRAMES
   Every move is exactly 2 keyframes, all LINEAR. Do your easing in the Speed Graph.
   (Three properties have 4 keyframes = two separate moves: HUD opacity in/out,
    ESPN logo in then dimmed, scan line in/out.)
   A few things use a small expression instead of piles of keyframes, each one commented:
     - SH02 shift lights (fill up and reset at each gear change)
     - SH03 counter text (driven by the 'Count' slider, which has 2 keyframes)
     - SH09 LIVE tag blink
     - GRAIN evolution

5. REPLACING PLACEHOLDERS
   Easiest: open the PH_/LOGO_ comp in 04_PLACEHOLDERS, drop your footage/logo on top,
   scale it to fill, then turn off or delete the STAND-IN / LABEL layers.
   Every shot that uses it updates automatically and keeps its animation.
   (Or select the PH layer in a shot and Alt/Option-drag your footage onto it.)

   PH_Qatar2023_postrace              Qatar GP 2023 - drivers exhausted by the heat (F1 / Sky Sports F1 YouTube)
   PH_Article_ESPN_2016_Ecclestone    ESPN, Feb 2016 - "F1 'worse than it has ever been' - Bernie Ecclestone"
   PH_Article_Autosport_payTV         Autosport - "F1's pay TV drive can only shrink its audience"
   PH_DriveToSurvive_S5_trailer       Netflix - Drive to Survive Season 5 official trailer (2023)
   PH_LasVegasGP_2023                 F1 YouTube - Las Vegas GP 2023 opening ceremony / crowd
   PH_Article_TheRace_Feb2025_...     The Race, Feb 2025 - ESPN extension talks (backup: ESPN press release Oct 2022)
   PH_Article_AppleTV_Oct2025         Autosport / ESPN / Bloomberg, Oct 17 2025 - Apple TV wins F1 US rights
   LOGO_Broadcaster_1..5              e.g. ESPN, Sky Sports F1, Canal+, Apple TV, Viaplay
   LOGO_ESPN, LOGO_F1, LOGO_ESPN_update, LOGO_AppleTV

   The articles in SH04 sit under an adjustment layer that makes them black & white.

6. GLOW
   Deep Glow 2 is added to the neon keywords, ECG line, ring, scan line, counter and start lights,
   with Exposure lowered so it stays subtle. If Deep Glow 2 isn't found the script uses AE's Glow
   instead and tells you in the final message.

7. AUDIO LEVELS
   The layers are mixed so that everything at 0 dB gives the balance you heard in the preview,
   but the preview also had a +6 dB master boost and a limiter. In AE it will play about 6 dB
   quieter. Raise it in your render/export (or add +6 dB on all audio layers).

8. DIFFERENCES FROM THE PREVIEW (small, by design)
   - SH02 kerbs: flat stripes bent into perspective with Corner Pin, so the spacing is true
     perspective rather than the preview's approximation.
   - The dotted world map and US map are PNG images (3,800+ dots as shape layers would make AE
     very slow). Pings, labels and everything else are live layers.
   - Text may sit a few pixels off the preview because AE and browsers measure fonts differently.
