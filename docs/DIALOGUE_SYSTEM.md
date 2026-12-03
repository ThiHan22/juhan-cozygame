# Dialogue

The opening cutscene uses the existing four illustrated scenes. Daily chapter conversations, the ending and contextual couple conversations use the same portrait dialogue component in `src/ui/chapter.js`. The merchant shop and Lucky rescue keep their own dialogue layouts.

Chapter lines carry a speaker, text and optional emotion. The UI uses the original Juju and Thihan portrait catalog. The Day 6 script is selected against the wallet when the event queues and stays consistent after a reload. The journal always shows the current balance. Lucky’s existing rescue and welcome lines include the couple’s decision to take him in.

Couple dialogue observes low energy, harvesting, cleaning, a shared dinner, and the rent goal. It uses the current scene for a quieter fallback. A topic is offered once per game day, allowing other eligible lines to come up later. Routine notices and dialogue wait for their normal presentation slot.
