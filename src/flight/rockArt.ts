import type Phaser from 'phaser';
import { Agate } from '../art/agate';
import { areaAround } from '../art/field';
import { DEPTH, type PictureKit } from '../art/kit';
import { drawWireStone, paintStone } from '../art/land';
import { Random } from '../art/random';
import { VIEW } from '../config/tuning';
import type { RockSize } from '../data/flight';
import type { Point } from '../logic/lens';
import { rockAt } from '../logic/flight/course';
import type { Rock } from '../logic/flight/rockField';
import type { FlightLook } from './looks';
import { makeRound } from './roundness';

/** The rocks share a few pictures, each painted with this radius. */
const PICTURES: Readonly<Record<RockSize, { count: number; radius: number }>> = {
  small: { count: 6, radius: 16 },
  medium: { count: 6, radius: 30 },
  large: { count: 6, radius: 54 },
  giant: { count: 2, radius: 111 },
};

/** They turn this far while they cross the screen, in radians. More, and their light would look wrong. */
const TURNS = 0.5;

interface RockPicture {
  painted: string;
  wire: string;
}

interface Drawn {
  rock: Rock;
  images: readonly Phaser.GameObjects.Image[];
  scale: number;
  /** Which way it turns, and how fast. */
  spin: number;
  isShown: boolean;
}

/** All rocks of a flight, painted and as wireframes. */
export class RockArt {
  /** Pictures of small rocks, also for crumbs and for the far background. */
  readonly crumbs: readonly string[];
  private readonly drawn: readonly Drawn[];

  constructor(
    private readonly kit: PictureKit,
    rocks: readonly Rock[],
    look: Pick<FlightLook, 'rock' | 'night'>,
  ) {
    const agate = new Agate(look.rock);
    const random = new Random(`${look.rock.seed} shapes`);
    const paint = (size: RockSize): RockPicture[] => {
      const { count, radius } = PICTURES[size];
      return Array.from({ length: count }, () => paintRock(kit, agate, random, radius, look.night));
    };
    const pictures = { small: paint('small'), medium: paint('medium'), large: paint('large'), giant: paint('giant') };
    this.crumbs = pictures.small.map(({ painted }) => painted);
    this.drawn = rocks.map((rock) => {
      const { size, radius, look: number } = rock.plan;
      const choice = pictures[size];
      const { painted, wire } = choice[Math.floor(number * choice.length)];
      const { scene, stage } = kit;
      return {
        rock,
        images: [
          stage.addPainted(scene.add.image(0, 0, painted).setVisible(false), DEPTH.land),
          stage.addHonest(scene.add.image(0, 0, wire).setVisible(false), DEPTH.land),
        ],
        scale: radius / PICTURES[size].radius,
        spin: (number * 97) % 1 < 0.5 ? -TURNS : TURNS,
        isShown: false,
      };
    });
  }

  /**
   * @param distance how far the ship has come
   * @param scrollX left edge of the view
   * @param lead seconds since the last tick of the rules
   */
  update(distance: number, scrollX: number, lead: number): void {
    const isStill = this.kit.isStill();
    for (const it of this.drawn) {
      const { plan, push, isBroken } = it.rock;
      const x = plan.x + push.x + push.vx * lead;
      const room = plan.radius * 1.25;
      const isInView = !isBroken && x > scrollX - room && x < scrollX + VIEW.width + room;
      if (isInView !== it.isShown) {
        it.isShown = isInView;
        for (const image of it.images) image.setVisible(isInView);
      }
      if (!isInView) continue;
      const y = rockAt(plan, distance).y + push.y + push.vy * lead;
      const along = (x - scrollX) / VIEW.width - 0.5;
      // Small ones tumble more than big ones.
      const turn = isStill ? 0 : (along * it.spin) / Math.sqrt(it.scale * PICTURES[plan.size].radius * 0.04);
      for (const image of it.images) image.setPosition(x, y).setRotation(turn).setScale(it.scale);
    }
  }
}

function paintRock(kit: PictureKit, agate: Agate, random: Random, radius: number, night: number): RockPicture {
  // Every rock is cut out of another corner of the same big stone.
  const middle = { x: random.between(0, 4_000), y: random.between(0, 2_000) };
  const points = floatingRock(random, middle, radius);
  // The same room on all sides, so that the middle of the picture is the middle of the rock.
  const around = areaAround(points, 6);
  const half = Math.ceil(
    Math.max(
      middle.x - around.x,
      middle.y - around.y,
      around.x + around.width - middle.x,
      around.y + around.height - middle.y,
    ),
  );
  const area = { x: middle.x - half, y: middle.y - half, width: half * 2, height: half * 2 };
  const paintSlice = paintStone(agate, points, area);
  return {
    painted: kit.pictures.paint(area.width, area.height, (context) => {
      paintSlice(context);
      makeRound(context, half, radius, night);
    }),
    wire: kit.pictures.paint(area.width, area.height, (context) => {
      context.translate(-area.x, -area.y);
      drawWireStone(context, points);
    }),
  };
}

/** A lumpy ball. It never looks smaller than what really hurts. */
function floatingRock(random: Random, { x, y }: Point, radius: number): Point[] {
  const corners = Math.round(11 + radius / 7);
  const [first, second] = [random.between(0, 6.3), random.between(0, 6.3)];
  return Array.from({ length: corners }, (_, i) => {
    const angle = ((i + random.between(-0.25, 0.25)) / corners) * Math.PI * 2;
    const lumps = 0.06 * Math.sin(angle * 2 + first) + 0.045 * Math.sin(angle * 3 + second);
    const reach = radius * (1 + lumps + random.between(-0.03, 0.035));
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
  });
}
