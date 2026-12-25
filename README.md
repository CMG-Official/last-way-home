<h1 align="center">
  <img src="docs/poster.webp" width="100%" alt="Last way home · Live on the train, keep it running, get home">
</h1>

<p align="center">
  <img alt="Three.js WebGL2" height="20" src="https://img.shields.io/badge/Three.js-WebGL2-267494?logo=threedotjs&logoColor=white">
  <img alt="JavaScript no build step" height="20" src="https://img.shields.io/badge/JavaScript-no%20build%20step-c99700?logo=javascript&logoColor=white">
  <img alt="Line 47 km" height="20" src="https://img.shields.io/badge/Line-47%20km-d9431f">
  <img alt="Engines 6" height="20" src="https://img.shields.io/badge/Engines-6-d9431f">
  <img alt="Phone and desktop" height="20" src="https://img.shields.io/badge/Plays%20on-phone%20and%20desktop-2e7d4f">
</p>

**Last way home is a first-person survival game that runs in your browser.** The outbreak caught you at the bottom of the country and your family is at the top of it. You have a train. Drive it, live in it, and hold it through the nights.

<p align="center"><a href="https://motocite-games.vercel.app"><b>▶ Play it now</b></a></p>

## Quick start

### With an AI coding agent

Paste this into Claude Code, Codex or another agent.

```text
Clone https://github.com/CMG-Official/last-way-home, serve it locally and open the game in a desktop browser.
```

### By hand

You need Git, Python 3, a browser with WebGL 2 and an internet connection.

```sh
git clone https://github.com/CMG-Official/last-way-home.git
cd last-way-home
python3 -m http.server 8000
```

Then open [localhost:8000](http://localhost:8000).

## Gallery

<p align="center">
  <img src="docs/snow.jpg" width="49%" alt="Riding on the roof through a snowy pass">
  <img src="docs/desert.jpg" width="49%" alt="Crossing the red desert">
  <img src="docs/evening.jpg" width="49%" alt="Evening over the plains">
  <img src="docs/rain.jpg" width="49%" alt="A station in the rain">
  <img src="docs/station.jpg" width="49%" alt="The dead walking up a platform">
  <img src="docs/night.jpg" width="49%" alt="A safe station at night">
</p>

## Your train

<p align="center">
  <img src="docs/cab.jpg" width="49%" alt="The driver's cab">
  <img src="docs/living.jpg" width="49%" alt="The bed and kitchen coach">
</p>

Every coach is full of switches, levers, doors and drawers that work. More coaches mean more to live on and less speed.

## Features

- A 47 km line from Port Amber to Hearthstead: six regions, 16 stations, bridges and tunnels
- Six engines: two diesels, two electrics, a speed electric and a nuclear one
- Nine kinds of coach: bed and kitchen, delivery, generator, gun turret, workshop, farm, clinic, battery and passenger
- Power to manage: fuel, battery, overhead wire, heating and lights
- Two tracks with oncoming trains, wrecks and hordes on the line, and an autopilot
- Four kinds of zombie, three weapons, and nights that get worse the farther you go
- Trade, delivery jobs and crew at safe stations
- Story first, with an ending that depends on the day you arrive, then an endless mode; there is a sandbox too
- Day and night, storms and wet ground; all sound is made in code
- Keyboard and mouse, gamepad and touch; three save slots in the browser

## Controls

| Key | On foot | Driving |
|---|---|---|
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | walk | throttle up and down, choose the left or right track |
| <kbd>E</kbd> | use, hold to work | leave the seat |
| <kbd>Space</kbd> | jump, climb | brake |
| <kbd>Left click</kbd>, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> | hit or shoot, weapons | |
| <kbd>Shift</kbd> | run | |
| <kbd>R</kbd> <kbd>T</kbd> <kbd>G</kbd> | | start the engine, pantograph, generator |
| <kbd>X</kbd> <kbd>H</kbd> | | autopilot, horn |
| <kbd>Tab</kbd> <kbd>F</kbd> <kbd>V</kbd> | bag, torch, change view | |

Add `?q=low`, `medium` or `high` to the address to set the picture quality.

## Project layout
- `js/config.js` numbers: engines, carts, prices, weapons, zombies. `js/route.js` the line: stations, bridges, tunnels, wires, points, hazards.
- `js/sim.js` rules with no graphics: motors, power, fuel, autopilot, collisions, hunger, trade, jobs, crew. `js/story.js` all story text.
- `js/play.js` walking, using things, weapons, zombies. `js/main.js` loop, lights, saving, events.
- `js/land.js` + `js/ground.js` land, track, plants, water. `js/sky.js` sun, night, weather. `js/stations.js`, `js/carts.js`, `js/train.js`, `js/folk.js`, `js/fx.js`, `js/hands.js`, `js/post.js`, `js/kit.js` the rest of the picture.
- `js/ui.js`, `css/game.css` screens. `js/audio.js` sound, all made in code.

Saves are in localStorage: `lastwayhome.save0..2`, `lastwayhome.last`. The game saves on arrival at a safe station and after sleeping.

## Tests
- No browser: `node dev/check-route.mjs`, `node dev/speed.mjs` (engine speeds), `node dev/bot.mjs 10` (balance), `node dev/trains.mjs` (autopilot against oncoming trains).
- In the browser: `node dev/play.mjs outdir dev/X.mjs` with first2, fight, ride, far, power, walk, soak, or phone (`--touch=1 --q=low --w=390 --h=844`). Read the results: "problems: 0" only counts script errors. Needs `three@0.180.0` and `playwright`: run `npm i --no-save three@0.180.0 playwright`, or point `THREE_DIR` and `PLAYWRIGHT_DIR` (a node_modules folder) at copies you have.
- `python3 dev/site.py` packs the website into `site/`.

## Known limits

- Not yet played from start to finish by a person, and not yet tested on many real phones
- The picture gets less sharp on slow graphics chips to keep the game smooth
- The autopilot now and then misjudges an oncoming train
- No multiplayer

## Credits

Photo textures: [Poly Haven](https://polyhaven.com), CC0. Engine library: [three.js](https://threejs.org), MIT.
