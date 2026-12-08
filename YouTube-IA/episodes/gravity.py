"""Episode: What if gravity disappeared for five seconds? (3D: episodes/gravity3d/shots.js; this file makes audio + timeline)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from engine import *

# Physics: equator speed ~1,670 km/h; with no gravity you move in a straight line while the ground curves away
# (rises ~0.4 m in 5 s). Equal masses holding on share momentum, so the pair moves at half the speed.
LINES = [
    ("What if gravity switched off for just five seconds?", [("hook", 1)], None),
    ("Let's slow it down.", [("freeze", 1)], "0 SECONDS"),
    ("Second one. Your feet slowly leave the grass, even though you never jumped.", [("lift", 1)], "SECOND 1"),
    ("At the equator, Earth spins at sixteen hundred kilometers an hour. Without gravity, you keep going straight.", [("globe", 1)], "SECOND 1"),
    ("Your best friend was mid-bounce on the trampoline. She keeps flying up.", [("bounce", 1)], "SECOND 2"),
    ("You grab her ankle just in time.", [("grab", 1)], "SECOND 2"),
    ("Around you, coffee floats out of cups like brown jelly.", [("coffee", 1)], "SECOND 3"),
    ("Dogs paddle in the air. Birds don't even notice.", [("dog", 1)], "SECOND 3"),
    ("The two of you drift up together, slower now, holding on.", [("drift", 1)], "SECOND 4"),
    ("Then gravity switches back on.", [("switch", 1)], "SECOND 5"),
    ("Everything falls at once. Coffee, dogs, and the two of you.", [("fall", 1)], "SECOND 5"),
    ("Boing! You land together on the trampoline, laughing.", [("land", 1)], "SECOND 5"),
    ("So next time someone says hold on, really hold on. Follow for more!", [("outro", 1)], None),
]
HILITE = {"gravity", "five", "slow", "never", "sixteen", "straight.", "flying", "grab", "jelly.", "paddle", "together,",
          "back", "falls", "Boing!", "laughing.", "hold"}
SCENES = {  # 3D episode: sound events only
    "hook": (None, [("whoosh", .5)], "wind"), "freeze": (None, [("ding", .1)], None), "lift": (None, [("squeak", .3)], "wind"),
    "globe": (None, [("whoosh", .4)], None), "bounce": (None, [("pop", .05), ("whoosh", .3)], "wind"), "grab": (None, [("pop", .55)], None),
    "coffee": (None, [("pour", .2), ("drip", .6)], None), "dog": (None, [("squeak", .2), ("chatter", .6)], "wind"),
    "drift": (None, [], "wind"), "switch": (None, [("powerdown", .05), ("alarm", .5)], None),
    "fall": (None, [("fall", .05), ("splash", .5), ("crash", .9)], None), "land": (None, [("pound", .05), ("squeak", .2), ("pop", .5)], None),
    "outro": (None, [("ding", .55)], None),
}

if __name__ == "__main__":
    render(LINES, SCENES, HILITE, out=os.environ.get("OUT", "output/gravity/gravity.mp4"), voice=os.environ.get("VOICE", "am_michael"),
           speed=float(os.environ.get("SPEED", "1.2")), voice_file=os.environ.get("VOICE_FILE"), pause={0: .3, 1: .5, 8: .3, 9: .5},
           mood={0: "rise", 1: "low", 2: "suspense", 3: "rise", 4: "excited", 5: "big", 6: "joy", 7: "joy", 8: "low", 9: "suspense", 10: "big", 11: "excited", 12: "rise"},
           mode=os.environ.get("MODE", "audio"))
