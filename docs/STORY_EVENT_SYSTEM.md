# Story events

> V2 supersedes earlier story, schedule and rent rules on this page. See [V2 story progression](STORY_PROGRESSION.md), [time management](TIME_MANAGEMENT.md) and [daily routines](DAILY_ROUTINE_SYSTEM.md).

`src/systems/chapter.js` declares stable event IDs with chapter, day, time, condition, location, participants, dialogue, journal objectives and unlock metadata. The daily clock crossing in `src/main.js` sends time to ChapterStory alongside the existing household scheduler. Day 1 starts at 8 AM. Later chapter cards queue at 6 AM.

| State | Meaning |
| --- | --- |
| Locked | The time or requirement has yet to be met. An absent entry defaults to locked. |
| Available | The player can approach a timed world interaction such as the landlord visit. |
| Queued | The event is ready for a safe presentation point. |
| In progress | Dialogue has started and saves at the current line. |
| Completed | The event and any one-time consequences have been saved. |

The merchant’s own dialogue and Lucky’s rescue retain their existing handlers. ChapterStory observes their progress for the journal. Merchant trading follows the market schedule. Lucky’s adopted interactions unlock after welcome dialogue. Paying rent unlocks the ending at 7 PM or later. Completing the ending unlocks the report and continued free play. Progression grants no additional currency or duplicate items.

Story presentation waits for blocking overlays, shared meals, manual chores and conflicting character activity. Dismissing a chapter card defers it for the session. The journal keeps the card available. Save commits preserve one-time endings and the final report. See [save behavior](SAVE_SYSTEM.md).
