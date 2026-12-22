# The Owl Remembers

**[Play now in your browser](https://matei02355.github.io/the-owl-remembers/)** · [See the learning model](docs/game/brain.js) · [Run the tests](#run-it-locally)

A fox has one task left. Bring a moon shard back to the desk. A group chat flashes, the clock jumps, and a clockwork owl starts to recognize your shortcuts.

![The fox slips under the owl by muting a notification on the south bridge](media/quiet-crossing.jpg)

## Try the experiment

1. Open **Play story** in a fresh session. Hold **D** to the shard, then **A** all the way home. Stay on the center bridge.
2. Select **Rematch**. Read the owl’s prediction, then try the same path. On the first run the owl patrolled. Now it should call Center at **70%** and move to intercept.
3. Watch the replay. The gold strip marks the predicted bridge. The dotted turquoise line is your actual route.
4. Try again. Turn south at the first junction, use **Space** just before the red ping, then return by the north bridge. Or time two bursts of Focus to slip right past the owl.

The percentage is a model estimate for this crossing. You can change it with your play. **Owl memory → Forget routes** resets the model while keeping your scores.

## A notification is a choice

Each red bubble pays 50 points immediately. It also costs five seconds and draws the owl to that spot. Mute it to gain two seconds instead. Get home without opening a ping to earn 60 extra points.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag the stick |
| Focus | Space | Tap Focus while steering |
| Pause | Escape or pause button | Pause button |
| Retry | R on the result screen | Rematch or One more try |

Focus lasts 1.6 seconds. It makes the fox faster and invisible, muffles pings, and shields against currents. The next burst is available 4.8 seconds after activation. Crescent tiles also hide the fox. You have about half a second to escape the owl’s beam.

## Ways to play

- **Story** connects Bellroof Quarter, the timed stalls of Lantern Market and the currents of Tideworks. Each district tracks three marks for delivery, a quiet run and collecting at least four stars on a successful run. Visit any of them from **Districts**.
- **Midnight Rush** starts with a 60-second clock. Bank multiple shards in your last Story district. Each successive star in a haul is worth more. A capture loses the current haul and three seconds. Banked scores survive.
- **Daily Challenge** gives everyone the same UTC date seed, district, starting owl, key and pings. Get the key first. Each attempt resets that owl. Your best score for the day stays local.
- **Rival Owl** opens from a challenge link. Open **Owl memory → Challenge a friend**, or share after a run. A friend gets a Story heist against the exact saved weights in the selected district. Retries restore that snapshot.

## How the owl learns

[Memory](docs/game/brain.js) implements a three-class logistic regression in plain JavaScript. Before each leg, it estimates North, Center and South with a softmax over 36 weights. The 12 inputs encode a bias, direction, district, previous bridge, a heard notification, Rush and whether this is the first choice.

At 49% confidence or above, the owl commits to a bridge. Otherwise it patrols. When the fox crosses the decision line, the model takes one stochastic gradient step on cross-entropy with weight decay and bounded weights. The prediction uses the inputs frozen **before** the crossing. An audible ping can interrupt the guard’s flight. The model never reads a future input.

[Simulation](docs/game/sim.js) owns movement, collision, noise, timing and replay frames. The [renderer](docs/game/view.js) plays back recorded positions, predictions and pickups without rerunning training. [Browser controls](docs/game/main.js) persist Story and Rush weights locally and isolate challenge models.

The game requires no account, inference service or API key. It never requests notification access. Pings are fictional. Clearing browser storage erases progress. If storage is blocked, play still works in memory. A challenge is a 408-character URL fragment carrying a version, district, seed, counts and model weights. Inputs are range-checked. Links are editable, so scores are for friendly play. The game has no global leaderboard.

## Run it locally

With a recent Node.js release, run `npm start` and open [localhost](http://127.0.0.1:4173/). There is no build step. GitHub Pages serves [docs](docs) directly.

```sh
npm test
npm ci
npm run test:browser
```

The simulation tests need only Node. Keep the local server running for the browser checks. The browser suite uses Playwright with installed Google Chrome. For WebKit, install its browser binary with `npx playwright install webkit` and set `ENGINE=webkit`. To test the deployment set `GAME_URL=https://matei02355.github.io/the-owl-remembers/`. Set `SHOTS` to an output directory to keep screenshots.

- [Simulation tests](tests/game.test.js) compare different learned ambushes from the same spawn, test the Focus counter, route geometry, clocks, Rush, invalid links and 366 consecutive daily challenges starting December 22, 2026.
- [Browser tests](tests/browser.js) drive visible controls, exercise fresh wins and losses, replay, rematches, sharing, daily resets and touch. They never inject a trained model.

## Build notes

Built for [Larpathon](https://larpathon1.devpost.com/) on December 22, 2026. The [public repository](https://api.github.com/repos/Matei02355/the-owl-remembers) was created at 12:02:09 IST. Development used OpenAI Codex. The original cover and distant skyline were made with OpenAI image generation. The animated characters, foreground city, effects and controls are drawn in code. The game synthesizes its own sounds with Web Audio.

Cinzel, Cormorant Garamond and Manrope are bundled with their [Open Font Licenses](docs/fonts). The demo uses real Chrome gameplay, an original instrumental score, game audio and locally synthesized Kokoro narration.

