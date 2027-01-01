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

## 20. The stars that stay lit in the ending are real

When Gargantua turns into wireframe, six of the stars around it get a name and the tag
MEASURED: our Sun, and the five stars whose planets you have visited. Their colors come
from their real temperatures. Their places in the picture are ours.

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
you find the first one, and they do not count toward the discoveries.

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

## 39. Version 2 is a game with danger, and version 1 stays inside it

Hearts, creatures, missions and flares are new. This replaces the old rule "no combat, no
death". What stays: scans, crystal shards and finished mission steps can never be lost.
Whoever loses all hearts wakes up at the last singing stone they touched.

"Calm mode" in the settings switches all danger off and plays every planet like version 1.

**Why:** the walk was beautiful but felt like a slideshow. A game needs something that can
go wrong. But a game about wonder should not punish anybody for exploring.

## 40. Reality View is the special power

Nobody has found life on another planet, so every creature is tagged IMAGINED. While
Reality View is on, imagined things cannot touch you, but imagined platforms and walls are
gone as well. Real dangers (cold, heat and flares) still hurt. It uses up energy.

**Why:** the honest heart of the game, "what do we know and what did we make up?", becomes
the thing you play with. No other game has this rule, and it teaches without a lesson.

## 41. You stun creatures, you never kill them

The suit sends out a pulse of light that stuns everything close by for four seconds. There
are no weapons. Guardians, the large creatures, are calmed and not killed.

**Why:** it fits an explorer better than a gun, and it keeps the game friendly.

## 42. The adventure lies on top of the planet

The files in `src/data/planets` describe the calm planets. Everything dangerous is in a second
file per planet, in `src/data/adventures`. Calm mode simply does not load it.

**Why:** both ways to play stay complete, and neither can break the other.

## 43. One simulation without pictures

All rules of the adventure are in `src/logic/adventure`. `AdventureRun` moves everything
forward 120 times per second and only reports events, such as "a rock has landed". The
scene turns those into pictures and sounds.

**Why:** a test can play a whole mission in two seconds. In `tests/hero.ts` lives a robot
that does this: once carefully, and once without ever hiding or using the pulse. The
careful one has to win almost without a scratch, and the careless one has to win as well.

## 44. Everything that hurts gives a warning first

The ground shakes before a crawler jumps, a moth glows before it dives, a mark on the
ground shows where a rock will fall, and a flare is announced seven seconds before. No
warning is only a color or only a sound.

**Why:** losing a heart should feel like your own mistake and never like bad luck.

## 45. The wind pushes jumps, but never somebody who stands still

**Why:** scanning and repairing need a quiet moment. The gusts in the data have no direction
that science knows, so the texts do not claim one.

## 46. What you own is counted again every time

The saved game only holds names: which shards were found, which missions are done and which
upgrades were built. How many shards you have left to spend is calculated from that.

**Why:** two numbers that should always agree will disagree one day. With one source of
truth, a shard can never be lost or paid twice, even if the game is closed at a bad moment.

## 47. The workshop opens the next planet

Shards pay for upgrades. The heat shield is the only one you *need*: without it, 55 Cancri e
stays closed, and its card on the star map says why and shows the way to the workshop. The
first two planets hold twice as many shards as the shield costs.

**Why:** a reason to look into every corner, but never a reason to collect for hours.

## 48. Imagined things have no power in Reality View

Creatures cannot touch you, imagined geysers cannot throw you, and lava cannot burn you. But
dream stones, thin ice and imagined walls are gone as well. The pulse does not work either,
because it belongs to the same imagined world.

**Why:** one simple rule without exceptions. Players can work out everything else themselves.

## 49. Nature is a toy as well as a danger

A geyser bubbles before it goes off, and then it is a lift. Thin ice holds for a good second
and grows back. Lava costs a heart, but it throws you up, so nobody is ever stuck in it.

**Why:** the same thing that scares you the first time is fun the second time.

## 50. Guardians get dizzy

A guardian has three rounds of moves, and every move has its own warning. After each round it
is dizzy for four seconds. A pulse in that moment calms it a little, and after three of them
it is a friend for good. If you lose, it remembers how calm it already was.

**Why:** learning a pattern feels better than hitting something until it falls over.

## 51. One brain for two robots

`tests/heroBrain.ts` decides what a player would do. The fast tests use it without pictures,
and `npm run playtest` uses the same brain in the real game, where it can only press keys.
Every adventure is won twice in the fast tests: once by a careful player, and once by a
careless one who never hides and never sends a pulse.

**Why:** if both of them can win, the level is fair, and we notice at once when a small change
makes a place impossible.

## 52. Loudness is measured, not guessed

Every sound was measured the way radio stations do it (in LUFS, a unit that knows which tones
our ears hear better). Small things sit around −27, warnings around −20, and the voice of a
guardian around −16.

**Why:** the loudest sound should be the most important one. A computer without ears can still
check that.

## 53. Nothing on the screen covers anything else

Name tags look for the closest free place, and they step aside for every box in the corners.
If there is no room, a tag fades out. Things that belong together, like a staircase of dream
stones, share one tag. All hints were measured with normal and with large text.

**Why:** Reality View is there to be read.

## 54. The way to a planet is a level of its own

Between the star map and the landing you fly the ship yourself, for about a minute: through
rocks, gates, caves and comets, with two singing stones as checkpoints. You only have to do it
once. After that, Enter skips the way. After two crashes the autopilot offers to take over,
and with "Autopilot" or "Calm mode" in the settings the old, quiet trip is back.

**Why:** the trip was the most beautiful moment in which you could do nothing. But a level that
somebody has to repeat before every visit would soon feel like a toll gate.

## 55. The free way comes first, and the rocks later

`src/logic/flight/course.ts` first draws a line that winds up and down, and then fills the
space around it. The dice always fall the same way, so everybody gets the same course and can
learn it. A rock that moves depends on how far the ship has come, and never on the clock.

**Why:** the computer places hundreds of rocks, and still there is always a way through. Tests
follow the line and measure the gaps, and a robot pilot flies every level.

## 56. In space the same rules count as on the ground

The rocks are imagined, so Reality View flies right through them, and a pulse has no power
while it is on. A flare is real: only the shade of a giant rock helps, and in Reality View even
that shade is gone. Shards from the way are safe, whatever happens to the ship.

**Why:** whoever has learned one rule on the first planet can trust it everywhere.

## 57. Our comets fly tail first

A tail is not smoke from an engine. The light and the wind of a star push it away from the
star. Our comets come from the direction of the star, so the tail arrives before the snowball.

**Why:** it looks wrong at first, and that is a good moment to tell somebody why it is right.

## 58. The flight is the main theme with the wind in its hair

The flight has the same key and the same tune as the title, half again as fast. Every singing
stone brings more players along, braking makes them quieter, and when the planet comes into
view, the music jumps to its last and largest part.

**Why:** you should be able to hear with closed eyes how far you have come.

## 59. A storm has a rhythm, and so does a star

On TRAPPIST-1 g big gusts come again and again: a long quiet time, a warning, the gust. The
flares of the star use the same small piece of code (`src/logic/adventure/rhythm.ts`). The
storm never moves somebody who stands still, and it carries jumps much farther than usual.

**Why:** a danger that comes by surprise is unfair. A danger with a rhythm can be learned, and
sooner or later somebody uses it to fly.

## 60. Swimming is walking with one more direction

Under the ice of TRAPPIST-1 f the same body swims, with the same walls and the same collisions
as on land. The air in the suit takes the place of warmth, and bubbles are the shelters.

**Why:** two kinds of movement with separate rules would mean two kinds of mistakes. For robots
the water is cut into squares, so they can still prove that nobody gets trapped.

## 61. Something runs after you, instead of a clock

In the escape from the hidden ocean a wall of frost follows you. It gets slower when it is
close, and faster when it is far away.

**Why:** numbers that count down say "hurry". A wall that crackles behind you makes you hurry.

## 62. On TRAPPIST-1 b, shade is alive

There are few roofs on the bare rock. Gentle giants with wide hats carry shade around, and a
huge sail flies ahead of you in the escape. Whoever stuns a giant loses the shade, because it
closes its hat. All of this is imagined, so it helps nobody in Reality View. The heat and the
flares are real.

**Why:** every planet should turn something around that you have learned. Here the creature
that you must not stun is the one that saves you.

## 63. No air, no wind

TRAPPIST-1 b almost certainly has no thick air. So nothing flutters there, no dust drifts, the
sky is black next to the star, and you hear the planet only through your boots and your suit.

**Why:** the silence is the fact. A pretty breeze would have told people something wrong.

## 64. Planets may change places on the star map

Every planet has a number that says when to visit it, and the map shows "Next stop". The order
follows what a player has learned, and not the distance from the star. In the logbook, planets
stand below their star with only their letter, so there is room for nine.

**Why:** TRAPPIST-1 b is the closest one to its star, but also one of the hardest.

## 65. All floes share one rhythm

On LHS 1140 b the ice floes rest at the same time and drift at the same time. While they rest,
every floe is close to one neighbor, and after the next trip it is close to the other one.
Whoever jumps off a floe that moves keeps its speed.

**Why:** if every floe had its own timing, crossing the water would be luck. With one rhythm it
is a dance that anybody can learn. In calm mode more floes lie still, so you can walk across.

## 66. Cold water works like lava

The sea of LHS 1140 b empties the suit very quickly, but it does not cost a heart at once. The
rule is the same as for the lava pools, only the words are different. It is real in Reality
View, too, because water next to ice is cold no matter what we made up.

**Why:** a jump that is a bit too short should be scary, and not the end.

## 67. Guardians show where they will hit

Before the great ray glides, arrows appear above the ground wherever she would hit you, and
dots where she flies over your head. The arrows and the hits use the same line of code
(`isLowOver` in `src/logic/adventure/guardian.ts`), so a sign can never be wrong.

**Why:** a warning that is nearly right is worse than none.

## 68. The volcano is a danger and an elevator at once

On LP 791-18 d a volcano erupts in a steady rhythm. While it is awake, stones with fire inside
fall everywhere, but hot air also comes out of the chimneys and carries you up to places that
are hard to reach. The volcano waits while you are busy with the guardian.

**Why:** a danger that you only wait for is boring. This one is also a chance. Two dangers at
once would only be loud.

## 69. Real volcanoes throw stones, so Reality View does not help

Stones from the volcano and the wall of ash are tagged as theory: nobody has seen a volcano
there, but volcanoes really do this. So they hurt in Reality View, too, and it shows them with
dashed lines. When the ash ram makes stones fall, they are imagined. Every stone remembers
which kind it is (`isReal` in `src/logic/adventure/skyfall.ts`).

**Why:** Reality View is only a fair power if it follows the same rule everywhere: what we made
up cannot hurt you, and what could be real can.

## 70. Falling stones land on the first thing in their way

The mark lies on a ledge if there is one, and whoever stands below it is safe.

**Why:** people look up and see a roof. The game has to agree with their eyes.

## 71. A planet without ground

HD 189733 b is a giant made of gas, so there is nothing to stand on. The air gets thicker and
thicker the deeper you go. In the game it carries you: your suit has small wings, and you fly
with the same keys that you swim with on TRAPPIST-1 f. The same code moves you in both places
(`src/logic/swimming.ts`), only the numbers are different.

You land on metal decks that we made up. The logbook says so, and it also says that the real
wind would blow you away before you could blink.

**Why:** a floor would have been a lie about the one thing that makes this planet special.

## 72. The blue sky stays blue in Reality View

Reality View hides what we made up. But the blue of this planet was really measured by the
Hubble telescope, so the sky keeps its color while everything in it turns into wires. A label
says "This blue", with the tag MEASURED.

**Why:** it is the shortest way to say: this strange color is the true part.

## 73. Glass rain is a theory, so it hurts in Reality View

Telescopes found tiny grains of quartz in the clouds, and nobody has seen glass rain. So the
storm of glass has the tag THEORY and follows decision 69: it hurts in both views. Every line
of glass shows its way for one second before it comes. Behind a big piece of glass you are safe.

**Why:** the rule stays the same on every planet, and you always get a fair warning.

## 74. Feet land on an edge, not inside it

Whoever flies sideways against the upper edge of a deck is lifted onto it, if their feet are
only a few pixels too low. A test found this: the robot could hover with its feet inside a
deck, and never land.

**Why:** a tiny step should feel like a step and not like a bug.

## 75. In the sky, a stone wakes up when you fly past it

Singing stones are the checkpoints of the game. On the ground you walk right through them. On
HD 189733 b people fly past, above or below, so there a stone counts from much farther away
(`reachInSky` in `src/config/tuning.ts`).

**Why:** the careless robot flew past three stones, lost all its hearts and woke up almost at
the beginning. A checkpoint that you can miss by accident is not a friendly one.

## 76. A planet also has to be fair to somebody who starts tired

On TRAPPIST-1 b the suit now heats up 1.35 times as fast as in calm mode, not 1.8 times
(`heat` in `src/data/adventures/trappist1b.ts`).

**Why:** the tests always began next to the ship, with a cool suit, and there the planet was
fair. But the robot in the real game began its mission far out in the sun with a hot suit, and
got hit ten times. In 140 simulated games with such a bad start, 33 went wrong (five hits or
more) with the old number, and 7 with the new one. Careless players still get hurt a lot.

## 77. The last review before publishing: play first, read later

A scan used to stop the game and open a card full of text. Now holding E takes 0.6 seconds
instead of 1.5, a small banner shows the find, and the game goes on behind it. **L** opens the
whole card for everybody who wants to know more. Every new discovery also gives you one heart
and refills your suit, so it is worth a detour.

**Why:** 45 forced reading breaks made the game feel like a lesson. No fact was removed. They
only wait until somebody asks for them.

## 78. The star map gives you a mission, not a table of numbers

The card of a planet now says what is new there, which mission waits, what is dangerous, how
hard it is and what you can win. Gravity, temperature and distance are still in the logbook, and
calm mode still shows them on the map.

**Why:** the map is where you decide what to play next. "Climb faster than the lava" helps with
that. "1,796 K" does not.

## 79. The nine planets of the journey stand in the middle, on one line

The small planets that show where you are used to be off center, because the next stop was larger
than the others and had a label below it. Now all of them share one center line and the row sits
exactly in the middle, on the title and on the map. TRAPPIST-1 is in the middle of the star map,
too, with two other stars on each side.

**Why:** it looked crooked. The test that keeps an empty corner in the sky for the secret at
the end found that the first new map had none, so the positions were searched again.

## 80. The ending opens after all missions, or after all discoveries

Before, only 45 of 45 scans opened it. Now nine finished missions are enough, too. "Next stop"
follows the missions, and in calm mode the discoveries.

**Why:** whoever plays for the adventure should see the end of it without a scavenger hunt.
Whoever loves the scavenger hunt still gets there.

## 81. Medals, best times and "Mission again"

Every planet has four medals: a clean flight with every shard, a mission without a scratch, a
fast mission, and all shards. A finished mission can be played again from the star map. It starts
at the first step and gives no shards, so nobody has to repeat it to get rich. Only a mission
played from start to end in one go counts for a medal.

Medals and times are saved as names in the list `steps` (such as `trappist-1e/medal-swift`).

**Why:** a reason to come back. The save file keeps its shape, so old saves still work.

## 82. Shards that are left buy a scarf

After about six planets everything useful is built. Three new scarf colors cost 30 shards each
and change nothing but your looks (`src/data/scarves.ts`).

**Why:** a crystal that is worth nothing is a sad crystal.

## 83. Hints come in this order: danger, what you came for, lessons

A lesson such as "press R" disappears after 9 seconds, comes back 40 seconds later, and gives up
after three times. While you have to run, nothing is taught at all. Messages from the ship are
about 15 words long at most.

**Why:** the first hint a new player needs is "hold E", and it was hidden behind one about pulses.

## 84. The whole game waits when you look away

Clicking on another window now pauses the walk, too, not only the flight. After a pause in a
flight, time starts slowly.

**Why:** without this, a crawler bit you while you answered a message.

## 85. Slow computers get help within three seconds

The game measured 180 pictures before it switched to a softer one. A computer that manages only
three pictures per second needed a whole minute for that. Now three seconds are enough. Computers
with less than 8 GB of memory start with a slightly softer picture. And every painted picture is
sent to the graphics card once, not twice, which makes arriving on a planet faster.

## 86. A new game is a different game

Two open tabs join their progress, so nothing gets lost. But that also brought an erased game
back from the dead. Every new game now has its own random number, and only tabs with the same
number are joined. A save that cannot be read is never deleted without a copy.

## 87. Sound knows where things are

Creatures and stones are heard from the left or the right, and get quieter with distance. Sounds
that repeat change their pitch a little each time. The settings have separate sliders for music
and for everything else, and all sounds stop in the pause menu.

## 88. What a published game needs

- `licenses.txt` in every build names Phaser and the free code inside it. Their licenses ask for that.
- A phone without a keyboard gets a friendly message, instead of a game that cannot be played.
- A link to the game can show a picture in a chat. That only works after `SITE_URL` in
  `vite.config.ts` contains the real address.
- The Windows program is about 49 MB smaller, because it leaves out 54 languages of the browser inside.

## 89. GitHub builds and publishes the game

The game lives on GitHub Pages, a free host for plain files. After every push, GitHub tests and
builds it on its own computer. The helpers it uses are pinned to one exact version.

**Why:** nobody can forget the tests, and a broken version never replaces a working one.

## 90. The game is a beta

The title screen, the browser tab, the link card, the Windows program and the README all say
"Beta", and the version is 2.0.0-beta.1. The Windows program keeps its old file name and its old
inner name, because its saved games are stored in a folder with that name.

**Why:** robots finished every level, but no real person has tested version 2 yet. A beta says so
honestly.

## 91. Only one message at a time

On a planet, hints, the radio, finds, thoughts and notices share one queue
(`src/logic/messageQueue.ts`). Danger comes first, then what you can do right here, then the
messages, and lessons last. A message that nobody had time to read comes back later. A thought
that waited too long is dropped. Only messages about the danger itself may interrupt it.

**Why:** the first person who played version 2 felt stressed by all the boxes and texts. A robot
counted up to 10 boxes and 92 words at once, and two or more messages in up to a quarter of the time.

## 92. The screen shows what you need now

Hearts, energy, the current step of the mission and three small buttons stay. The counters appear
for a few seconds when they change, the suit meter only when the suit gets uncomfortable, and the
arrow to the goal has no word unless it is urgent. A find is one line instead of a card, and on
a planet the ship says one short sentence. The pause menu has the rest: the planet, the mission, both
counters and the last words of the ship.

**Why:** the danger should be exciting, not the reading.

## 93. A dizzy creature is a toy

On TRAPPIST-1 e, you can jump on every creature that sees stars. A crawler is a trampoline and
slips away after each bounce, so the next one needs a new aim. A moth wakes up below you and
carries you for a few seconds. Bounces and rides without touching the ground make a chain. Every
link sounds a step higher, and the fifth one wins a shard, once per game. After that it gives a
heart and energy. The rules are in `src/logic/adventure/toys.ts`, and `hasToys` switches them on
for a planet.

On every visit, an arrow shows where to jump until you have done it. There is no text and no
counter.
While a chain lasts, the view looks further down, because you have to see where you will land.

**Why:** creatures were only something to avoid. The pulse now starts the fun and does not end it.
It is only on one planet until blob has played it and says that it is fun.

## 94. The star map card starts small

The card shows the name, one line and the buttons. The mission, the dangers, the medals and the
counters wait behind "More". Once opened, it stays open from planet to planet.

**Why:** the card showed about twenty things at once, and you only need one of them to choose.

## 95. The sky has big moments

(Since entry 101, the first two of these moments are a reward of the mission. They only come by themselves
after it.)

On TRAPPIST-1 e, after about 20 seconds, something big happens in the sky. Two things take
turns. A planet crosses the star, everything gets dark, and a ring of light appears around the
star. Or it rains stars, and some of them are shards that you can catch. Every catch sounds a step
higher and leaves a little light that circles around you, so nothing has to count on the screen.
Five of them count as extra shards, and after that every third one mends a heart.

- The rules are in `src/logic/skyShow.ts` and `src/logic/adventure/meteors.ts`, the pictures in
  `src/art/grandSky`, and `src/surface/skyWatch.ts` connects them. A planet gets a big sky with
  `grandSky` in its data file.
- It begins at the first calm moment, and never while something hunts you or a message is on the
  screen. Creatures and flares wait until it is over. If you have to run anyway, it ends within
  two seconds.
- At first only calm seconds counted, and the robot, which hurries from goal to goal, saw nothing
  at all. Now the clock always runs, and the robot checks that it sees something.
- The light always changes slowly. A test checks that, because sudden flashes can harm people.
- With less motion, the planet stands still, nothing rushes by, and the shards just appear.
- In calm mode there is everything to see and nothing to catch.

**What is real:** the planets d, c and b really pass between e and its star, and their size in
front of it is right. Reality View shows that crossing with its true, small dimming, and names
the planet. A real crossing takes about half an hour (31 to 41 minutes, calculated from the
measured orbits, and a test repeats that). The dark sky, the ring and the falling shards are
invented, and the logbook says so.

**One planet at a time:** the first idea was three planets at once. The planets move in a fixed
rhythm, and by our own calculation two of them never stand in front of the star together, seen from
e. No astronomer has checked that, so the game does not claim it anywhere. It just shows one.

## 96. The view steps back for big moments

The view opens slowly on three high places of TRAPPIST-1 e, during a big moment of the sky, and
right after you arrive. It never starts or ends in the middle of a jump, and in danger it closes
quickly, because the distance to a ledge must not change while you are on your way to it.

The star and the sky keep their size, and only the land gets smaller. That is what happens if you
really walk backwards. With a simple zoom, the star would shrink as well, and the sky would look
like a picture on a wall. With less motion, the view stays as it is.

## 97. Shards, gates and bounces fit the music

They used to play fixed notes, and some of those rubbed against the chord of the music. Now they
only use notes that are in the chord you hear at that moment (`src/audio/music/ladder.ts`). There
are no new sounds. Without music, they use a plain ladder of notes that always fits together.

**Why:** blob liked the idea that moves become notes, but wanted it to be subtle.

## 98. One story holds everything together

blob played stage 10 and said: "I feel like I'm playing aimlessly. It's just a bunch of stuff mashed
together with no clear purpose." More effects would not have helped. What was missing was a reason.

Forty years ago, Lima flew out here alone and built nine machines, so that nobody after her would be
lost. Then her lights went out. Tonight, one of them blinked. Every machine that you repair plays
one message of hers, which says where she flew next, and turns on one of nine lights. The trail ends
at the black hole. There she still waits, because time runs slower that close to it. For her, only one
afternoon has passed, and her tea is still warm.

- All words are in `src/data/story.ts`. A test checks that every message names the next planet, and that
  nothing before the ending gives the end away.
- The nine broken machines, the order of the planets and the black hole were already there. The story
  only explains them, so no saved game breaks.
- The nine lights look like stars that somebody connected with lines. Only when all of them are on can
  you see what they are: a cup of tea. (Entry 128 made a spiral of them.)
- The song of the lights has nine notes, one for every machine (`src/data/song.ts`). It has gaps until
  the end.
- A game from before the story shows the opening once, after "Continue". Whoever has already seen the old
  ending has not met her yet, so the map sends them there again and does not say "You found Lima".
- While she talks, nothing can hurt you, and the suit recovers. In the pictures of the robot, an explorer on
  55 Cancri e burned up while listening to her. Nobody should have to choose between the story and staying
  alive.
- Enter goes on while she talks: first to the end of the line, and then to the next one. Nobody has to
  choose between waiting and missing it. Everything she said is in the logbook, too.

**What is real:** time really runs slower where gravity is stronger. In 2010, scientists at NIST in the
USA raised a clock by 33 cm, and it ran a tiny bit faster. The final card says so, with its source. Lima,
her tea, and a ship that could stay at such a place are imagined, and the card says that, too. In Reality
View, her lights are gone and her ship is only lines.

## 99. There is always exactly one goal on the screen

`src/logic/goal.ts` answers one question for every screen of the game: what do I do right now? A new goal
stands big in the middle for two seconds. Then it moves to the upper edge and stays there. The small line
above it says what it is good for. An arrow at the edge of the screen shows the way, with the distance.

It replaces the mission box and the line of nine stones on the map, so there is one box less than before.
The counters for discoveries and shards moved to the upper right corner. On the left they covered the goal,
and with larger text they nearly always did. `tools/playtest/goals.play.ts` measures that every goal of the
game has enough room, in both text sizes.

Big words stand on a band of dusk that goes from edge to edge. Before, they had a small dark shadow, and on a
bright sky that looked like a stain.

**Why:** blob asked for it: "Like at any given moment, the next goal is displayed somewhere."

## 100. Every errand has its own trick

Each planet asked you to find three things that simply lay there. Now eight of them have a way of their
own (`ItemWay` in `src/data/adventure.ts`): mirrors that you turn, blades in the wind, a light that you
follow, sails that open with a pulse, cells that melt, bells to jump against, horns that you find by
their sound, and cups that fly in circles. The first planet stays simple, because everything is new there.

A simulated player finishes all of them in the tests. One of these tests found that the new way made
TRAPPIST-1 g too harmless: a careless player was hit once or not at all. Two moths live next to the new
places now.

## 101. Big moments in the sky are a reward

They used to come by themselves, after some time. Now the first one is Lima's favorite part: the sky goes
dark while you hear her voice for the first time. The rain of stars is the thank-you for the finished
mission. Only after that do they come by themselves, for whoever stays.

Nobody begins to talk while a planet crosses the star. There is one exception: the line about something that
you have just discovered. An answer to what you did has to come at once.

**Why:** a surprise without a reason looks like a test of effects. This replaces a part of entry 95.

## 102. A robot also plays the finished game

The big robot plays on the dev server, because it has to look inside the game. But there, the browser does
not follow our security rules (see `vite.config.ts`). One of these rules allows styles only from our own
style files. The nine lights of Lima broke it. Everything looked right during the work, all tests passed, and
on the website the lights would have moved all at once and in the wrong direction. It was found by reading the
code, and not by any check.

So there are two new checks:

- `tools/playtest/finished.play.ts` builds the game exactly as for the website, and plays it from the
  opening to the credits. It takes two minutes. It fails as soon as the browser complains about anything. We
  put the old mistake back in to see whether it notices, and it did.
- `el()` and `svg()` do not accept a "style" any more. So this mistake is already marked in red while
  somebody writes it.

Another check came out of the same work. `tools/playtest/sounds.play.ts` plays every short sound without
speakers and measures it. Lima's voice was almost silent, because the code took the number of a piano key for
a pitch. Nobody can hear that a sound is missing if they have never heard it. The check fails if a sound is
nearly silent or distorted. Whether it is beautiful, only a person can say.

Once, the big robot crashed three times in a row on 55 Cancri e. The game was fine. The robot is supposed to
react after 0.15 seconds, like a person, but it counted its looks at the gauges and not the seconds. On a busy
computer every look takes longer, so it became slower and slower. Now it has a real clock. We tried both on
purpose with looks that took 37 milliseconds: the old one crashed in three of three landings, and the new
one in none.

With `npm run playtest:pictures`, the robots also keep a picture of every few seconds. A robot only notices
what it was told to look for. A person sees what looks wrong.

## 103. The fast test level was fun, but it was a different game

Before changing a whole planet, we built one small level in `lab/`: fast, with a timer, and with a switch
between two worlds in the middle of a jump. blob played it: "this test is fun but it's completely different
from what we have already, much faster paced and i don't think fits our game."

So the switch came into the real game, and the speed did not. The test level is not part of the finished
game. It stays in `lab/` only as a note to ourselves.

**Why:** a test that is thrown away after one evening is much cheaper than a planet that has to be thrown away.

## 104. Two worlds share one place, and you can take your time

On TRAPPIST-1 e, Reality View does not use up energy any more (`isLookFree` in its adventure). In the painted
world you can stand on dream stones. In the truth, they are gone, but there are golden paths that carry you
slowly, like a cable car. Two power cells can only be reached with both: ride the light up, switch back, and
stand on the dream.

Nothing in there needs quick fingers. Whoever lets go lands on the ground and tries again. A test proves that
the two high cells cannot be reached in one world alone, and that a careless player still gets both.

The other eight planets stay as they were. First we want to know whether this one is fun.

## 105. The golden paths are real curves

They are not just pretty lines. `src/logic/lightCurves.ts` draws the orbit of the planet (almost a perfect
circle, and that was measured), the shape of a flare (a formula from 885 real flares of another red dwarf,
Davenport and others 2014), and the small dip in the light when the planet passes its star. We drew them very
large, and the logbook says so.

## 106. Every piece of music on TRAPPIST-1 e exists twice

One version for the painted world, and a thinner one for the truth. Both play all the time on the same clock,
and only one can be heard (`src/audio/music/duet.ts`). So the switch is instant, and the music never stumbles.

## 107. Reality View says less

Before, up to seven name tags were on the screen together with a legend. Now there are at most four, each one
fades after a few seconds and stays away for the rest of the visit, and the legend only comes the first three
times.

## 108. Menus answer

Every button has a light that follows the mouse, a soft tick, and a ripple when you press it. Key caps on the
screen go down together with the real keys. All of this is in one place (`src/ui/feel.ts`), so a new button
gets it for free. With reduced motion, all of it is still.

Between two screens, a circle closes around the explorer and opens around the planet on the map.

## 109. The hill on the title fills up

On a new journey, the explorer sits there alone. For every planet whose machine works again, a friend from
there joins. Nobody explains it. Nearly everything in the picture can be touched, and the sky is a harp.

The creatures are the same ones as on the planets. `src/art/actors.ts` gives them an empty stage of their own
and then moves and shrinks them, so there is no second drawing of anything.

## 110. The star map is alive, and it is right

Your ship circles the planet that you picked. On every orbit runs a small light, as fast as the real planet
compared with all others: one day is 1.6 seconds. For the small neighbors, nobody gave us a year, so we
calculate it from their distance (Kepler's third law). A test checks that rule against the measured years, and
it is never more than 2% off.

Every planet has a note, and it comes from its year: a long year sounds low, a short one high. Then the note
moves to the closest one that fits the music. For TRAPPIST-1 that changes little, because its planets really
are in tune with each other.

## 111. The workshop shows, and does not tell

Point at something, and your explorer shows you what it does. So the texts could be half as long.

## 112. The logbook is an album

It was correct, but it looked like homework. Now every planet has a globe that you can spin and a row with its
five discoveries. Empty places make you want to fill them. All long texts are still there, but folded.

The globe uses the same recipe as the planets on the map. Browsers only allow a few such drawings at the same
time, so there is a single one that moves from page to page.

## 113. Most of what lives here does not care about you

Grass bends, dust swirls, your footprints stay for a while. Small animals have an opinion about you, and every
planet has its own kind: birds that fly up, fish that get curious when you rest, somebody in a hole, a
snowball that only follows while you look away, and pebbles with legs. Giants walk over the horizon, and a
moment after a pulse they answer.

None of it hurts, helps, or asks for anything. The rules are in `src/logic/life/`, without pictures, and tests
make sure that no animal ever stands in lava, in the water or on a cliff. All of it together needs 0.1 to 0.2
milliseconds per picture.

All of it is made up, so Reality View does not show it, and the logbook says so. While you calm a guardian, the
giants on the horizon step back. On 55 Cancri e there were suddenly three worms on the screen, and only one of
them mattered.

## 114. Every photo is honest

In photo mode (P), the world waits and the camera is free. Every saved picture carries a line that says that
the planet is real and the landscape is not. A picture travels without its game, and somebody could take it
for a real photo.

## 115. A controller pretends to be a keyboard

The game only knows keys. So a controller presses keys, and nothing else in the game had to change
(`src/logic/pad.ts` says which ones). Every key cap on the screen knows both names and shows the one for what
you hold in your hands. Up on the stick never jumps, because that happens by accident.

## 116. If the game breaks, it says so

Before, a serious mistake in our code would only have frozen the picture. Now a page says sorry, tells you
that your progress is safe, and starts again with one click. It only appears if no picture was finished for
almost a second after an error. Small mistakes stay invisible.

We tested it by breaking the game on purpose. That was a good idea: the first version counted the wrong thing,
and would never have shown anything.

## 117. A check mark is a promise

When a goal is done, it gets a check mark and flies away. At first, that happened whenever the words changed.
But a chase that goes wrong leads one step *back*, and then the check mark was a lie. Now a goal knows how far
the mission is, and only a step forward counts.

This was found by reading the code after everything worked and all tests were green. So was a hole in the
workshop: while the shards were flying, somebody could buy a second thing with the same shards, but only with
the keyboard. Reading everything once more is slow and boring, and it pays off every time.

## 118. The same words once are enough

Reality View puts a name tag on things and says how sure we are. While you rode on the golden circle, five tags
lay on top of it: two dream stones, the sunset, "You", and the circle itself. The most beautiful moment of the
game was covered with words.

Three rules fixed it. Two things with the same name share one tag, and the closer one gets it. Whoever is
carried by light only sees the name of that light. And that name stands next to the circle and is short: "This
planet's orbit" instead of "Its orbit: almost a perfect circle".

All tests and robots were happy with the old version. It was found while taking pictures for the README, because
somebody had to look at it and think "would I show this to anybody?"

## 119. A robot that reads along

On the star map, the sign "Next stop" lay on top of the line "2 of 9 missions". Everybody would have seen it,
because it happens at the third planet, and it stays there. But 2,600 tests and five robots had nothing to say
about it. They only notice what they were told to look for, and nobody had told them to look at the picture.

Now every robot has a watcher. Twice a second, it measures where every word on the screen is. If two texts lie on
top of each other for longer than a moment, or if one sticks out of the picture, the robot says so at the end
(`tools/playtest/wordWatch.ts`). One test checks the watcher itself: it puts two texts on top of each other, and
the watcher has to find them. A test that cannot fail is worth nothing.

What changed because of it:

- The line with all missions and discoveries stands below the logbook button. The upper middle belongs to the goal.
- When a new goal appears in the middle of the map, the names of the planets wait until it has moved away.

## 120. Version 2.0.0

The word "beta" is gone from the title, the page, the program and the documents. That is only a word: whether
the game is ready is decided by people who play it, and blob decides when it goes online.

## 121. Her name is Lima

blob gave her a new name on 1 January 2027. It was changed everywhere: in the story, the menus, the code and the
documents. Only one word in the saved game still has the old one (`met-mira` in `src/logic/save.ts`). Nobody ever
sees it, and if we changed it, everybody who has already found her would have to find her again.

## 122. Somebody really lived here

blob asked for a game in which everything belongs together and nothing feels out of place. So we watched one whole
playthrough in pictures, from the first screen to the credits. Two things were missing.

**Lima only existed as text.** You look for her on nine planets, and there was not a single trace of her. Now each
planet has one of her camps (`src/data/camps.ts`): a rug, a kettle, a lamp, and *two* cushions. You sit down on one of
them, nine times, next to an empty one. At the end, it is not empty any more. That is the whole idea, and nobody in
the game ever explains it.

**The clues always said "somebody".** Somebody left a cake in the snow, somebody brought a toy volcano, a painter was
here. It was never said who. Now the explorer finds out, one thought at a time, that it was Lima every time.

- At a camp nothing can hurt you, and nobody hunts there. In an escape, or while something melts in your hands, you
  cannot sit down.
- The small animals are not shy while you drink tea. They come closer.
- There is no new box on the screen and no counter. The camp shows the same small sign as everything that is new.
- On TRAPPIST-1 h and b there is probably no air. So her footprints are still there after forty years, just like the
  ones on our Moon. On the other planets, the wind has taken them.
- You drink through a straw, because there is a helmet in the way.

**Why:** blob's biggest complaint was that the game has no purpose, and that we should change what the player does, and
not the words. Sitting down next to an empty place says more than another message.

## 123. Inside of her ship

The most important moment of the game used to be two tiny ships in front of a black circle, and a text. Now you go in.
Her room is one picture with a round hole (`src/art/camp/cabin.ts`). Behind the hole is the same sky as before, only
smaller. So the view can go right through the window afterwards, without a cut.

Whatever you found at her camps goes on her shelf, one thing after the other. Without any of them, the scene still works,
and nobody says that you missed something. Then you sit down, and the game waits until *you* want to go on.

Whoever lands on a planet after that finds Lima at the camp, on her own cushion.

## 124. A song that waits for an answer

The nine lights always had nine notes. Now they are the beginning of a real piece (`src/audio/music/pieces/tea.ts`).
At the camps, one instrument plays them, and then there are four bars with nothing in them but soft chords. She tries
the first two notes again. Nobody answers. In her ship, the cello does, and its answer is the main theme of the whole
game. It was always the other half of her song.

- Every planet has its own instrument for it. A test checks that the camps stay without an answer, and that the ship
  has one.
- The empty bars were too loud at first: only 2 decibels below the song. We measured that, and now it is 5 to 6.
- When all five stones of a planet sing, they sing the shape of her song. She says so herself: "I sang to myself. And
  something in the dark sang back."
- While she talks, the music steps back a little.

Nobody has listened to any of this yet. It was written, measured and tested, and only a person can say whether it is
beautiful.

## 125. What we found by reading everything again

- After the ending, every flight and every planet still said "Find Lima". Now it says "You found Lima".
- Thoughts got lost while there was something to scan, because the hint about the key was in the way. Now they wait.
- Somebody who switched calm mode on during a cup of tea would have heard her song forever.
- From the window of her ship, you could see her ship.
- A robot kept getting lost on its third planet, and for a while we looked for the mistake in the game. The pictures showed
  the reason: a real controller was plugged into the computer, and it was steering the robot's game too. Robots now
  ignore controllers.
- The Windows program closed itself when a test pressed Enter on the title. The mouse was resting in the middle of the
  screen, the menu opened below it, and the browser reported that as a movement. So "Quit" was chosen, and not "New
  Game". Now only a mouse that really moves can choose a button (`src/logic/realMouse.ts`).

## 126. The opening is one real camera shot

blob said that the old opening feels like a puppet show, and that was true: a small painted ship was pulled along straight
lines in front of a flat picture. Now everything in it is in real space, with a camera that can fly (`src/logic/voyage.ts`).
For every pixel, the graphics card follows a ray and looks what it hits: ground, air, a star, or nothing
(`src/space/opening/voyageGlsl.ts`). So shadows, sizes and edges are right by themselves, as in a photo.

- It is one shot without a cut: a sunrise above TRAPPIST-1 e, her ship right above your head, the way back past all nine
  planets, the dark, one blink, and the rush to it.
- You can look around a little with the mouse.
- The nine planets hang in space one far behind the other. Only from one single place do they look like a spiral, and the
  camera ends exactly there.
- There is no music in the first half minute, only a hum, her engine, nine notes, and the lamps that go out. Then it
  is really silent. The music begins with the name of the game.
- It looks like a photo, and the rest of the game like a picture book. That is on purpose: this is the one part that
  somebody remembers, and not the part that you play.
- With less motion, there are four still pictures with a short darkness between them.

**What a test found:** for one frame, the camera flew straight through TRAPPIST-1 b. Now a test measures the distance to every
planet in every single frame.

## 127. The name of the game comes last

At the end of the opening, there was "Find Lima" in big letters. blob wanted the name of the game there, as a title drop.
Now the sun breaks over the edge of the planet, and GARGANTUA stands in front of it: first only as a hot wire, and then
the light climbs up the letters. They throw real shadows into the haze (`src/space/opening/titleGlsl.ts`). The goal "Find
Lima" is still at the top of the screen while you play.

## 128. Nine lights that wind around nothing

The nine lights used to draw a cup of tea, with straight lines. It was a nice joke, but it looked like a bent wire, and it said
nothing. Now they are a spiral around one dark spot (`src/logic/spiral.ts`). That is what Lima says about them: "All nine
point to the same spot. There is nothing there." In her ship, they wind around the black hole in the window.

It is the same shape everywhere: in the opening, in the sky while she talks, on the title, in the logbook, at the end,
and on the map that she has drawn herself.

**The star map had to move for it.** Her path ran straight through stars, planets and names. But around TRAPPIST-1, she
first flew to the outermost planet and then always one step closer to the star. That is a spiral already. So TRAPPIST-1
went to the left, and the other four stars stand in a ring around her last signal. Now the path is one line that never
crosses itself, and it ends in the dark spot (`src/logic/route.ts`). Tests check that it never touches a star or a wrong
planet. The orbits, their order and the sizes of the planets are still the measured ones. Only the places of the stars in the
picture were always ours.

## 129. Less at once, and time to read

blob played the new version and said: "I feel like there's a lot happening at the same time", and that something could
hurt you while you read. Both were true.

- **The world waits.** While you hold the key to read something or to repair something, time stands still
  (`AdventureRun.isTimeStill`). Only an escape goes on, because otherwise nobody would have to run.
- **Words are safe.** While a message is on the screen that is worth reading, nothing begins to hunt you.
- **A moment to find yourself again.** After any window is closed, nothing can hurt you for 1.6 seconds.
- **One after the other.** At most one creature hunts you at a time. A flare waits for the end of a hunt, and creatures
  stay at home while a flare burns.

## 130. The planets open one after the other

Before, you could fly anywhere at any time. But on every planet, Lima says where she flew next. Somebody who began with the
sixth planet heard the sixth sentence first. Now a planet opens when everything before it is done
(`isOpen` in `src/logic/trip.ts`). The others are dark on the map, with a small lock, and their card says which planet comes
first. When you come back with a finished planet, the light runs along the path and wakes up the next one.

Nobody loses anything: a planet where you have already found or done something stays open.

## 131. Wishlings instead of crawlers

The crawlers came out of the floor and could hurt you almost at once. Dizzy ones were trampolines. blob did not like
either of them, so they are gone.

A **wishling** is a dandelion on two feet. You see it from far away, long before it does anything. If you come close, it
wakes up, holds its breath, and swells for a while with a ring on the ground that shows how far it will reach. Only then
it bursts. And it is always slower than you. A pulse makes it blow all its seeds into the air instead. Then it is your
friend, and stays one, and you can catch a seed and float with it for a while (`src/logic/adventure/wishling.ts`).

So the same key does something nicer now: the pulse turns a danger into a way up. Tests measure that there are always
seconds to react, and that a wishling never sleeps in front of something that you want to read or repair.

## 132. The first time with everything is explained

blob: "the first time I'm trying to face through a wall with the reality view, it tells me to do that. I don't have to
figure it out on my own, at least the first time."

So everything new gets one short lesson at the moment when you need it (`src/data/lessons.ts`). The world stands still and
gets dark, a ring of light shows the new thing, and there are one or two sentences and the key. Pressing that key goes on
and does it right away. Each lesson comes once per saved game. They never come two at a time: after one lesson, there is a
break. Only a danger, or a wall in your way, may be quicker.

The old rule was to show everything in tiny hints at the edge. Those are still there for later.

## 133. Hands that do something

Before, you held a key, a ring filled up, and that was it. Now the explorer has hands (`Hands` in `src/art/astronaut.ts`):

- **Read:** the scanner opens a fan of light, and a bright line looks at the thing from top to bottom. What you find is
  written into a small book. And when you open the logbook, the big window unfolds out of that small book.
- **Repair:** down on one knee, with a wrench and sparks. The parts that you found fly out of the backpack and into the
  machine, one after the other. If you let go too early, they fly back. At the end, light spreads out from the machine.
- **Pick up:** one hand reaches out, and the thing jumps up and lands in the backpack.
- **Turn and pull:** mirrors, levers and bells need both hands. The mirror turns while you hold the key.
- **Touch a stone, send a pulse, switch on Reality View:** each has its own movement.
- **The ship:** you climb out of the hatch after a landing, and hop back in before you leave.
- **Waking up:** first on the knees, and then slowly on both feet. Whoever wants to walk right away gets up faster.

Repairing takes a bit longer than before (2.4 seconds instead of 1.2), so that there is something to see. That is fair,
because nothing can hurt you in that time.

## 134. A first menu with almost nothing in it

The old title was a hill full of friends, with a box of buttons. After the new opening, it looked like a different game.
Now the title is the last picture of the opening: the dark side of a planet, the name as a thin glowing wire, and one row of
quiet words. Nothing else. But it remembers you: for every light that you have lit, a lamp goes on down there, and the
sun comes a bit higher. "Continue" flies away from there.

## 135. A line without corners

In the opening, the line through the nine planets was made of many short pieces, and you could see where they met, above all
when the camera was fast. Now it is a single ribbon (`src/logic/ribbon.ts`) with soft edges. It fades in behind the
camera and not in front of it, and the camera itself flies a softer curve.

## 136. A flight at warp speed

The old trip was a small ship in front of stars that got longer. blob wanted it "much much more immersive and
realistic". Now it is a camera right behind the ship (`src/logic/warp.ts`, `src/space/warp/`):

1. The engine charges, and a thin bubble closes around the ship.
2. The ship tears away into lines of light. A moment later, the camera is pulled after it.
3. The tunnel. Every star is a real point in space that we fly past, and it draws a line because the camera needs a moment for
   each photo. The way is curved, and the ship leans into it. Three suns race past.
4. Everything stops. The planet is only a dot, rushes up at you, and then it is huge.

- Ahead of us, light gets bluer, and behind us redder. That is real. Traveling faster than light is not, and nobody
  knows how it would look.
- It comes before every flight now. If you steer yourself, it ends a bit too far out, where the rocks are.
- Any key skips it. With less motion, there are two still pictures.
- There are only two soft flashes, and a test counts them. Quick flashing can be dangerous for some people.

**What we found:** the graphics card needed 1.6 seconds to get ready for this picture, and the whole game stood still for
that long. Now it gets ready in the background while you look at the map (`src/space/warp/warmUp.ts`).

## 137. The end of a flight is an arrival

blob said that the background looks "a bit off" before the ship reaches the planet, like something that gets squeezed. It
was true. The old sky made its speed lines by pulling the whole picture apart sideways. When the ship stopped, all of it
went back together, like an accordion.

Now the stars stay where they are, and fine dust draws the lines (`src/flight/speedLines.ts`). When the ship slows
down, the lines just get shorter. And the planet does what a real one would do: there is only one number, how far away it
still is, and everything else follows from that (`src/logic/flight/approach.ts`). So it is a dot for a long time, then it
swells faster and faster, and its star ends up right at its edge, where the light breaks over it. The ship swings below
your words into an orbit and becomes a tiny light in front of a huge world. The picture then closes around that light.

## 138. You decide how fast you fly

Before, the rocks always came at the same speed. Now the place of the ship is its throttle: far to the left it
takes its time, and at the right edge it is almost twice as fast (`src/logic/flight/pace.ts`).

- **The view looks ahead.** A fast ship needs to see farther, so the picture moves on by up to 250 pixels. Even at full
  speed, you see a rock one second before you meet it. That is a test.
- **Flares stay fair.** The giants that give you shade stand at a fixed place. So a fast ship brakes harder, and ends up
  behind them just like a slow one. That is a test, too.
- Nobody gets a prize for it. Flying fast is its own reward, and flying slowly is fine.

## 139. Ranger 01

The ship was called "Lima 01". But Lima is the one that we are looking for. Now it says "Ranger 01" on the hull. NASA
gave that name to its first probes that reached the moon.

## 140. One file, and you play

The Windows program used to be a folder with 20 files. Now it is a single `Gargantua.exe`
(`tools/desktop/oneFile.nsi`). The first time, it unpacks itself into your private folder, and after that it starts in a
second. It needs no rights and changes nothing in Windows. The saved game stays in the same place as before.

GitHub builds it, and not our own computer (`.github/workflows/release.yml`). So everybody can see which code is in it.
It becomes a draft first: somebody plays it, and only then it is published.

## 141. The program can update itself, and trusts nobody

"Update" in the menu asks GitHub for the newest release, gets it, and starts the game again with it. A program that
replaces itself is the most dangerous thing in this whole project, so it is very strict (`desktop/updates.ts`):

- It only uses the internet when somebody presses the button. The game itself still has no internet at all. The updater
  has a line of its own, and that line only reaches four addresses of GitHub.
- It only takes one file with one name, from our own project, and never an older version.
- It measures the fingerprint of the file. If one letter of it is different, the file is thrown away.
- The old file is replaced in one step at the very end. So there is a whole game at every moment.
- The page can only ask for an update. It cannot say from where.

In the first minute after a release, the button may still say that it did not work. GitHub remembers its last answer for
60 seconds.

**What is left:** whoever gets into our GitHub account could publish a bad version, and its fingerprint would be right. A paid
signature would help against that. Until then, the account needs two-factor login, and a good password.
