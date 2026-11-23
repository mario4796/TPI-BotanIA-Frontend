import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';
import { ProvisionalSheet } from './provisional-sheet';

describe('ProvisionalSheet', () => {
  let component: ProvisionalSheet;
  let fixture: ComponentFixture<ProvisionalSheet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProvisionalSheet],
    }).compileComponents();

    fixture = TestBed.createComponent(ProvisionalSheet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the elapsed analysis time when provided', () => {
    fixture.componentRef.setInput('analysisDurationSeconds', 46.2);
    fixture.detectChanges();

    const duration = fixture.nativeElement.querySelector('.analysis-duration');
    expect(duration.textContent).toContain('46.2 s');
  });

  it('emits the AI completion action only when enabled and disables it while completing', () => {
    fixture.componentRef.setInput('showCompleteWithAi', true);
    fixture.detectChanges();
    const completeButton = fixture.nativeElement.querySelector('.btn-secondary') as HTMLButtonElement;
    const complete = vi.spyOn(component.completeWithAi, 'emit');

    expect(completeButton.textContent).toContain('Completar estos datos con IA');
    completeButton.click();
    expect(complete).toHaveBeenCalledOnce();

    fixture.componentRef.setInput('isCompletingWithAi', true);
    fixture.componentRef.setInput('isAnalyzing', true);
    fixture.detectChanges();
    expect(completeButton.disabled).toBe(true);
    expect(completeButton.textContent).toContain('Completando...');
  });

  it('formats the step counter as a zero-padded two-digit value', () => {
    fixture.componentRef.setInput('stepNumber', 3);
    fixture.detectChanges();

    const step = fixture.nativeElement.querySelector('.step-number');
    expect(step.textContent.trim()).toBe('03');
  });

  it('emits the edited plant name when regenerating the sheet', () => {
    fixture.componentRef.setInput('plantName', 'Albahaca');
    fixture.detectChanges();
    const regenerate = vi.spyOn(component.regenerate, 'emit');
    const nameChanged = vi.spyOn(component.nameChanged, 'emit');
    const nameInput = fixture.nativeElement.querySelector('.input-control') as HTMLInputElement;
    nameInput.value = 'Menta';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(nameChanged).toHaveBeenCalledWith('Menta');

    fixture.componentRef.setInput('plantName', 'Menta');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.btn-primary').click();

    expect(regenerate).toHaveBeenCalledWith('Menta');
  });

  it('disables the name field and regeneration button while analyzing', () => {
    fixture.componentRef.setInput('isAnalyzing', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.input-control').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.btn-primary').disabled).toBe(true);
  });

  it('emits corrected species and care data from the review form', () => {
    const result: PlantIdentificationResponse = {
      planta: 'Nombre incorrecto',
      confianza: 'baja',
      advertencias: [],
      habito: null,
      diagnosticoVisual: null,
      fichaPlanta: {
        nombreCientifico: 'Species wrong',
        tipoPlanta: null,
        demandaAgua: 'desconocida',
        luzRecomendada: null,
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: null,
        criterioRiego: null,
      },
    };
    fixture.componentRef.setInput('analysisResult', result);
    fixture.componentRef.setInput('requiresSpeciesConfirmation', true);
    fixture.detectChanges();
    const changed = vi.spyOn(component.resultChanged, 'emit');

    const commonName = fixture.nativeElement.querySelector('#identifiedCommonName') as HTMLInputElement;
    commonName.value = 'Nombre corregido';
    commonName.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const waterDemand = fixture.nativeElement.querySelector('#careWaterDemand') as HTMLSelectElement;
    waterDemand.value = 'baja';
    waterDemand.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const soilHumidity = fixture.nativeElement.querySelector('#careSoilHumidity') as HTMLInputElement;
    soilHumidity.value = 'Dejar secar entre riegos';
    soilHumidity.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const [correctedName, , correctedCare] = changed.mock.calls.map(([value]) => value);
    expect(correctedName?.planta).toBe('Nombre corregido');
    expect(correctedCare?.fichaPlanta.demandaAgua).toBe('baja');
    expect(correctedCare?.fichaPlanta.humedadSueloRecomendada).toBe('Dejar secar entre riegos');
    expect(fixture.nativeElement.querySelector('.card-right .btn-primary').disabled).toBe(true);

    const confirmation = fixture.nativeElement.querySelector('.species-confirmation input') as HTMLInputElement;
    confirmation.checked = true;
    confirmation.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    fixture.componentRef.setInput('speciesConfirmed', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.card-right .btn-primary').disabled).toBe(false);
  });

  it('preserves manual common and scientific names when another field changes', () => {
    fixture.componentRef.setInput('plantName', 'Tomate');
    fixture.componentRef.setInput('scientificName', 'Solanum lycopersicum');
    fixture.detectChanges();

    const changed = vi.spyOn(component.resultChanged, 'emit');
    const plantType = fixture.nativeElement.querySelector('#carePlantType') as HTMLInputElement;
    plantType.value = 'Hortaliza';
    plantType.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const result = changed.mock.lastCall?.[0];
    expect(result?.planta).toBe('Tomate');
    expect(result?.fichaPlanta.nombreCientifico).toBe('Solanum lycopersicum');
    expect(result?.fichaPlanta.tipoPlanta).toBe('Hortaliza');
  });

  it('keeps the scientific name editable without losing it on later care edits', () => {
    fixture.componentRef.setInput('plantName', 'Tomate');
    fixture.componentRef.setInput('scientificName', 'Solanum lycopersicum');
    fixture.detectChanges();

    const changed = vi.spyOn(component.resultChanged, 'emit');
    const scientificName = fixture.nativeElement.querySelector(
      '#identifiedScientificName',
    ) as HTMLInputElement;
    scientificName.value = 'Solanum lycopersicum var. cerasiforme';
    scientificName.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const waterDemand = fixture.nativeElement.querySelector('#careWaterDemand') as HTMLSelectElement;
    waterDemand.value = 'baja';
    waterDemand.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const result = changed.mock.lastCall?.[0];
    expect(result?.fichaPlanta.nombreCientifico).toBe('Solanum lycopersicum var. cerasiforme');
    expect(result?.fichaPlanta.demandaAgua).toBe('baja');
  });

  it('offers to replace the photo when species confidence is not high', () => {
    fixture.componentRef.setInput('analysisResult', {
      planta: 'Posible especie',
      confianza: 'baja',
      advertencias: [],
      habito: null,
      diagnosticoVisual: null,
      fichaPlanta: {
        nombreCientifico: 'Species example',
        tipoPlanta: null,
        demandaAgua: 'desconocida',
        luzRecomendada: null,
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: null,
        criterioRiego: null,
      },
    } satisfies PlantIdentificationResponse);
    fixture.componentRef.setInput('requiresSpeciesConfirmation', true);
    fixture.detectChanges();
    const requestBetterPhoto = vi.spyOn(component.requestBetterPhoto, 'emit');

    const guidance = fixture.nativeElement.querySelector('.photo-guidance');
    expect(guidance.textContent).toContain('buena luz');
    fixture.nativeElement.querySelector('.better-photo-button').click();

    expect(requestBetterPhoto).toHaveBeenCalledOnce();
  });
});
