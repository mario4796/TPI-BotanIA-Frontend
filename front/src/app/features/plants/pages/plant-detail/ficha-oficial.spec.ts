import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FichaOficial } from './ficha-oficial';

describe('FichaOficial', () => {
  let component: FichaOficial;
  let fixture: ComponentFixture<FichaOficial>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FichaOficial],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(FichaOficial);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
