import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { PlantRegistrationView } from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';
import { PlantDetail } from './plant-detail';

describe('PlantDetail', () => {
  it('renders the seedling sheet when the backend returns a seedling registration', async () => {
    const registration: PlantRegistrationView = {
      kind: 'seedling',
      data: {
        id: '42b03dae-7750-4f10-8e30-4c521ebf16a0',
        name: 'Tomate brotado',
        scientificName: 'Solanum lycopersicum',
        location: 'Almácigo',
        sproutDate: '2026-10-01',
        image: null,
        moisture: 58,
        acclimationStage: 'true_leaves',
        completedMilestones: [],
        development: {
          cotyledonsUnfolded: false,
          trueLeavesAppeared: false,
          stemHardened: false,
          daysUntilAcclimationComplete: null,
          transplantedAt: null,
        },
        calendario: [],
      },
    };

    await TestBed.configureTestingModule({
      imports: [PlantDetail],
      providers: [
        provideHttpClient(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: registration.data.id })) },
        },
        {
          provide: PlantService,
          useValue: { getPlantRegistration: () => of(registration) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantDetail);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-seedling-sheet')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-seed-sheet')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-plant-sheet')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Tomate brotado');
  });
});
