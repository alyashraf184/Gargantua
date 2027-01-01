# Add a planet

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
   Animals, grass, footprints and giants on the horizon come by themselves. They belong to the `terrain`.
   If you want paths of light to ride on in Reality View, add `lightPaths` to the layout: an `orbit`, a
   `flare` or a `transit`, each with a place, a size and a source. So far, only TRAPPIST-1 e has them.
8. **Make it dangerous**, if you like. Copy a file in `src/data/adventures/` for the
   creatures, the shards, the mission and the words on its map card (`brief`), and one in
   `src/data/flights/` for the way there. Add each of them to the `index.ts` next to it.
   A wishling can say where it sleeps (`sleeps`), so that nobody wakes it up by reading something. A step with a
   machine can say what the hands do (`hands`): `repair` it, `pull` it, or `read` it.

9. **Give it a part of the story.** Every planet has one message of Lima (`src/data/story.ts`),
   one note of her song (`src/data/song.ts`) and one light (`LIGHTS` in `src/logic/spiral.ts`, and
   `WORLD_COUNT` in `src/space/opening/voyageGlsl.ts` for the opening).
   The message before it has to say that she flew on to your planet. All of them follow the
   `visitOrder`. Some texts also count to nine, for example in `OPENING` and `MEETING`.
   On the star map, a new planet finds a free place by itself. If you want to choose it, write an angle for it into
   `angles` in `src/data/systems.ts`. A test tells you if the way of Lima then runs through a star.

The words of a mission are short, because they are read while running. If the things to find should
not simply lie there, choose a `way` for them. All of them are listed under `ItemWay` in
`src/data/adventure.ts`.

Then run `npm test`. It tells you if a tag or a source is missing, if an id is
used twice, if a target cannot be reached, if a spot would trap the player, or if the
mission is too hard for the robots. The star map, the landing, the logbook and the ending
pick up the new planet on their own.

A new kind of landscape or a new picture for a target does need code. Copy a file
in `src/art/worlds/` or `src/art/targets/` and add it to the `index.ts` next to it. A new landscape also
needs its own animals (`src/art/life/wildlife.ts`), plants (`src/art/life/tufts.ts`) and giants
(`src/art/life/farLife.ts`). TypeScript marks every list where it is still missing.
