import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReporteAlimentacionComponent } from './reporte-alimentacion.component';

describe('ReporteAlimentacionComponent', () => {
  let component: ReporteAlimentacionComponent;
  let fixture: ComponentFixture<ReporteAlimentacionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReporteAlimentacionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReporteAlimentacionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
