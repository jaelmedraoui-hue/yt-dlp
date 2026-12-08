"""Assemble a HyperFrames + three.js project for a 3D episode.

usage: python3 scripts/studio3d/build_episode.py episodes/<slug>3d output/<slug>/work/timeline.json [--test START [SECONDS]] [--still]
--still hides captions, chip, counter and button (for thumbnails: snapshot the _test folder).
--test builds a silent M2 test project in <episode>_test/ covering START..START+SECONDS (default 5 s).
The episode folder holds shots.js (export function build(studio, TL) -> {SHOTS, sets}).
This copies three.js, studio3d.js, the Inter Black font and the mix, writes assets/timeline.js and index.html.
Then render:  cd episodes/<slug>3d && npx hyperframes render -o ../../output/<slug>_3d.mp4 -q delivery
"""
import json, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
ep, tl_path = sys.argv[1], sys.argv[2]
TL = json.load(open(tl_path))
OFF, TEST, STILL = 0.0, "--test" in sys.argv, "--still" in sys.argv
if TEST:
    i = sys.argv.index("--test"); OFF = float(sys.argv[i + 1]); LEN = float(sys.argv[i + 2]) if len(sys.argv) > i + 2 else 5.0
    src = ep; ep = ep.rstrip("/") + "_test"; os.makedirs(ep, exist_ok=True); shutil.copy(os.path.join(src, "shots.js"), os.path.join(ep, "shots.js"))
A = os.path.join(ep, "assets"); os.makedirs(os.path.join(A, "lib"), exist_ok=True); os.makedirs(os.path.join(A, "js"), exist_ok=True)
for f in ("three.module.js", "three.core.js"):
    shutil.copy(os.path.join(ROOT, "node_modules", "three", "build", f), os.path.join(A, "lib", f))
shutil.copy(os.path.join(HERE, "studio3d.js"), os.path.join(A, "js", "studio3d.js"))
font = next((p for p in (os.path.join(ROOT, "assets", "fonts", "Inter-Black.otf"), "/usr/share/fonts/opentype/inter/Inter-Black.otf") if os.path.exists(p)), None)
if font: shutil.copy(font, os.path.join(A, "Inter-Black.otf"))
shutil.copy(TL["mix"], os.path.join(A, "mix.wav"))
TL = {**TL, "mix": "assets/mix.wav"}
open(os.path.join(A, "timeline.js"), "w").write("export default " + json.dumps(TL) + ";\n")
D = round(LEN if TEST else TL["total"], 3)
AUDIO = "" if TEST else f'<audio id="mix" class="clip" data-start="0" data-duration="{D}" data-track-index="1" src="assets/mix.wav"></audio>'
open(os.path.join(ep, "index.html"), "w").write(f"""<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<style>@font-face{{font-family:Inter;font-weight:900;src:url(assets/Inter-Black.otf)}}
{"#cap,#chip,#btn,#count{display:none!important}" if STILL else ""}
html,body{{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}}#root{{width:100%;height:100%;position:relative;overflow:hidden}}canvas{{display:block}}#vig{{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 60% at 50% 45%,rgba(0,0,0,0) 55%,rgba(10,8,20,.42) 100%)}}</style>
</head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="1080" data-height="1920">
  <canvas id="gl" class="clip" data-start="0" data-duration="{D}" data-track-index="0" width="1080" height="1920"></canvas><div id="vig"></div>
  {AUDIO}
</div>
<script type="module">
import {{ createStudio, overlays, run }} from "./assets/js/studio3d.js";
import TL from "./assets/timeline.js";
import {{ build }} from "./shots.js";
window.addEventListener("hf-seek", (e) => window.__yt_render && window.__yt_render(e.detail.time + {OFF}));
window.__hf = window.__hf || {{}}; window.__hf.buildReady = window.__hf.buildReady || {{}};
window.__hf.buildReady.studio = (async () => {{
  await document.fonts.load("900 100px Inter");
  const studio = createStudio(document.getElementById("gl"));
  const {{ SHOTS, sets }} = build(studio, TL);
  const ui = overlays(document.getElementById("root"));
  await studio.renderer.compileAsync(studio.scene, studio.camera);
  run({{ studio, TL, SHOTS, sets, ui }});
}})();
</script></body></html>
""")
for f in ("hyperframes.json", "meta.json"):
    if not os.path.exists(os.path.join(ep, f)):
        json.dump({"id": os.path.basename(ep.rstrip("/")), "name": os.path.basename(ep.rstrip("/"))} if f == "meta.json" else
                  {"paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}},
                  open(os.path.join(ep, f), "w"), indent=2)
print("built", ep, "duration", D)
