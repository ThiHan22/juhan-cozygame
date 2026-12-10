# V2 daily routines

## Implemented in Phase 1

Breakfast, lunch and dinner are optional. The stove uses real ingredients and the existing cooking timer. Bring food to the table using two clean plates. Served food waits for a player to choose **Eat** or **Eat together**. An individual meal restores only that diner’s needs and energy and leaves their used plate on the table. Return the second portion to storage during the next morning if it was never eaten. Plate identities and washing stages persist.

Housekeeping and meal reminders mark available activities. They do not gate exploration, phase changes or sleep. Dirt and clothing progress persist. The manual sink, laundry and toilet interactions remain available. New baths use the timed world interaction. See [V2 time management](TIME_MANAGEMENT.md).

## Phase 2 quick housekeeping

The Housekeeping panel assigns optional background work to Juju or Thihan. The sink and laundry also offer Quick Clean and Manual Clean. Real-time work continues after switching characters and pauses with the game. Morning adds household dirt once, meals use the existing plates, and clothing changes dirty worn outfits. After two skipped days with work waiting, the household receives one friendly reminder and dialogue. Night sleep carries unfinished assignments, plates, clothes and mess into the next morning. See [Quick Housekeeping](HOUSEKEEPING_SYSTEM.md).

## Phase 5.4.3–5.4.5 home activities

- **Take a bath** leads to the basin for a 12-second covered bathing pose. One unit of water is drawn from Main Storage when available. The household tap can fill the jar directly when stored water is empty. Only the bather’s hygiene is restored on completion. Bathing can leave one patch of bathroom floor to mop each day. A saved bath resumes at the remaining time without another water deduction. Old saves with a manual bath in progress retain that visit.
- **Serve tea** at the living-room table for one or both characters. Ma Thida’s existing tea shop sells milk tea for 8 coins and optional steamed beans for 6. Each participant uses one tea and, when requested, one snack from the host’s bag or Main Storage. Stock is deducted once when everyone is seated. Finishing the nine-second tea break gives each participant two happiness points and uses normal seated energy recovery.
- The living room retains separate settee seats. The radio plays a quiet melody through the existing music setting. Adopted Lucky can be invited indoors from his farmyard menu, sit near the settee, play, nap and return to the porch.
- Shared bedtime still uses both bedside positions and the normal world clock. Both sleeping poses align to their own pillows. Morning clears transient movement and pose state through the shared animation controller.
