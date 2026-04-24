import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManualesUsuarioComponent } from './manuales-usuario.component';

describe('ManualesUsuarioComponent', () => {
  let component: ManualesUsuarioComponent;
  let fixture: ComponentFixture<ManualesUsuarioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManualesUsuarioComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ManualesUsuarioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
