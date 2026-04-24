import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumenntosComponent } from './documenntos.component';

describe('DocumenntosComponent', () => {
  let component: DocumenntosComponent;
  let fixture: ComponentFixture<DocumenntosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumenntosComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DocumenntosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
