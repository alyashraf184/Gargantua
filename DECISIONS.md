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
playwright-core are only used while developing. Every version is pinned exactly.

**Why:** each package is code written by strangers. Fewer packages means fewer
ways for something bad to get in, and pinned versions mean no surprise updates.
