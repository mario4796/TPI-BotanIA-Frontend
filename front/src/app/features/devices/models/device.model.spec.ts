import { DeviceReading, displayStatus, sensorValue, sensorIssues } from './device.model';
import { fixtureDevice } from './device.fixture';
import { historySeries } from './device-history';

describe('device presentation', () => {
  it('keeps a valid zero reading instead of replacing it with missing data', () =>
    expect(sensorValue(fixtureDevice(), 'soil_moisture')).toBe(0));
  it('does not show a previous value as current when the latest channel is unavailable', () => {
    const device = fixtureDevice();
    device.sensors[0].available = false;
    device.sensors[0].value = 80;
    expect(sensorValue(device, 'soil_moisture')).toBeNull();
  });
  it('does not show invalid measurements as valid readings', () => {
    const device = fixtureDevice();
    device.sensors[0].quality = 'invalid';
    expect(sensorValue(device, 'soil_moisture')).toBeNull();
  });
  it('distinguishes a new device without readings from an offline device', () => {
    expect(
      displayStatus(fixtureDevice({ status: 'provisioning', lastSeenAt: null }), Date.now()),
    ).toBe('provisioning');
    expect(
      displayStatus(
        fixtureDevice({ lastSeenAt: new Date(Date.now() - 120000).toISOString() }),
        Date.now(),
      ),
    ).toBe('offline');
  });
});
describe('real reading history', () => {
  const reading = (id: number, at: string, value: number): DeviceReading => ({
    id,
    sensorId: 'soil',
    sensorKey: 'soil_moisture',
    unit: '%',
    observedAt: at,
    receivedAt: at,
    value,
    quality: 'valid',
  });
  it('orders by observation time and leaves a gap for an outage', () => {
    const chart = historySeries(
      [
        reading(3, '2026-10-27T12:10:00Z', 40),
        reading(1, '2026-10-27T12:00:00Z', 0),
        reading(2, '2026-10-27T12:00:15Z', 5),
      ],
      '%',
    );
    expect(chart.min).toBe(0);
    expect(chart.max).toBe(40);
    expect(chart.segments.length).toBe(2);
    expect(chart.first).toBe('2026-10-27T12:00:00Z');
  });
  it('keeps real time spacing, extrema and breaks the line at invalid readings', () => {
    const chart = historySeries(
      [
        reading(1, '2026-10-27T12:00:00Z', 0),
        { ...reading(2, '2026-10-27T12:00:15Z', 50), quality: 'invalid' as const },
        reading(3, '2026-10-27T12:00:30Z', 100),
      ],
      '%',
    );
    expect(chart.segments.length).toBe(2);
    expect(chart.marks[1].x - chart.marks[0].x).toBe(30000);
    expect(chart.min).toBe(0);
    expect(chart.max).toBe(100);
  });
  it('excludes invalid values from the chart and its minimum and maximum', () => {
    const invalid = { ...reading(2, '2026-10-27T12:00:15Z', -100), quality: 'invalid' as const };
    const chart = historySeries([reading(1, '2026-10-27T12:00:00Z', 30), invalid], '%');
    expect(chart.min).toBe(30);
    expect(chart.marks.length).toBe(1);
  });
});

describe('sensor warnings', () => {
  it('reports both missing AHT channels on an otherwise connected device and clears on recovery', () => {
    const device = fixtureDevice();
    const base = device.sensors[0];
    device.sensors.push(
      { ...base, id: 't', sensorKey: 'temperature', available: false, value: 22 },
      { ...base, id: 'h', sensorKey: 'air_humidity', available: false, value: 50 },
    );
    expect(sensorIssues(device, Date.now())).toEqual(['Temperatura', 'Humedad ambiente']);
    device.sensors.forEach((sensor) => (sensor.available = true));
    expect(sensorIssues(device, Date.now())).toEqual([]);
  });
  it('does not diagnose disconnected sensors from stale or first-time data', () => {
    const device = fixtureDevice();
    device.sensors[0].available = false;
    expect(sensorIssues({ ...device, status: 'provisioning' }, Date.now())).toEqual([]);
    expect(
      sensorIssues(
        { ...device, lastSeenAt: new Date(Date.now() - 120000).toISOString() },
        Date.now(),
      ),
    ).toEqual([]);
  });
  it('reports invalid readings but ignores a disabled sensor', () => {
    const device = fixtureDevice();
    device.sensors[0].sensorKey = 'temperature';
    device.sensors[0].quality = 'invalid';
    expect(sensorIssues(device, Date.now())).toEqual(['Temperatura']);
    device.sensors[0].enabled = false;
    expect(sensorIssues(device, Date.now())).toEqual([]);
  });
});
