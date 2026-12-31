# The flip test

An experiment: is it fun to switch between two worlds, as often as you like?
It is one level of about a minute, drawn with plain shapes on purpose. If this is
not fun with plain shapes, no beautiful picture will save it.

**Play it:** start the game with `npm run dev`, and open <http://localhost:5173/lab/>.

| Key | What it does |
| --- | --- |
| A D or the arrows | run |
| Space, W or arrow up | jump |
| J or a mouse click | flip between the dream and the truth |
| K, L or Shift | dash |
| R | start over |
| M | sound on and off |

## The rules

- **In the dream** there is everything that we made up: purple stones and walls, jellies
  that throw you into the air, and moths that hurt.
- **In the truth** there is only what we know: golden orbits that carry you, and light that burns.
- **Gold is measured** and always holds you. **Blue is a theory** and holds you for a moment.
  **Purple is imagined** and is only there in the dream.
- Flipping in the very last moment before a wall, a moth or the light gives you a push.

## The files

| File | What is in it |
| --- | --- |
| `tuning.ts` | Every number that changes how it feels. Start here if you want to try something. |
| `level.ts` | The level, in nine parts. |
| `run.ts` | The rules, without any picture or sound. |
| `rails.ts`, `nearby.ts` | The lines that carry you, and a helper that only looks at what is close. |
| `draw.ts` | The picture. |
| `song.ts`, `sound.ts` | One song in two versions that play at the same time. A flip decides which one you hear. |
| `main.ts` | Connects the keys, the rules, the picture and the sound. |
| `robot.ts`, `show.ts` | A robot that plays the level, and measures how much time there is for every key. |

`bash lab/robot.sh` lets the robot check that the level can be finished, and that it is fair.

## Throwing it away

The big game knows nothing about this folder, and the finished game does not contain it.
To get rid of the experiment, delete the folder `lab`.
