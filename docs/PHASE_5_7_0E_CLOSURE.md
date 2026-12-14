# Phase 5.7.0E · Living NPC System closure

Village Road is ready for manual publication. The saved draft starts from the repository map and adds only the 13 approved resident animation records. All 18 standing assets, dialogue, shop bindings, positions and interaction anchors remain available. World Studio's NPC Movement & Routine panel still edits occupancy, routes, schedule phases, speed, cadence and frame assignments.

Daw Khin, Daw Than, Ko Naing, Phoe Pyae and U Hla remain on their original approved standing sprites. Their walk sets are deferred. Their earlier authored routines and candidate assignments remain available in the independent review drafts. Rejected PNGs and review notes are in the separate NPC Deferred Candidates archive; the publication draft references only the 312 approved walking PNGs.

## Manual publication

1. Open the permanent [World Studio](http://127.0.0.1:4431/) and select **Village Road**. The approved draft is saved there. If needed, use **Versions → Load saved draft**.
2. Use **Validate** and **Play Draft** to check the current contents. The closure draft should show 13 animated and five stationary residents.
3. When ready, choose **Publish to Git files** and type `WRITE MAP`. The local publisher checks the repository revision, writes a backup, and copies the approved PNGs into the repository. The 24 Ko Phone frames were already there. The remaining 288 are staged in the ignored local Studio store.
4. Review the local changes and use **Versions → Open repository game** to verify the result. GitHub Desktop commit, push and deployment remain manual. See the [publishing guide](WORLD_STUDIO_GIT_PUBLISHING.md).

Existing review drafts, local versions and game saves were preserved. The repository map was unchanged by closure. Phase 5.7.0F · Living Animal System can begin separately.
