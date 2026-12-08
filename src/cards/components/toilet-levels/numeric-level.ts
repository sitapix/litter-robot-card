import type { EntityState } from '@type/entity';

/**
 * Parses a finite percentage (or level) from an entity state string for gauge display.
 */
export function numericLevelFromEntityState(
  state: EntityState | undefined,
  fallback = 0,
): number {
  const level = Number.parseFloat(state?.state ?? '');
  return Number.isFinite(level) ? level : fallback;
}
