#!/usr/bin/env python3
"""Fit Milo's b6-puppet/1 package from the user's painted cut-outs (art/body.png, art/head-*.png).

All coordinates below were measured on the 1254px source images (sleeve openings, collar, hem).
Local units: head width 180, feet at y=0, y down.
"""
import hashlib, json, shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

B = Path(__file__).resolve().parent
OUT = B / 'characters/milo'; V = OUT / 'three_quarter'
S = .19                      # body px -> local
BX, BY = 560, 1139           # torso centre x, hem y (image px)
HS = 180 / 1160              # head px -> local (head bbox width 1160)

def body_pt(x, y): return [round((x - BX) * S, 2), round((y - BY) * S - 85, 2)]
def mat(s, tx, ty): return [[s, 0, tx], [0, s, ty], [0, 0, 1]]
BODY_M = mat(S, -BX * S, -BY * S - 85)

def put(src, rel):
    dst = OUT / rel; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)
    return {'path': rel, 'sha256': hashlib.sha256(dst.read_bytes()).hexdigest()}

def cuff(poly, rel):
    body = Image.open(B / 'art/body.png').convert('RGBA')
    m = Image.new('L', body.size); ImageDraw.Draw(m).polygon(poly, fill=255)
    a = np.minimum(np.asarray(body.getchannel('A')), np.asarray(m))
    out = np.asarray(body).copy(); out[..., 3] = a
    p = OUT / rel; Image.fromarray(out, 'RGBA').save(p)
    return {'path': rel, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest(), 'image_to_local': BODY_M}

def arm(side, socket, exit_c, seg, normal, pole, depth, layer, rng, poses, cuff_poly):
    return {'socket': body_pt(*socket), 'exit_center': body_pt(*exit_c), 'outlet_segment': [body_pt(*seg[0]), body_pt(*seg[1])],
            'exit_normal': normal, 'lengths': [54, 50], 'pole': pole, 'depth': depth, 'layer': layer,
            'upper_angle_range_deg': rng, 'elbow_bend_range_deg': [5, 115], 'max_ik_offset': 80,
            'ink_width': 6.0, 'hand_radius': 9.0, 'cuff_depth': 4, 'poses': poses,
            'cuff': cuff(cuff_poly, f'three_quarter/cuff-{side}.png')}

def main():
    if OUT.exists(): shutil.rmtree(OUT)
    V.mkdir(parents=True)
    body = put(B / 'art/body.png', 'three_quarter/body.png'); body['image_to_local'] = BODY_M
    head_m = mat(HS, 5 - 626 * HS, -239 - 1196 * HS)
    heads = {e: dict(put(B / f'art/head-{e}.png', f'three_quarter/head-{e}.png'), image_to_local=head_m)
             for e in ('sleepy', 'blank', 'shock', 'scream', 'happy')}
    n = lambda x, y: [round(x / (x * x + y * y) ** .5, 4), round(y / (x * x + y * y) ** .5, 4)]
    view = {
        'facing': 'right', 'ink_color': '#3a2226', 'arm_depth_order': ['left', 'right'],
        'sprites': {'body': body, 'head': heads['sleepy'], 'heads': heads},
        'neck_attachment': {'mount_polygon': [[-5, -249], [20, -249], [20, -244], [-5, -244]],
                            'min_overlap_fraction': .7, 'min_overlap_thickness': 2.0},
        'arms': {
            'left': arm('left', (287, 682), (270, 700), [(212, 638), (335, 750)], n(-.67, .74), -1, 'far', 'back', [70, 125],
                        {'rest': [97, 6], 'reach': [105, 65], 'offer': [100, 100], 'receive': [102, 95], 'retract': [98, 40]},
                        [(212, 638), (335, 750), (395, 690), (280, 560)]),
            'right': arm('right', (913, 643), (925, 665), [(1035, 605), (815, 725)], n(.48, .88), 1, 'near', 'front', [-30, 115],
                         {'rest': [78, 22], 'reach': [-10, 40], 'offer': [35, 60], 'receive': [45, 60], 'retract': [60, 40]},
                         [(1035, 605), (815, 725), (780, 640), (960, 520)]),
        },
        'legs': {'left': {'hip': [-20, -92], 'ankle': [-22, -10.4], 'lengths': [41, 41], 'plant_y': 0, 'foot_forward': 1, 'foot_size': [15, 6], 'ink_width': 6.0},
                 'right': {'hip': [22, -92], 'ankle': [26, -10.4], 'lengths': [41, 41], 'plant_y': 0, 'foot_forward': 1, 'foot_size': [15, 6], 'ink_width': 6.0}},
        'metadata': {'facing': 'right', 'garment_has_baked_limbs': False, 'body_extent': [-68, -257, 92, -85],
                     'head': {'head_width': 180.0, 'source': 'user-supplied painted head (Gemini app)'}},
    }
    pkg = {'schema': 'b6-puppet/1', 'binding_version': 2, 'character_id': 'milo', 'display_name': 'Max',
           'coordinate_system': {'feet_origin': [0, 0], 'x': 'right', 'y': 'down', 'units': 'local painted stage pixels'},
           'style': {'reference': 'B6 Sample1 Eiffel V44', 'limbs': '6.0 local ink at 180 head width (0.033)'},
           'provenance': {'method': 'User generated paintings in a free image app from the B6 prompt pack; local chroma-key cut-out and fitting',
                          'new_ai_image_calls_by_agent': 0, 'paid_calls': 0},
           'required_views': ['three_quarter'], 'tested_scope': {'status': 'stationary actions with near-arm reach'},
           'views': {'three_quarter': view}}
    (OUT / 'package.json').write_text(json.dumps(pkg, indent=2))
    print('ok')

if __name__ == '__main__':
    main()
