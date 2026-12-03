# Cooking

As Juju, select **Cook a meal** at the stove, choose an available recipe and press **Cook**. The stove shows progress over 3.5–7 active seconds, depending on the recipe. The animation continues when the recipe view closes. Leaving the game or pausing retains the elapsed time. Recipe durations and the 6-energy start cost live in `src/systems/kitchen.js`.

Each recipe reserves the actual ingredients in shared storage once. Select a specific fish by species and weight for fish recipes. The reservations prevent selling or transferring those ingredients while they are in use. **Cancel cooking** releases them. The start already cost energy. Cooking consumes the reserved quantities once and leaves a batch for two at the stove. Older prepaid jobs finish with the ingredients already spent.

**Food Ready** stays at the stove through save/load and midnight. Choose **Bring** to have Juju carry it to the dining table. The meal waits if the cupboard has fewer than two clean plates. **Use prepared food from the fridge** takes two matching prepared portions from the refrigerator and stages them at the same stove. See [shared meals](MEAL_SYSTEM.md).
