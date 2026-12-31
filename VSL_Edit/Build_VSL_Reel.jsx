/*  VSL Reel – After Effects 2026 project builder
    -------------------------------------------------
    File > Scripts > Run Script File...  and pick this file.
    1. Install the fonts in /Fonts first (Inter Tight Medium + ExtraBold, Instrument Serif Italic).
    2. Keep your original clip VID_20261212_235523_605.mp4 next to this script
       (or pick it when asked).
    Structure: VSL_Reel_MAIN > 6 scene precomps (SC01-SC06), each with its own footage + audio
    > element precomps (cards / full-screen). Every layer is trimmed to what is seen.
    Keyframes: only the ones each move needs (2 per move), LINEAR, so you can shape
    them in the speed graph. Set APPLY_EASE = true to get the eases used in the preview.
*/
var APPLY_EASE = false;
var USE_DEEP_GLOW = true;

(function () {
var D = {"fps":30,"main":"MAIN","fonts":{"sans_xb":"InterTight-ExtraBold","sans_md":"InterTight-Medium","serif_it":"InstrumentSerif-Italic"},"footage":{"file":"VID_20261212_235523_605.mp4","w":720,"h":1280,"fps":25},"order":["CARD_BROWSER","FS_VSL","CARD_GROWTH","CARD_PLAYER","CARD_CHECK","SC01","SC02","SC03","SC04","SC05","SC06","MAIN"],"comps":{"CARD_BROWSER":{"name":"SC01_CARD_Browser","w":720,"h":440,"dur":2.7666666666666666,"layers":[{"type":"shape","name":"Card bg","groups":[{"kind":"rect","size":[680,400],"pos":[360,220],"round":34,"fill":"#EEE9E1"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"shape","name":"Window dots","groups":[{"kind":"ellipse","size":[16,16],"pos":[64,62],"fill":"#3E766D"},{"kind":"ellipse","size":[16,16],"pos":[90,62],"fill":"#A88F6A"},{"kind":"ellipse","size":[16,16],"pos":[116,62],"fill":"#0E1320"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"shape","name":"URL pill","groups":[{"kind":"rect","size":[340,40],"pos":[400,62],"round":20,"fill":"#E1DAD0"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"text","name":"URL text","text":"yourbrand.com","font":"sans_md","size":22,"tracking":0,"color":"#857E73","tr":{"anchor":[0.0,-6.0],"position":[400,62]},"fx":[],"width":151.0,"in":0.0,"out":2.7666666666666666,"align":"center"},{"type":"shape","name":"Hero","groups":[{"kind":"rect","size":[600,160],"pos":[360,180],"round":20,"fill":"#0E1320"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"text","name":"Hero text","text":"online business","font":"serif_it","size":62,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-22.5],"position":[360,180]},"fx":[],"width":344.0,"in":0.0,"out":2.7666666666666666,"align":"center"},{"type":"shape","name":"Text lines","groups":[{"kind":"rect","size":[330,16],"pos":[225,300],"round":8,"fill":"#D9D2C6"},{"kind":"rect","size":[230,16],"pos":[175,334],"round":8,"fill":"#D9D2C6"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"shape","name":"Button","groups":[{"kind":"rect","size":[170,54],"pos":[565,317],"round":27,"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.7666666666666666},{"type":"text","name":"Button text","text":"Shop now","font":"sans_xb","size":22,"tracking":0,"color":"#EEE9E1","tr":{"anchor":[0.0,-6.0],"position":[565,317]},"fx":[],"width":107.0,"in":0.0,"out":2.7666666666666666,"align":"center"}],"folder":"elements"},"FS_VSL":{"name":"SC02_FS_VSL_Fullscreen","w":1080,"h":1920,"dur":2.6,"layers":[{"type":"solid","name":"BG gradient","w":1080,"h":1920,"color":"#0E1320","ramp":{"start":[540,0],"end":[540,1920],"c0":"#0E1320","c1":"#1E2B24"},"in":0,"out":2.6,"tr":{"anchor":[540,960],"position":[540,960]}},{"type":"text","name":"VSL big","text":"VSL","font":"sans_xb","size":330,"tracking":-30,"color":"#F5F1EA","tr":{"anchor":[0.0,-121.171875],"position":{"k":[[1.3333333333333333,[540,900],"io"],[1.6,[540,640],"lin"]]},"scale":{"k":[[0.03333333333333333,[118,118],"out"],[0.3333333333333333,[100,100],"lin"],[1.3333333333333333,[100,100],"io"],[1.6,[42,42],"lin"]]},"opacity":{"k":[[0.03333333333333333,0,"out"],[0.23333333333333334,100,"lin"]]}},"fx":[{"type":"glow","intensity":0.35,"radius":60}],"width":612.8074218749999,"in":0.03333333333333333,"out":2.6,"align":"center"},{"type":"text","name":"Expand Video","text":"Video","font":"serif_it","size":176,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-64.5],"position":{"k":[[1.4,[540,910],"out"],[1.6666666666666667,[540,860],"lin"]]},"opacity":{"k":[[1.4,0,"out"],[1.6,100,"lin"]]}},"fx":[],"width":349.0,"in":1.4,"out":2.6,"align":"center"},{"type":"text","name":"Expand Sales","text":"Sales","font":"serif_it","size":176,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-64.5],"position":{"k":[[1.5666666666666667,[540,1075],"out"],[1.8333333333333333,[540,1025],"lin"]]},"opacity":{"k":[[1.5666666666666667,0,"out"],[1.7666666666666666,100,"lin"]]}},"fx":[],"width":314.0,"in":1.5666666666666667,"out":2.6,"align":"center"},{"type":"text","name":"Expand Letters","text":"Letters","font":"serif_it","size":176,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-62.5],"position":{"k":[[1.8666666666666667,[540,1240],"out"],[2.1333333333333333,[540,1190],"lin"]]},"opacity":{"k":[[1.8666666666666667,0,"out"],[2.066666666666667,100,"lin"]]}},"fx":[],"width":409.0,"in":1.8666666666666667,"out":2.6,"align":"center"}],"folder":"elements"},"CARD_GROWTH":{"name":"SC03_CARD_Growth","w":700,"h":420,"dur":2.4,"layers":[{"type":"shape","name":"Card bg","groups":[{"kind":"rect","size":[660,380],"pos":[350,210],"round":34,"fill":"#EEE9E1"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.4},{"type":"text","name":"Title","text":"Our growth","font":"sans_xb","size":34,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-9.0],"position":[60.0,82]},"fx":[],"width":183.0,"in":0.0,"out":2.4,"align":"left"},{"type":"shape","name":"Pill","groups":[{"kind":"rect","size":[196,46],"pos":[548,82],"round":23,"fill":"#9CCBC3"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.4},{"type":"text","name":"Pill text","text":"Marketing \u2191","font":"sans_xb","size":22,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-6.5],"position":[548,82]},"fx":[],"width":135.0,"in":0.0,"out":2.4,"align":"center"},{"type":"shape","name":"Grid","groups":[{"kind":"path","pts":[[60,170],[640,170]],"stroke":"#D9D2C6","strokeW":2},{"kind":"path","pts":[[60,245],[640,245]],"stroke":"#D9D2C6","strokeW":2},{"kind":"path","pts":[[60,320],[640,320]],"stroke":"#D9D2C6","strokeW":2}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":2.4},{"type":"shape","name":"Growth line","groups":[{"kind":"path","pts":[[70,318],[150,300],[225,306],[305,262],[385,248],[460,196],[540,172],[622,128]],"stroke":"#3E766D","strokeW":8,"trimEnd":{"k":[[0.23333333333333334,0,"io"],[1.4333333333333333,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.23333333333333334,"out":2.4},{"type":"shape","name":"End dot","groups":[{"kind":"ellipse","size":[26,26],"pos":[0,0],"fill":"#3E766D","stroke":"#EEE9E1","strokeW":5}],"tr":{"anchor":[0,0],"position":[622,128],"scale":{"k":[[1.3333333333333333,[0,0],"out"],[1.5666666666666667,[100,100],"lin"]]}},"fx":[],"in":1.3333333333333333,"out":2.4}],"folder":"elements"},"CARD_PLAYER":{"name":"SC04_CARD_VSL_Player","w":640,"h":490,"dur":3.6,"layers":[{"type":"shape","name":"Card bg","groups":[{"kind":"rect","size":[600,450],"pos":[320,245],"round":36,"fill":"#EEE9E1"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":3.6},{"type":"shape","name":"Video area","groups":[{"kind":"rect","size":[556,300],"pos":[320,172],"round":24,"fill":"#0E1320"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":3.6},{"type":"text","name":"Video label","text":"VSL","font":"sans_xb","size":26,"tracking":60,"color":"#9CCBC3","tr":{"anchor":[0.0,-10.0],"position":[68.0,58]},"fx":[],"width":53.12,"in":0.0,"out":3.6,"align":"left"},{"type":"shape","name":"Play button","groups":[{"kind":"ellipse","size":[108,108],"pos":[0,0],"fill":"#EEE9E1"},{"kind":"path","pts":[[-14,-22],[24,0],[-14,22]],"closed":true,"fill":"#0E1320"}],"tr":{"anchor":[0,0],"position":[320,172],"scale":{"k":[[0.13333333333333333,[0,0],"out"],[0.43333333333333335,[100,100],"lin"]]}},"fx":[],"in":0.13333333333333333,"out":3.6},{"type":"shape","name":"Progress track","groups":[{"kind":"rect","size":[540,10],"pos":[270,0],"round":5,"fill":"#D9D2C6"}],"tr":{"anchor":[0,0],"position":[50,360]},"fx":[],"in":0.0,"out":3.6},{"type":"shape","name":"Progress fill","groups":[{"kind":"rect","size":[540,10],"pos":[270,0],"round":5,"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[50,360],"scale":{"k":[[0.23333333333333334,[0,100],"lin"],[3.533333333333333,[100,100],"lin"]]}},"fx":[],"in":0.23333333333333334,"out":3.6},{"type":"text","name":"Card title","text":"Video Sales Letter","font":"sans_xb","size":30,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-12.0],"position":[50.0,412]},"fx":[],"width":266.0,"in":0.0,"out":3.6,"align":"left"},{"type":"text","name":"Card time","text":"0:45","font":"sans_md","size":24,"tracking":0,"color":"#857E73","tr":{"anchor":[0.0,-8.5],"position":[568,412]},"fx":[],"width":48.0,"in":0.0,"out":3.6,"align":"center"}],"folder":"elements"},"CARD_CHECK":{"name":"SC05_CARD_Checklist","w":660,"h":412,"dur":6.9,"layers":[{"type":"shape","name":"Card bg","groups":[{"kind":"rect","size":[640,392],"pos":[330,206],"round":36,"fill":"#EEE9E1"}],"tr":{"anchor":[0,0],"position":[0,0]},"fx":[],"in":0.0,"out":6.9},{"type":"text","name":"Header","text":"WHAT A VSL SHOWS","font":"sans_xb","size":22,"tracking":160,"color":"#857E73","tr":{"anchor":[0.0,-8.0],"position":[330,62]},"fx":[],"width":282.80000000000007,"in":0.0,"out":6.9,"align":"center"},{"type":"shape","name":"Row1 ring","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"stroke":"#3E766D","strokeW":4}],"tr":{"anchor":[0,0],"position":[70,122]},"fx":[],"in":0.0,"out":6.9},{"type":"shape","name":"Row1 dot","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[70,122],"scale":{"k":[[0.6666666666666666,[40,40],"out"],[0.8666666666666667,[100,100],"lin"]]}},"fx":[],"in":0.6666666666666666,"out":6.9},{"type":"shape","name":"Row1 check","groups":[{"kind":"path","pts":[[-10,1],[-3,9],[11,-8]],"stroke":"#EEE9E1","strokeW":5,"trimEnd":{"k":[[0.7333333333333333,0,"out"],[0.9666666666666667,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[70,122]},"fx":[],"in":0.7333333333333333,"out":6.9},{"type":"text","name":"Row1 text","text":"Your services","font":"sans_xb","size":36,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-14.0],"position":{"k":[[0.6666666666666666,[86.0,122],"out"],[0.9666666666666667,[112.0,122],"lin"]]},"opacity":{"k":[[0.6666666666666666,0,"out"],[0.9,100,"lin"]]}},"fx":[],"width":236.0,"in":0.6666666666666666,"out":6.9,"align":"left"},{"type":"shape","name":"Row2 ring","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"stroke":"#3E766D","strokeW":4}],"tr":{"anchor":[0,0],"position":[70,192]},"fx":[],"in":0.0,"out":6.9},{"type":"shape","name":"Row2 dot","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[70,192],"scale":{"k":[[2.7,[40,40],"out"],[2.933333333333333,[100,100],"lin"]]}},"fx":[],"in":2.7,"out":6.9},{"type":"shape","name":"Row2 check","groups":[{"kind":"path","pts":[[-10,1],[-3,9],[11,-8]],"stroke":"#EEE9E1","strokeW":5,"trimEnd":{"k":[[2.7666666666666666,0,"out"],[3.033333333333333,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[70,192]},"fx":[],"in":2.7666666666666666,"out":6.9},{"type":"text","name":"Row2 text","text":"Social proof","font":"sans_xb","size":36,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-10.5],"position":{"k":[[2.7,[86.0,192],"out"],[3.0,[112.0,192],"lin"]]},"opacity":{"k":[[2.7,0,"out"],[2.966666666666667,100,"lin"]]}},"fx":[],"width":206.0,"in":2.7,"out":6.9,"align":"left"},{"type":"shape","name":"Row3 ring","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"stroke":"#3E766D","strokeW":4}],"tr":{"anchor":[0,0],"position":[70,262]},"fx":[],"in":0.0,"out":6.9},{"type":"shape","name":"Row3 dot","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[70,262],"scale":{"k":[[4.233333333333333,[40,40],"out"],[4.433333333333334,[100,100],"lin"]]}},"fx":[],"in":4.233333333333333,"out":6.9},{"type":"shape","name":"Row3 check","groups":[{"kind":"path","pts":[[-10,1],[-3,9],[11,-8]],"stroke":"#EEE9E1","strokeW":5,"trimEnd":{"k":[[4.3,0,"out"],[4.533333333333333,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[70,262]},"fx":[],"in":4.3,"out":6.9},{"type":"text","name":"Row3 text","text":"Added value","font":"sans_xb","size":36,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-13.0],"position":{"k":[[4.233333333333333,[86.0,262],"out"],[4.533333333333333,[112.0,262],"lin"]]},"opacity":{"k":[[4.233333333333333,0,"out"],[4.466666666666667,100,"lin"]]}},"fx":[],"width":212.0,"in":4.233333333333333,"out":6.9,"align":"left"},{"type":"shape","name":"Row4 ring","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"stroke":"#3E766D","strokeW":4}],"tr":{"anchor":[0,0],"position":[70,332]},"fx":[],"in":0.0,"out":6.9},{"type":"shape","name":"Row4 dot","groups":[{"kind":"ellipse","size":[46,46],"pos":[0,0],"fill":"#3E766D"}],"tr":{"anchor":[0,0],"position":[70,332],"scale":{"k":[[6.466666666666667,[40,40],"out"],[6.666666666666667,[100,100],"lin"]]}},"fx":[],"in":6.466666666666667,"out":6.9},{"type":"shape","name":"Row4 check","groups":[{"kind":"path","pts":[[-10,1],[-3,9],[11,-8]],"stroke":"#EEE9E1","strokeW":5,"trimEnd":{"k":[[6.533333333333333,0,"out"],[6.766666666666667,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[70,332]},"fx":[],"in":6.533333333333333,"out":6.9},{"type":"text","name":"Row4 text","text":"Their pain points","font":"sans_xb","size":36,"tracking":0,"color":"#0E1320","tr":{"anchor":[0.0,-10.5],"position":{"k":[[6.466666666666667,[86.0,332],"out"],[6.766666666666667,[112.0,332],"lin"]]},"opacity":{"k":[[6.466666666666667,0,"out"],[6.7,100,"lin"]]}},"fx":[],"width":284.0,"in":6.466666666666667,"out":6.9,"align":"left"}],"folder":"elements"},"SC01":{"name":"SC01_Hook_OnlineBusiness","w":1080,"h":1920,"dur":6.433333333333334,"layers":[{"type":"footage","name":"FOOTAGE S01 era of online business","src":"MAIN","src_in":13.04,"start":-13.04,"in":0,"out":6.366666666666666,"audio":true,"tr":{"anchor":[360,640],"position":[567,900],"scale":{"k":[[0.0,[205.2,205.2],"out"],[0.4666666666666667,[180.4,180.4],"lin"],[6.366666666666666,[186,186],"lin"]]}},"fx":[{"type":"blur","repeat":true,"blurriness":{"k":[[0.0,40,"out"],[0.4666666666666667,0,"lin"]]}}]},{"type":"precomp","name":"CARD_Browser","comp":"CARD_BROWSER","start":1.733333,"in":1.7333333333333334,"out":4.5,"tr":{"anchor":[360.0,220.0],"position":[540,1385],"scale":{"k":[[1.7333333333333334,[72,72],"out"],[2.066666666666667,[100,100],"lin"],[4.3,[100,100],"in"],[4.5,[86,86],"lin"]]},"opacity":{"k":[[1.7333333333333334,0,"out"],[1.9333333333333333,100,"lin"],[4.3,100,"in"],[4.5,0,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":38,"distance":18,"direction":180,"softness":60}]},{"type":"text","name":"CAP01A In The Era Of","text":"IN THE ERA OF","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":407.20000000000005,"in":0.03333333333333333,"out":2.466666666666667,"reveal":{"start":{"k":[[0.03333333333333333,0,"out"],[1.4,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP01B online business,","text":"online business,","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-34.0],"position":[540,1090],"scale":{"k":[[1.6666666666666667,[78,78],"out"],[1.8666666666666667,[100,100],"lin"]]},"opacity":{"k":[[1.6666666666666667,0,"out"],[1.8,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":661.0,"in":1.6666666666666667,"out":2.466666666666667,"align":"center"},{"type":"text","name":"CAP02A One Of The Most","text":"ONE OF THE MOST","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":534.4000000000001,"in":2.566666666666667,"out":3.7333333333333334,"reveal":{"start":{"k":[[2.566666666666667,0,"out"],[2.933333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP02B important things","text":"important things","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[3.1333333333333333,[78,78],"out"],[3.3666666666666667,[100,100],"lin"]]},"opacity":{"k":[[3.1333333333333333,0,"out"],[3.2666666666666666,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":723.0,"in":3.1333333333333333,"out":3.7333333333333334,"align":"center"},{"type":"text","name":"CAP03A That You Should Take Into","text":"THAT YOU SHOULD TAKE INTO","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":892.4000000000003,"in":3.7333333333333334,"out":5.2,"reveal":{"start":{"k":[[3.7333333333333334,0,"out"],[4.4,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP03B consideration","text":"consideration","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-42.5],"position":[540,1090],"scale":{"k":[[4.566666666666666,[78,78],"out"],[4.8,[100,100],"lin"]]},"opacity":{"k":[[4.566666666666666,0,"out"],[4.733333333333333,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":583.0,"in":4.566666666666666,"out":5.2,"align":"center"},{"type":"text","name":"CAP04A Is How Do You","text":"IS HOW DO YOU","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":461.2000000000001,"in":5.2,"out":6.433333333333334,"reveal":{"start":{"k":[[5.2,0,"out"],[5.633333333333334,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP04B market yourself?","text":"market yourself?","font":"serif_it","size":116,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[5.833333333333333,[78,78],"out"],[6.033333333333333,[100,100],"lin"]]},"opacity":{"k":[[5.833333333333333,0,"out"],[5.966666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46},{"type":"glow","intensity":0.4,"radius":44}],"width":703.0,"in":5.833333333333333,"out":6.433333333333334,"align":"center"},{"type":"shape","name":"TITLE pill","groups":[{"kind":"rect","size":[640,190],"pos":[0,0],"round":40,"fill":"#0E1320","fillOpacity":78}],"tr":{"anchor":[0,0],"position":[540,345],"scale":{"k":[[0.1,[80,80],"out"],[0.43333333333333335,[100,100],"lin"]]},"opacity":{"k":[[0.1,0,"out"],[0.3,100,"lin"],[3.5,100,"in"],[3.7333333333333334,0,"lin"]]}},"fx":[],"in":0.1,"out":3.7333333333333334},{"type":"text","name":"TITLE line1","text":"THE ONE FORMAT","font":"sans_xb","size":46,"tracking":120,"color":"#F5F1EA","tr":{"anchor":[0.0,-17.0],"position":[540,300],"opacity":{"k":[[3.5,100,"in"],[3.7333333333333334,0,"lin"]]}},"fx":[],"width":470.7599999999999,"in":0.16666666666666666,"out":3.7333333333333334,"reveal":{"start":{"k":[[0.16666666666666666,0,"out"],[0.5333333333333333,100,"lin"]]},"opacity":0,"offsetY":24,"blur":6},"align":"center"},{"type":"text","name":"TITLE line2","text":"behind our success","font":"serif_it","size":86,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-32.0],"position":{"k":[[0.36666666666666664,[540,404],"out"],[0.7,[540,378],"lin"]]},"opacity":{"k":[[0.36666666666666664,0,"out"],[0.5666666666666667,100,"lin"],[3.5,100,"in"],[3.7333333333333334,0,"lin"]]}},"fx":[{"type":"glow","intensity":0.3,"radius":40}],"width":573.0,"in":0.36666666666666664,"out":3.7333333333333334,"align":"center"}],"folder":"scenes"},"SC02":{"name":"SC02_Topic_VSLs","w":1080,"h":1920,"dur":3.8666666666666667,"layers":[{"type":"footage","name":"FOOTAGE S02 today VSLs","src":"MAIN","src_in":20.3,"start":-20.3,"in":0,"out":3.433333333333333,"audio":true,"tr":{"anchor":[360,640],"position":[558,960],"scale":{"k":[[0.0,[155,155],"lin"],[1.2,[156.7,156.7],"in"],[1.4,[175.9,175.9],"lin"]]}},"fx":[{"type":"blur","repeat":true,"blurriness":{"k":[[1.2,0,"in"],[1.4,60,"lin"]]}}]},{"type":"text","name":"CAP05A And Today I Wanted To","text":"AND TODAY I WANTED TO","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":760.0000000000002,"in":0.1,"out":1.4666666666666666,"reveal":{"start":{"k":[[0.1,0,"out"],[0.6333333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP05B speak about","text":"speak about","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-31.0],"position":[540,1090],"scale":{"k":[[0.8,[78,78],"out"],[1.0,[100,100],"lin"]]},"opacity":{"k":[[0.8,0,"out"],[0.9333333333333333,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":498.0,"in":0.8,"out":1.4666666666666666,"align":"center"},{"type":"precomp","name":"FS_VSL_Fullscreen","comp":"FS_VSL","start":1.266667,"in":1.2666666666666666,"out":3.8666666666666667,"tr":{"anchor":[540.0,960.0],"position":[540,960],"scale":{"k":[[1.2666666666666666,[106,106],"out"],[1.5333333333333334,[100,100],"lin"],[3.6333333333333333,[100,100],"in"],[3.8666666666666667,[106,106],"lin"]]},"opacity":{"k":[[1.2666666666666666,0,"out"],[1.4666666666666666,100,"lin"],[3.6333333333333333,100,"in"],[3.8666666666666667,0,"lin"]]}},"fx":[]}],"folder":"scenes"},"SC03":{"name":"SC03_Proof_OurSuccess","w":1080,"h":1920,"dur":3.433333333333333,"layers":[{"type":"footage","name":"FOOTAGE S03 attribute success","src":"MAIN","src_in":51.44,"start":-51.44,"in":0,"out":3.3,"audio":true,"tr":{"anchor":[360,640],"position":[567,900],"scale":{"k":[[0.16666666666666666,[201.8,201.8],"out"],[0.43333333333333335,[180.9,180.9],"lin"],[3.3,[186,186],"lin"]]}},"fx":[{"type":"blur","repeat":true,"blurriness":{"k":[[0.16666666666666666,60,"out"],[0.43333333333333335,0,"lin"]]}}]},{"type":"precomp","name":"CARD_Growth","comp":"CARD_GROWTH","start":0.933333,"in":0.9333333333333333,"out":3.3333333333333335,"tr":{"anchor":[350.0,210.0],"position":[540,1385],"scale":{"k":[[0.9333333333333333,[72,72],"out"],[1.2666666666666666,[100,100],"lin"],[3.1333333333333333,[100,100],"in"],[3.3333333333333335,[86,86],"lin"]]},"opacity":{"k":[[0.9333333333333333,0,"out"],[1.1333333333333333,100,"lin"],[3.1333333333333333,100,"in"],[3.3333333333333335,0,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":38,"distance":18,"direction":180,"softness":60}]},{"type":"text","name":"CAP06A I Attribute The","text":"I ATTRIBUTE THE","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.0],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":488.4000000000001,"in":0.3333333333333333,"out":1.6666666666666667,"reveal":{"start":{"k":[[0.3333333333333333,0,"out"],[0.8333333333333334,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP06B majority","text":"majority","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-29.0],"position":[540,1090],"scale":{"k":[[1.0333333333333334,[78,78],"out"],[1.2666666666666666,[100,100],"lin"]]},"opacity":{"k":[[1.0333333333333334,0,"out"],[1.1666666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":376.0,"in":1.0333333333333334,"out":1.6666666666666667,"align":"center"},{"type":"text","name":"CAP07A Of Our","text":"OF OUR","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":217.0,"in":1.6666666666666667,"out":2.533333333333333,"reveal":{"start":{"k":[[1.6666666666666667,0,"out"],[1.8666666666666667,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP07B success","text":"success","font":"serif_it","size":116,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-29.5],"position":[540,1090],"scale":{"k":[[1.8666666666666667,[78,78],"out"],[2.066666666666667,[100,100],"lin"]]},"opacity":{"k":[[1.8666666666666667,0,"out"],[2.0,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46},{"type":"glow","intensity":0.4,"radius":44}],"width":286.0,"in":1.8666666666666667,"out":2.533333333333333,"align":"center"},{"type":"text","name":"CAP08A To Our","text":"TO OUR","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":223.0,"in":2.533333333333333,"out":3.433333333333333,"reveal":{"start":{"k":[[2.533333333333333,0,"out"],[2.7333333333333334,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP08B marketing efforts","text":"marketing efforts","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[2.7333333333333334,[78,78],"out"],[2.933333333333333,[100,100],"lin"]]},"opacity":{"k":[[2.7333333333333334,0,"out"],[2.8666666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":730.0,"in":2.7333333333333334,"out":3.433333333333333,"align":"center"}],"folder":"scenes"},"SC04":{"name":"SC04_OneFormat_TheVSL","w":1080,"h":1920,"dur":6.366666666666666,"layers":[{"type":"footage","name":"FOOTAGE S04 hinges on one format","src":"MAIN","src_in":55.22,"start":-55.22,"in":0,"out":3.566666666666667,"audio":true,"tr":{"anchor":[360,640],"position":[558,960],"scale":{"k":[[0.0,[155,155],"lin"],[3.566666666666667,[160,160],"lin"]]}},"fx":[]},{"type":"precomp","name":"CARD_VSL_Player","comp":"CARD_PLAYER","start":2.766667,"in":2.7666666666666666,"out":6.366666666666666,"tr":{"anchor":[320.0,245.0],"position":[540,1410],"scale":{"k":[[2.7666666666666666,[72,72],"out"],[3.1,[100,100],"lin"],[6.166666666666667,[100,100],"in"],[6.366666666666666,[86,86],"lin"]]},"opacity":{"k":[[2.7666666666666666,0,"out"],[2.966666666666667,100,"lin"],[6.166666666666667,100,"in"],[6.366666666666666,0,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":38,"distance":18,"direction":180,"softness":60}]},{"type":"text","name":"CAP09A And That Mainly","text":"AND THAT MAINLY","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":549.4000000000001,"in":0.13333333333333333,"out":1.5666666666666667,"reveal":{"start":{"k":[[0.13333333333333333,0,"out"],[0.6,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP09B hinges on","text":"hinges on","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[0.9333333333333333,[78,78],"out"],[1.1333333333333333,[100,100],"lin"]]},"opacity":{"k":[[0.9333333333333333,0,"out"],[1.0666666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":398.0,"in":0.9333333333333333,"out":1.5666666666666667,"align":"center"},{"type":"text","name":"CAP10B one format,","text":"one format,","font":"serif_it","size":128,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-37.5],"position":[540,1050],"scale":{"k":[[1.5666666666666667,[78,78],"out"],[1.7666666666666666,[100,100],"lin"]]},"opacity":{"k":[[1.5666666666666667,0,"out"],[1.7,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46},{"type":"glow","intensity":0.4,"radius":44}],"width":541.0,"in":1.5666666666666667,"out":2.8333333333333335,"align":"center"},{"type":"text","name":"CAP11A The","text":"THE","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":117.20000000000002,"in":2.8333333333333335,"out":3.7333333333333334,"reveal":{"start":{"k":[[2.8333333333333335,0,"out"],[3.033333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP11B VSL.","text":"VSL.","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-42.0],"position":[540,1090],"scale":{"k":[[2.966666666666667,[78,78],"out"],[3.1666666666666665,[100,100],"lin"]]},"opacity":{"k":[[2.966666666666667,0,"out"],[3.1,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":175.0,"in":2.966666666666667,"out":3.7333333333333334,"align":"center"}],"folder":"scenes"},"SC05":{"name":"SC05_Definition_PainPoints","w":1080,"h":1920,"dur":9.833333333333334,"layers":[{"type":"footage","name":"FOOTAGE S05a video sales letter is","src":"MAIN","src_in":71.12,"start":-71.12,"in":0,"out":4.2,"audio":true,"tr":{"anchor":[360,640],"position":[567,900],"scale":{"k":[[0.0,[180,180],"lin"],[4.2,[186,186],"lin"]]}},"fx":[]},{"type":"footage","name":"FOOTAGE S05b more importantly","src":"MAIN","src_in":75.32000000000001,"start":-71.12,"in":4.2,"out":9.833333333333334,"audio":true,"tr":{"anchor":[360,640],"position":[558,960],"scale":{"k":[[4.2,[155,155],"lin"],[9.566666666666666,[159.8,159.8],"in"],[9.766666666666667,[175.8,175.8],"lin"]]}},"fx":[{"type":"blur","repeat":true,"blurriness":{"k":[[9.566666666666666,0,"in"],[9.766666666666667,60,"lin"]]}}]},{"type":"precomp","name":"CARD_Checklist","comp":"CARD_CHECK","start":2.733333,"in":2.7333333333333334,"out":9.633333333333333,"tr":{"anchor":[330.0,206.0],"position":[540,1395],"scale":{"k":[[2.7333333333333334,[72,72],"out"],[3.066666666666667,[100,100],"lin"],[9.433333333333334,[100,100],"in"],[9.633333333333333,[86,86],"lin"]]},"opacity":{"k":[[2.7333333333333334,0,"out"],[2.933333333333333,100,"lin"],[9.433333333333334,100,"in"],[9.633333333333333,0,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":38,"distance":18,"direction":180,"softness":60}]},{"type":"text","name":"CAP12A A Video Sales Letter Is","text":"A VIDEO SALES LETTER IS","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":741.2000000000003,"in":0.16666666666666666,"out":2.1333333333333333,"reveal":{"start":{"k":[[0.16666666666666666,0,"out"],[1.2,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP12B a short video","text":"a short video","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-42.5],"position":[540,1090],"scale":{"k":[[1.5333333333333334,[78,78],"out"],[1.7666666666666666,[100,100],"lin"]]},"opacity":{"k":[[1.5333333333333334,0,"out"],[1.6666666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":532.0,"in":1.5333333333333334,"out":2.1333333333333333,"align":"center"},{"type":"text","name":"CAP13A That You Use To","text":"THAT YOU USE TO","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":534.4000000000001,"in":2.1333333333333333,"out":4.0,"reveal":{"start":{"k":[[2.1333333333333333,0,"out"],[2.6333333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP13B describe your services,","text":"describe your services,","font":"serif_it","size":100,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-26.5],"position":[540,1090],"scale":{"k":[[2.8,[78,78],"out"],[3.0,[100,100],"lin"]]},"opacity":{"k":[[2.8,0,"out"],[2.933333333333333,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":790.0,"in":2.8,"out":4.0,"align":"center"},{"type":"text","name":"CAP14A But More","text":"BUT MORE","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":304.2,"in":4.266666666666667,"out":5.3,"reveal":{"start":{"k":[[4.266666666666667,0,"out"],[4.466666666666667,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP14B importantly,","text":"importantly,","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[4.7,[78,78],"out"],[4.9,[100,100],"lin"]]},"opacity":{"k":[[4.7,0,"out"],[4.833333333333333,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":542.0,"in":4.7,"out":5.3,"align":"center"},{"type":"text","name":"CAP15A The","text":"THE","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":117.20000000000002,"in":5.3,"out":6.0,"reveal":{"start":{"k":[[5.3,0,"out"],[5.5,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP15B social proof","text":"social proof","font":"serif_it","size":116,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-31.0],"position":[540,1090],"scale":{"k":[[5.4,[78,78],"out"],[5.6,[100,100],"lin"]]},"opacity":{"k":[[5.4,0,"out"],[5.533333333333333,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46},{"type":"glow","intensity":0.4,"radius":44}],"width":483.0,"in":5.4,"out":6.0,"align":"center"},{"type":"text","name":"CAP16A And How You Can","text":"AND HOW YOU CAN","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":577.4000000000001,"in":6.0,"out":7.4,"reveal":{"start":{"k":[[6.0,0,"out"],[6.633333333333334,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP16B add value","text":"add value","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-42.5],"position":[540,1090],"scale":{"k":[[6.866666666666666,[78,78],"out"],[7.066666666666666,[100,100],"lin"]]},"opacity":{"k":[[6.866666666666666,0,"out"],[7.0,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":415.0,"in":6.866666666666666,"out":7.4,"align":"center"},{"type":"text","name":"CAP17A To Your Clients","text":"TO YOUR CLIENTS","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":526.4000000000001,"in":7.4,"out":8.933333333333334,"reveal":{"start":{"k":[[7.4,0,"out"],[7.833333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP17B by understanding","text":"by understanding","font":"serif_it","size":116,"tracking":0,"color":"#F5F1EA","tr":{"anchor":[0.0,-30.5],"position":[540,1090],"scale":{"k":[[8.233333333333333,[78,78],"out"],[8.466666666666667,[100,100],"lin"]]},"opacity":{"k":[[8.233333333333333,0,"out"],[8.366666666666667,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":752.0,"in":8.233333333333333,"out":8.933333333333334,"align":"center"},{"type":"text","name":"CAP18A Their","text":"THEIR","font":"sans_xb","size":60,"tracking":10,"color":"#F5F1EA","tr":{"anchor":[0.0,-21.5],"position":[540,990]},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46}],"width":170.4,"in":8.933333333333334,"out":9.666666666666666,"reveal":{"start":{"k":[[8.933333333333334,0,"out"],[9.133333333333333,100,"lin"]]},"opacity":0,"offsetY":34,"blur":8},"align":"center"},{"type":"text","name":"CAP18B pain points.","text":"pain points.","font":"serif_it","size":116,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-29.5],"position":[540,1090],"scale":{"k":[[9.166666666666666,[78,78],"out"],[9.366666666666667,[100,100],"lin"]]},"opacity":{"k":[[9.166666666666666,0,"out"],[9.3,100,"lin"]]}},"fx":[{"type":"shadow","color":"#0E1320","opacity":72,"distance":0,"direction":180,"softness":46},{"type":"glow","intensity":0.4,"radius":44}],"width":505.0,"in":9.166666666666666,"out":9.666666666666666,"align":"center"}],"folder":"scenes"},"SC06":{"name":"SC06_Outro_VSL","w":1080,"h":1920,"dur":2.2,"layers":[{"type":"solid","name":"BG gradient","w":1080,"h":1920,"color":"#0E1320","ramp":{"start":[540,0],"end":[540,1920],"c0":"#0E1320","c1":"#1E2B24"},"in":0,"out":2.2,"tr":{"anchor":[540,960],"position":[540,960]}},{"type":"text","name":"VSL","text":"VSL","font":"sans_xb","size":300,"tracking":-30,"color":"#F5F1EA","tr":{"anchor":[0.0,-110.15625],"position":[540,800],"scale":{"k":[[0.1,[86,86],"out"],[0.4666666666666667,[100,100],"lin"]]},"opacity":{"k":[[0.1,0,"out"],[0.3333333333333333,100,"lin"]]}},"fx":[{"type":"glow","intensity":0.35,"radius":60}],"width":557.09765625,"in":0.1,"out":2.2,"align":"center"},{"type":"text","name":"Subline","text":"video sales letter","font":"serif_it","size":104,"tracking":0,"color":"#9CCBC3","tr":{"anchor":[0.0,-38.5],"position":{"k":[[0.3333333333333333,[540,1030],"out"],[0.6333333333333333,[540,990],"lin"]]},"opacity":{"k":[[0.3333333333333333,0,"out"],[0.5666666666666667,100,"lin"]]}},"fx":[],"width":600.0,"in":0.3333333333333333,"out":2.2,"align":"center"},{"type":"shape","name":"Divider","groups":[{"kind":"path","pts":[[-210,0],[210,0]],"stroke":"#A88F6A","strokeW":3,"trimEnd":{"k":[[0.6,0,"io"],[1.0,100,"lin"]]}}],"tr":{"anchor":[0,0],"position":[540,1100]},"fx":[],"in":0.6,"out":2.2},{"type":"text","name":"Recap","text":"Services \u00b7 Social proof \u00b7 Value \u00b7 Pain points","font":"sans_md","size":31,"tracking":0,"color":"#BDB6AA","tr":{"anchor":[0.0,-8.5],"position":[540,1162],"opacity":{"k":[[0.7333333333333333,0,"out"],[1.0666666666666667,100,"lin"]]}},"fx":[],"width":581.0,"in":0.7333333333333333,"out":2.2,"align":"center"}],"folder":"scenes"},"MAIN":{"name":"VSL_Reel_MAIN","w":1080,"h":1920,"dur":28.5,"layers":[{"type":"precomp","name":"SC05_Definition_PainPoints","comp":"SC05","start":16.666666666666668,"in":16.666666666666668,"out":26.5,"tr":{"anchor":[540,960],"position":[540,960]},"fx":[]},{"type":"precomp","name":"SC04_OneFormat_TheVSL","comp":"SC04","start":13.1,"in":13.1,"out":19.466666666666665,"tr":{"anchor":[540,960],"position":[540,960]},"fx":[]},{"type":"precomp","name":"SC03_Proof_OurSuccess","comp":"SC03","start":9.8,"in":9.8,"out":13.233333333333333,"tr":{"anchor":[540,960],"position":[540,960]},"fx":[]},{"type":"precomp","name":"SC02_Topic_VSLs","comp":"SC02","start":6.366666666666666,"in":6.366666666666666,"out":10.233333333333333,"tr":{"anchor":[540,960],"position":[540,960]},"fx":[]},{"type":"precomp","name":"SC01_Hook_OnlineBusiness","comp":"SC01","start":0.0,"in":0.0,"out":6.433333333333334,"tr":{"anchor":[540,960],"position":[540,960]},"fx":[]},{"type":"precomp","name":"SC06_Outro_VSL","comp":"SC06","start":26.3,"in":26.3,"out":28.5,"tr":{"anchor":[540.0,960.0],"position":[540,960],"scale":{"k":[[26.3,[106,106],"out"],[26.6,[100,100],"lin"]]},"opacity":{"k":[[26.3,0,"out"],[26.5,100,"lin"]]}},"fx":[]}],"folder":"main"}}};

app.beginUndoGroup("Build VSL Reel");
var proj = app.project || app.newProject();
var scriptFolder = (new File($.fileName)).parent;
var missingFonts = [];
var glowNote = "";

function folder(name, parent) {
    var f = proj.items.addFolder(name);
    if (parent) f.parentFolder = parent;
    return f;
}
var root = folder("VSL_Reel");
var fComps = folder("01_Main", root);
var fScenes = folder("02_Scenes", root);
var fPre = folder("03_Scene_Elements", root);
var fFoot = folder("04_Footage", root);

function hex(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
}

// ------------------------------------------------------------ footage
var src = new File(scriptFolder.fsName + "/" + D.footage.file);
if (!src.exists) {
    src = File.openDialog("Select your original clip " + D.footage.file);
    if (!src) { alert("No footage selected - stopped."); return; }
}
var foot = proj.importFile(new ImportOptions(src));
foot.parentFolder = fFoot;
var srcItem = foot;
if (foot.width > foot.height) {
    // phone clip came in sideways: fix the rotation inside a precomp
    var rc = proj.items.addComp("SRC_Rotated", foot.height, foot.width, 1, foot.duration, foot.frameRate);
    rc.parentFolder = fFoot;
    var rl = rc.layers.add(foot);
    rl.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(90);
    rl.property("ADBE Transform Group").property("ADBE Position").setValue([foot.height / 2, foot.width / 2]);
    srcItem = rc;
}

// ------------------------------------------------------------ keyframes
function easeDims(prop) {
    var t = prop.propertyValueType;
    if (t == PropertyValueType.ThreeD) return 3;
    if (t == PropertyValueType.TwoD) return 2;
    return 1;
}
function setProp(prop, v, xform) {
    if (v === undefined || v === null) return;
    if (v instanceof Object && v.k !== undefined) {
        var ks = v.k, i;
        for (i = 0; i < ks.length; i++) prop.setValueAtTime(ks[i][0], xform ? xform(ks[i][1]) : ks[i][1]);
        for (i = 1; i <= prop.numKeys; i++) {
            prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        }
        if (APPLY_EASE) {
            var n = easeDims(prop);
            for (i = 0; i < ks.length - 1; i++) {
                var e = ks[i][2];
                var inf0 = 16.6, inf1 = 16.6;
                if (e == "out") { inf0 = 16.6; inf1 = 85; }
                else if (e == "in") { inf0 = 75; inf1 = 16.6; }
                else if (e == "io") { inf0 = 70; inf1 = 70; }
                else continue;
                var a = [], b = [];
                for (var d = 0; d < n; d++) { a.push(new KeyframeEase(0, inf0)); b.push(new KeyframeEase(0, inf1)); }
                prop.setInterpolationTypeAtKey(i + 1, prop.keyInInterpolationType(i + 1), KeyframeInterpolationType.BEZIER);
                prop.setInterpolationTypeAtKey(i + 2, KeyframeInterpolationType.BEZIER, prop.keyOutInterpolationType(i + 2));
                prop.setTemporalEaseAtKey(i + 1, prop.keyInTemporalEase(i + 1), a);
                prop.setTemporalEaseAtKey(i + 2, b, prop.keyOutTemporalEase(i + 2));
            }
        }
    } else {
        prop.setValue(xform ? xform(v) : v);
    }
}
function pct(v) { return v; }

function applyTransform(L, tr) {
    var T = L.property("ADBE Transform Group");
    if (tr.anchor !== undefined) setProp(T.property("ADBE Anchor Point"), tr.anchor);
    if (tr.position !== undefined) setProp(T.property("ADBE Position"), tr.position);
    if (tr.scale !== undefined) setProp(T.property("ADBE Scale"), tr.scale);
    if (tr.rotation !== undefined) setProp(T.property("ADBE Rotate Z"), tr.rotation);
    if (tr.opacity !== undefined) setProp(T.property("ADBE Opacity"), tr.opacity);
}

// ------------------------------------------------------------ effects
function addGlow(L, fx) {
    var fxg = L.property("ADBE Effect Parade");
    var names = ["Deep Glow 2", "Deep Glow", "PEDG2", "PEDG"];
    if (USE_DEEP_GLOW) {
        for (var i = 0; i < names.length; i++) {
            if (fxg.canAddProperty(names[i])) {
                var g = fxg.addProperty(names[i]);
                g.name = "Deep Glow (soft)";
                try { g.property("Radius").setValue(fx.radius * 2); } catch (e1) {}
                try { g.property("Exposure").setValue(0.35); } catch (e2) {}
                return;
            }
        }
        glowNote = "Deep Glow 2 was not found, so AE's built-in Glow was used instead.";
    }
    var gl = L.property("ADBE Effect Parade").addProperty("ADBE Glo2");
    gl.name = "Glow (soft)";
    try { gl.property("ADBE Glo2-0003").setValue(fx.radius); } catch (e3) {}
    try { gl.property("ADBE Glo2-0004").setValue(0.6); } catch (e4) {}
}
function applyFx(L, list) {
    for (var i = 0; i < list.length; i++) {
        var fx = list[i];
        if (fx.type == "blur") {
            var b = L.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
            b.name = "Transition Blur";
            setProp(b.property("ADBE Gaussian Blur 2-0001"), fx.blurriness);
            if (fx.repeat) b.property("ADBE Gaussian Blur 2-0003").setValue(1);
        } else if (fx.type == "shadow") {
            var s = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            s.name = "Soft Shadow";
            s.property("ADBE Drop Shadow-0001").setValue(hex(fx.color));
            s.property("ADBE Drop Shadow-0002").setValue(fx.opacity * 2.55);
            s.property("ADBE Drop Shadow-0003").setValue(fx.direction);
            s.property("ADBE Drop Shadow-0004").setValue(fx.distance);
            s.property("ADBE Drop Shadow-0005").setValue(fx.softness);
        } else if (fx.type == "glow") {
            addGlow(L, fx);
        }
    }
}

// ------------------------------------------------------------ layer builders
function setTiming(L, d) {
    L.startTime = (d.start !== undefined) ? d.start : 0;
    L.inPoint = d["in"];
    L.outPoint = d.out;
}

function buildText(comp, d) {
    var L = comp.layers.addText(d.text);
    L.name = d.name;
    var st = L.property("ADBE Text Properties").property("ADBE Text Document");
    var td = st.value;
    td.resetCharStyle();
    td.resetParagraphStyle();
    td.font = D.fonts[d.font];
    td.fontSize = d.size;
    td.applyFill = true;
    td.fillColor = hex(d.color);
    td.applyStroke = false;
    td.tracking = d.tracking || 0;
    td.justification = (d.align == "left") ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
    st.setValue(td);
    if (st.value.font != D.fonts[d.font]) missingFonts.push(D.fonts[d.font]);
    setTiming(L, d);
    var r = L.sourceRectAtTime(L.inPoint, false);
    var anchor = (d.align == "left") ? [r.left, r.top + r.height / 2] : [r.left + r.width / 2, r.top + r.height / 2];
    applyTransform(L, {anchor: anchor, position: d.tr.position, scale: d.tr.scale, opacity: d.tr.opacity, rotation: d.tr.rotation});
    if (d.reveal) {
        var an = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        an.name = "Word Reveal";
        var AP = function () { return L.property("ADBE Text Properties").property("ADBE Text Animators").property(1).property("ADBE Text Animator Properties"); };
        AP().addProperty("ADBE Text Opacity");
        AP().addProperty("ADBE Text Position 3D");
        AP().addProperty("ADBE Text Blur");
        var ap;
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        an = L.property("ADBE Text Properties").property("ADBE Text Animators").property(1);
        ap = an.property("ADBE Text Animator Properties");
        ap.property("ADBE Text Opacity").setValue(d.reveal.opacity);
        ap.property("ADBE Text Position 3D").setValue([0, d.reveal.offsetY, 0]);
        ap.property("ADBE Text Blur").setValue([d.reveal.blur, d.reveal.blur]);
        var sel = an.property("ADBE Text Selectors").property(1);
        sel.name = "Range (words)";
        sel.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(3); // based on words
        setProp(sel.property("ADBE Text Percent Start"), d.reveal.start);
    }
    applyFx(L, d.fx || []);
    return L;
}

function buildShape(comp, d) {
    var L = comp.layers.addShape();
    L.name = d.name;
    for (var g = 0; g < d.groups.length; g++) {
        var G = d.groups[g];
        var root = L.property("ADBE Root Vectors Group");
        var grp = root.addProperty("ADBE Vector Group");
        grp.name = G.kind + " " + (g + 1);
        var vg = function () { return L.property("ADBE Root Vectors Group").property(g + 1).property("ADBE Vectors Group"); };
        var p = G.pos || [0, 0];
        if (G.kind == "rect") {
            var r = vg().addProperty("ADBE Vector Shape - Rect");
            r.property("ADBE Vector Rect Size").setValue(G.size);
            r.property("ADBE Vector Rect Position").setValue(p);
            r.property("ADBE Vector Rect Roundness").setValue(G.round || 0);
        } else if (G.kind == "ellipse") {
            var e = vg().addProperty("ADBE Vector Shape - Ellipse");
            e.property("ADBE Vector Ellipse Size").setValue(G.size);
            e.property("ADBE Vector Ellipse Position").setValue(p);
        } else if (G.kind == "path") {
            var pp = vg().addProperty("ADBE Vector Shape - Group");
            var sh = new Shape();
            sh.vertices = G.pts;
            sh.closed = !!G.closed;
            pp.property("ADBE Vector Shape").setValue(sh);
        }
        if (G.trimEnd !== undefined && !(typeof G.trimEnd == "number" && G.trimEnd == 100)) {
            var tm = vg().addProperty("ADBE Vector Filter - Trim");
            setProp(tm.property("ADBE Vector Trim End"), G.trimEnd);
        }
        if (G.stroke) {
            var s = vg().addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(hex(G.stroke));
            s.property("ADBE Vector Stroke Width").setValue(G.strokeW || 2);
            s.property("ADBE Vector Stroke Line Cap").setValue(2);
            s.property("ADBE Vector Stroke Line Join").setValue(2);
            if (G.strokeOpacity !== undefined) s.property("ADBE Vector Stroke Opacity").setValue(G.strokeOpacity);
        }
        if (G.fill) {
            var f = vg().addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(hex(G.fill));
            if (G.fillOpacity !== undefined) f.property("ADBE Vector Fill Opacity").setValue(G.fillOpacity);
        }
    }
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}

function buildSolid(comp, d) {
    var L = comp.layers.addSolid(hex(d.color), d.name, d.w, d.h, 1);
    if (d.ramp) {
        var rp = L.property("ADBE Effect Parade").addProperty("ADBE Ramp");
        rp.name = "Background Ramp";
        rp.property("ADBE Ramp-0001").setValue(d.ramp.start);
        rp.property("ADBE Ramp-0002").setValue(hex(d.ramp.c0));
        rp.property("ADBE Ramp-0003").setValue(d.ramp.end);
        rp.property("ADBE Ramp-0004").setValue(hex(d.ramp.c1));
    }
    setTiming(L, d);
    applyTransform(L, d.tr);
    return L;
}

var built = {};
function buildFootage(comp, d) {
    var L = comp.layers.add(srcItem);
    L.name = d.name;
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}
function buildPrecomp(comp, d) {
    var L = comp.layers.add(built[d.comp]);
    L.name = d.name;
    setTiming(L, d);
    applyTransform(L, d.tr);
    applyFx(L, d.fx || []);
    return L;
}

// ------------------------------------------------------------ build comps (dependencies first)
for (var ci = 0; ci < D.order.length; ci++) {
    var id = D.order[ci];
    var C = D.comps[id];
    var comp = proj.items.addComp(C.name, C.w, C.h, 1, C.dur, D.fps);
    comp.parentFolder = (C.folder == "main") ? fComps : (C.folder == "scenes") ? fScenes : fPre;
    comp.bgColor = [0, 0, 0];
    comp.motionBlur = true;
    built[id] = comp;
    for (var li = 0; li < C.layers.length; li++) {   // spec is bottom -> top; AE adds on top
        var d = C.layers[li], L = null;
        if (d.type == "text") L = buildText(comp, d);
        else if (d.type == "shape") L = buildShape(comp, d);
        else if (d.type == "solid") L = buildSolid(comp, d);
        else if (d.type == "footage") L = buildFootage(comp, d);
        else if (d.type == "precomp") L = buildPrecomp(comp, d);
        if (L && d.type != "footage" && d.type != "solid") { try { L.motionBlur = true; } catch (e) {} }
    }
}
var mainComp = built[D.main];
mainComp.openInViewer();
app.endUndoGroup();

var msg = "VSL Reel built.\nMain comp: " + mainComp.name;
if (missingFonts.length) msg += "\n\nFonts not found (install them from the Fonts folder, then re-run):\n" + missingFonts.join("\n");
if (glowNote) msg += "\n\n" + glowNote;
alert(msg);
})();
