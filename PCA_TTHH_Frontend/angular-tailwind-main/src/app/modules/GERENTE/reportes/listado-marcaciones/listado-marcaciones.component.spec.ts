import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoMarcacionesComponent } from './listado-marcaciones.component';

describe('ListadoMarcacionesComponent', () => {
  let component: ListadoMarcacionesComponent;
  let fixture: ComponentFixture<ListadoMarcacionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoMarcacionesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListadoMarcacionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
