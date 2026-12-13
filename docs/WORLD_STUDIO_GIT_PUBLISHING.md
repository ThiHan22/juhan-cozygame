# World Studio publishing on your Mac

## Where the data goes

| Action | Destination |
| --- | --- |
| Save draft | The ignored `.world-studio/world-versions.json` store, or an area-specific store under `.world-studio/areas/` |
| Play draft | An isolated local game preview with separate browser save slots |
| Publish locally | A new version in the local Studio store, served by the local playable server |
| Publish to Git files | The selected area in `assets/world/published-map.js`, plus referenced NPC PNGs under `assets/world/npc-frames/` |
| GitHub Desktop commit and push | The files you review and commit, deployed by the existing Vercel Git integration |

The original **Publish locally** action used the disk store and did not change any deployable map files. Browser localStorage holds game and preview save slots. Its contents have no role in publishing a map to Git.

## Edit, review and publish

1. Open the **Sweet Home World Studio** desktop launcher on your Mac. It opens [World Studio](http://127.0.0.1:4431/). From the checkout, the same launcher command is `node dev/world-studio/manage.cjs open`.
2. Select the area and make your edits. Click **Save draft** to keep them. Use **Play draft** and **Validate** to check the local edits. If you want to start from the repository version, choose **Versions → Load repository map** and type `LOAD MAP`. The saved draft remains available under **Load saved draft**.
3. Click **Publish to Git files** and type `WRITE MAP`. Studio validates the selected area, backs up the previous repository map in `.world-studio/repository-backups/`, then writes the new file. If Village Road boundaries shrink, the confirmation includes that change. Other areas in the repository bundle and prior local publications are carried forward.
4. Open **Versions → Open repository game** to play the files that Git will receive. This preview uses its own browser save slots. **Open locally published game** continues to show the version from the separate local Studio store.
5. In GitHub Desktop, select this repository and review **Changes**. A map-only publication updates `assets/world/published-map.js`. If the area uses newly imported NPC art, include the PNGs Studio copied to `assets/world/npc-frames/`. Commit the intended changes on your Vercel production branch, then click **Push origin**. Vercel deploys from the connected Git branch.

The new button is available when using the main project store. A custom `--data-dir` keeps its original local preview and publishing workflow. Publishing writes the area currently open in the editor, including applied changes you have yet to save as a draft. Saving a draft first gives you a separate editable copy.

If Studio reports that the repository map changed, save your draft and reopen the editor. Review the latest map through **Load repository map** before confirming another write. To recover an earlier repository version, use GitHub Desktop to revert its map commit, or copy the chosen backup from `.world-studio/repository-backups/` over `assets/world/published-map.js` while Studio is closed and review the resulting diff.

## Development and deployment boundary

The Studio and local playable servers bind to `127.0.0.1`. Studio’s authenticated-by-session local write route is served by its developer server. The production game loads the repository map through its ordinary runtime scripts. The deployment excludes `dev/`, `.world-studio/` and the temporary publish lock. That keeps the editor, backend, drafts, and backup files out of the static build. See [Vercel’s exclusion rules](https://vercel.com/docs/deployments/vercel-ignore) and [Git deployment documentation](https://vercel.com/docs/git/vercel-for-github).
