import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActiveOutbreak } from '../../models/outbreak.model';
import { OutbreakAlertBanner } from './outbreak-alert-banner';

const sampleOutbreak: ActiveOutbreak = {
  id: 'outbreak-1',
  conditionCode: 'powdery_mildew',
  conditionName: 'Oídio',
  conditionKind: 'fungal',
  localityName: 'Palermo',
  provinceName: 'CABA',
  affectedUsersCount: 3,
  casesCount: 4,
  primarySpeciesName: 'Tomate',
  weatherContext: '23 °C, 84 % humedad',
  detectedAt: '2026-11-20T12:00:00Z',
  lastCaseAt: '2026-11-21T10:00:00Z',
  expiresAt: '2026-12-05T10:00:00Z',
  preventiveTips: ['Regá directo al sustrato sin mojar las hojas.'],
  exposedPlants: [
    { plantId: 'plant-1', plantName: 'Tomate cherry', exactSpeciesMatch: true },
    { plantId: 'plant-2', plantName: 'Albahaca', exactSpeciesMatch: false },
  ],
};

describe('OutbreakAlertBanner', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OutbreakAlertBanner],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders nothing when outbreaks list is empty', () => {
    const fixture = TestBed.createComponent(OutbreakAlertBanner);
    fixture.componentRef.setInput('outbreaks', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.outbreak-section')).toBeNull();
  });

  it('renders anonymous outbreak details, exposed plant links and preventive tips', () => {
    const fixture = TestBed.createComponent(OutbreakAlertBanner);
    fixture.componentRef.setInput('outbreaks', [sampleOutbreak]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('.plant-chip'),
    ) as HTMLAnchorElement[];

    expect(text).toContain('Posible foco de Oídio en Palermo');
    expect(text).toContain('3 jardines reportaron');
    expect(text).toContain('23 °C, 84 % humedad');
    expect(text).toContain('Regá directo al sustrato sin mojar las hojas.');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/ficha/plant-1');
    expect(links[0].textContent).toContain('misma especie');
  });

  it('toggles preventive tips in compact mode', () => {
    const fixture = TestBed.createComponent(OutbreakAlertBanner);
    fixture.componentRef.setInput('outbreaks', [sampleOutbreak]);
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.outbreak-tips-list')).toBeNull();

    const toggle = fixture.nativeElement.querySelector('.outbreak-tips-toggle') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.outbreak-tips-list')).not.toBeNull();
  });
});
