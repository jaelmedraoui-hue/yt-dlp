#!/usr/bin/env python3
"""formats/portrait.json shot plan (mirrors scene.SHOTS) + project inputs."""
import json, glob, sys
from pathlib import Path
B = Path(__file__).resolve().parent; sys.path.insert(0, str(B)); sys.dont_write_bytecode = True
import scene
D = {
 'glass': ('Extreme close-up of a full glass of water in Max\'s hand.', 'Water shimmers.', 'Tight close-up, slow drift.', 'Opening hook.'),
 'thirsty': ('Kitchen, sleepy Max holding the glass.', 'Lifts it to sip; the water vanishes in sparkles; eyes go huge; 24:00:00 appears.', 'Pull back to medium, small push on the vanish.', 'Continuous.'),
 'what': ('Max close-up.', 'Screams WHAT?! with speed lines.', 'Rapid zoom to the face.', 'Cut.'),
 'shower': ('Bathroom shower, Max under the dry showerhead.', 'Impatient head bobbing.', 'Static medium.', 'Whoosh cut.'),
 'toilet': ('Toilet insert.', 'Flush clack, nothing happens.', 'Slow push.', 'Cut.'),
 'sink': ('Max on a stool at the bathroom sink.', 'Shakes the faucet; shouts Mom!', 'Medium, punch-in on the shout.', 'Cut.'),
 'run': ('Dry coast path.', 'Max runs toward the beach.', 'Camera follows him.', 'Whoosh cut.'),
 'basin': ('The empty ocean basin with stranded ships.', 'Reveal; impact on GONE.', 'Wide pan across the seabed.', 'Cut.'),
 'earth': ('Earth from space.', 'Blue oceans drain to brown seabed.', 'Slow push.', 'Whoosh cut.'),
 'jaw': ('Max beside a confused crab on the dry shore.', 'Jaw drops.', 'Push-in.', 'Cut.'),
 'rush': ('City street.', 'Max rushes along with speed lines; crowd noise.', 'Tracking.', 'Whoosh cut.'),
 'fridge': ('Store fridge with one water bottle on the top shelf.', 'Max spots it, slow-motion jump toward it; zoom into the bottle.', 'Medium, then zoom to the bottle.', 'Cut.'),
 'bottle': ('Close-up of the bottle on the fridge shelf.', 'Zoom in on the bottle: Except...', 'Push-in.', 'Cut.'),
 'empty': ('Max close-up at the fridge.', 'IT\'S EMPTY?!, then he sinks down.', 'Close-up, tilt down as he drops.', 'Cut.'),
 'fire': ('Firefighters with a limp hose.', 'The hose coughs dust.', 'Slow pan.', 'Cut.'),
 'hands': ('Max on the street.', 'Raises his hand and looks at it, worried.', 'Static medium.', 'Cut.'),
 'holo': ('Max beside a body hologram.', 'Blue particles flow, fills to 60%; worried face.', 'Slow push to the face.', 'Continuous.'),
 'count': ('Night rooftop, exhausted Max.', 'Countdown 3-2-1, silence, a droplet hits his nose, he looks up.', 'Close-up on the face, then pull back.', 'Whoosh cut.'),
 'refill': ('Earth from space.', 'The oceans come back.', 'Slow pull.', 'Cut.'),
 'rain': ('Rooftop in the rain with puddles.', 'Max jumps into puddles; applause.', 'Static wide.', 'Cut.'),
 'end': ('Bright kitchen, Max with an enormous glass.', 'Big sip, smile at camera, comment bubbles, title text.', 'Slow push-in to the end.', 'Whoosh cut.'),
}
P = json.load(open(B / 'project.json'))
shots = [dict(id=i, start=round(a, 3), end=round(min(b, P['duration']), 3), composition=D[i][0], action=D[i][1], camera=D[i][2], transition=D[i][3])
         for i, a, b, *_ in scene.SHOTS]
plan = json.load(open(B / 'formats/portrait.json'))
plan['shots'] = shots
plan['cast_inventory'] = [{'id': 'milo', 'role': 'Max, protagonist', 'shot_ids': [s[0] for s in scene.SHOTS if s[4]]}]
plan['caption']['native_layout_reason'] = 'Portrait lower band keeps captions under faces; the countdown and title use the top band.'
json.dump(plan, open(B / 'formats/portrait.json', 'w'), indent=2)
P['stage'] = 'authored'
P['inputs'] = [i for i in P['inputs'] if not i.startswith('art/')] + sorted(str(Path(f).relative_to(B)) for f in glob.glob(str(B / 'art/plates/*.png'))) + ['art/glass.png', 'art/glass-empty.png']
json.dump(P, open(B / 'project.json', 'w'), indent=2)
print(len(shots), 'shots')
