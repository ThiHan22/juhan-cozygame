# Farming

Use **Build farmland** in the garden. The 46 × 38 farmyard has three fields where Juju or Thihan can clear land and prepare soil. The earlier eight fixed starter plots are superseded by eight active planted tiles per initial crop type. The seed chooser shows the available quantity and occupied slots. Find the starter seeds in the existing weed and seed-pouch interaction. The seed shed and merchant carry replacements.

Clear obstacles and till the soil before planting. Water once to start growth. The supplied crop artwork moves through planted, sprout, young, mid-growth, ripe and harvested stages. A compact bar shows progress and remaining seconds. Timings and unchanged legacy crops are listed in the [crop database](CROP_DATABASE.md). At maturity the bar gives way to the harvest icon and a subtle sparkle. Growth continues during character switches, travel, and compatible activities such as trading. Explicit Pause freezes growth. Time spent away adds no progress.

The shared watering can holds 10 uses. Equip it through Tools or press **4**. The blue tool meter shows the count and turns amber at two uses or fewer. An empty can or a refused interaction spends no water. Each successful watering costs one use. Tap the pond while equipped to begin a refill, or choose **Refill Can** from the pond menu. The tool meter also sends the selected character to the pond. After reaching shore, a blue countdown tracks the three-second refill. The capacity, low threshold and duration live in `Farm.watering`.

A harvest puts its full yield straight into the selected character’s shoulder bag. Use the outdoor storage box to free space, or sell produce at the cart. A harvest stays on its plot until its full yield fits. Tilling, planting and harvesting each cost five energy. Watering costs three.

Harvesting releases the crop’s slot and leaves the soil prepared. Confirm removal of empty soil in Build Mode. Earlier saves retain their active plots, growth and water status in the nearby dynamic field. See [dynamic farming](DYNAMIC_FARMING_SYSTEM.md), [land clearing](LAND_CLEARING_SYSTEM.md), [crop database](CROP_DATABASE.md) and [save migration](SAVE_SYSTEM.md).
