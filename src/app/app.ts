import { Component } from '@angular/core';
import { Componentes } from './componentes/componentes';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [Componentes],
  templateUrl: './app.html',
  styleUrl: './app.css'
})

export class App {}