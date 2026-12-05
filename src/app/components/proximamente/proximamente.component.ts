
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-proximamente',
  standalone: true,
  templateUrl: './proximamente.component.html',
  styleUrls: ['./proximamente.component.scss']
})
export class ProximamenteComponent implements OnInit {

  titulo = '';

  constructor(private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.titulo = this.route.snapshot.data['titulo'] ?? '';
  }

}
