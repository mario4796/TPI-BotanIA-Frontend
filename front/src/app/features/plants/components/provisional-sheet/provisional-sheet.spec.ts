import { ComponentFixture, TestBed } from '@angular/core/testing';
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
});
