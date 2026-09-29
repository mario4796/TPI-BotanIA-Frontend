import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-select-method',
  imports: [FormsModule, RouterLink],
  templateUrl: './select-method.html',
  styleUrl: './select-method.css',
})
export class SelectMethod {
  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);

  // Formulario manual
  commonName = '';
  location = 'Living / Luz indirecta';

  readonly locationOptions = [
    'Living / Luz indirecta',
    'Balcón / Sol pleno',
    'Dormitorio / Luz media',
    'Jardín / Exterior',
    'Cocina / Ventana este',
    'Galería / Sombra exterior',
  ];

  constructor(private readonly router: Router) {}

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    if (!file.type.startsWith('image/')) {
      return;
    }
    this.selectedFile.set(file);

    const reader = new FileReader();
    reader.onload = () => {
      this.previewUrl.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  clearFile(event: Event): void {
    event.stopPropagation();
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  onAnalyzeWithAi(): void {
    // Si seleccionó archivo o directo, navega al creador simulando análisis IA
    this.router.navigate(['/plantas/crear'], {
      queryParams: {
        metodo: 'ia',
        nombre: this.selectedFile()?.name ?? 'Monstera deliciosa',
      },
    });
  }

  onCompleteManual(): void {
    this.router.navigate(['/plantas/crear'], {
      queryParams: {
        metodo: 'manual',
        nombre: this.commonName || 'Monstera deliciosa',
        ubicacion: this.location,
      },
    });
  }
}
