# Interaction system

The current game uses data-defined House chores, rest stations and farm plots, plus world-map objects for outdoor activities and portals. The common dispatch code in `src/main.js` handles selection, a reachable interaction position, local requirements and feedback before dispatching to the relevant system. Marker buttons offer pointer and keyboard targeting. E uses a nearby reachable interaction. The task drawer can equip a tool and route the active character through doors or gates.

The object data uses IDs, map positions or furniture targets, and interaction labels. Chores also specify their required tool, energy, duration, pose and completion message. Rest stations specify the furniture, seated or sleeping pose, and marker position. Collision footprints and standable destinations come from `src/systems/world.js` and `src/systems/scenes.js`.

House chores charge energy at completion after checking it before work. Farm and repair handlers validate state and resources before applying changes or charging energy. Persistent flags and current object state guard against repeat rewards. State updates refresh the art or markers and save the result. See [the object register](OBJECT_REGISTER.md).

A generalized registry for multiple contextual actions per object, a guided Day 1 tutorial, food and overnight interactions, and advanced close-up activities remain planned.
