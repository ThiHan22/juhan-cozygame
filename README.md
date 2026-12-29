# Sweet Home

**Start small. Grow together.** Version 2.5

A small browser life sim set in a hand-drawn, Myanmar-inspired house, farmyard and living countryside village.

## Run locally

Double-click `index.html` to open it in a modern browser. The game runs offline and has no packages to install. A local server provides a consistent browser origin for saves. From the project folder, run the command below and visit [the game](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## World Studio

Open the Sweet Home World Studio desktop app or run `node dev/world-studio/manage.cjs open` from the game repository. The launcher opens the [local editor](http://127.0.0.1:4431/) and restarts an outdated instance of this project before opening the dashboard. The [World Studio guide](docs/PHASE_5_7_0A_WORLD_STUDIO.md) covers controls and playtesting. The [Advanced World Builder guide](docs/ADVANCED_WORLD_BUILDER.md) covers scale, bounds, roads and water. The [Connected World guide](docs/CONNECTED_WORLD.md) explains area boundaries and portal pairs. To deploy map edits, use [Publish to Git files](docs/WORLD_STUDIO_GIT_PUBLISHING.md), then commit and push in GitHub Desktop.

## Start playing

**Play** starts Day 1 in a chosen save slot. Watch the illustrated opening or skip to the house. **Continue** resumes the latest valid save. **Load Game** shows all three slots and the JSON backup controls. **Settings** also opens from Pause. An earlier single save appears in Slot 1.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Walk in four isometric directions and cancel an automatic approach |
| Click or tap open ground | Walk to a spot |
| Mouse drag, two-finger touch drag, or wheel / trackpad scroll | Pan the world |
| Trackpad or touch pinch, Ctrl + wheel, or + / − | Zoom in or out |
| 0 or the camera reset button | Return to the full scene |
| Focus Character | Center the outdoor view on the active character at the current zoom |
| Edit Farm | Move outdoor property or install a delivered machine using the placement grid |
| Upgrade Center (hammer) | Improve characters, tools, installed machines, livestock, kitchen and storage from any gameplay scene |
| Housekeeping | Assign timed chores to Juju or Thihan, pause or resume a job, or choose a manual mini-game |
| E or select a world marker | Interact with automatic tool selection. Selecting a marker walks you to it first |
| Q or click the Juju or Thihan portrait | Switch characters |
| C or select the other character in the world | Open the relationship menu when both are in the same area |
| T or Tools | Open quick equipment. Use 1–9 for garden tools, and 4 for the watering can and its meter |
| Build farmland | Show available field tiles and prepare new soil |
| Tab from the world or the Tasks button | Open the task drawer. Tab moves between controls once the drawer is open |
| I or Inventory | Open your shoulder bag and check Main Storage |
| G or Put down | Place a loose item nearby. Select its pickup marker to collect it |
| Esc | Pause from the world or close the open drawer or overlay |

## A day at Sweet Home

The couple own their house and start on Day 1 with 500 coins. Grow and gather products, visit the afternoon cart, and use **Household finances → Equipment catalog** to set a savings goal. Buy equipment from Uncle Ben’s Afternoon cart. The 10,000-coin Rice Mill arrives at the workyard the next morning and unlocks paddy farming. Click **Start Afternoon**, **Start Evening**, **Finish Evening**, or **Sleep until Morning** when ready. Tasks, meals and brushing are optional. Doors and gates do not change time. The town approach is open from Day 1 and the town square and its other shops are planned for Phase 3.

Juju and Thihan can clear and farm across three fields. Use **Build farmland** to choose a tile, clear any obstacle, till, plant, water and harvest the ripe crop. Each of the five initial crops can occupy eight tiles at once. Thihan can discover the free rod at the shed, and Juju handles the existing manual sink, washing and cooking activities. Version 21 migrates previously cultivated plots and keeps the original save available to export.

On phones and tablets, tap the ground or a marker to walk, drag with two fingers to pan, and pinch to zoom. The world and HUD support portrait and landscape.

Run regression tests with `node --test tests/*.cjs`. See [design](GAME_DESIGN.md), [roadmap](ROADMAP.md), [controls and time](docs/TIME_MANAGEMENT.md) and [test report](TEST_REPORT.md).

## Developer artwork preview

With the local server running, open the [village asset validation preview](http://127.0.0.1:8000/dev/village-assets.html). See the [Phase 5.6.2 report](docs/PHASE_5_6_2_ASSET_VALIDATION.md) for the per-pack inventory and quarantine notes.
