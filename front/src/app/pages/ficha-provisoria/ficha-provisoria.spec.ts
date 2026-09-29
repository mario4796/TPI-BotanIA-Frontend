import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FichaProvisoria } from './ficha-provisoria';

describe('FichaProvisoria', () => {
  let component: FichaProvisoria;
  let fixture: ComponentFixture<FichaProvisoria>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FichaProvisoria],
    }).compileComponents();

    fixture = TestBed.createComponent(FichaProvisoria);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
