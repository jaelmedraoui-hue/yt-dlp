"""Episode: What if you got one dollar every millisecond? (3D: episodes/dollar3d/shots.js; this file makes audio + timeline)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from engine import *

# Math: 1,000 ms/s -> $1,000/s; x60 = $60,000/min; x3600 = $3.6M/h; x86,400 = $86.4M/day; x365 = $31.5B/year.
# A $1 bill weighs about 1 g -> 1 kg of cash per second, 86.4 tonnes per day.
LINES = [
    ("What if you got one dollar every millisecond?", [("rain", 1)], None),
    ("That's a thousand dollars every second, even while you blink.", [("blink", 1)], "SECOND 1"),
    ("In one minute, you have sixty thousand dollars.", [("minute", 1)], "MINUTE 1"),
    ("In one hour, three point six million. You buy a sports car with pocket change.", [("counter", .45), ("car", .55)], "HOUR 1"),
    ("But it comes in cash. A thousand bills a second weighs a kilo.", [("scale", 1)], "HOUR 2"),
    ("Your house fills up. The floor cracks.", [("house", 1)], "HOUR 6"),
    ("After one day, eighty six million dollars, and eighty six tonnes of paper.", [("mountain", 1)], "DAY 1"),
    ("The bank calls. The tax office calls. Everyone calls.", [("phones", 1)], "DAY 2"),
    ("Prices in your town go up, because you keep paying double.", [("prices", 1)], "DAY 10"),
    ("In one year, you have thirty one billion dollars.", [("billion", 1)], "YEAR 1"),
    ("But you can't sleep, because the money never stops.", [("awake", 1)], "YEAR 1"),
    ("So you give it away. Schools, hospitals, clean water for everyone.", [("give", 1)], "YEAR 2"),
    ("And for the first time, you sleep with a smile.", [("sleep", 1)], "YEAR 3"),
    ("Would you take the deal? Follow for more!", [("outro", 1)], None),
]
HILITE = {"millisecond?", "thousand", "sixty", "million.", "kilo.", "cracks.", "tonnes", "Everyone", "double.",
          "billion", "sleep,", "away.", "smile.", "deal?"}
SCENES = {  # 3D episode: no 2D draw functions, only sound events
    "rain": (None, [("cash", .05), ("cash", .5)], None), "blink": (None, [("ding", .3), ("ding", .6)], None),
    "minute": (None, [("whoosh", .05), ("cash", .4)], None), "counter": (None, [("cash", .2)], None),
    "car": (None, [("whoosh", .1), ("pop", .5)], None), "scale": (None, [("pound", .45)], None),
    "house": (None, [("pour", .05), ("crash", .62)], None), "mountain": (None, [("whoosh", .05)], "wind"),
    "phones": (None, [("ring", .02), ("ring", .4)], None), "prices": (None, [("squeak", .3), ("squeak", .6)], None),
    "billion": (None, [("cash", .15), ("ding", .55)], "wind"), "awake": (None, [("alarm", .1)], None),
    "give": (None, [("pop", .25), ("pop", .45), ("pop", .65), ("splash", .8)], None), "sleep": (None, [("snore", .3)], None),
    "outro": (None, [("cash", .1), ("ding", .55)], None),
}

if __name__ == "__main__":
    render(LINES, SCENES, HILITE, out=os.environ.get("OUT", "output/dollar/dollar.mp4"), voice=os.environ.get("VOICE", "am_michael"),
           speed=float(os.environ.get("SPEED", "1.2")), voice_file=os.environ.get("VOICE_FILE"), pause={0: 0.3, 9: 0.3},
           mood={0: "rise", 1: "excited", 2: "joy", 3: "excited", 4: "low", 5: "suspense", 6: "big", 7: "excited", 8: "low", 9: "big", 10: "sad", 11: "rise", 12: "low", 13: "rise"},
           mode=os.environ.get("MODE", "audio"))
