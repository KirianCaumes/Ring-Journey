/**
 * Whether the completion celebration overlay should currently be shown. Pure so
 * the trigger condition can be unit-tested independently of the screen.
 */
import { ProgressResult } from './progressEngine';

export function shouldCelebrate(progress: ProgressResult, dismissed: boolean): boolean {
  return progress.isComplete && !dismissed;
}
