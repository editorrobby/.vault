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
   01 MAIN                      Inspection vs Appraisal - MAIN (1080x1920, 30 fps, 33.1 s)
   02 Scenes                    one precomp per scene, each with its own VOICE audio
   03 Scene elements (nested)   cards, pills, badges, full-screen graphics
   04 Footage                   your clip

MAIN COMP = 10 SCENE PRECOMPS (each only as long as it is on screen)
   S01 Hook                        0.00 - 2.43
   S02 Offer accepted              2.43 - 7.27
   S03 Home inspector              7.27 - 10.40   (card grows to full screen)
   S04 Inspection checklist  FS   10.40 - 14.37   (sits above S05 for the zoom-out)
   S05 Private report             14.13 - 17.37
   S06 Appraisal                  17.37 - 19.57
   S07 Bank sends appraiser  FS   19.23 - 21.07   (above S06 and S08: circle wipe in,
                                                    house card morphs into the value card)
   S08 Appraised value            20.70 - 23.80
   S09 Nearby homes          FS   23.80 - 25.67   (above S10 for the fade out)
   S10 Summary                    25.57 - 33.10
   Scene names are also comp markers in MAIN.
   Overlaps exist only where a transition needs both scenes at once.

INSIDE EVERY SCENE
   CAP ..        captions - live text, word-by-word "Reveal" animator
                 (Range Selector Start 0 -> 100, 2 keys) + "Highlight" animator
   KW ..         big keywords + small lead-in lines
   graphics      shape layers / nested element precomps
   Footage N     your clip, video only (audio off)
   VOICE N       your clip, audio only (video off) - the scene's own audio.
                 The VOICE pieces butt together across scenes with no gaps or
                 overlaps (a new piece starts at each trimmed pause).

LAYER LENGTHS
   Every layer, nested precomp and scene is trimmed to the frames where it
   is actually seen. Example: in S04 the footage layer only exists for the
   3 frames that show through the zoom-out.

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
