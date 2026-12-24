/** Things that can be put inside an element. Empty values are skipped. */
type Child = Node | string | null | undefined | false;

interface ElementOptions {
  className?: string;
  text?: string;
  attributes?: Record<string, string>;
  onClick?: () => void;
}

/**
 * Make one HTML element, with its text, settings and children.
 *
 * Text always goes in as plain text and never as HTML. That way no text can
 * ever turn into code on the page, which is a common security hole.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    element.setAttribute(name, value);
  }
  if (options.onClick) element.addEventListener('click', options.onClick);
  for (const child of children) {
    if (child) element.append(child);
  }
  return element;
}

/** A normal clickable button. */
export function button(text: string, onClick: () => void, className = 'button'): HTMLButtonElement {
  return el('button', { className, text, onClick, attributes: { type: 'button' } });
}
