# Main menu

The game opens on the animated Sweet Home cover. **Play** opens three save slots and runs the introduction after the player selects an empty slot or confirms a replacement. The selected slot receives its first checkpoint when the player enters Day 1. Closing the page during the introduction keeps any earlier save in that slot.

**Continue** opens the most recently written valid save and is disabled when none exists. **Load Game** opens the slot list, with export, import and confirmed deletion. **Settings** opens the reusable preferences dialog. **Replay opening** in title settings previews the story without starting or modifying a save.

In gameplay, Escape or Pause opens Resume, Save Game, Load Game, Settings and Return to Main Menu. The return flow offers Save and Exit, Exit Without Saving, and Back. Turning off exit confirmation still saves before returning. If storage fails, the exit prompt keeps the session open and shows the failure.

The cover uses the existing cottage, countryside artwork and character renderer. A procedural affectionate pose adds linked hands, head tilt, blinking and an arm around the shoulders. Light, flowers and butterflies use the same palette and environmental animation preference as the world. Music begins after an allowed input and uses the music channel. See [the opening sequence](OPENING_CUTSCENE.md) and [save slots](SAVE_SYSTEM.md).

## Verification

The local browser playthrough covered all four scenes, the skip path, character selection and sweeping, tutorial progression, pause, manual and idle autosave, save-and-exit, Continue, an overwrite cancelled before creating a third slot, version 4 JSON import, version 5 export and preference persistence. The landscape HUD was checked at 568 by 320. The automated tests cover slot isolation, migration, backup validation and the existing farming, fishing, cleaning and camera rules.
