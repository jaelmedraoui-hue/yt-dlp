"""Episode: What if every phone on Earth disappeared for one day? (3D: episodes/phones3d/shots.js; this file makes audio + timeline)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from engine import *

LINES = [
    ("What if every phone on Earth disappeared for one day?", [("vanish", 1)], None),
    ("Your alarm never rings. You wake up two hours late.", [("late", 1)], "9:40 AM"),
    ("You check your empty pocket forty times before lunch.", [("pocket", 1)], "10:00 AM"),
    ("No maps. You get lost on your own street.", [("lost", 1)], "11:00 AM"),
    ("At work, nobody can scroll, so everyone has to... talk.", [("office", 1)], "NOON"),
    ("The meeting ends in five minutes. Best meeting ever.", [("meeting", 1)], "12:05 PM"),
    ("At the park, kids are back on the swings, and adults notice trees again.", [("park", 1)], "3:00 PM"),
    ("You can't text your best friend, so you knock on her door.", [("door", 1)], "5:00 PM"),
    ("You play cards, you laugh, and nobody knows what time it is.", [("cards", 1)], "?? PM"),
    ("The streets go quiet. For the first time, you see the stars.", [("stars", 1)], "10:00 PM"),
    ("Then, at midnight... buzz.", [("buzz", 1)], "MIDNIGHT"),
    ("Your phone is back. Four hundred notifications.", [("notifs", 1)], "MIDNIGHT"),
    ("You look at the screen. Then at your friend.", [("choice", 1)], "MIDNIGHT"),
    ("And you put it face down. Would you? Follow for more!", [("outro", 1)], None),
]
HILITE = {"disappeared", "late.", "forty", "lost", "talk.", "ever.", "trees", "knock", "laugh,", "stars.", "buzz.",
          "hundred", "friend.", "down.", "you?"}
SCENES = {  # 3D episode: sound events only
    "vanish": (None, [("puff", .45)], None), "late": (None, [("alarm", .02), ("whoosh", .55)], None),
    "pocket": (None, [("pop", .2), ("pop", .45), ("pop", .7)], None), "lost": (None, [("whoosh", .2), ("squeak", .6)], "wind"),
    "office": (None, [("chatter", .5)], None), "meeting": (None, [("ding", .5)], None), "park": (None, [("squeak", .2), ("squeak", .6)], "wind"),
    "door": (None, [("pound", .25), ("pound", .38), ("pound", .51), ("squeak", .8)], None), "cards": (None, [("pop", .3), ("chatter", .55)], None),
    "stars": (None, [("ding", .4)], "wind"), "buzz": (None, [("ring", .45)], None), "notifs": (None, [("pop", .1), ("pop", .2), ("pop", .3), ("pop", .4), ("ding", .6)], None),
    "choice": (None, [], None), "outro": (None, [("pop", .25), ("ding", .6)], None),
}

if __name__ == "__main__":
    render(LINES, SCENES, HILITE, out=os.environ.get("OUT", "output/phones/phones.mp4"), voice=os.environ.get("VOICE", "am_michael"),
           speed=float(os.environ.get("SPEED", "1.2")), voice_file=os.environ.get("VOICE_FILE"), pause={0: 0.3, 9: 0.3, 10: 0.5},
           mood={0: "rise", 1: "excited", 2: "low", 3: "suspense", 4: "low", 5: "joy", 6: "joy", 7: "calm", 8: "joy", 9: "low", 10: "whisper", 11: "big", 12: "suspense", 13: "rise"},
           mode=os.environ.get("MODE", "audio"))
