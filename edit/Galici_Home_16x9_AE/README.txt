GALICI - "Buying a home in 10 years"   |   16:9   1920x1080   30 fps   18.5 s
After Effects 2026 project builder

1) Install the fonts in /fonts (double-click each > Install), then restart After Effects:
     Inter Medium / SemiBold / Bold / ExtraBold   +   Archivo Black   (free, SIL Open Font License)
2) After Effects > File > Scripts > Run Script File...  >  Galici_Home_16x9_build.jsx
3) When asked, select your original clip: VID_20261212_194654_919.mp4
4) File > Save As... to save the .aep

Project layout
  GALICI HOME EDIT (16x9)
    MAIN - Galici Home Edit (16x9)      <- main comp, markers on every cut
    01 Footage                          <- your clip
    02 Precomps                         <- cards, cutaway, buttons, chips (each element = own layer)
    03 Captions                         <- one precomp per caption phrase, one text layer per word

Main comp, top to bottom
  CURSOR
  BIG 1-4        big 2-line captions (Archivo Black), words pop in on the spoken word
  CAP 01-17      small word-by-word captions (Inter SemiBold)
  CARD - Home price / Biggest financial goals / 3 steps + button / PILL - Finance plan / CARD - Age slider / CARD - House
  CUTAWAY - 10-year plan
  VIDEO - Shot 1-9   your clip split at each cut (punch-ins); audio OFF on these
  AUDIO - Original voice   the ONLY audio layer (video switched off). No music, no SFX.

Keyframes
  Every move is exactly 2 keyframes (start -> end), e.g. scale 82 -> 100.
  A layer that moves in AND out simply has 2 pairs. Ease is set only as speed-graph influence,
  so shape it yourself in the Graph Editor.
  Numbers (years 0->10, age 20->28, 2026->2036, $250,000->$420,000) = Slider Control with
  2 keyframes driving the Source Text expression. The typing in "Finance plan" works the same way.

Glow
  Deep Glow 2 is added (default settings) only to accent layers: amber caption words, the year,
  the age number, progress/chart lines, button. Lower Exposure/Radius to taste.
  If Deep Glow 2 isn't found, AE's built-in Glow is used at low intensity.

Colors (taken from the footage)
  Royal blue #1E4FD8   Navy #0C1D67   Deep navy #060D2E   Card navy #070D2A
  Lamp amber #F2B65A   Highlight #FFE3B0   Warm red (PRICEY / +68%) #FF6A4D   Ink #0E1630

Note: home prices and goal bars are example values (marked "Example" on the card).
