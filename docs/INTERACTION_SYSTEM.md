# Interaction system

The current game uses data-defined House chores, rest stations and farm plots, plus world-map objects for outdoor activities and portals. The common dispatch code in `src/main.js` handles selection, a reachable interaction position, local requirements and feedback before dispatching to the relevant system. Marker buttons offer pointer and keyboard targeting. E uses a nearby reachable interaction. The task drawer can equip a tool and route the active character through doors or gates.

## Touch and HUD

Tap open ground to route the active character and briefly mark the accepted destination. Tap visible furniture, a marker, a door, or a gate to request its contextual action using the same reach and obstacle checks. When multiple actions share a prop, choose one from the small panel above the hotbar. Tap a portrait to switch control. Tap the other avatar to open their relationship menu and Play as shortcut. The HUD has no virtual joystick. Tools, Tasks, and Basket use separate controls and never send a ground tap.

`src/ui/world-targets.js` resolves art-space hits against projected footprints and the same actor anchors used for drawing. The camera in `src/ui/viewport.js` suppresses the tap after a drag or pinch. The UI keeps controls inside safe areas in landscape and portrait. Dish, clothing and cooking gestures stay in their own close-ups.

The object data uses IDs, map positions or furniture targets, and interaction labels. Chores also specify their required tool, energy, duration, pose and completion message. Rest stations specify the furniture, seated or sleeping pose, and marker position. Collision footprints and standable destinations come from `src/systems/world.js` and `src/systems/scenes.js`.

House chores charge energy at completion after checking it before work. Farm handlers validate and apply actions once. The repair panel checks requirements before walking, then checks again on arrival before charging energy and reserving materials. Persistent flags and current object state guard against repeat rewards. State updates refresh the art or markers and save the result. See [the object register](OBJECT_REGISTER.md).

The Day 1 tutorial, household stations, eating and overnight are implemented. A generalized registry for all contextual actions remains future work.
