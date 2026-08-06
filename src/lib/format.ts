export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDuration(value: string): string {
  const [hours, minutes] = value.split(':');
  if (hours === undefined || minutes === undefined) return value;
  const parts = [];
  if (Number(hours) > 0) parts.push(`${Number(hours)}h`);
  if (Number(minutes) > 0) parts.push(`${Number(minutes)}m`);
  return parts.length > 0 ? parts.join(' ') : '0m';
}

export function isoToDatetimeLocal(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(value);
  if (match) return match[1];
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Volume is reps x kg, so it gets large fast. Compact it past 1000. */
export function formatVolume(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 kg';
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}t`;
  return `${Math.round(value)} kg`;
}

/** "3 × 10 @ 60kg" when every set matches, otherwise lists each set. */
export function summariseSets(
  sets: { repetitions: number; weight: number; isWarmup: boolean }[],
): string {
  const working = sets.filter((set) => !set.isWarmup);
  if (working.length === 0) return '—';

  const first = working[0];
  const uniform = working.every(
    (set) => set.repetitions === first.repetitions && set.weight === first.weight,
  );

  if (uniform) {
    return first.weight > 0
      ? `${working.length} × ${first.repetitions} @ ${first.weight}kg`
      : `${working.length} × ${first.repetitions}`;
  }

  return working
    .map((set) => (set.weight > 0 ? `${set.repetitions}@${set.weight}` : `${set.repetitions}`))
    .join(', ');
}

export function durationToHoursMinutes(value: string): { hours: number; minutes: number } {
  const [hours, minutes] = value.split(':');
  return { hours: Number(hours) || 0, minutes: Number(minutes) || 0 };
}
