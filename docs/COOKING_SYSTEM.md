# Cooking

The stove opens a focused scene for both manual and automatic cooking. Recipes and stage durations live in `src/systems/kitchen.js`. The initial recipes are tomato soup, potato stew, grilled fish, spicy fish, vegetable salad, and rice and tea. The fish recipes use common fish. Recipes cost 6 energy at reservation and yield two portions.

The shared plan reserves each ingredient once from the refrigerator, general storage or shared basket. The cook can gather, wash, chop, simmer, portion and serve. Drag over the preparation board or use the action buttons. Simmering is timed in real seconds. A required meal can reuse an in-progress plan that is switched to automatic cooking at a safe boundary. Standalone portions go to the refrigerator.

The autonomous cook goes to the reserved storage locations before heading to the stove. The same recipe, energy, state and ingredient rules apply to both modes. The recipe can be reopened to take over. Reopening never charges for the same ingredients or energy twice. Ingredient close-ups and pot animation use procedural art.
