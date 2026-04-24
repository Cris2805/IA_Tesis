import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LlamadosAtencionComponent } from './llamados-atencion.component';

describe('LlamadosAtencionComponent', () => {
  let component: LlamadosAtencionComponent;
  let fixture: ComponentFixture<LlamadosAtencionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LlamadosAtencionComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(LlamadosAtencionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
