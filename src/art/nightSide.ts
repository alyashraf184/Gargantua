import type { Pictures } from './pictures';

const SIZE = 160;

/** The dark side of another planet, which is all we see of it in front of the star. */
export function paintNightSide(pictures: Pictures): string {
  return pictures.paint(SIZE, SIZE, (context) => {
    const middle = SIZE / 2;
    const radius = middle - 2;
    const shade = context.createRadialGradient(middle, middle, 0, middle, middle, radius);
    shade.addColorStop(0, '#241a33');
    shade.addColorStop(0.86, '#2a1c35');
    // A thin line of starlight that comes around the edge.
    shade.addColorStop(1, '#6b3a40');
    context.fillStyle = shade;
    context.beginPath();
    context.arc(middle, middle, radius, 0, Math.PI * 2);
    context.fill();
  });
}
