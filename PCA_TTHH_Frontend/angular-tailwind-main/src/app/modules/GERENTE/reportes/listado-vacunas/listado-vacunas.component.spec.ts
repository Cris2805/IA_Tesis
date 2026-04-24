import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoVacunasComponent } from './listado-vacunas.component';

describe('ListadoVacunasComponent', () => {
  let component: ListadoVacunasComponent;
  let fixture: ComponentFixture<ListadoVacunasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoVacunasComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListadoVacunasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
