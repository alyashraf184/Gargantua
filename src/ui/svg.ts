const SVG = 'http://www.w3.org/2000/svg';

/**
 * What an element can be made with. There is no "style" on purpose: the security rules of
 * the finished game block it (see vite.config.ts), but on the dev server it would work, so
 * nobody would notice. Use `element.style` instead. That is always allowed.
 */
export type Attributes<Value = string | number> = Record<string, Value> & { style?: never };

/** Make one SVG element. SVG is a way to describe a drawing with text. */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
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
