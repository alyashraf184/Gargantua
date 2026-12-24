# Progress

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

## Next

Version 1 is finished, and it had one complete review afterwards. The review added singing stones, quiet moments, weather, and music that answers the player. It also fixed every bug that was found on the way (DECISIONS.md, entries 28 to 34). The robot played the whole game from New Game to the credits again (15 of 15 steps), and the finished build was checked with new, broken and full saves. Ideas for a version 2 are in IDEAS.md.

After that the game became a Windows program that starts in fullscreen, and the picture got sharp on large screens (DECISIONS.md, entries 35 to 38). `npm run app` makes the program.

## Known problems

- The music was measured and drawn as pictures, but a person still has to judge it by ear.
- Speed was measured on one fast computer that was slowed down on purpose, not on a real ordinary laptop.
- The Windows program was only tried on one computer. It has no signature, so Windows may warn people who download it.
- Only tested in Chrome. Firefox and Safari should work, but nobody has tried them.
- No real person has tried the landing yet. Only robots with human-like reaction times have.
