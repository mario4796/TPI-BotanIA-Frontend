import { Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DeviceMockStore } from './device-mock.store';

type BarcodeDetectorInstance = {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
};

type BarcodeDetectorConstructor = new (options: { formats: string[] }) => BarcodeDetectorInstance;

@Component({
  selector: 'app-device-setup',
  imports: [FormsModule, RouterLink],
  templateUrl: './device-setup.html',
  styleUrl: './device-setup.css',
})
export class DeviceSetup implements OnDestroy {
  private readonly store = inject(DeviceMockStore);
  private readonly router = inject(Router);
  readonly step = signal(1);
  readonly checking = signal(false);
  readonly helpOpen = signal(false);
  readonly helpKind = signal<'process' | 'code'>('process');
  readonly scannerOpen = signal(false);
  readonly scannerState = signal<'requesting' | 'scanning' | 'success' | 'error'>('requesting');
  readonly scannerMessage = signal('Preparando la cámara…');
  @ViewChild('scannerVideo') private scannerVideo?: ElementRef<HTMLVideoElement>;
  private cameraStream?: MediaStream;
  private scanFrame?: number;
  code = 'M4PL-82QX';
  name = 'Sensor de la cocina';
  plant = 'Albahaca dulce';
  location = 'Cocina';

  openHelp(kind: 'process' | 'code'): void {
    this.helpKind.set(kind);
    this.helpOpen.set(true);
  }

  openScanner(): void {
    this.helpOpen.set(false);
    this.scannerState.set('requesting');
    this.scannerMessage.set('Preparando la cámara…');
    this.scannerOpen.set(true);
    window.setTimeout(() => void this.startCamera());
  }

  closeScanner(): void {
    if (this.scanFrame !== undefined) {
      cancelAnimationFrame(this.scanFrame);
      this.scanFrame = undefined;
    }
    this.cameraStream?.getTracks().forEach((track) => track.stop());
    this.cameraStream = undefined;
    this.scannerOpen.set(false);
  }

  ngOnDestroy(): void {
    this.closeScanner();
  }

  private async startCamera(): Promise<void> {
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor })
      .BarcodeDetector;
    if (!Detector) {
      this.scannerState.set('error');
      this.scannerMessage.set(
        'Este navegador no permite leer QR desde la cámara. Probá con Chrome en Android o ingresá el código manualmente.',
      );
      return;
    }

    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      const video = this.scannerVideo?.nativeElement;
      if (!video || !this.scannerOpen()) {
        this.closeScanner();
        return;
      }
      video.srcObject = this.cameraStream;
      await video.play();
      this.scannerState.set('scanning');
      this.scannerMessage.set('Apuntá al QR y mantenelo dentro del recuadro.');
      this.detectQr(new Detector({ formats: ['qr_code'] }), video);
    } catch (error) {
      this.scannerState.set('error');
      this.scannerMessage.set(
        error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'No pudimos acceder a la cámara. Habilitá el permiso en el navegador e intentá nuevamente.'
          : 'No encontramos una cámara disponible. Podés ingresar el código manualmente.',
      );
    }
  }

  private detectQr(detector: BarcodeDetectorInstance, video: HTMLVideoElement): void {
    let detecting = false;
    const scan = async (): Promise<void> => {
      if (!this.scannerOpen() || this.scannerState() !== 'scanning') return;
      if (!detecting && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        detecting = true;
        try {
          const [result] = await detector.detect(video);
          if (result?.rawValue) {
            this.code = this.extractPairingCode(result.rawValue);
            this.scannerState.set('success');
            this.scannerMessage.set(`Código ${this.code} detectado correctamente.`);
            window.setTimeout(() => this.closeScanner(), 900);
            return;
          }
        } catch {
          // Algunos cuadros pueden no ser procesables mientras la cámara ajusta el enfoque.
        } finally {
          detecting = false;
        }
      }
      this.scanFrame = requestAnimationFrame(() => void scan());
    };
    void scan();
  }

  private extractPairingCode(value: string): string {
    const match = value.toUpperCase().match(/[A-Z0-9]{4}-[A-Z0-9]{4}/);
    return match?.[0] ?? value.trim();
  }

  next(): void {
    if (this.step() === 3) {
      this.checking.set(true);
      window.setTimeout(() => {
        this.checking.set(false);
        this.step.set(4);
      }, 1200);
      return;
    }
    this.step.update((value) => Math.min(value + 1, 4));
  }

  back(): void {
    this.step.update((value) => Math.max(value - 1, 1));
  }

  finish(): void {
    const id = 'BT-M4PL';
    this.store.add({
      id,
      name: this.name,
      plant: this.plant,
      location: this.location,
      image: '/plants/Albahaca%20Dulce.jpg',
      status: 'online',
      irrigationMode: 'manual',
      soilMoisture: 64,
      luminosity: 67,
      temperature: 23.6,
      reservoir: 90,
      lastSeen: 'Ahora',
      wifiQuality: 'Buena',
      firmware: '1.0.0-demo',
      automaticThreshold: 35,
    });
    void this.router.navigate(['/dispositivos', id]);
  }
}
