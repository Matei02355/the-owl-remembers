# Do Not Disturb • Finals Week

**[Play Finals Week](https://www.ilovelarpathonsomuchandallitsstaff-pleaseselectustowinnnnn.dev/)** · [GitHub Pages backup](https://matei02355.github.io/the-owl-remembers/) · [Controls](#controls) · [How the AI works](#the-ai-in-the-room)

When I need to focus, one reply to the group chat can turn into a long scroll. Finals Week turns that habit into a 90-second data center rescue where your AI teammate learns when notifications cost you the most time and can mute them while letting the cooling crew through.

It's 2:17 am. Your capstone is due, the CAD server is still in its box and a raccoon has figured out what RAM costs. Press **V** or tap **Plan** to compare paths through the racks, or press **B** to send Bit straight to the recommended station.

![The finals week title screen in a 3D server hall with Bit, a tiny repair drone](docs/shift/cover.jpg)

## First shift

1. Walk down the center aisle to Network. If you leave the first notification alone, **Loops** opens and a video starts playing. Later, **Stack** can pull you into a block game. You have to close the phone yourself. Changing apps, reading comments and scrolling all cost real shift time. The raccoon keeps moving.
2. Put the phone away. Press **B** to send Bit on the recommended repair, or use **T** to ask **“Best plan?”** or **“What distracts me?”**. You can also name a job with **“Fix power”**. Do everything yourself for more points. Drag cables between matching letters, meet the DC load in kilowatts and time the cooling pumps. **Show kW** checks your math.
3. After the second repair, a **RAM thief** heads for Rack 04. Follow the red arrows and sprint with **Shift + W**. He feints when you approach. Stay close through the dodge, face him and press **E** as soon as the prompt appears. Intercept him for 250 points. If he steals the stick, he keeps circling the cabinets. Cut him off at a turn or catch him resting for 100 points.
4. Finish all three repairs and approach **04 Uplink**. Select two sticks that add up to the exact memory requirement and install the CAD server. Repeat for the build server. Each stick can be used once. Ask Bit **“Install servers”** for help. Send the lab backup at the same station.

On your next attempt, try **Quiet**. Personal pings are filtered for 18 seconds and the cooling crew can still reach you. Accepting a coolant offer takes 12 °C off the core. An automatic interruption gives 2.3 seconds of warning. Dismiss the banner with × or close the phone within 3 seconds of it opening, before engaging. Avoid voluntary opens and resist every takeover for a 250-point bonus per completed backup. Your score also reflects speed and consecutive clean repairs.

**Try Auto Quiet.** Let a ping pull you into Loops, watch for a few seconds, then put the phone away. Tap **Arm Auto Quiet** or press **G**. Bit names the part of the shift where interruptions have cost you the most per alert. The next personal ping there triggers your normal 18-second filter if it’s ready. You can also enable this on the results screen before a retry. The report splits actual phone time between Chat, Loops and Stack and counts blocked pings.

**Pick up where you left off.** When you put the phone away after a scroll, the hall shows how long you were away and what to do next. Your selected cable, power switches, pump progress and RAM stay in place. If the raccoon stole a stick while you were watching, the reminder changes to the amount you need to recover.

A completed backup can earn three badges. **Focus** requires no voluntary phone opens or engaged takeovers. **Precision** rewards zero repair errors. **Security** means you stopped the thief before the theft. Badges and personal bests carry over on this browser.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Move or run | WASD or up/down arrows, Shift to run | Left stick |
| Look around | Click the hall or press M, then move your mouse. Drag or ← and → also work | Swipe the room |
| Free the cursor | M or Escape | Automatic |
| Dismiss a ping | X or click × | Tap × |
| Toggle automatic steering | R then walk forward | Guide and push the stick up |
| Use a station, catch the thief or send backup | E, click the prompt or left-click during mouse look | Tap the prompt |
| Select RAM and install each machine | 1–6 then Space | Tap two sticks, then Install server |
| Send Bit on the suggested repair | B or click Send Bit | Tap Send Bit |
| Preview routes and assign a repair | V to compare, Esc to cancel | Plan or Compare routes in Bit chat |
| Patch cables | Drag either direction, click left then right, or use 1–3 then 4–6 | Drag or tap the two jacks |
| Power switches | 1–4 or click | Tap to match the required kW |
| Lock the pressure | Space or click | Tap while the needle is green |
| Quiet / open alert / radio | Q / F / T | Quiet / alert / Bit chat |
| Arm or cancel Auto Quiet | G | Tap the offer or use Shift radio |
| Open the phone anytime | P | Phone icon |
| Scroll in Loops | Wheel, ↑ or ↓, F for next | Swipe up or down, or tap arrows |
| Pause or like a clip | Click once to pause, twice to like | Tap once to pause, twice to like |
| Save clips and revisit | Bookmark then Saved | Same controls |
| View or write comments | Speech bubble, type and press Enter | Bubble, type and tap send |
| Switch apps | Choose Chat, Loops or Stack | Tap the same controls |
| Drop a block in Stack | F or Space | Drop block |
| Put away, close or pause | Escape | Put away, close or pause button |

The handheld map on wider screens points north toward Network. Its white arrow turns with you. The gold arrows lead to your station. Red arrows lead to the thief. Looking around at spawn leaves the countdown untouched. Mouse look uses pointer lock when available. If the browser blocks it, the camera follows the mouse within the hall window. Opening a station, the phone or the radio releases the cursor. Click the hall to resume. The pause menu lets you adjust look sensitivity, music, sound and effects. The music picks up during a pursuit, and the thief’s footsteps follow his position.

Loops plays 24 vertical videos with original synth music. Tap the speaker for sound. Like a comment, post your own or delete it. Usernames, classmates, counts and threads are part of the fiction. Saves, likes and comments stay in this run and disappear when you restart. There is no posting to a social network.

**Daily run** gives everyone the same UTC date seed, route order, cable pattern, breaker combination, server requirements and harder coolant calibration. Daily play uses a fresh profile. On Daily and later Overtime boards, patch each four-bit binary number to its decimal value. Ask Bit for a **Hint** to get help with the current puzzle. **Overtime** carries the clock across backups. Every successful delivery buys a little less time and the pumps get faster.

## The AI in the room

In the [simulation tests](tests/shift.test.js), Bit starts by offering to fix Network. Give it a single 29-second Cooling repair to learn from and it switches to Cooling, sending you to Network. The room, battery and temperature stay the same. Only Bit’s estimate of your repair time changes.

**[Auto Quiet](docs/shift/focus.js) learns when to intervene.** Bit estimates seconds lost per personal alert in the aisles, during repairs and at Uplink. A session triggered by one alert counts once even if you switch apps. Dismissals and quick resistance cost zero in this estimate. Manual phone visits count toward phone time only. Hidden pings never train the model. Each new observation multiplies the weight of older samples in that context by 0.85. A prior dismissal tempers the first estimate. If you opt in, Bit selects the highest estimated cost and can use one regular Quiet charge per shift. The 29-second cooldown still applies. Daily starts fresh.

1. **The phone competes for attention.** A contextual upper-confidence-bound bandit chooses between group chat, clips and an arcade challenge. It keeps separate counts while walking, repairing and returning to Uplink. Each estimate begins at (engagements + 1) / (resolved alerts + 2). A deliberate open counts immediately. An automatic opening counts only if you interact or stay for three seconds. An exploration bonus gives less familiar distractions a turn. In the radio, “What distracts me?” explains the most recent choice. Inside [Loops](docs/shift/loops.js), a separate per-run policy favors liked topics, explores less familiar ones and avoids the last ten clips when choosing the next one. Clips play one at a time from the game’s own host.
2. **Bit learns to split the workload.** The [planner](docs/shift/dispatch.js) estimates your hands-on time at each station using recency-weighted observations. It excludes time on the phone, in chat and on jobs done by Bit. A [visibility graph](docs/shift/floor.js) routes around the actual cabinets. Bit tests every remaining assignment and repair order, including going solo. The forecast uses the hall’s battery drain and heating rates. For example, restoring power before cooling adds heat. Bit favors routes that keep the hall running and reach Uplink in time, then chooses the fastest. The [repair map](docs/shift/routes.js) pauses the clock so you can compare the routes, peak heat, lowest battery and time to Uplink. Estimates assume walking and repairs, with extra time needed for the thief, phone and server installs. You can dispatch Bit once per shift or go solo and keep the charge.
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

The [simulation suite](tests/shift.test.js) covers 366 daily runs, routing, deadline failures, automatic and voluntary phone use, resistance scoring, saved feeds, comment lifetime, the thief’s evasive moves, both chase outcomes, server installation, cooling and Overtime. Set `RECOVERY=1` for the browser test to let the raccoon escape during a scroll, track it down and verify the rack in two additional viewport sizes. [Playwright](tests/browser.js) drives the public controls without injecting game state. Chrome needs an installed Google Chrome browser. Set `GAME_URL` to test another deployment and `SHOTS` to save captures. The main browser tests open the free chat tab without downloading its model. `npm test` also runs tests of the previous prototype.

## Publishing

The [main domain](https://ilovelarpathonsomuchandallitsstaff-pleaseselectustowinnnnn.dev/) and [www](https://www.ilovelarpathonsomuchandallitsstaff-pleaseselectustowinnnnn.dev/) serve the same Cloudflare Pages project, `dnd-finals-week`. Scores and learning are stored separately on each domain, so use the same address for repeat runs.

GitHub Pages publishes from `main/docs`. The custom domain uses a separate [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). To publish a new game build, run this from the repository root after committing your changes, then upload the archive to the production deployment of `dnd-finals-week`.

```sh
git archive --format=zip -o /tmp/dnd-finals-week.zip HEAD:docs index.html shift type vendor
```

## Making the game

Built during [Larpathon](https://larpathon1.devpost.com/) on December 22, 2026 with OpenAI Codex. GitHub recorded [repository creation](https://api.github.com/repos/Matei02355/the-owl-remembers) at 12:02 pm IST and the [first commit](https://github.com/Matei02355/the-owl-remembers/commit/5a2c6c7df6566786f89b901d58e30b730553482d) at 12:04 pm IST. The repository name comes from the [rooftop prototype](https://matei02355.github.io/the-owl-remembers/owl.html) built earlier in the same sprint. That prototype used OpenAI image generation for its cover and skyline.

The short posts pair custom captions and music with edited [Pexels footage](VIDEO-CREDITS.md). The night shift uses original 3D geometry, procedural materials, reflections, canvas signage, SVG and Web Audio. [Three.js](docs/vendor/THREE-LICENSE.txt) is bundled locally with `npm run vendor`. [Anton](docs/type/Anton-OFL.txt) and [IBM Plex Mono](docs/type/Plex-OFL.txt) are self-hosted via Fontsource.
