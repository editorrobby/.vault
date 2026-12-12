INSPECTION vs APPRAISAL - After Effects 2026 project
=====================================================

1) INSTALL FONTS  (Fonts folder - both free, SIL Open Font License)
   Inter Medium / SemiBold / Bold / ExtraBold  +  Archivo Black
   Install them, then restart After Effects.

2) PUT YOUR FOOTAGE NEXT TO THE SCRIPT
   Copy "Copy of Inspection and appraisal.mp4" into this folder.
   (Any .mp4 with "inspection" in its name is found automatically,
    otherwise the script asks you to pick the file.)

3) RUN
   After Effects > File > Scripts > Run Script File... > Inspection_vs_Appraisal_BUILD.jsx
   Wait for the "Done!" message, then File > Save As... (.aep).

PROJECT PANEL
   01 MAIN        Inspection vs Appraisal - MAIN   (1080x1920, 30 fps, 33.1 s)
   02 Precomps    cards, full-screen scenes, pills, badges, VOICE
   03 Footage     your clip

MAIN COMP - LAYER ORDER (top to bottom)
   CAP 01..41        captions - live text, word-by-word "Reveal" animator
                     (Range Selector Start 0 -> 100, 2 keys) + "Highlight"
                     animator for the copper words
   KW - ...          big keywords (Archivo Black) + small lead-in lines
   Summary - ...     Inspection card / Appraisal card / VS badge
   FS3 - ...         full screen: nearby homes map
   Card - Appraised value content, House card -> Value card (morph)
   FS2 - ...         full screen: bank sends the appraiser
   Card B - Private report
   FS1 - ...         full screen: inspection checklist
   Card A - ...      offer content, inspector content, check badge,
                     background (the background grows into FS1)
   Hook - ...        INSPECTION / vs / APPRAISAL
   VOICE             your audio, ONE layer (precomp of the 6 trimmed parts)
   Footage 1..9      your clip split at the trimmed pauses (audio off)

KEYFRAMES
   Every move is exactly 2 keyframes with Easy Ease (outgoing 33%,
   incoming 80% influence) - shape them in the Graph Editor.
   Slow pushes on the footage use 33/33.
   Counters ($425,000 and 0-100%) = a "Value" slider (2 keys) driving the
   Source Text through a short expression.

DEEP GLOW 2
   Used on 10 accent layers only (hook INSPECTION, keyword INSPECTION,
   keyword VALUE, check badge, last tracker dot, copper house outline,
   progress bar, "Correct value" pill, your-home pin, INDEPENDENT tag). Effect opacity is set to 60% so it stays subtle.
   If Deep Glow 2 isn't found, the built-in Glow is used instead and is
   named "Glow (Deep Glow 2 not installed)".

NOTES
   * Phone clips are often stored sideways. If AE imports the clip as
     1280x720, the script rotates the footage layers 90 deg automatically.
   * The prices ($425K, $418K, $431K, $426K) are example numbers - edit the
     text layers / the "Value" slider.
   * The audio cuts have no crossfades. If you hear a click at a cut, add a
     2-frame audio fade inside the VOICE precomp.
   * No music, no SFX.
