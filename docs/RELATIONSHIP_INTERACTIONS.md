# Relationship interactions

Tap the other playable character, select the nearby **With Juju** or **With Thihan** button, or press **C** while both are in the same area. The menu offers actions and a **Play as** shortcut. Portraits and **Q** switch control immediately.

| Action | Behavior |
| --- | --- |
| Talk | Approach the other character and open a short contextual conversation with an emotion portrait. |
| Give Gift | Approach, choose an eligible item with its quantity and reward, and confirm. Both characters face each other for the handoff. |
| Hug or Hold hands | Use collision-aware routes, a coordinated temporary pose and a small heart effect. The characters resume independent control afterward. |
| Sit together | Use the two dining chairs in the house. |
| Relax together | Walk to distinct sofa seats for modest energy and happiness recovery. Talk on the sofa or leave by moving or selecting Stop. |
| Eat together | Request the next shared meal through the routine and kitchen systems. |
| Cook together | Start or join cooking through the existing recipe and helper system. |
| Play with Lucky | After adoption, approach Lucky together in the farmyard and improve his happiness through the normal play action. |

Busy or separated characters keep their own actions. An active timed couple activity saves its phase and remaining duration. Normal walking paths are recomputed or cleared on load. Gift happiness uses the recipient’s existing personal needs. Missed gifts carry no penalty.

## Gift rewards

| Gift | Recipient happiness | Shared relationship points |
| --- | ---: | ---: |
| Padauk flower | +15 | +10 |
| Hibiscus flower | +10 | +8 |
| Mango | +8 | +5 |
| Banana | +5 | +3 |
| Coconut | +5 | +3 |

Choose from your hands, the nearby shared basket, or a storage container you can reach. Confirming consumes one item, adds the shared points and raises happiness up to 100. Each character can receive one reward-bearing gift per household day. The limit resets when the household wakes on the next day. The regular item handoff still works for moving goods between characters.

A successful gift saves the individual happiness, relationship points, and most recent 60 gift receipts in the same checkpoint as the inventory change. The reward and dialogue catalog lives in `src/systems/relationships.js` and uses existing item IDs so later gifts can use the same inventory and daily rules.
