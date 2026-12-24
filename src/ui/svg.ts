const SVG = 'http://www.w3.org/2000/svg';

/** Make one SVG element. SVG is a way to describe a drawing with text. */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
  ...children: Node[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  element.append(...children);
  return element;
}

/** A drawing that is only decoration, so screen readers skip it. */
export function picture(viewBox: string, className: string, ...children: Node[]): SVGSVGElement {
  return svg('svg', { viewBox, class: className, 'aria-hidden': 'true' }, ...children);
}
