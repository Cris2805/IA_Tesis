import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegistroNuevoPersonalComponent } from './registro-nuevo-personal.component';

describe('RegistroNuevoPersonalComponent', () => {
  let component: RegistroNuevoPersonalComponent;
  let fixture: ComponentFixture<RegistroNuevoPersonalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroNuevoPersonalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(RegistroNuevoPersonalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
