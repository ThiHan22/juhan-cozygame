# Character autonomy

Each character keeps their own movement, energy, rest, clothing and current work. The household planner only assigns scheduled cooking, requested help, and required attendance. Normal cleaning, laundry and dishwashing are player-driven. The active character can still move, switch scenes or select their own work during a partner’s assigned activity.

The planner gives current non-interruptible work a safe boundary. Required meals have priority over optional work and the midnight checklist blocks overnight when a mandatory chore remains. An automatic cook waits while their character is working, recovering or in a focused mini-game. At meal time a prepared meal sends both characters to the table using world pathfinding and portals. A fishing cast holds its result until resumed; ongoing world chores use their existing completion rules.

The 30-second recovery timer uses real seconds. It runs in another character’s focused mini-game. Explicit pause and blocking storage or inventory stop the timers. The save stores the shared recipe steps and route targets implicitly through the current task. Routes are rebuilt from saved character positions.
