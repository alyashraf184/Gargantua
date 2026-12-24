# Decisions

When the brief left something open, the choice and the reason are written here.

## 1. Menus and text are HTML, the world is Phaser

Phaser draws the game world on a canvas (one big picture). Menus, cards and the
logbook are normal HTML placed on top of it.

**Why:** HTML text stays sharp at any window size, links to sources can be
clicked, and keyboards and screen readers already know how to use it. Doing all
of that by hand inside a canvas would be a lot of work for a worse result.

## 2. The game listens to key positions, not letters

"A" and "D" mean the two keys to the left and right of "S", whatever is printed
on them.

**Why:** on a French keyboard the WASD letters are scattered. Key positions keep
the controls under the same fingers everywhere.

## 3. The finished build blocks all outside connections

The built page carries a Content Security Policy, a list of rules the browser
enforces. Ours says: only run code that came with the game, and never contact
another server.

**Why:** the brief says no accounts, analytics or API calls. This makes the
browser itself guarantee it.

## 4. Very few packages

The game needs one package (Phaser). Vite, Vitest, TypeScript and
playwright-core are only used while developing. So are three packages that make the
Windows program (entry 35). Every version is pinned exactly.

**Why:** each package is code written by strangers. Fewer packages means fewer
ways for something bad to get in, and pinned versions mean no surprise updates.

## 5. Two facts in the brief were corrected

- **TRAPPIST-1 h is 172 K, not 171 K.** The published estimate is 171.7 K
  (Ducrot and others, 2020), which rounds to 172 K, or about -101 °C.
- **The nearest known black hole is no longer Gaia BH1.** On 2 December 2026
  ESA announced Gaia BH21, about 650 light-years away. The ending uses that, with
  the date in the text, because this record may change again.

**Why:** pillar 2 says never to present a guess as a fact. An outdated fact is no
better.

## 6. Texts are tested against the data

`tests/texts.test.ts` works out every number on the scan cards again from the
planet data. Change a measurement, and the test points at the text to update.

**Why:** a number typed into a sentence is easy to forget when the data changes.

## 7. A broken save is put aside, not deleted

If the saved progress cannot be read, the game starts fresh and keeps the broken
text under a second name (`gargantua.save.broken`).

**Why:** the player never sees a crash, and nothing is lost for good if the
problem turns out to be ours.

## 8. Our own movement code instead of Phaser's physics

Walking and jumping is about 200 lines of plain math in `src/logic/walker.ts`,
running at a fixed 120 steps per second.

**Why:** Phaser's simple physics only knows boxes, and our hills are slopes.
Plain code also runs without a browser, so tests can play the levels by
themselves. Fixed steps make a jump exactly as high on a slow computer as on a
fast one.

## 9. Small kindnesses in the controls

- You can still jump 0.1 seconds after walking off an edge.
- Pressing jump up to 0.1 seconds too early still counts.
- If you miss an edge by 10 pixels or less, you are lifted onto it.
- W and the up arrow also jump, because many players try them first.

**Why:** this is a calm game. Nobody should fail a jump that felt right.

## 10. Walking speed and grip differ a little between planets

You walk slightly slower where gravity is strong and slightly faster where it is
weak, and you glide on ice. Jump height comes from the real gravity alone.

**Why:** pillar 1 says each planet must feel different to move on.

## 11. Reality View is two cameras looking at the same world

One camera sees the painted world, the other sees the honest wireframe. A
custom filter opens the second one in a circle that grows from the player.
Measured things are visible to both cameras, so they simply stay as they are.

**Why:** nothing has to be hidden, swapped or redrawn at the moment you press R,
so it is instant and the two worlds always line up.

## 12. The whole world is painted like polished agate

Agate is a stone made of fine wavy bands. Every hill, rock and planet uses the
same recipe: find out how deep a spot is inside its shape, wobble that number a
little, and look up a color for that depth. Things made by people have a dark
outline instead, so you can always tell them apart from the landscape.

**Why:** one recipe gives three very different planets that still belong
together, and nothing has to be drawn by hand or downloaded.

## 13. One key for everything you do: hold E

Holding E near a target scans it. Holding E next to the ship flies you back to
the star map. Letting go early is never punished, the ring just empties again.

**Why:** fewer keys to learn, and nobody leaves a planet by accident.

## 14. Hints appear one at a time

A small line at the bottom shows only the key that helps right now, for example
"E Hold to scan" next to a target. Players who come back later do not get the
beginner hints again.

**Why:** the brief asks for short prompts in context and no wall of text.

## 15. Reality View also removes what we made up about measured things

The neighbor planets of TRAPPIST-1 h are measured, so they stay visible. Their
colors and patterns are not: nobody has ever seen them. In Reality View they turn
into plain pale balls. Things you have not scanned yet are labeled with their tag,
but not with their name.

**Why:** pillar 2, never present a guess as a fact.

## 16. The logbook says what we drew differently from real life

For example, the star of TRAPPIST-1 e is drawn larger than it would look. Tests
work out the numbers in these notes again from the planet data.

**Why:** pictures can be wrong facts too.

## 17. The star map is honest about its order, not about its sizes

Planets that are farther from their star sit on wider orbits, and bigger stars and
planets are drawn bigger. But the distances are squeezed. At true scale, the star
would be one dot and every planet too small to see.

**Why:** a map has to be readable. The logbook has the real numbers.

## 18. Landing uses the real gravity, but in slow motion

On the ground, 1 g pulls with 900 pixels per second, every second. While landing it
is only 32. The ratios between the planets stay exactly right, and the engine always
pushes 1.8 times as hard as the planet pulls, as the brief asks.

**Why:** with the walking numbers, a landing would be over in two seconds. This way
there is time to think, and a heavy planet still clearly feels heavier.

## 19. A second try is shorter and a bit easier

After a bump the ship lifts off again in less than half a second. The new descent
starts lower and drifts less. After two bumps the autopilot offers to help, and it
flies with the same two controls as you.

**Why:** pillar 3, no punishment. The interesting part should come back right away.

## 20. The three stars that stay lit in the ending are real

When Gargantua turns into wireframe, three of the stars around it get a name and the
tag MEASURED: our Sun, and the two stars whose planets you have visited. Their colors
come from their real temperatures. Their places in the picture are ours.

**Why:** the last picture should show the difference between real and invented one
more time, without another explanation.

## 21. A robot plays the whole game

`npm run playtest` starts Chrome and plays from New Game to the credits with real key
presses. It lands, walks, jumps, rests in the shade and scans all 15 targets. It also
crashes on purpose, refreshes the page in the middle of a planet, and checks that
nothing gives the ending away too early.

**Why:** the fast tests check the rules. Only playing shows that all the parts work
together, and a robot does not mind doing it again after every change.

## 22. A glowing stone while a slow computer is painting

All pictures are painted by code when you arrive somewhere. On a slow computer this
takes a few seconds, so a small stone starts to glow on the dark screen.

**Why:** a black screen that does nothing looks broken.

## 23. Real music, and one melody that ties the game together

The first version only had quiet background chords. Now every place has composed
music. The title plays the main theme, and each planet has its own piece with the
same small rhythm hidden inside: long, short, short, long. The flight to Gargantua
lets the instruments of all three planets say goodbye, and the whole orchestra comes
back after the last Reality View.

**Why:** a tune you remember is what makes a place feel like somewhere you have been.

## 24. Every discovery adds an instrument

A planet starts with a few instruments. Each scan brings in one more, and with five of
five the whole orchestra plays.

**Why:** curiosity is the reward (pillar 3), so finding things should also sound good.

## 25. The instruments are calculated, not recorded

A helper program next to the game (a "worker") calculates strings, a choir, a piano, a
harp and bells from pure math in about a second. Fourteen violins that are all slightly
out of tune sound warm, and one perfect tone sounds like a computer, so we calculate
the small mistakes as well.

**Why:** the brief wants all sound made in code, and this way nothing stutters.

## 26. The music is tested like the rest of the code

The notes are written as text, and tests check every bar: the right number of beats, no
long note that clashes with its chord, and something new for every discovery.

**Why:** a wrong note is a bug, and a test finds it even when nobody is listening.

## 27. Nothing new is prepared in the middle of a walk

On 55 Cancri e the picture froze for a tenth of a second when the suit meter first
appeared. The browser was getting its first color gradient ready. The bar now has one
plain color, and Phaser draws one picture at a time (`maxTextures: 1`) so that it needs
fewer little graphics programs. The longest frame went from 125 to 7 milliseconds.

**Why:** a steady picture matters more than a pretty bar.

## 28. Singing stones: something to find that nobody asks you to find

Every planet has five tall stones. Touch one and it lights up from the inside, sings a
note, and stays awake. When all five sing, the sky answers. No list mentions them before
you find the first one, and they do not count toward the 15 discoveries.

**Why:** scanning is the plan, but a world feels alive when it also answers without being
asked. The stones are invented, and the logbook says so.

## 29. A short press is a small hop, holding the key is a full jump

The full jump is exactly as high as before, so every number in the brief still holds.
Letting go early just ends the climb sooner. On 55 Cancri e every jump is so low that
there is no difference, and the hint on the screen does not promise one.

**Why:** being able to choose is what makes a jump feel like yours.

## 30. If you do nothing, the game does something nice

Stand still for nine seconds and the explorer sits down, the boxes fade away, the view
rises to the sky, and a lonely instrument remembers the main theme. Any key or a mouse
movement ends it at once. It never happens in a harsh place, before your first steps, or
in Reality View, where there is something to read.

**Why:** in a cozy game, stopping to look is not a pause from playing. It is playing.

## 31. The music listens to the player

- The kalimba and the harps walk along: clear while you walk, soft while you stand.
- Close to something new you can faintly hear the instrument you are about to win.
- A finished scan and a singing stone are answered in the chord that sounds at that very
  moment. Before, the same little tune was always in one key, and it often clashed.
- The tempo breathes a little, every tune has loud and soft notes and room for a breath,
  and each planet has sections with almost no music at all.

**Why:** music that runs next to the game is a radio. Music that answers belongs to you.

## 32. Nothing listens while the screen fades

When one screen fades into the next, keys and clicks are switched off, and every open
window is closed. Before, a fast double click could open a window that then followed you
through the game and blocked the engine in the next landing.

**Why:** one rule in one place is safer than remembering it on every screen.

## 33. Two tabs do not erase each other

Before the game saves a scan, it first reads what is stored and adds it. So somebody who
has the game open twice keeps the discoveries of both tabs.

**Why:** "no lost progress" has to be true in the unusual cases as well.

## 34. Time runs at the same speed on every computer

Phaser smooths the length of the frames by default. On a slow computer that played the
game at half speed for a while after every return to the window. We switched it off, and
no frame counts for more than a tenth of a second.

**Why:** a jump has to take the same time on an old laptop and on a gaming computer.

## 35. The Windows program is a small browser with only our game in it

We use Electron. It packs our finished web page together with the engine of Chrome into
one folder with an .exe file.

**Why:** the game stays exactly the same, so everything we tested still counts. The price
is size: about 360 MB, nearly all of it the browser. Smaller tools exist, but they need a
second programming language.

## 36. The program is a cage

A web page inside a program could do more harm than one in a browser, so everything the
game does not need is switched off:

- The page runs in a sandbox, a closed room without access to files or other programs.
  There is exactly one door to the outside: "quit".
- Only .html, .js and .css files from the game's own folder can be loaded.
- Every connection to the internet is blocked. So are the camera, the microphone and all
  other rights.
- Links to sources open in your normal browser, and only if they start with https.
- Switches that would let somebody use our .exe to run other code are turned off.

**Why:** if there were ever a mistake in the game or in a package, it could not get out.
Electron contains a whole browser, and browsers need updates. Before sharing the program
with many people, update Electron and run `npm run app` again.

## 37. In the program, nothing gets in the way of the view

It starts in fullscreen, the music begins with the first picture, and the mouse pointer
hides after 2.5 seconds without a movement. The title screen has a Quit button, because a
fullscreen window has no X to click. Of all this, the browser only gets the hiding pointer.

**Why:** a browser forbids sound before the first key, and there you close a tab.

## 38. More dots on large screens

The game thinks in a picture of 1280 by 720 pixels. Stretched over a large screen, that
was blurry and slanted lines looked like stairs. Now each of our pixels gets up to 2 by 2
dots, depending on the screen. No position and no rule has changed: only the cameras and
the painters know about it (`src/view.ts` and `src/logic/sharpness.ts`).

If a computer cannot keep up, the game goes back to one dot per pixel on the next screen.

**Why:** fullscreen should be the most beautiful way to play and not the blurriest. But a
smooth game matters more than a sharp one.
