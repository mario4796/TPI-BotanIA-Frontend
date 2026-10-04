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
});
