import { DeviceReading } from './device.model';

export function historySeries(readings: DeviceReading[], unit: string) {
  const ordered = readings
    .filter((r) => Number.isFinite(Date.parse(r.observedAt)))
    .slice()
    .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt) || a.id - b.id);
  const segments: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [];
  let previous: number | null = null;
  let min: number | null = null,
    max: number | null = null;
  for (const reading of ordered) {
    const time = Date.parse(reading.observedAt);
    if (reading.quality !== 'valid' || !Number.isFinite(reading.value)) {
      if (current.length) segments.push(current);
      current = [];
      previous = null;
      continue;
    }
    if (previous !== null && time - previous > 120000 && current.length) {
      segments.push(current);
      current = [];
    }
    current.push({ x: time, y: reading.value });
    min = min === null ? reading.value : Math.min(min, reading.value);
    max = max === null ? reading.value : Math.max(max, reading.value);
    previous = time;
  }
  if (current.length) segments.push(current);
  const marks = segments.flat();
  const valid = ordered.filter((r) => r.quality === 'valid' && Number.isFinite(r.value));
  return {
    segments,
    marks,
    min,
    max,
    first: marks.length ? valid[0].observedAt : null,
    last: marks.length ? valid[valid.length - 1].observedAt : null,
    low: unit === '%' || min === null ? 0 : Math.floor(min - 2),
    high: unit === '%' || max === null ? 100 : Math.ceil(max + 2),
  };
}
