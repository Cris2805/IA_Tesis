import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CargasFamiliaresComponent } from './cargas-familiares.component';

describe('CargasFamiliaresComponent', () => {
  let component: CargasFamiliaresComponent;
  let fixture: ComponentFixture<CargasFamiliaresComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CargasFamiliaresComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CargasFamiliaresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
