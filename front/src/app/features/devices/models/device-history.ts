import { DeviceReading } from './device.model';

export function historySeries(readings: DeviceReading[], unit: string) {
  const valid = readings
    .filter(
      (r) =>
        r.quality === 'valid' &&
        Number.isFinite(r.value) &&
        Number.isFinite(Date.parse(r.observedAt)),
    )
    .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt) || a.id - b.id);
  if (!valid.length)
    return {
      segments: [] as string[],
      marks: [] as { x: number; y: number }[],
      first: null as string | null,
      last: null as string | null,
      min: null as number | null,
      max: null as number | null,
      low: 0,
      high: 100,
    };
  const min = Math.min(...valid.map((r) => r.value)),
    max = Math.max(...valid.map((r) => r.value));
  const low = unit === '%' ? 0 : Math.floor(min - 2),
    high = unit === '%' ? 100 : Math.ceil(max + 2);
  const first = valid[0].observedAt,
    last = valid[valid.length - 1].observedAt;
  const start = Date.parse(first),
    span = Math.max(1, Date.parse(last) - start);
  const segments: string[] = [],
    marks: { x: number; y: number }[] = [];
  let points: string[] = [],
    previous = start;
  // Limitar el dibujo, manteniendo la tabla completa y sin completar huecos sin mediciones.
  const stride = Math.max(1, Math.ceil(valid.length / 200));
  valid.forEach((r, index) => {
    const time = Date.parse(r.observedAt);
    if (time - previous > 120000 && points.length) {
      segments.push(points.join(' '));
      points = [];
    }
    previous = time;
    if (index % stride !== 0 && index !== valid.length - 1) return;
    const x = 45 + ((time - start) / span) * 690,
      y = 195 - ((r.value - low) / Math.max(1, high - low)) * 165;
    points.push(`${x},${y}`);
    marks.push({ x, y });
  });
  if (points.length) segments.push(points.join(' '));
  return { segments, marks, first, last, min, max, low, high };
}
