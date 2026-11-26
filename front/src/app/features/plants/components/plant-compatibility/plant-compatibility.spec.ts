import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PlanEntitlementsStore } from '../../../../core/plans/plan-entitlements.store';
import { AuthStore } from '../../../auth/services/auth.store';
import { PlantCompatibilityService } from '../../services/plant-compatibility.service';
import { PlantCompatibility } from './plant-compatibility';

describe('PlantCompatibility', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('muestra aviso de función Premium sin llamar al backend cuando el usuario es gratuito', async () => {
    const compatibilityService = { evaluateByScientificName: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PlantCompatibility],
      providers: [
        { provide: PlantCompatibilityService, useValue: compatibilityService },
        { provide: AuthStore, useValue: { isPremium: signal(false) } },
        { provide: PlanEntitlementsStore, useValue: { isPremium: signal(false), refresh: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantCompatibility);
    fixture.componentInstance.scientificName = 'Ocimum basilicum';
    fixture.componentInstance.locationId = 'loc-1';
    fixture.componentInstance.selectedRoom = 'Balcón';
    fixture.detectChanges();

    expect(compatibilityService.evaluateByScientificName).not.toHaveBeenCalled();
    expect(fixture.componentInstance.blockedByPlan()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Compatibilidad entre plantas disponible en Plan Premium');
    expect(fixture.nativeElement.textContent).toContain('Continuar sin verificar compatibilidad');

    const continueBtn = fixture.nativeElement.querySelector('.primary-action-btn') as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(false);

    const continueSpy = vi.spyOn(fixture.componentInstance.continuar, 'emit');
    fixture.componentInstance.onContinuar();
    expect(continueSpy).toHaveBeenCalledWith('Balcón');
  });

  it('mantiene habilitado el botón de continuar en freemium incluso si no hay ambiente seleccionado aún', async () => {
    const compatibilityService = { evaluateByScientificName: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PlantCompatibility],
      providers: [
        { provide: PlantCompatibilityService, useValue: compatibilityService },
        { provide: AuthStore, useValue: { isPremium: signal(false) } },
        { provide: PlanEntitlementsStore, useValue: { isPremium: signal(false), refresh: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantCompatibility);
    fixture.detectChanges();

    const continueBtn = fixture.nativeElement.querySelector('.primary-action-btn') as HTMLButtonElement;
    expect(continueBtn.disabled).toBe(false);

    const continueSpy = vi.spyOn(fixture.componentInstance.continuar, 'emit');
    continueBtn.click();
    expect(continueSpy).toHaveBeenCalledWith('');
  });

  it('consulta la API cuando el usuario es premium y maneja 403 defensivamente', async () => {
    const compatibilityService = {
      evaluateByScientificName: vi
        .fn()
        .mockReturnValueOnce(of([]))
        .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 403 }))),
    };
    const refreshMock = vi.fn();

    await TestBed.configureTestingModule({
      imports: [PlantCompatibility],
      providers: [
        { provide: PlantCompatibilityService, useValue: compatibilityService },
        { provide: AuthStore, useValue: { isPremium: signal(true) } },
        { provide: PlanEntitlementsStore, useValue: { isPremium: signal(true), refresh: refreshMock } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantCompatibility);
    fixture.componentInstance.scientificName = 'Ocimum basilicum';
    fixture.componentInstance.locationId = 'loc-1';
    fixture.componentInstance.selectedRoom = 'Balcón';
    fixture.detectChanges();

    expect(compatibilityService.evaluateByScientificName).toHaveBeenCalledWith('Ocimum basilicum', 'loc-1');
    expect(fixture.componentInstance.blockedByPlan()).toBe(false);

    fixture.componentInstance.loadCompatibility('Ocimum basilicum');
    expect(fixture.componentInstance.blockedByPlan()).toBe(true);
    expect(fixture.componentInstance.error()).toBe(false);
    expect(refreshMock).toHaveBeenCalled();
  });
});
