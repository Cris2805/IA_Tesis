import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistorialEmpresaComponent } from './historial-empresa.component';

describe('HistorialEmpresaComponent', () => {
  let component: HistorialEmpresaComponent;
  let fixture: ComponentFixture<HistorialEmpresaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialEmpresaComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(HistorialEmpresaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
