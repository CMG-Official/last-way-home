# Last way home

First-person train survival in the browser (three.js, no build step). You drive a train 47 km up a made-up country, from Port Amber to Hearthstead, through six regions. Story first, then endless mode ("Take the line again, harder").

**Play it: https://motocite-games.vercel.app**

Run it locally with any static server, for example `python3 -m http.server`, then open the address it prints. three.js loads from a CDN, so you need to be online. `?q=low|medium|high`, `?touch=1`, `?dev=1` (no auto pause).

## Files
- `js/config.js` numbers: engines, carts, prices, weapons, zombies. `js/route.js` the line: stations, bridges, tunnels, wires, points, hazards.
- `js/sim.js` rules with no graphics: motors, power, fuel, autopilot, collisions, hunger, trade, jobs, crew. `js/story.js` all story text.
- `js/play.js` walking, using things, weapons, zombies. `js/main.js` loop, lights, saving, events.
- `js/land.js` + `js/ground.js` land, track, plants, water. `js/sky.js` sun, night, weather. `js/stations.js`, `js/carts.js`, `js/train.js`, `js/folk.js`, `js/fx.js`, `js/hands.js`, `js/post.js`, `js/kit.js` the rest of the picture.
- `js/ui.js`, `js/hud.js`, `css/game.css`, `css/hud.css` screens. `js/dispatch.js` optional line orders, paid in coins and fitted parts. `js/audio.js` sound, all made in code.
- `M` opens Dispatch. Orders never block the line.
- Shut doors keep the dead outside. They can bang on a closed door. They come in only through a door you opened. Climbers can still reach the roof.

Saves are in localStorage: `lastwayhome.save0..2`, `lastwayhome.last`. The game saves on arrival at a safe station and after sleeping.

## Checks (dev/, not part of the online page)
- No browser: `node dev/check-route.mjs`, `node dev/speed.mjs` (engine speeds), `node dev/bot.mjs 10` (balance), `node dev/trains.mjs` (autopilot against oncoming trains), `node dev/dispatch.mjs` (line orders).
- In the browser: `node dev/play.mjs outdir dev/X.mjs` with first2, fight, ride, far, power, walk, soak, or phone (`--touch=1 --q=low --w=390 --h=844`). Read the results: "problems: 0" only counts script errors. Needs `three@0.180.0` and `playwright`: run `npm i --no-save three@0.180.0 playwright`, or point `THREE_DIR` and `PLAYWRIGHT_DIR` (a node_modules folder) at copies you have.
- `python3 dev/site.py` packs the website into `site/`.

## Credits
Photo textures from [Poly Haven](https://polyhaven.com) (CC0). Drawn with [three.js](https://threejs.org) (MIT).
