# Progress

**Status: 2.0.0, ready to be tried by people.** Everything planned for version 2 is built. It is not online
yet: the website still shows the beta. blob decides when that changes.

This file says what is finished, what comes next, and what is known to be
wrong. If work stops halfway, start here and then read `git log`.

## Milestones

- [x] 1. Setup: project, scene flow, config file, test runner, git
- [x] 2. Data and logic
- [x] 3. Movement
- [x] 4. Movement check
- [x] 5. Scanning
- [x] 6. Logbook and saving
- [x] 7. Star map and landing
- [x] 8. Reality View
- [x] 9. Art
- [x] 10. Sound and ending
- [x] 11. Accessibility and performance
- [x] 12. Final playthrough and release

## Version 2: from a walk to a game

Version 1 was beautiful but calm. Version 2 adds danger, goals and more planets. The rules
behind it are in DECISIONS.md, from entry 39 on. Everything calm stays: "Calm mode" in the
settings plays version 1 on every planet.

- [x] Stage 1. TRAPPIST-1 e: hearts, energy, checkpoints, Reality View as a power, dangers, two creatures, one mission
- [x] Stage 2. Crystal shards and the workshop with upgrades
- [x] Stage 3. The same for TRAPPIST-1 h and 55 Cancri e, with the first two guardians
- [x] Stage 4. Flying to a planet is a level of its own
- [x] Stage 5. Six new planets: TRAPPIST-1 b, f and g, LHS 1140 b, LP 791-18 d, HD 189733 b
  - [x] TRAPPIST-1 g, the endless storm
  - [x] TRAPPIST-1 f, the hidden ocean
  - [x] TRAPPIST-1 b, the bare rock
  - [x] LHS 1140 b, the bull's-eye ocean
  - [x] LP 791-18 d, the restless one
  - [x] HD 189733 b, the blue storm
- [x] Stage 6. A robot plays everything from New Game to the credits, documents, new Windows program
- [x] Stage 7. The last review before publishing: more play and less reading, medals, replaying
  missions, a new star map card, many small touches and bug fixes (DECISIONS.md, entries 77 to 88)
- [x] Stage 8. Online on GitHub Pages
- [x] Stage 9. A calmer screen: one message at a time, and fewer and smaller boxes (DECISIONS.md, entries 91 and 92)
- [ ] Stage 10. More fun with less on the screen (DECISIONS.md, entries 93 to 97)
  - [x] Dizzy crawlers and moths are toys on TRAPPIST-1 e, and the star map card is smaller
  - [x] Big moments in the sky of TRAPPIST-1 e: planets cross the star, and shards rain down
  - [x] A wider view at big moments, and notes that fit the music
  - [x] blob played it: cool changes, but not a wow, and no clear purpose
  - [ ] The other creatures and planets
- [ ] Stage 11. A reason for everything: find Lima (DECISIONS.md, entries 98 to 102)
  - [x] One story from the first screen to the last, with an opening, nine messages and a new ending
  - [x] The next goal is always on the screen
  - [x] Eight planets have an errand with its own trick
  - [x] Big moments in the sky are a reward
  - [x] New checks: for the finished game with its security rules, for every sound, and for every goal
  - [ ] blob plays it and says whether it feels like one game

- [ ] Stage 12. Getting ready for the launch (DECISIONS.md, entries 103 to 120)
  - [x] A calm switch between two worlds on TRAPPIST-1 e, with real curves to ride on
  - [x] A living title, star map, workshop and logbook
  - [x] Grass, small animals, giants and footprints on all nine planets
  - [x] Photo mode, controllers, a friendly page if something breaks, a loading picture
  - [x] The word "beta" is gone, also from the picture that chats show next to the link
  - [x] New pictures in the README, and a short film
  - [ ] blob plays it
  - [ ] Online

- [ ] Stage 13. Everything belongs together (DECISIONS.md, entries 121 to 125)
  - [x] Her name is Lima
  - [x] Nine camps, each with something that she forgot
  - [x] An ending inside of her ship, and Lima at the camps after it
  - [x] The song of the nine lights is a real piece, and the singing stones know it
  - [x] The whole game read and played again, and the mistakes fixed
  - [ ] blob plays it, and listens

- [ ] Stage 14. An opening like a film (DECISIONS.md, entries 126 to 128)
  - [x] One camera shot through real space, with its own sounds
  - [x] The name of the game as a title drop
  - [x] Her nine lights are a spiral, everywhere, and the star map is one, too
  - [ ] blob watches it, and listens

- [ ] Stage 15. Calmer, and with a hand to hold (DECISIONS.md, entries 129 to 136)
  - [x] The world waits while you read or repair, and only one danger comes at a time
  - [x] The planets open one after the other, as Lima tells it
  - [x] Wishlings instead of crawlers, and seeds instead of trampolines
  - [x] One short lesson for everything that is new
  - [x] A movement for everything that the explorer does
  - [x] A quiet title, a smooth line in the opening, and a flight at warp speed
  - [x] blob loves the warp. The furnace worm stays
  - [ ] blob plays it, and listens

- [ ] Stage 16. Out into the world (DECISIONS.md, entries 137 to 141)
  - [x] A real arrival at the end of every flight, and your own pace on the way
  - [x] The ship is called Ranger 01, and blob stands in the credits
  - [x] The Windows program is one file, and it can update itself
  - [x] GitHub builds every release by itself
  - [x] Online: 2.0.0
  - [ ] The first people play it

After every stage: type check, all tests, robots that finish every level, a look at the real
game in the browser, and one careful read of everything that changed.

At the end, a robot played the whole game in Chrome from New Game to the credits (33 of 33
steps, 50 minutes), and another one played two planets in calm mode. After that, only one
number changed: the heat on TRAPPIST-1 b (DECISIONS.md, entry 76). The robot then played that
planet twice more, but not the whole game again.

After stage 7 everything was checked again in the finished project: 2,248 of 2,248 tests, and
the robot played the whole game from New Game to the credits (38 of 38 steps, 51 minutes,
together with the short game in calm mode). The new Windows program was started once and
showed the title and the star map.

After stage 11 everything was checked again: 2,350 of 2,350 tests, and the robot played the whole
game from New Game to the credits (34 of 34 steps, 53 minutes). Shorter robots played two planets
in calm mode (5 of 5) and the finished game with its security rules (4 of 4), and measured every
sound and every goal. The robot also took pictures of all nine planets and the ending. Looking at
them one by one is how the last mistakes were found. The Windows program was not built again.

After stage 12 everything was checked again: 2,619 of 2,619 tests, and the robot played the whole game from
New Game to the credits twice (34 of 34 steps both times, 53 minutes each). Between the two runs, the name tags
of Reality View and the star map got calmer. After the second run, only small things changed: on the map, the
names of the planets wait for the goal, and there is more air around the medals. For these, the robot played the
opening and the whole first planet again, and the short robots ran again too (calm mode, the finished game with
its security rules, every goal, every sound).

New: while a robot plays, it also measures whether words lie on top of other words (DECISIONS.md, entry 119). With
larger text, the same was checked in all menus and at 27 places on the nine planets. The Windows program was built
again and started without a window on the screen. It showed the title, the map and a planet, and it saved a photo.

After stage 13 everything was checked again: 2,921 of 2,921 tests, and the robot played the whole game from New Game
to the credits (35 of 35 steps, 55 minutes), with tea at her camp and the new ending. Shorter robots sat down at all
nine camps, and played calm mode, the finished game with its security rules, every goal and every sound. The ending was
looked at with all nine things, with none, and with less movement. Nearly all of the code was read; some of the
drawing code was only checked by looking at its pictures. A first long run got lost, because a real controller was
steering it (DECISIONS.md, entry 125). The Windows program was built again.
Starting it in fullscreen showed one more mistake, in the menu (the last point of entry 125). After that: 2,924 of 2,924
tests, and the new program went from New Game into the first flight, closed, and remembered the game.

After stage 15 everything was checked again: 3,025 of 3,025 tests, and the robot played the whole game from New Game to
the credits (35 of 35 steps, 57 minutes), with the new lessons, the locked planets and the flight at warp speed. Shorter
robots played calm mode, the finished game with its security rules, all nine camps, every goal and every sound. While looking
at the pictures, one more mistake was found and fixed: right after a scan, a moth could attack before the words were there.

After stage 16 everything was checked again: 3,111 of 3,111 tests, for every single commit. A robot flew to all nine planets (11 of
11 steps), and the finished game was checked with its security rules (5 of 5). The walking parts had not changed, so the robot did
not play them again. The program that GitHub built was downloaded and started like a player would do it: 3.4 seconds from the
double-click to the title. A pretend old version then found the release, got it, replaced itself and started again.

**2.0.0 is out since 1 January 2027**, as a web page and as a Windows program.

## Version 1

Version 1 is finished, and it had one complete review afterwards. The review added singing stones, quiet moments, weather, and music that answers the player. It also fixed every bug that was found on the way (DECISIONS.md, entries 28 to 34). The robot played the whole game from New Game to the credits again (15 of 15 steps), and the finished build was checked with new, broken and full saves. Ideas for a version 2 are in IDEAS.md.

After that the game became a Windows program that starts in fullscreen, and the picture got sharp on large screens (DECISIONS.md, entries 35 to 38). `npm run app` makes the program.

## Known problems

- Only one person has played version 2 so far, and found the screen too crowded. Whether stage 9 is enough, and whether the game is fun and fair, still has to be judged by people.
- Nobody has heard the new sounds of stage 15 yet: the warp, the wrench, the hatch and the wishlings. They were only measured.
- Nobody has judged the lessons and the wishlings yet. A robot reads every lesson, but it cannot say whether they help.
- Nobody has heard the sounds of the new opening yet. They were measured, and the name of the game is the loudest moment.
- The new opening was only tried on one fast computer. There it costs no more time per picture than the title screen.
- Nobody has heard the song of Lima yet, at the camps or in her ship. It was written, measured and tested without ears.
- The new sounds for near misses and gates were made without ears, like the music. That shards, gates and bounces now fit the chords was calculated and tested, but nobody has listened to it yet.
- Lima's voice and the song of the nine lights were made without ears, too.
- Nobody has judged the story and the new errands yet. A robot can finish them, but it cannot say whether they are fun.
- Only the sky of TRAPPIST-1 e has big moments. A world with a volcano needs one more step first: the name tag of the volcano does not know the wide view yet.
- The music was measured and drawn as pictures, but a person still has to judge it by ear.
- Speed was measured on one fast computer that was slowed down on purpose, not on a real ordinary laptop.
- On a slow computer, the picture can stand still for a few seconds while a planet is being painted.
- The new Windows program was started in fullscreen by a test, but without sound, and not by a person yet. It was only tried on one computer. It has no signature, so Windows may warn people who download it.
- Only tested in Chrome and Edge. Firefox and Safari should work, but nobody has tried them.
- The controller was only tested on purpose with a pretend one that our test script moves. By accident, we saw that the game does listen to a real one. But nobody has told us yet how it feels, or whether it shakes at the right moments.
- The new sounds of stage 12 (planets on the map, animals, grass, photo) were made without ears, too.
- `npm audit` lists 6 medium warnings. All of them are about the tool that packs the Windows program, and none is in the game itself (`npm audit --omit=dev` finds 0).
