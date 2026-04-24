import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoRiesgoComponent } from './listado-riesgo.component';

describe('ListadoRiesgoComponent', () => {
  let component: ListadoRiesgoComponent;
  let fixture: ComponentFixture<ListadoRiesgoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoRiesgoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListadoRiesgoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
