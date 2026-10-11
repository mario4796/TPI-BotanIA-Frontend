import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { PlantDetail } from './plant-detail';

describe('PlantDetail', () => {
  let component: PlantDetail;
  let fixture: ComponentFixture<PlantDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlantDetail],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PlantDetail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
