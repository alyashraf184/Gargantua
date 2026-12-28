import { Random } from '../art/random';
import type { FlightPlan } from '../data/flight';
import { buildCourse, type Course } from '../logic/flight/course';

/** The dice always fall the same way, so everybody flies the same course and can learn it. */
export function courseOf(plan: FlightPlan): Course {
  const random = new Random(plan.title);
  return buildCourse(plan, () => random.next());
}
