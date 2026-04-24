import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionarLocalesComponent } from './gestionar-locales.component';

describe('GestionarLocalesComponent', () => {
  let component: GestionarLocalesComponent;
  let fixture: ComponentFixture<GestionarLocalesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionarLocalesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionarLocalesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
