# Do Not Disturb

**[Play the night shift](https://matei02355.github.io/the-owl-remembers/)** · [How Bit plans a repair](docs/shift/dispatch.js) · [How the feed learns](docs/shift/shift.js) · [Controls](#controls)

I sit down to finish one task, a group chat lights up, and one quick reply turns into a scroll. In this first-person game I have 90 seconds to get a backup out of a failing data center. There's a phone in my pocket with a game on it.

![An illuminated aisle of cabinets leading to the network panel with a handheld scanner and Bit hovering beside the operator](media/night-shift.jpg)

## A first shift

Walk down the center aisle to Network. When a personal message arrives, try opening it. Two quick replies lead to **Stack**, a playable game on the phone. Drop a block and watch how much time you spend there. The server clock, battery and heat keep going.

Put the phone away. Ask Bit **“What distracts me?”** and **“Best plan?”**. Give the drone one job, such as **“Fix power”**, and watch it travel to the cabinet. Match the three cable pairs yourself, time the coolant pumps, then head to **04 Uplink** to send the backup. Each station also works manually.

On a second run, use **Quiet**. Personal pings are filtered for 18 seconds. The cooling team's messages still get through. Accepting one takes 12 °C off the core. Sending a backup with no personal opens earns 250 extra points. Your score also reflects speed and consecutive clean repairs. Delegating can save time but pays fewer points.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Move or run | WASD or up/down arrows, Shift to run | Left stick |
| Turn | Drag the view or use left/right arrows | Swipe the room |
| Toggle automatic steering | R then walk forward | Guide and push the stick up |
| Use a station | E or click the prompt | Tap the prompt |
| Patch cables | 1–3 on the left, 4–6 on the right, or click | Tap matching letters |
| Power switches | 1–4 or click | Tap to match the required kW |
| Lock the pressure | Space or click | Tap while the needle is green |
| Quiet / open alert / radio | Q / F / T | Quiet / alert / Bit chat |
| Put away, close or pause | Escape | Close or pause button |

**Daily run** gives everyone the same UTC date seed, route order, cable pattern, breaker combination and harder coolant calibration. Daily play uses a fresh profile. **Overtime** carries the clock across backups. Every successful delivery buys a little less time and the pumps get faster.

## The AI in the room

1. **The phone competes for attention.** A contextual upper-confidence-bound bandit chooses between group chat, clips and an arcade challenge. It keeps separate counts while walking, repairing and returning to Uplink. Each estimate begins at (opens + 1) / (resolved alerts + 2). An exploration bonus gives less familiar distractions a turn. In the radio, “What distracts me?” explains the most recent choice.
2. **Bit learns to split the workload.** The [planner](docs/shift/dispatch.js) estimates your hands-on time at each station using recency-weighted observations. It excludes time on the phone, in chat and on jobs done by Bit. A [visibility graph](docs/shift/floor.js) routes around the actual cabinets. The planner tests every remaining assignment and repair order, including keeping the battery charge, and penalizes routes that risk overheating or losing power. Bit gets one repair per shift.
3. **Two ways to talk.** [Shift radio](docs/shift/radio.js) matches game commands and reports live state. It runs the shift clock at 17% speed for typing. Try “Show cooling”, “Fix network”, “Status” or “Work only”. **Free chat** pauses the shift and offers an optional download of about 160 MB. [SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct) runs locally via [Transformers.js](https://github.com/huggingface/transformers.js) in a [Web Worker](docs/shift/language.js). It can give inaccurate replies and has no access to the game controls.

The five-trillion-parameter data center is fictional. Game AI works without a key, account or model download. Scores and learning live in browser storage. Clearing site data clears that history. Phone alerts are simulated. The game never requests the device’s notifications. Free chat fetches runtime and model files from jsDelivr and Hugging Face when you opt in. Message text stays in the browser.

## Running and testing

Use a WebGL 2 browser. Select **Low FX** to skip the second camera used for floor reflections. Touch devices default to this setting.

```sh
npm ci
npm start
```

Open [localhost](http://127.0.0.1:4173/). GitHub Pages serves [docs](docs) directly. Run in another terminal with the server running.

```sh
node --test tests/shift.test.js
npm run test:browser
npx playwright install webkit
ENGINE=webkit npm run test:browser
```

The [simulation suite](tests/shift.test.js) covers 366 daily runs, routing, deadline failures, feedback, phone time, cooling and Overtime. [Playwright](tests/browser.js) drives the public controls without injecting game state. Chrome needs an installed Google Chrome browser. Set `GAME_URL` to test another deployment and `SHOTS` to save captures. The main browser tests open the free chat tab without downloading its model. `npm test` also runs tests of the previous prototype.

## Making the game

Built during [Larpathon](https://larpathon1.devpost.com/) on December 22, 2026 with OpenAI Codex. The repository name comes from the earlier [rooftop prototype](https://matei02355.github.io/the-owl-remembers/owl.html). The same public link now opens the server hall. That earlier prototype used OpenAI image generation for its cover and skyline.

The night shift uses original 3D geometry, procedural materials, reflections, canvas signage, SVG and Web Audio. [Three.js](docs/vendor/THREE-LICENSE.txt) is bundled locally with `npm run vendor`. [Anton](docs/type/Anton-OFL.txt) and [IBM Plex Mono](docs/type/Plex-OFL.txt) are self-hosted via Fontsource. The demo uses real Chrome gameplay with Playwright input, a custom synthesizer score and local Kokoro narration.
