import sys, types, numpy as np
from pathlib import Path
sys.dont_write_bytecode = True
B = Path(sys.argv[1]); sys.path.insert(0, str(B))
import b6_puppet as bp, scene
c = types.SimpleNamespace(base=B, fingerprint='x', puppet_runtime=bp, character_packages={'milo': bp.load_character(str(B / 'characters/milo'))}, viewport=types.SimpleNamespace(scale=float(sys.argv[4]) if len(sys.argv)>4 else .5))
a, b = float(sys.argv[2]), float(sys.argv[3])
for i in range(int(a * 30), int(b * 30), int(sys.argv[5]) if len(sys.argv)>5 else 1):
    t = i / 30
    try: r = scene.draft_frame(t, c); bp.validate_render_result(r, expected_actor_ids=['milo'] if scene.shot_at(t)[4] else [])
    except Exception as e: print('FAIL t=%.3f' % t, scene.shot_at(t)[0], str(e)[:90]); bad = 1
print('done')
