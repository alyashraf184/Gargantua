import type { Prompt } from './prompts';

/** How long a lesson stays, how long it waits before it comes again, and how often it comes. */
export const LESSON = { showSeconds: 9, waitSeconds: 40, times: 3 } as const;

interface Shown {
  /** Seconds on the screen so far, this time. */
  seconds: number;
  times: number;
  /** Seconds until it may come again. */
  wait: number;
}

/** Makes sure that a hint which only teaches something does not stay forever. */
export class PromptPacer {
  private readonly lessons = new Map<string, Shown>();

  /** @returns what should really be on the screen. */
  pace(prompt: Prompt | null, seconds: number): Prompt | null {
    for (const lesson of this.lessons.values()) lesson.wait = Math.max(0, lesson.wait - seconds);
    if (!prompt?.isLesson) return prompt;
    const lesson = this.lessons.get(prompt.text) ?? { seconds: 0, times: 0, wait: 0 };
    this.lessons.set(prompt.text, lesson);
    if (lesson.wait > 0 || lesson.times >= LESSON.times) return null;
    lesson.seconds += seconds;
    if (lesson.seconds < LESSON.showSeconds) return prompt;
    lesson.seconds = 0;
    lesson.times++;
    lesson.wait = LESSON.waitSeconds;
    return null;
  }
}
