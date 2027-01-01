# Kingdomino Tally · GitHub Pages release handoff

[Kingdomino Tally](https://github.com/ysamlan/kingdomino-tally) is public. GitHub Pages uses GitHub Actions and the `github-pages` environment allows deployments only from `main`. The [Pages workflow](.github/workflows/pages.yml) publishes only `docs/`. Preserve the browser-only scorer and editable photo results.

**Scanner validation** — Before promoting photo accuracy, check new boards under different lighting and photograph an actual two-player 7×7 game. Scoring and the scanner need separate tests.

- docs/vision.js finds board boundaries, maps the grid through a perspective transform and estimates terrain and crowns. docs/worker.js runs that work off the UI thread. docs/pattern.js is an averaged statistical crown template. docs/score.js groups orthogonally connected terrain. docs/app.js handles correction, history, players and bonus toggles.
- Keep original board photos out of Git. The owner approved the cropped scoring screenshot in [photo-score.jpg](screenshots/photo-score.jpg) for the README. Use the app's sample graphics for other examples unless the owner approves another screenshot. Keep DM Sans and Crimson Pro OFL notices, the background credit and the independent companion disclaimer. Verify the template and illustration provenance.
- When refreshing [README screenshots](screenshots/), use a clean browser without personal history. Capture the home screen and the **Try a sample** score view, review both images for private information and keep them outside `docs/`.
- Before staging any image, run `exiftool -a -G1 -s -EXIF:all -GPS:all -XMP:all -IPTC:all path/to/image`. Remove any location data and check the final file again before committing. A later deletion leaves the original file in Git history.

## Prepare a release branch

Start from the latest `main`, check for local work and create a feature branch. Review the changes for private photos, personal names, local paths, secrets and material without redistribution rights. Inspect image metadata. Keep local camera tests outside the checkout. If anything is sensitive, stop the release and report it privately.

Keep the software under Apache 2.0. Check LICENSE, NOTICE, deployed notices and any upstream licenses against the files actually shipped. Keep the unofficial attribution and avoid publisher logos and copied game art. Keep the README opening focused on why a player would want the app. Put test procedures below usage or in developer docs.

## Test before publishing

Run from the repository root with a current Node LTS and Python 3.

```sh
node check.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the local app](http://127.0.0.1:8080/). Also test the project prefix. In a disposable directory, copy docs to a folder called kingdomino-tally, serve its parent and open [the prefixed app](http://127.0.0.1:8080/kingdomino-tally/). Keep relative URLs, including worker imports. Only docs/ is the web root. No bundler, API server, analytics or hosting secrets are needed.

- The 5×5 sample should score 44 before bonuses. The 7×7 sample should score 75. Add a second player to that round and verify a fresh 49-cell board with a castle at D4. Confirm edits, undo, player switching, reopening a saved round and ties by largest territory then total crowns.
- Scan a board and switch to **Photo**. Tap a score, check the highlighted squares and formula, then hover or Tab to another score and confirm it becomes fully visible. Switch to **Grid**, verify the same selection and edit a crown. Check the updated points in **Photo**, undo the edit and rescan with **Adjust grid**. Switch between scanned and manual players. Only the scanned board should offer **Photo**, and neither should offer it after reopening from **History**.
- Check disconnected terrain, empty corners and interior holes, diagonal contact, row boundaries and an off-center castle. Middle Kingdom adds 10 for a centered castle. Harmony adds 5 for a full grid. Both default off. A legal shape can have holes. The app computes points for the supplied layout and cannot certify legal domino placement.
- Test **Set corners by hand for irregular boards** over the implied square including missing corners. Mark gaps **Empty**. Confirm **Adjust grid** rescans and that changing one square updates connected territory totals. Check the placement before awarding the center bonus when more than one framing fits.
- Calibration results with bonuses off were yellow 56 (two missing squares), green 54, pink 44 and blue 44. On green, glare on the wheat immediately right of the castle hides a possible crown. Counted as one, that territory contributes 18. With zero there it contributes 12 and the board scores 48. Confirm against the physical tile before treating this as ground truth.
- For the four warm tabletop photos, check the yellow, blue, pink and green boards for 42, 60, 39 and 35 points respectively before bonuses. The blue castle sits at A1. The pink board includes an estimated crown on the partly cropped mill at E5. Removing it should drop the score to 34. Check the cropped edge in **Adjust grid** and verify that rescanning keeps the same score. These photos also helped tune the scanner.
- The additional warm-light yellow board scores 40 before bonuses and 50 with Middle Kingdom. Check for wheat at A1–C1, gaps at D1 and E1, one crown each at A2 and B2, the upside-down castle at C3 and swamp at E5. Harmony adds nothing. This board also helped tune the scanner.
- These four original 5×5 photos helped tune the scanner. Rotating them 90°, 180°, 270° and 12° preserved the totals. Composites with two and four boards worked. Those checks do not measure accuracy on new photos. The 7×7 image test uses synthetic pixels and known corners. Both players were exercised in the UI, but no real 7×7 photo was available.
- Test real 7×7 boards, mixed table backgrounds, glare, a standing tower, touching boards, a board with a whole edge missing and multiple boards in one real photo. Use a second person’s hand score as a reference. Record missed boards, incorrect terrain, missed or extra crowns, corrected totals and time to correct. Report any limitations plainly. Prefer one photo per player when crowded.

In Safari on an iPhone and Chrome on Android, test the camera, photo picker, rotation, cancellation, a broken image, manual entry, the keyboard covering the bottom of the screen, history and reload. Confirm no network request contains image data, player names or scores. Check that the app works when local storage is unavailable or explains the limitation. History stays with the browser origin. It will not migrate from the existing host. Both Pages projects would share the ysamlan.github.io origin, so retain distinct storage keys and keep sensitive data out of storage.

## Check both artwork styles

The base-game tile charts in the [original rules, page 28](https://blueorangegames.eu/wp-content/uploads/2017/04/KINGDOMINO_rules_ML.pdf#page=28) and the [redrawn rules, page 4](https://blueorangegames.eu/wp-content/uploads/2025/01/Kingdomino-V2-rules-UK.pdf#page=4) show the same maximum crowns per square. Wheat, lake and forest allow one, grassland and swamp two, and mine three. These limits apply to scans only. Keep manual corrections editable.

The scanner tries the older white-banded crowns when it finds no strong match for the newer red-banded design. It needs two squares with evidence for the older style. Partial boards, glare and low-resolution photos can defeat this check. Review the castle position and gaps before applying bonuses.

Use these references for regression checks. They helped tune the scanner, so assess accuracy on fresh photos separately. Keep downloaded images and personal photos out of Git.

- With bonuses off, the [2017 review’s scoring example](https://everythingboardgames.com/2017/11/kingdomino-review.html) scores 43. Check that the dark table stays outside the grid.
- The [publisher’s printable sample, page 3](https://blueorangegames.eu/wp-content/uploads/2020/04/Kingdomino-Free-Sample-EN.pdf#page=3) has 24 original-style dominoes. Compare the 48 squares inside the dashed cut lines individually. This checks terrain and crowns with known boundaries. The sheet is not a playable grid.
- The rearranged yellow calibration board scores 56. Look for the castle at B2, gaps at E3 and C4, and one crown at C5. A second crown on C5 incorrectly adds 12 points. Verify that a manual edit to two crowns gives 68 and undo restores 56.

## Release and verify

1. Run `actionlint .github/workflows/pages.yml` when changing the workflow. Review the staged diff and run `git diff --cached --check`. Push the branch and open a PR into `main`. Confirm the test job passes and artifact upload and deployment are skipped.
2. Merge the reviewed PR when authorized. A successful push to `main` publishes the site. Check the [workflow run](https://github.com/ysamlan/kingdomino-tally/actions/workflows/pages.yml) for the deployment URL. To republish manually, run the workflow on `main`. Only the deployment job has Pages write and OIDC permissions.
3. Check the [project site](https://ysamlan.github.io/kingdomino-tally/) over HTTPS in a fresh, signed-out browser. Try a real scan, the sample, a correction and a reload. Check for missing assets or HTML served as JavaScript. After verifying the first deployment, add the live link to the README and set the repository homepage. Keep the old deployment until then.
4. Record the PR, commit, Actions run, live URL, devices tested and unresolved risks. For a transient failure, rerun the failed job. If a release breaks the site, revert the offending changes in a reviewed commit and verify the resulting deployment.

Refer to GitHub's [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Recheck supported action versions when implementing.
