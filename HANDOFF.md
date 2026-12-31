# Kingdomino Tally · GitHub Pages release handoff

Prepare [ysamlan/kingdomino-tally](https://github.com/ysamlan/kingdomino-tally) for public GitHub Pages deployment via Actions. Work in this repository only. Preserve the browser-only scorer and editable photo results. The workflow below is a proposal. This document alone does not authorize making the repository or site public.

**Readiness** — Suitable for a private playtest. Before promoting photo accuracy, check new boards under different lighting and photograph an actual two-player 7×7 game. Scoring and the scanner need separate tests.

- docs/vision.js finds board boundaries, maps the grid through a perspective transform and estimates terrain and crowns. docs/worker.js runs that work off the UI thread. docs/pattern.js is an averaged statistical crown template. docs/score.js groups orthogonally connected terrain. docs/app.js handles correction, history, players and bonus toggles.
- No personal board images belong in Git. Keep DM Sans and Crimson Pro OFL notices, the background credit and the independent companion disclaimer. Verify the template and illustration provenance. Use only the app's own sample graphics for public examples.
- The README includes a vector diagram of the sample. Capture the home screen and **Try a sample** score view in a clean browser without personal history. Save them in screenshots/ and link them from README.md after reviewing for private information. Keep them outside docs/.

## Prepare a release branch

Use the existing checkout if available. Inspect local changes and the remote before editing. Keep other work intact. In a fresh directory, use the following commands.

```sh
gh auth status
gh repo view ysamlan/kingdomino-tally --json visibility,defaultBranchRef,url
gh repo clone ysamlan/kingdomino-tally
cd kingdomino-tally
git status --short --branch
git switch -c prepare-pages
git log --all --stat
git ls-files docs
```

The repository was private at handoff. Check history, branches, issues, PRs, Actions logs and artifacts for private photos, personal names, local paths, secrets and material without redistribution rights. Check image metadata and review screenshots. Keep local camera tests outside the checkout. If anything is sensitive, stop the public release and report it privately. Do not rewrite history, force push or change visibility as a side effect of preparing the PR.

Keep the software under Apache 2.0. Check LICENSE, NOTICE, deployed notices and any upstream licenses against the files actually shipped. Keep the unofficial attribution and avoid publisher logos and copied game art. Keep the README opening focused on why a player would want the app. Put test procedures below usage or in developer docs.

## Test before publishing

Run from the repository root with a current Node LTS and Python 3.

```sh
node check.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the local app](http://127.0.0.1:8080/). Also test the project prefix. In a disposable directory, copy docs to a folder called kingdomino-tally, serve its parent and open [the prefixed app](http://127.0.0.1:8080/kingdomino-tally/). Keep relative URLs, including worker imports. Only docs/ is the web root. No bundler, API server, analytics or hosting secrets are needed.

- The 5×5 sample should score 44 before bonuses. The 7×7 sample should score 75. Add a second player to that round and verify a fresh 49-cell board with a castle at D4. Confirm edits, undo, player switching, reopening a saved round and ties by largest territory then total crowns.
- Check disconnected terrain, empty corners and interior holes, diagonal contact, row boundaries and an off-center castle. Middle Kingdom adds 10 for a centered castle. Harmony adds 5 for a full grid. Both default off. A legal shape can have holes. The app computes points for the supplied layout and cannot certify legal domino placement.
- Test **Set corners by hand for irregular boards** over the implied square including missing corners. Mark gaps **Empty**. Confirm **Adjust grid** rescans and that changing one square updates connected territory totals. Check the placement before awarding the center bonus when more than one framing fits.
- Calibration results with bonuses off were yellow 56 (two missing squares), green 54, pink 44 and blue 44. On green, glare on the wheat immediately right of the castle hides a possible crown. Counted as one, that territory contributes 18. With zero there it contributes 12 and the board scores 48. Confirm against the physical tile before treating this as ground truth.
- These four 5×5 photos helped tune the scanner. Rotating them 90°, 180°, 270° and 12° preserved the totals. Composites with two and four boards worked. Those checks do not measure accuracy on new photos. The 7×7 image test uses synthetic pixels and known corners. Both players were exercised in the UI, but no real 7×7 photo was available.
- Test real 7×7 boards, mixed table backgrounds, glare, a standing tower, touching boards, a board with a whole edge missing and multiple boards in one real photo. Use a second person’s hand score as a reference. Record missed boards, incorrect terrain, missed or extra crowns, corrected totals and time to correct. Report any limitations plainly. Prefer one photo per player when crowded.

In Safari on an iPhone and Chrome on Android, test the camera, photo picker, rotation, cancellation, a broken image, manual entry, the keyboard covering the bottom of the screen, history and reload. Confirm no network request contains image data, player names or scores. Check that the app works when local storage is unavailable or explains the limitation. History stays with the browser origin. It will not migrate from the existing host. Both Pages projects would share the ysamlan.github.io origin, so retain distinct storage keys and keep sensitive data out of storage.

## Configure GitHub Actions

Check for an existing workflow first. Reconcile any overlapping publisher so a push has just one deployment. Save this as `.github/workflows/pages.yml` and check it with actionlint if available. The test job runs on PRs. Only a successful main-branch push or manual main run can publish. Only the deployment job receives Pages write and OIDC permissions.

```yaml
name: Test and publish Pages
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - name: Check static app
        run: |
          test -s docs/index.html
          node check.cjs
      - uses: actions/configure-pages@v5
        if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
      - uses: actions/upload-pages-artifact@v4
        if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
        with:
          path: docs
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    concurrency:
      group: pages
      cancel-in-progress: false
    steps:
      - name: Publish
        id: deployment
        uses: actions/deploy-pages@v4
```

## Release and verify

1. Inspect the diff, stage only intended files and run `git diff --cached --check`. Commit, push the branch and open a PR into main when authorized. Confirm a PR run passes without uploading or deploying. Resolve failures before merge.
2. Once the review is clear and the owner authorizes public release, make [the repo](https://github.com/ysamlan/kingdomino-tally) public if still private. Confirm Actions is enabled. Choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Restrict the github-pages environment to main. If you lack admin access, report the exact settings still needed. Do not create a separate gh-pages branch.
3. Merge the reviewed PR. Watch `gh run list --workflow pages.yml` and `gh run watch RUN_ID --exit-status`. If Pages was enabled after the merge, run `gh workflow run pages.yml --ref main`. Use the deployment job's actual URL. Expect [the project site](https://ysamlan.github.io/kingdomino-tally/).
4. Verify HTTPS and refresh in a signed-out, cold browser. Exercise a real scan, sample, correction and reload. Inspect the network panel for missing assets or HTML served as JavaScript. Replace the README launch link with the working Pages URL and set the repository homepage. Preserve the old deployment until the new one is verified.
5. Report PR, commit, Actions run and live URL, tested devices and unresolved risks. If a release breaks the site, revert the offending changes in a reviewed commit and verify the resulting main deployment. For transient failures, rerun the failed job.

Refer to GitHub's [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Recheck supported action versions when implementing.
