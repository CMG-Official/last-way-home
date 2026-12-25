# Last way home, big upgrade: shared rules

The game: first-person train zombie survival in the browser. three.js r180, plain ES modules, no build step. Read `README.md` first, then the files you own.
The person who owns the game said: "too basic graphics, enhance it like GTA 6", and "make complex cabins with like 60+ interactable buttons and stuff each coach". So: aim for a **believable, rich, realistic look** (materials, wear, light, detail at arm's length), not a cartoon and not a tech demo.

## Hard rules
- Edit **only the files you own** (list below). If you need a change elsewhere, write it in your final report, exactly (file, what, why). Other agents are working in the same folder right now, so the game can briefly break because of someone else's file: wait 30 s and retry before you investigate.
- Keep every export, function signature and object field that other files use. `grep` for uses before you rename anything.
- No new libraries, no downloads. You may use `three/addons/...`. Photo textures (CC0) are arriving in `tex/` as NAME_c.jpg / NAME_n.jpg, listed in `tex/list.js`; `photo(material, NAME, {rep, normal, tint})` from `kit.js` applies one and falls back to the drawn texture if it is missing. Names: gravel_floor_02 leafy_grass cliff_side green_metal_rust clay_plaster coast_sand_05 forrest_ground_01 concrete_floor_worn_02 snow_02 brick_wall_10 worn_planks corrugated_iron_02 brown_leather knotted_pine_bark oak_veneer_01. Look at the pictures in `tex/` before using them. Everything else is made in code.
- No real brands, logos, people or places. No gore. No personal details, local paths or tool names in code comments. Text in the game: plain, short, sentence case, no em dashes, dry humour is welcome. The world is made up (Port Amber to Hearthstead).
- Style of the code: compact ES modules like the existing ones. Comments say why, in plain words.

## Speed budget
The test machine has a weak Intel HD 530 and 3 GB of memory. Players may have an M-series Mac. Quality is a string: `low`, `medium`, `high`, `ultra`. **medium must stay about as fast as now on this machine** (17 ms a frame at 1280x720, resolution scales itself down); put expensive things in `high` and `ultra`, where 25 to 60 ms on this machine is fine. Merge geometry, use instancing, share materials (every new material kind costs a shader compile), avoid adding lights: the scene has exactly 1 sun with shadows, 1 hemisphere light and 2 spot lights (headlamp, torch).
Total draw calls in a normal view should stay under about 320, triangles under 900k on medium.

## The machine is shared
**Only one browser at a time.** Always go through `dev/play.mjs` (or `dev/coachcheck.mjs`, `dev/shot.mjs` if you write one on top of it): it takes a lock and queues. Never start your own chromium. Keep each run under about 40 s and take several pictures per run, because eight agents share it. Never kill processes you did not start. Put your pictures and temp files in your own folder under the scratchpad given in your task. Look at your pictures with Read (make contact sheets with `dev/sheet.sh out.jpg cols W H in...`; one sheet per look).
Plan for roughly 15 to 25 browser runs in total, and finish in under about an hour. `node --check` every file you touch.

## Seeing things
`node dev/play.mjs outdir steps.mjs [--w=1280 --h=720 --q=medium --page=dev/land.html --only=a,b]`. A step is `[name, "js; return x"]`; it has g=window.__game, S (save state), T (rules), U (you), w(ms), key, hold, tap, $. See `dev/far.mjs`, `dev/fight.mjs`, `dev/first2.mjs` for how to jump to places. `dev/land.html` shows only sky + land + post, `dev/carts.html` only carts.
"problems: 0" only counts script errors. Read the returned values and look at the pictures critically, at full size too, not only as thumbnails.

## Who owns what
| Agent | Files |
|---|---|
| light | `js/sky.js`, `js/post.js`, and in `js/main.js` only the renderer set-up and the `post.render(...)` call |
| world | `js/land.js`, `js/ground.js` |
| bodies | `js/carts.js`, `js/fx.js` (wrecks and particles) |
| cab | `js/coach/engine.js` |
| coaches-a | `js/coach/living.js`, `delivery.js`, `generator.js`, `turret.js` |
| coaches-b | `js/coach/workshop.js`, `farm.js`, `clinic.js`, `battery.js`, `passenger.js` |
| stations | `js/stations.js` |
| people | `js/folk.js`, `js/hands.js` |
| lead | everything else: `kit.js`, `controls.js`, `play.js`, `train.js`, `sim.js`, `ui.js`, `audio.js`, `main.js` |

## Coaches: how the insides work
Local axes of a coach: x right, y up from the rail, front is -z, middle at z = 0. Inside walls at x = -1.42 and 1.42, floor y = 1.2, ceiling y = 3.7, ends at z = -8.4 and 8.4. The eye is at y = 2.86. **Keep free:** the walkway (a player of radius 0.27 must get from z = -8.4 to 8.4; at both ends the opening is |x| < 0.5), the side doors on both walls at z = 5.6 to 7.0 (and 0.6 m in front of them), windows (openings y 2.05 to 3.12; the z ranges are in `WIN` in `carts.js`; you may cross a window with something thin, but don't board them all up).
A coach file exports `{ build(K), tick(x, dt) }`. `K` is documented at the top of each method in `js/controls.js`; a working example of every control is in `dev/example-controls.txt`. In short:
- `K.box / cyl / rod / tube / add(material, colour, ...)`: furniture, merged per material: paint metal wood flat tin leather cloth rubber concrete glow glass. `K.solid(x0,x1,z0,z1,height)`: what you can't walk through.
- `K.control(kind, id, name, p, n, {...})`: button square mushroom toggle rocker breaker knob slider lever wheel key pull tap. `K.opener('door'|'drawer'|'lid', ...)`, `K.item(...)`: loose things to pick up, read, eat, turn over.
- `K.led`, `K.gauge`, `K.screen`, `K.text`, `K.lamp` (max six real lamps per coach), `K.mesh(object3D, update)` for anything else that moves (fans, needles, plants, belts), `K.use(...)` for a big action with a hold time.
- `x` in callbacks: `S T U G play ui car cart i store power time night`, `x.v(id)`, `x.set(id, v)`, `x.toast(text, bad)`, `x.say(text, who)`, `x.note(title, text)` (opens a page to read), `x.sound(name)` (names: the `FX` object in `audio.js`), `x.lastMessage()`, `x.horn()`, `x.fx`.
- `x.mod(key, value)` inside `tick` gives lasting effects, listed at `T.base` in `sim.js`: hunger heal fuel genfuel pull drag load feed repair grow door radar brake cool warm noise spawn pay. Multiplying ones are 1 = nothing.

**What the owner asked for: at least 60 things you can really use in every coach** (count = K.control + K.opener + K.item + K.use; lamps, gauges and labels come on top). Aim for 65 to 85. They must belong there: grouped into panels, benches, cupboards and tables a railway coach would have, sensibly labelled, sized to be readable from about a metre, and each does something you can notice: a light, sound, screen, motion, a message, a small effect on the train, a thing to eat or read. At least 12 per coach should change something real in the game (power, noise, comfort, supplies, repairs, view), with a sensible trade-off (usually a few kW through `x.mod('load', kw)`). Untouched controls must leave the game as it is now: defaults give no bonus and no harm. Bonuses stay small (one control at most 10%, a whole coach at most about 20%). One-off finds (coins, food, bullets) at most a handful per coach, remembered in the store so they can't be farmed. Nothing may be needed to play that wasn't needed before, and existing big actions keep their ids and behaviour.
Interiors must look lived-in and real: thickness, bevels, cables, pipes, screws, trim, handles, stains, papers, wear, several materials, layered light from `K.lamp`. No big empty walls.
Test with `node dev/coachcheck.mjs <type> <outdir> ["x,y,z,yaw,pitch[,hour]" ...]`: it counts and presses everything, tells you what is out of reach, too close together or without effect, and takes pictures. `problems` and `noEffect` must be empty when you finish. Budget per coach: about 60k triangles, 30 draw calls, build under 120 ms.

## Final report (short)
What you changed, how it was checked (say what you did not check), frame times before and after at medium, and exact requests for other files.

## Work economically (added after everyone ran into the usage limit)
- The account has a usage limit that all agents share. Finish what is essential first, then stop. No polishing rounds beyond two looks per topic.
- Keep the game runnable after every edit: save complete files, never half a change.
- Look at small contact sheets (up to about 1600 px wide) instead of many full pictures. Print short outputs. Don't re-read files you already know.
- If you are cut off again, whatever is on disk is what ships, so land work in finished steps.
- All 14 textures in `tex/` now have relief too. `photo(mat, name, {neutral: true})` uses the NAME_g.jpg version that vertex colours can paint. brown_leather does not exist (it falls back by itself).
