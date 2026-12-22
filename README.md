# The Owl Remembers

**[Play now in your browser](https://matei02355.github.io/the-owl-remembers/)** · [Route AI](docs/game/brain.js) · [Notification AI](docs/game/distractions.js) · [Owl-5T](#run-the-data-center) · [Run the tests](#run-it-locally)

A 3D rooftop heist about checking your phone at exactly the wrong moment. You have one job. Get the moon shard home before the clock runs out. The owl learns where to wait for you and which notification will make you stop.

![A fox uses Focus to slip through a clockwork owl’s searchlight on a 3D rooftop bridge](media/quiet-crossing.jpg)

## Try the experiment

1. Open **Play story** in a fresh session. Hold **D** to the shard, then **A** all the way home. Stay on the center bridge.
2. Select **Rematch**. Read the owl’s prediction, then try the same path. On the first run the owl patrolled. Now it should call Center at **70%** and move to intercept.
3. Watch the replay. The gold strip marks the predicted bridge. The dotted turquoise line is your actual route.
4. Try again. Turn south at the first junction, mute a notification with **Space** and come back by the north bridge. Or time two bursts of Focus to slip through Center.

The percentage is a model estimate for this crossing. You can change it with your play. **Owl memory → Forget routes** resets the model while keeping your scores.

## A notification is a choice

A group chat, a like or a short clip pops up over the city. Opening one earns 50 points, costs five seconds and draws the owl to your location. The fox stops while you check your phone. The clock keeps running. Each reply or extra post earns another 15 points and costs two more seconds.

Ignore the preview for free, or mute it with Focus for two extra seconds. A quiet delivery earns another 60 points. The end screen shows your choices and how much time you gave up.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag the stick |
| Focus | Space | Tap Focus while steering |
| Jump over a gate or out of the light | Shift or J | Jump |
| Check or reply | E | Tap a preview action |
| Dismiss or put away | Q | Close or Put phone away |
| Follow or see all bridges | C or camera button | Camera button |
| Orbit the follow camera | Drag, scroll to zoom, double-click to reset | Drag the city |
| Pause | Escape or pause button | Pause button |
| Retry | R on the result screen | Rematch or One more try |

Focus lasts 1.6 seconds. It makes the fox faster and invisible, muffles pings, and shields against currents. The next burst is available 4.8 seconds after activation. Crescent tiles also hide the fox. You have about half a second to escape the owl’s beam.

## Ways to play

- **Story** connects Bellroof Quarter, the timed stalls of Lantern Market and the currents of Tideworks. Each district tracks three marks for delivery, a quiet run and collecting at least four stars on a successful run. Visit any of them from **Districts**.
- **Midnight Rush** starts with a 60-second clock. Bank multiple shards in your last Story district. Each successive star in a haul is worth more. A capture loses the current haul and three seconds. Banked scores survive.
- **Daily Challenge** gives everyone the same UTC date seed, district, starting owl, key and pings. Get the key first. Each attempt resets that owl. Your best score for the day stays local.
- **Rival Owl** opens from a challenge link. Open **Owl memory → Challenge a friend**, or share after a run. A friend gets a Story heist against the exact saved weights in the selected district. Retries restore that snapshot.

## Run the data center

Open **Run the data center** on the title screen, or choose **Ask the owl** after a heist. Drag the 3D server hall to look around.

- Ask **What distracts me?** or **My last run** for a readout based on your decisions.
- Type **train south**. A fresh owl’s estimate changes from 33% to 64%. **Face this owl** starts a heist against the altered copy. Your own owl stays intact.
- Select **Start shift**. Train South, North and Center to 70% in that order. You have 25 seconds and 1,850 kJ. Turbo triples the training rate and heats the racks. Cooling uses extra power. At 95 °C training stops until the core drops below 63 °C.

**Owl-5T is a fictional character.** The [chat console](docs/game/operator.js) matches local commands and writes scripted replies with live statistics. The five-trillion-parameter computer is part of the story. The two learning systems below run in the browser.

## How the owl learns

[Memory](docs/game/brain.js) implements a three-class logistic regression in plain JavaScript. Before each leg, it estimates North, Center and South with a softmax over 36 weights. The 12 inputs encode a bias, direction, district, previous bridge, a heard notification, Rush and whether this is the first choice.

At 49% confidence or above, the owl commits to a bridge. Otherwise it patrols. When the fox crosses the decision line, the model takes one stochastic gradient step on cross-entropy with weight decay and bounded weights. The prediction uses the inputs frozen **before** the crossing. An audible ping can interrupt the guard’s flight. The model never reads a future input.

[Notification learning](docs/game/distractions.js) uses a Beta(1,1) prior for each type. Its estimated chance of an open is (opens + 1) / (previews resolved + 2). The first notification in each group of three is the highest estimate. The next two explore the other types. Open group chat once, for example, and the next run starts with a 67% estimate for that type. **Owl memory** displays both sets of predictions.

[Simulation](docs/game/sim.js) owns movement, jumps, collisions, noise, timing and replay frames. The [3D renderer](docs/game/scene.js) uses Three.js and WebGL 2 for the animated characters, sloping rooftops, three bridges and searchlight. It replays recorded positions and predictions without rerunning training. Devices without WebGL 2 get a [Canvas 2D view](docs/game/view.js). [Browser controls](docs/game/main.js) keep Story and Rush learning on your device and isolate challenge models.

The game requires no account, inference service or API key. It never requests notification access. Pings are fictional. Clearing browser storage erases progress. If storage is blocked, play still works in memory. A challenge is a 424-character URL fragment carrying a version, district, seed, model weights and aggregate counts. Older 408-character links also work. Chat text stays out of links. Inputs are range-checked. Links are editable, so scores are for friendly play. The game has no global leaderboard.

## Run it locally

With a recent Node.js release, run `npm start` and open [localhost](http://127.0.0.1:4173/). GitHub Pages serves [docs](docs) directly. Three.js is bundled locally with its [MIT license](docs/vendor/THREE-LICENSE.txt). Run `npm ci` and `npm run vendor` to regenerate the bundle.

```sh
npm test
npm ci
npm run test:browser
```

The simulation tests need only Node. Keep the local server running for the browser checks. The browser suite uses Playwright with installed Google Chrome. For WebKit, install its browser binary with `npx playwright install webkit` and set `ENGINE=webkit`. To test the deployment set `GAME_URL=https://matei02355.github.io/the-owl-remembers/`. Set `SHOTS` to an output directory to keep screenshots.

- [Simulation tests](tests/game.test.js) compare different learned ambushes from the same spawn, test the Focus counter, route geometry, clocks, Rush, invalid links and 366 consecutive daily challenges starting December 22, 2026.
- [Phone, jump and server tests](tests/updates.test.js) check attention estimates, switchable power, heat limits, chat commands and isolation of the training copy.
- [Browser tests](tests/browser.js) drive visible controls, exercise real 3D rendering, a full data center shift, chat, wins, losses, replay, rematches, sharing, daily resets and touch. They never inject a trained model.

## Build notes

Built for [Larpathon](https://larpathon1.devpost.com/) on December 22, 2026. The [public repository](https://api.github.com/repos/Matei02355/the-owl-remembers) was created at 12:02:09 IST. Development used OpenAI Codex. The cover and the compatibility view’s distant skyline were made with OpenAI image generation. The animated characters, foreground city, effects and controls are drawn in code. The game synthesizes its own sounds with Web Audio.

Cinzel, Cormorant Garamond and Manrope are bundled with their [Open Font Licenses](docs/fonts). The demo uses real Chrome gameplay, an original instrumental score, game audio and locally synthesized Kokoro narration.

