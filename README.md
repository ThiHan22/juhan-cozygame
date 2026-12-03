# Sweet Home

**Build a life together.** Chapter 1 — A New Beginning · Beta v0.1.0

A small browser life sim set in a hand-drawn, Myanmar-inspired house, farmyard and countryside road.

## Run locally

Double-click `index.html` to open it in a modern browser. The game runs offline and has no packages to install. A local server provides a consistent browser origin for saves. From the project folder, run the command below and visit [the game](http://127.0.0.1:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Start playing

**Play** starts Day 1 in a chosen save slot. Watch the illustrated opening or skip to the house. **Continue** resumes the latest valid save. **Load Game** shows all three slots and the JSON backup controls. **Settings** also opens from Pause. An earlier single save appears in Slot 1.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Walk in four isometric directions and cancel an automatic approach |
| Click or tap open ground | Walk to a spot |
| Mouse wheel, two-finger scroll, or click and drag | Pan the world. Hold Shift while using a vertical wheel to pan sideways |
| Pinch, Option/Alt + wheel, or + / − | Zoom in or out |
| 0 or the camera reset button | Return to the full scene |
| E or select a world marker | Interact with automatic tool selection. Selecting a marker walks you to it first |
| Q or click the Juju or Thihan portrait | Switch characters |
| C or select the other character in the world | Open the relationship menu when both are in the same area |
| T or Tools | Open quick equipment. Use 1–6 for tools or B to carry the basket |
| Tab from the world or the Tasks button | Open the task drawer. Tab moves between controls once the drawer is open |
| I or Basket | Open your inventory and see seeds, harvests and water |
| G or Put down | Place the loose item or basket nearby. Select its pickup marker to retrieve it |
| Esc | Pause from the world or close the open drawer or overlay |

## Full-viewport view

The three scenes fill the browser viewport. The camera scales both axes evenly and keeps world markers aligned as the window resizes. The HUD shows day, time and weather in the top left, money and active energy in the top right, both characters’ energy and activity in the bottom left, and compact Tools and Basket buttons along the bottom.

The right-side Tasks button shows your daily count. It opens a drawer with House and Garden sections. The basket, pause menu, sink and plot inspection open over the world. The pause menu lists the controls for the current layout.

## Play on a phone or tablet

Sweet Home fills the screen in portrait and landscape and keeps the HUD inside device safe areas. Tap open ground to walk around obstacles. A small ring briefly marks your destination. Tap an object, its marker, or an entrance to approach and use it. Furniture such as the bed shows a small action chooser when several actions are available.

Tap either portrait to switch control. Tapping the other character in the scene opens their relationship menu with a Play as shortcut. Open Tools, Tasks or Basket when you need them. The touch layout uses the scene itself for movement.

Drag the scenery with one finger to pan, and pinch to zoom. The right-side **+**, **−**, and reset buttons also frame the scene. At the sink, drag the sponge across food marks. In laundry, swipe across the stains. At the stove, tap a recipe, then **Cook** and **Bring**. For fishing, tap **Reel in** repeatedly at a bite.

## First playthrough

Juju and Thihan each remember their equipped tool in the house and garden. The active portrait, energy meter, and matching ring on the ground show who you’re playing. Switching can take you to the other area if the characters are apart.

**Today’s tasks** shows both areas together. Choose a task to equip its tool and walk to it, through the porch or farmyard gate if needed. World markers also equip the owned tool automatically. A muted marker can explain which character, item or supply you need.

- **House.** Select the broom, mop or cloth marker as Juju. Use the daybed, dining chair, or bed to recover gradually over 30 seconds. You can switch to the other character while recovery runs. Walking or choosing another action ends the rest and keeps the energy already recovered. Select the hand marker to pick up rubbish and the bin marker to dispose of it. For folding, wash the clothes and pick up the clean basket beside the tub first.
- **Travel.** Doors and gates show the destination on a one-second loading screen before play resumes.
- **Rooms & icons.** Open the guide on the right to focus the living room, bedroom, kitchen, or restroom and laundry area. Select **Whole house** or press **0** to return to the overview. The same guide explains the colored action markers. Indoor lights turn on automatically at 6 PM.
- **Eat together.** As Juju, pick a recipe at the stove and select **Cook**. When it says **Food Ready**, choose **Bring**. Juju carries it to the table and Thihan joins automatically when free. A shared meal uses two of the four reusable plates.
- **Storage.** Open **Main storage** at the wooden chest in the laundry area. Select **Take One**, walk to the refrigerator with the item, and choose **Store in Refrigerator**. Either character can retrieve stored items.
- **Sink.** As Juju, collect the used plates from the table and select the sponge marker at the sink. Apply soap, drag the sponge over each food mark until it fades, then use the tap and drying rack. The next dish is selected when you rack the current one. You can also focus the sponge and press Space to scrub. Each plate tracks its own progress and costs two energy to rack. Back in the kitchen, collect the clean plates from the rack and put them in the cupboard under the sink.
- **Garden.** Ten beds sit in two rows beside the house. Thihan tills, plants and harvests. Either character can water. One watering starts a 15–25-second growth cycle. Hover or inspect for the countdown. Harvest puts produce in Thihan’s hands. Select **Put into basket**, then deposit the harvest at Main storage. Juju cooks with the stored ingredients. You can also select Juju and choose **Give to Juju**, then **Cook for Us** to have her prepare a suitable recipe.
- **Fishing.** As Thihan, take the free rod from the storage shed, then select the rod marker at the pond. At **Fish biting!**, repeatedly click **Reel in** or press **E** until the bar fills. Pack the fish, store it, give it to Juju for cooking, or sell it by weight at Uncle Ben’s cart. Either character can refill the watering can through the **Pond** menu.
- **Repairs.** Select the weeds, branch or stone marker to clear it. Take the free hammer and nails inside the storage shed. Inspect the fence, shed or doghouse and select **Repair** to walk over and start work. The doghouse opens on Day 4 once the fence and weed patches are finished. Repairs continue while you play as the other character.
- **Merchant road.** From Day 2, take the farmyard gate to the road between 11 AM and 5 PM. Tap Uncle Ben or the **Merchant cart** marker. Buy supplies or sell goods from the basket, storage or refrigerator. The shop pauses the clock. The farm gate takes you back.
- **Lucky.** On Day 4 around 3 PM, finish any open activity to see the rescue. Find the little terrier inside the farmyard gate, offer food and water, pet him and lead him home. After adoption, Uncle Ben sells dog food for 10 kyat.
- **Chapter.** Open **Chapter** from the HUD to read the current story and check objectives.
- **Rent.** Start with 500 kyat and save 700 for Day 7. Between 10 AM and 8 PM, talk to **Mr. Oliver** by the farmyard porch and choose **Pay Rent**. The wallet panel can route you there. He returns daily if you need more time. After payment, the celebration becomes available from 7 PM.
- **Saving.** Use Pause → Save Game or Return to Main Menu → Save and Exit. The active slot also saves after important actions and about every 30 seconds during play. Reopen the same browser address to continue. Export JSON from Load Game to keep a backup. A migrated slot also offers Export original for its pre-plate copy.
- **Bathroom and needs.** Open **Needs** to see each character’s meters. The toilet and bucket bath take place behind the privacy door. At the mirror, pick up each toothbrush, apply toothpaste, drag across each mouth, rinse and return the brushes.
- **Overnight.** From 10 PM, open **Bedtime routine** or choose **Sleep Together** at the bed. Both characters need dinner and their own completed brush and return after dinner. They walk to the bed together and wake at 6 AM. At midnight, keep playing, including cooking dinner. Short naps still use independent 30-second recovery.
- **Companion.** While playing Thihan, choose **Companion** to ask Juju to clean, wash dishes or cook. Use **Relax Together** at the sofa to take a short break for both characters.

## Household routines

Open **Daily Routine** near the clock. Lunch is at noon and dinner is at 6 PM. Juju can prepare meals in advance. Each morning the bed and rotating surfaces need attention. Cooking and eating create visible dirt on the relevant surfaces. Unfinished chores stay in the house.

At the wash tub, fill the basin, soak and soap an outfit, scrub the stains, then rinse and squeeze. Carry the damp batch to the farmyard clothesline. Collect it when dry and put it away in the wardrobe. The wardrobe reuses a fixed set of outfits. Manual bedtime follows the dinner-plate and personal-care checklist.

## Implemented

Two playable characters with independent rest, a four-room interactive house, a sink with four reusable plates, a ten-plot Myanmar farmyard, five approved vegetables, pond fishing and the countryside road. Progress is saved locally.

## Prototype limits

The default Normal day is 20 real minutes per 24 game hours. Settings also offers Fast at 10 minutes and Relaxed at 30. Manual work slows the shared clock. Day 1 starts at 8 AM and later mornings start at 6 AM. The clock and crops advance during active unpaused play. An overnight transition refreshes the garden checklist and preserves crop progress and in-progress bathroom activities. Dirt, outfits, plates and unfinished cooking carry forward. Planted crops and harvested inventory carry over. Browser support for saving from a directly opened file varies. Use the local server if saves do not persist. Character movement and tasks use temporary procedural animation.

The original emotion sheet is included as a lossless WebP derived from the supplied artwork. The separate house image was unavailable, so `references/house-reference.webp` is a rendered composition from the implemented house.

## Next improvements

Chapter 1 has a playable ending and a saved report. Chapter 2 and dedicated illustrated couple animations remain upcoming. See [the design](GAME_DESIGN.md) and [roadmap](ROADMAP.md).

Run the dependency-free save and gameplay regression checks with `node --test tests/*.cjs`.

## Character artwork preview

With the local server running, open `/dev/characters.html` to inspect Juju and Thihan’s expressions, directions, outfit palettes and procedural poses. See [character design](docs/CHARACTER_DESIGN.md) for the reference files and the list of available artwork.
