# Gargantua

**[Play it in your browser](https://alyashraf184.github.io/gargantua/)** (free, with a keyboard)

A 2D adventure about nine real planets around other stars. You fly a small ship
through asteroids and comets, land, explore, dodge creatures and flares, finish
missions, build better gear, scan things and fill a logbook.

The special part is a button called **Reality View**. It shows which parts of a
world were really measured, which are theory, and which we simply made up. It is also
your best trick: while it is on, imagined creatures cannot hurt you. Real dangers still can.

Nothing you find is ever lost. If you run out of hearts, you wake up at the last
stone you touched. And if you only want to look around in peace, switch on
**Calm mode** in the settings: then nothing can hurt you.

## Play it as a Windows program

Double-click this file:

```
release\Gargantua-win32-x64\Gargantua.exe
```

It fills the whole screen and the music starts at once. Leave with the **Quit** button
on the title screen or with Alt+F4. F11 switches between fullscreen and a window.

The `release` folder is not part of git, because it is large and can be made again at
any time: run `npm install` once and then `npm run app`. The very first time this
downloads Electron, the browser inside the program, so it needs the internet.

Good to know:

- **Keep the .exe in its folder.** It needs the files next to it. To start it from
  somewhere else, make a shortcut. To give it to a friend, share the whole folder.
- **Windows may warn you** if the program was downloaded or copied from another
  computer. It has no signature, a kind of digital stamp that developers have to buy.
- **It has its own saved game.** What you find in the browser version stays there.

## Run it in the browser

You need [Node.js](https://nodejs.org) 22.18 or newer. Node.js runs the tools that
turn our code into a web page. Open a terminal in this folder, then:

```
npm install
npm run dev
```

`npm install` downloads the tools listed in `package.json`. You only need it once.
`npm run dev` starts the game on your own computer and prints a link, usually
http://localhost:5173. The page updates by itself whenever you save a file.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game for working on it |
| `npm test` | Runs the fast tests of the rules, the data and the texts |
| `npm run playtest` | A robot plays the whole game in Chrome with real key presses, from New Game to the credits, and two planets in calm mode. Takes about an hour |
| `npm run playtest:show` | The same, but you can watch it |
| `npm run build` | Makes the finished game in the `dist` folder |
| `npm run preview` | Shows that finished game |
| `npm run app` | Makes the Windows program in the `release` folder |
| `npm run icon` | Paints the icon of the program again |

The `dist` folder is everything a website needs. It is made of plain files, so any
simple web host can serve it. Opening `dist/index.html` with a double click does
not work, because browsers only load game code from a web address.

## Controls

| | Keys |
|---|---|
| Walk | A and D, or the left and right arrows |
| Jump | Space (W and the up arrow work too). Hold it to go higher |
| Fly with the jetpack, once you have built it | Space again in the air, and hold it |
| Swim, or fly where there is no ground | Space for up, S for down (the arrows work too) |
| Scan, repair something, or board the ship | Hold E |
| Read more about what you just scanned, or open the logbook | L |
| Fly home after a finished mission | Enter |
| Reality View | R |
| Stun pulse | F or Q |
| Pause | Esc |
| Sit down and enjoy the view | Press nothing for a moment |
| Flying: steer the ship | W, A, S and D, or the arrows |
| Flying: pulse against small rocks, and Reality View | F and R |
| Flying and landing: skip a way you already know | Enter |
| Landing: turn the ship | A and D, or the left and right arrows |
| Landing: fire the engine | W, the up arrow or Space |

Crystal shards are the money of this game. Spend them in the **Workshop** on the star map.
Every planet has four medals to win, and a finished mission can be played again from the map.
The game ends after all nine missions, or after all 45 discoveries. You choose the way.

Menus work with the mouse, the arrow keys and Tab. The settings have three
volumes (everything, music, sounds), full screen, reduced motion, larger text, an autopilot,
calm mode, and a way to erase the saved game.

## How the project is organized

```
src/
  data/      The planets, their texts and their sources. Plain facts, no code.
             planets/ has the calm side of each planet, adventures/ its dangers
             and its mission, and flights/ the way there.
  logic/     The rules: gravity, walking, landing, saving, scan progress.
             adventure/ has creatures, storms and missions, flight/ the asteroids.
             No pictures and no keyboard in here, so tests can check everything.
  config/    Every number that changes how the game feels. One file for the calm
             game, one for the dangers, and one for flying.
  scenes/    One file per screen. They connect the other parts.
  surface/   Walking around on a planet: camera, scanning, Reality View, missions.
  flight/    What you see and hear on the way to a planet.
  landing/   Flying down to a planet.
  space/     The star map, traveling and the ending.
  art/       Paints everything with code. worlds/ has one file per landscape,
             targets/ one per thing you can scan, adventure/ everything dangerous.
  audio/     Makes every sound with code. music/pieces/ has the notes of each piece.
  ui/        Menus, cards and the logbook, as normal web page parts.
  input/     The keyboard.
  styles/    Colors, sizes and layout of the menus.
desktop/     The Windows program: a window around the finished game.
tests/       Fast tests. Some of them are robots that play every mission and every
             flight, a careful one and a careless one.
tools/       playtest/ lets the same robots play the game in a real browser.
             desktop/ packs the Windows program and paints its icon.
```

The most useful idea in here: **rules, data and pictures are kept apart.** That is
why a test can play a whole mission in a second, and why a new planet needs no new
code.

More to read: `DECISIONS.md` explains why things are the way they are,
`PROGRESS.md` says what is finished, and `IDEAS.md` collects ideas for later.

## Add a planet

If the new planet uses a landscape we already have (they are listed under `terrain` in
`src/data/types.ts`), you only touch the folder `src/data`:

1. **Copy a planet** from `src/data/planets/` that is close to what you want, for example
   `trappist1h.ts`, and give the copy a new `id`, `name` and `visitOrder`.
2. **Fill in the real numbers** (mass, radius, year, orbit, temperature). Each one
   needs a source. Add new sources to `src/data/sources.ts`.
   Gravity and jump height are calculated for you.
3. **New star?** Add it to `src/data/systems.ts` as well.
4. **Shape the land** with `corners`, from left to right. Two corners with the same
   x make a cliff. Keep steps lower than the jump height: about 157 pixels at
   0.82 g, 224 at 0.57 g and 56 at 2.27 g.
5. **Write five scan targets.** Three `easy` ones and two to `explore`. Every
   target needs a tag: `measured`, `theory` or `imagined`. For `look`, pick one of
   the pictures listed under `TargetLook` in `src/data/types.ts`.
6. **Place five singing stones** (`stones`) and write a few `thoughts`: short lines that
   the explorer thinks at a certain place.
7. **Add it to the `PLANETS` list** in `src/data/planets/index.ts`. Now the planet works,
   and it is calm.
8. **Make it dangerous**, if you like. Copy a file in `src/data/adventures/` for the
   creatures, the shards, the mission and the words on its map card (`brief`), and one in `src/data/flights/` for the way
   there. Add each of them to the `index.ts` next to it.

Then run `npm test`. It tells you if a tag or a source is missing, if an id is
used twice, if a target cannot be reached, if a spot would trap the player, or if the
mission is too hard for the robots. The star map, the landing, the logbook and the ending
pick up the new planet on their own.

A new kind of landscape or a new picture for a target does need code. Copy a file
in `src/art/worlds/` or `src/art/targets/` and add it to the `index.ts` next to it.

## Where the facts come from

Every real number has a source with a link, listed at the end of each logbook page
and in `src/data/sources.ts`. Most come from the
[NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu) and from the
research papers it points to. They were checked in December 2026.

Tests recalculate the numbers in the texts from the planet data. If a measurement
is updated and a sentence no longer fits, a test fails.

## Privacy and safety

- The game runs completely in your browser. It has no accounts, no ads, no
  tracking, and it never contacts another server.
- The finished game contains a Content Security Policy. That is a list of rules
  the browser enforces: only run code that came with this game, and never send
  data anywhere.
- Your progress is stored in your own browser (in `localStorage`, a small notebook
  that browsers keep for each website). It holds the names of the things you have
  scanned, found and built, the stones you woke, your medals and best times, and your
  settings, nothing about you.
- The Windows program is locked down as well. The game inside cannot open files, start
  programs or reach the internet. It can only ask to quit. A link to a source opens in
  your normal browser, and only if you click it.

## How it gets online

Every push to the `main` branch starts `.github/workflows/publish.yml` on GitHub. It runs all
tests, builds the game and puts it on the web page above. If a test fails, the old version stays.

- `licenses.txt` in every build names the free code inside the game. The licenses of that code ask for it.
- If the game moves to another address, change `SITE_URL` at the top of `vite.config.ts`.
- The game needs a keyboard, so do not mark it as made for phones.

## Made with

[Phaser](https://phaser.io) 4 draws the game, [TypeScript](https://www.typescriptlang.org)
catches mistakes while we write, [Vite](https://vite.dev) builds the page, and
[Vitest](https://vitest.dev) and [Playwright](https://playwright.dev) run the
tests. [Electron](https://www.electronjs.org) turns it into a Windows program. All pictures, all sounds and all the music are made by code in this project.
