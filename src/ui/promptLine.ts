import type { Prompt } from '../logic/prompts';
import { el } from './dom';

/** One short hint near the bottom of the picture, such as "E  Hold to scan". */
export class PromptLine {
  readonly element = el('p', { className: 'hud-box hud__prompt', attributes: { role: 'status' } });
  /** Undefined until the first call, so that even "no hint" is really set once. */
  private shown: string | undefined;

  /** Null for none. Fine to call every frame. */
  set(content: Prompt | null): void {
    const next = content ? `${content.keys.join(' ')} ${content.text}` : '';
    if (next === this.shown) return;
    this.shown = next;
    this.element.hidden = content === null;
    this.element.replaceChildren(
      ...(content ? [...content.keys.map((key) => el('kbd', { text: key })), content.text] : []),
    );
  }
}
