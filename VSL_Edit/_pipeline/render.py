import json, sys, os, subprocess, math
sys.path.insert(0, os.path.dirname(__file__))
import engine
S = '/tmp/claude-0/s/158348601118/scratchpad'

def make_renderer():
    spec = json.load(open(os.environ.get('SPEC', S + '/build/spec.json')))
    ft = {'MAIN': engine.Footage(S + '/src/f%05d.jpg', 25)}
    return spec, engine.Renderer(spec, ft)

def stills(times, out):
    spec, R = make_renderer()
    for t in times:
        img = R.render_frame(t)
        img.save(f'{out}/still_{t:06.2f}.jpg', engine.skia.kJPEG)

def chunk(i, n, outdir):
    spec, R = make_renderer()
    fps = spec['fps']
    total = round(spec['comps']['MAIN']['dur'] * fps)
    a, b = i * total // n, (i + 1) * total // n
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', str(fps),
                          '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
                          f'{outdir}/part{i:02d}.mp4'], stdin=subprocess.PIPE)
    for fr in range(a, b):
        img = R.render_frame(fr / fps)
        arr = img.toarray(colorType=engine.skia.kRGBA_8888_ColorType)
        p.stdin.write(arr.tobytes())
    p.stdin.close(); p.wait()

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        stills([float(x) for x in sys.argv[3:]], sys.argv[2])
    elif sys.argv[1] == 'chunk':
        chunk(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
