import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListadoEvaluacionComponent } from './listado-evaluacion.component';

describe('ListadoEvaluacionComponent', () => {
  let component: ListadoEvaluacionComponent;
  let fixture: ComponentFixture<ListadoEvaluacionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoEvaluacionComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListadoEvaluacionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
