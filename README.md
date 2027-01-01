# Kingdomino Tally

Take a photo of your Kingdomino board to count crowns and score each territory. Tap a score on the photo to see which squares earned those points, or switch to the grid to correct a tile.

**[Open Kingdomino Tally](https://ysamlan.github.io/kingdomino-tally/)**

[![A photographed Kingdomino board with points over each scoring territory and a 44-point total](screenshots/photo-score.jpg)](screenshots/photo-score.jpg)

## Score a round

1. Choose **5 × 5** for a standard game or **7 × 7** for a two-player Mighty Duel. Pick **Take photo**, **Upload photos** or **Enter manually**. You can also explore a board with **Try a sample**.
2. Photograph from above in soft light. Remove the castle tower if it casts a shadow. Leave space between kingdoms for automatic detection, or take a separate photo for each player. **Add player** lets you add a board later.
3. Look over the grid, especially squares marked **?**. Tap a square to compare it with the photo and change its terrain or crown count. Use **Adjust grid** if the lines are off. Rescanning replaces that board's edits.
4. Switch to **Photo** to see each territory’s points on the board. Tap a score to highlight its squares. **Grid** takes you back to editing. **Full photo** shows the original framing.
5. Turn on **Middle Kingdom** or **Harmony** if you're using those bonuses. The same settings apply to everyone.

**Can’t open a HEIC photo?** If your browser interrupts the scan, export the photo as a JPEG or PNG on your device and try again.

**Warm indoor lighting?** Check forests, mines and swamps closely. The scanner uses yellow and yellow-green squares to help detect warm light. With fewer than two strong examples it skips the correction. If several squares look wrong, try a photo in indirect daylight.

**Board partly outside the photo?** The scanner can use visible tile seams to estimate a clipped edge. Gray areas show where the photo ends. Check marked squares against the board, especially any estimated crown on a cropped mill. Retake the photo if you can’t verify a square.

**Missing corners or gaps?** Select **Set corners by hand for irregular boards** before taking a photo. Line up the corners of the entire imaginary square, including the gaps. The scanner can mistake the tabletop for terrain even when the grid lines match. Mark each gap **Empty** and tap the starting square to set it to **Castle**, even if it’s off-center. Double-check crowns in large territories, where one extra crown can change the score by many points. If the same layout fits several ways, confirm the intended center before scoring the bonus.

<details>
<summary>Home screen and editable sample grid</summary>

[<img src="screenshots/home.png" width="48%" alt="Choose a photo, manual entry or a sample kingdom">](screenshots/home.png)
[<img src="screenshots/score.png" width="48%" alt="Editable sample kingdom scoring 44 points across six territories">](screenshots/score.png)

</details>

## How the score works

In the [illustrated sample](screenshots/sample.svg), the six forest squares contain two crowns. That territory earns 12 of the kingdom’s 44 points.

Each group of matching terrain connected along edges earns its number of squares multiplied by its crowns. Diagonal neighbors, the castle and empty spaces do not connect territories. Middle Kingdom awards 10 for a centered castle. Harmony awards 5 for filling the grid. A tie goes to the largest single territory, then the most crowns. This tool scores the layout you enter and does not check the legality of every placement.

## What happens to the photo?

The photo stays in browser memory. Photo view is available only during the current round. The app saves up to 50 rounds on this device, including player names and editable grids, without saving the images. Reopen a round from **History** to make changes. No API key or external recognition service is needed.

The scanner uses JavaScript and Canvas. A browser worker finds board edges, corrects perspective, estimates terrain from color and texture and checks for crowns at different scales and orientations. The crown template is an averaged pattern. Glare, shadows, a busy table and small or overlapping boards can fool it. Review each result, particularly in 7 × 7 mode, which has been tested with a synthetic image and still needs real-board validation.

## Run locally

From the repository root, run the following commands and open [localhost:8080](http://localhost:8080/).

```sh
node check.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

The complete app is in `docs/`. The [release handoff](HANDOFF.md) covers testing and GitHub Pages deployment via Actions.

## Credits

Kingdomino is a game by Bruno Cathala, published by Blue Orange. This is an independent scoring companion. Original software is licensed under [Apache 2.0](LICENSE). See [NOTICE](NOTICE) for credits, including the generated landscape. [DM Sans](docs/dm-sans-license.txt) and [Crimson Pro](docs/crimson-pro-license.txt) are bundled under the SIL Open Font License.
