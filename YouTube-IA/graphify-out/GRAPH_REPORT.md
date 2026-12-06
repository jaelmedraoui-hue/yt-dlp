# Graph Report - YouTube-IA  (2026-12-06)

## Corpus Check
- 25 files · ~66,760 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 2)

## Summary
- 584 nodes · 1331 edges · 22 communities (21 shown, 1 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 151 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `da452a56`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- engine.py
- dissect_sherpa.py
- plates.py
- check.py
- re
- studio3d.js
- measure_timeline
- timeline.py
- motion_for
- shots.js
- package.json
- installer-yt-windows-wsl.sh
- analyse_boundary
- focus_pulls
- Style guide - validated presets
- /yt - Short studio
- analyse_audio
- clip01
- OCR
- highlights_of
- Production plan
- setup-cloud.sh

## God Nodes (most connected - your core abstractions)
1. `main()` - 44 edges
2. `Dr` - 33 edges
3. `Film` - 27 edges
4. `measure_timeline()` - 25 edges
5. `render()` - 20 edges
6. `char()` - 19 edges
7. `motion_for()` - 17 edges
8. `assemble()` - 16 edges
9. `r()` - 16 edges
10. `sky()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Milestones` --references--> `Card`  [INFERRED]
  .claude/skills/yt/SKILL.md → scripts/studio3d/studio3d.js
- `Milestones` --references--> `drawHero()`  [INFERRED]
  .claude/skills/yt/SKILL.md → scripts/studio3d/studio3d.js
- `Milestones` --references--> `crackTexture()`  [INFERRED]
  .claude/skills/yt/SKILL.md → scripts/studio3d/studio3d.js
- `Milestones` --references--> `camKeys()`  [INFERRED]
  .claude/skills/yt/SKILL.md → scripts/studio3d/studio3d.js
- `Milestones` --references--> `Cam`  [INFERRED]
  .claude/skills/yt/SKILL.md → scripts/engine.py

## Import Cycles
- None detected.

## Communities (22 total, 1 thin omitted)

### Community 0 - "engine.py"
Cohesion: 0.06
Nodes (58): Milestones, city(), faucet(), kitchen(), sc_blackout(), sc_crawl(), sc_drop(), sc_glass() (+50 more)

### Community 1 - "dissect_sherpa.py"
Cohesion: 0.05
Nodes (53): aligned_similarity(), aspect_label(), change_pass(), clean(), cookie_args(), cut_accents(), download(), emphasis_words() (+45 more)

### Community 2 - "plates.py"
Cohesion: 0.06
Nodes (27): aspect_name(), binned(), block(), deliverable(), ease_name(), Film, rows_of(), alike() (+19 more)

### Community 3 - "check.py"
Cohesion: 0.08
Nodes (48): aspect_name(), _at(), _blend_fit(), brightness_check(), check_render(), clip01(), _corr_dist(), cuts_check() (+40 more)

### Community 4 - "re"
Cohesion: 0.08
Nodes (18): words_with_times(), assemble(), check_numbers(), check_recipe(), contradictions(), insert_at_plate_end(), length_table(), lint() (+10 more)

### Community 5 - "studio3d.js"
Cohesion: 0.07
Nodes (33): at(), ball(), box(), BROW, camKeys(), Card, clamp(), col() (+25 more)

### Community 6 - "measure_timeline"
Cohesion: 0.10
Nodes (13): accents_of(), block_change(), draw_sheets(), even(), Fail, fit_long(), focus_map(), measure_timeline() (+5 more)

### Community 7 - "timeline.py"
Cohesion: 0.12
Nodes (8): closeup_sheets(), em_width(), merge_text(), norm_text(), quad_geom(), text_extent(), textlike(), ts3()

### Community 8 - "motion_for"
Cohesion: 0.15
Nodes (12): build_segments(), classify(), ease_of(), edge_disp(), element_step(), element_track(), motion_for(), part_of_fast_move() (+4 more)

### Community 9 - "shots.js"
Cohesion: 0.24
Nodes (13): build(), cloud(), deadTree(), drawCarton(), drawGlass(), glow(), ground(), pine() (+5 more)

### Community 10 - "package.json"
Cohesion: 0.15
Nodes (14): author, dependencies, hyperframes@^0.10.15, three@^0.187.0, description, keywords, license, main (+6 more)

### Community 11 - "installer-yt-windows-wsl.sh"
Cohesion: 0.27
Nodes (9): add(), NVM_DIR, PATH, say(), installer-yt-windows-wsl.sh script, bad(), ok(), opt() (+1 more)

### Community 12 - "analyse_boundary"
Cohesion: 0.18
Nodes (5): analyse_boundary(), phase_shift(), runs_around(), sharpness(), similarity_step()

### Community 13 - "focus_pulls"
Cohesion: 0.18
Nodes (6): focus_evidence(), focus_pulls(), same_content(), smooth_vel(), speed_curve(), vel()

### Community 14 - "Style guide - validated presets"
Cohesion: 0.18
Nodes (10): 3D look (HyperFrames + Three.js, studio3d.js), Camera (camk / shake), Captions, Character (char), Colour and mood, Format, Measured on the reference (Dissect, sherpa-onnx; general techniques only), Pacing and structure (+2 more)

### Community 15 - "/yt - Short studio"
Cohesion: 0.22
Nodes (8): 1. Script (STYLE_GUIDE.md), 2. Episode file (audio, timeline and the 2D version), 3. 3D version (HyperFrames + Three.js, preferred look), 4. Final check (both versions), 5. Deliver, Reference analysis, Voice, /yt - Short studio

### Community 16 - "analyse_audio"
Cohesion: 0.22
Nodes (3): analyse_audio(), shot_index(), zs()

### Community 17 - "clip01"
Cohesion: 0.22
Nodes (5): cadence_of(), classify_change(), clip01(), focus_for(), jump_step()

### Community 18 - "OCR"
Cohesion: 0.29
Nodes (3): OCR, probe_rate(), run()

### Community 19 - "highlights_of"
Cohesion: 0.40
Nodes (3): cct_of(), highlights_of(), srgb_to_linear()

### Community 20 - "Production plan"
Cohesion: 0.50
Nodes (3): Episodes, Production plan, Token economy

## Knowledge Gaps
- **3 isolated node(s):** `NVM_DIR`, `PATH`, `PATH`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 201 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Milestones` connect `engine.py` to `studio3d.js`, `/yt - Short studio`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Are the 17 inferred relationships involving `Dr` (e.g. with `sc_blackout()` and `sc_crawl()`) actually correct?**
  _`Dr` has 17 INFERRED edges - model-reasoned connections that need verification._
- **What connects `NVM_DIR`, `PATH`, `PATH` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `engine.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06077630234933606 - nodes in this community are weakly interconnected._
- **Why does `char()` connect `engine.py` to `check.py`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `dissect_sherpa.py` be split into smaller, more focused modules?**
  _Cohesion score 0.054061624649859946 - nodes in this community are weakly interconnected._
- **Why does `Film` connect `plates.py` to `re`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._