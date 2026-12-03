# Interaction system

Click or tap an action marker or visible prop to request its current action. E uses the same checks from nearby. `src/systems/actions.js` resolves the action ID, target, tool, character role, label, icon, approach data, and existing pose or mini-game. Availability comes from persistent state in the domain system, including dirty plates, carried rubbish, laundry and farm plots. A finished action disappears or changes to the next step. A muted marker can explain whose job it is or what supply is missing.

The dispatcher in `src/main.js` finds a reachable approach point using the footprints in `src/systems/world.js` and `src/systems/scenes.js`. It checks the action again on arrival, equips the required owned tool and starts the activity. Directional movement cancels an approach. Repeated input cannot start an action already using the target. Crop approach requests remember the selected step so a stale click cannot trigger the next one. The task drawer can also route through doors and gates. When the active character crosses between the house, farmyard or merchant road, a one-second destination screen pauses input and gameplay. Any queued task route resumes on arrival. Repairs keep their own checks and reserve materials when work starts. See [the object register](OBJECT_REGISTER.md).

## Touch and HUD

Tap open ground to walk to a destination. Tap a portrait to switch control, or tap the other avatar to open their relationship menu and Play as shortcut. Shared props can open a small choice panel. Tools, Tasks and Basket stay on the HUD and keep their inputs separate from the world. Open **Tools** or press **T** to equip a tool manually. Mini-game drags stay inside their own close-ups.

`src/ui/world-targets.js` resolves hits against projected footprints and separates nearby markers without moving their world targets. `src/ui/viewport.js` suppresses taps after a drag or pinch. The UI keeps controls inside safe areas in landscape and portrait.
