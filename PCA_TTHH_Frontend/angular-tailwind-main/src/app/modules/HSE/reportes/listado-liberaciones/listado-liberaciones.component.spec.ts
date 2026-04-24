import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoLiberacionesComponent } from './listado-liberaciones.component';

describe('ListadoLiberacionesComponent', () => {
  let component: ListadoLiberacionesComponent;
  let fixture: ComponentFixture<ListadoLiberacionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoLiberacionesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListadoLiberacionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
