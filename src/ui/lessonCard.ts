import { VIEW } from '../config/tuning';
import { LESSONS, lessonId, type Lesson, type LessonId } from '../data/lessons';
import type { Services } from '../services';
import '../styles/lessonCard.css';
import { button, el } from './dom';
import type { MenuHandle } from './uiLayer';

/** The player may still be pressing keys from walking around. Wait a moment. */
const SETTLE_MS = 420;
const GO_ON = new Set(['KeyE', 'Space', 'Enter', 'NumpadEnter']);

export interface LessonSpot {
  /** On the screen, in pixels of our own. */
  x: number;
  y: number;
  radius: number;
}

/** Has somebody read this before, maybe days ago? */
export const isNewLesson = ({ save }: Services, id: LessonId): boolean => !save.steps.has(lessonId(id));

/** The light around a button or another part of the page. */
export function spotOf(element: HTMLElement): LessonSpot {
  const root = element.closest('#ui')?.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  if (!root) return { x: VIEW.width / 2, y: VIEW.height / 2, radius: 90 };
  const scale = VIEW.width / root.width;
  return {
    x: (box.left + box.width / 2 - root.left) * scale,
    y: (box.top + box.height / 2 - root.top) * scale,
    radius: Math.max(box.width, box.height) * scale * 0.62,
  };
}

/**
 * The world stands still, and everything gets dark except for the one new thing. Below it are two
 * short sentences. There is no box, because it is a part of the picture, as in a film.
 *
 * @param spot what it is about
 * It is remembered right away, so nobody gets the same lesson twice.
 *
 * @param onPress called if somebody tried the key of the lesson right away
 * @param onClose called in any case, after that
 */
export function openLesson(app: Services, id: LessonId, spot: LessonSpot, onPress: () => void = () => {}, onClose: () => void = () => {}): MenuHandle {
  app.save.finishStep(lessonId(id));
  const { title, text, press, keys }: Lesson = LESSONS[id];
  const close = (then?: () => void): void => {
    if (!handle.isOpen) return;
    handle.close();
    app.audio.play('close');
    then?.();
  };
  const cap = (key: string): HTMLElement => el('kbd', { text: key });
  const go = press
    ? button('', () => close(onPress), 'lesson__go')
    : button('', () => close(), 'lesson__go');
  go.append(cap(press?.key ?? 'E'), press?.word ?? 'Go on');

  const screen = el(
    'section',
    {
      className: 'screen lesson',
      attributes: { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    },
    el('div', { className: 'lesson__light', attributes: { 'aria-hidden': 'true' } }),
    el(
      'div',
      { className: 'lesson__words' },
      el('h2', { className: 'lesson__title', text: title }),
      el('p', { className: 'lesson__text', text }),
      el('div', { className: 'lesson__keys' }, ...(keys ? [el('span', { className: 'lesson__show' }, ...keys.map(cap))] : []), go),
    ),
  );
  // Something at the bottom of the picture would be behind the words, so they move to the top.
  screen.classList.toggle('lesson--top', spot.y > 440);
  for (const [name, value] of [['--x', spot.x], ['--y', spot.y], ['--r', spot.radius]] as const) {
    screen.style.setProperty(name, `${Math.round(value)}px`);
  }

  const handle = app.ui.openMenu(screen, {
    settleMs: SETTLE_MS,
    onEscape: () => close(),
    onGone: onClose,
    onKey: (code) => {
      if (press && code === `Key${press.key}`) {
        close(onPress);
        return true;
      }
      if (!GO_ON.has(code)) return false;
      // Enter on the button does what the button says. Every other key only goes on.
      close(press && code.endsWith('Enter') ? onPress : undefined);
      return true;
    },
  });
  app.audio.play('name-appears');
  return handle;
}
