import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../auth/services/auth.service';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { UserLocation } from '../locations/models/location.model';
import { GeographyService } from '../locations/services/geography.service';
import { LocationContextStore } from '../locations/services/location-context.store';
import { LocationService } from '../locations/services/location.service';
import { PushNotificationService } from '../notifications/services/push-notification.service';
import { TelegramService } from '../notifications/services/telegram.service';
import { EmailNotificationService } from '../notifications/services/email-notification.service';
import { UserProfile } from './models/profile.model';
import { Profile } from './profile';
import { ProfileService } from './services/profile.service';

describe('Profile saveProfile', () => {
  const existingLocation: UserLocation = {
    id: 'loc-1',
    name: 'Casa',
    provinceGeorefId: '06',
    province: 'Buenos Aires',
    localityGeorefId: '1',
    city: '11 de Septiembre',
    latitude: -34.58,
    longitude: -58.62,
    timeZone: 'America/Argentina/Buenos_Aires',
    isDefault: true,
  };

  const updatedProfile: UserProfile = {
    id: 'user-1',
    email: 'facundo@unlam.edu.ar',
    displayName: 'Facundo Campodonico',
    firstName: 'Facundo',
    lastName: 'Campodonico',
    phone: null,
    birthDate: '2016-11-18',
    avatarUrl: null,
    temperatureUnit: 'celsius',
    planTier: 'freemium',
    timeZone: 'America/Argentina/Buenos_Aires',
    telegramLinked: false,
    locationName: 'Casa',
    city: 'Pilar',
    province: 'Buenos Aires',
    provinceGeorefId: '06',
    localityGeorefId: '2',
  };

  let activeLocation: ReturnType<typeof signal<UserLocation | null>>;
  let activeLocationId: ReturnType<typeof signal<string | null>>;
  let locationServiceMock: {
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let profileServiceMock: {
    getMe: ReturnType<typeof vi.fn>;
    updateMe: ReturnType<typeof vi.fn>;
    uploadAvatar: ReturnType<typeof vi.fn>;
    getNotificationPreferences: ReturnType<typeof vi.fn>;
  };
  let locationContextMock: {
    activeLocation: ReturnType<typeof signal<UserLocation | null>>;
    activeLocationId: ReturnType<typeof signal<string | null>>;
    select: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
  };
  let weatherStoreMock: {
    refresh: ReturnType<typeof vi.fn>;
  };
  let emailServiceMock: {
    sendTestEmail: ReturnType<typeof vi.fn>;
    isLoading: ReturnType<typeof signal<boolean>>;
    statusMessage: ReturnType<typeof signal<string | null>>;
    errorMessage: ReturnType<typeof signal<string | null>>;
  };
  let component: Profile;

  beforeEach(() => {
    activeLocation = signal<UserLocation | null>(existingLocation);
    activeLocationId = signal<string | null>(existingLocation.id);

    locationServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
    };
    profileServiceMock = {
      getMe: vi.fn(() => of(updatedProfile)),
      updateMe: vi.fn(() => of(updatedProfile)),
      uploadAvatar: vi.fn(() => of(updatedProfile)),
      getNotificationPreferences: vi.fn(),
    };
    locationContextMock = {
      activeLocation,
      activeLocationId,
      select: vi.fn((id: string | null) => activeLocationId.set(id)),
      load: vi.fn(),
    };
    weatherStoreMock = {
      refresh: vi.fn(),
    };
    emailServiceMock = {
      sendTestEmail: vi.fn().mockResolvedValue({ success: true, message: 'Correo enviado' }),
      isLoading: signal(false),
      statusMessage: signal<string | null>(null),
      errorMessage: signal<string | null>(null),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: { currentUser: signal(null), isPremium: signal(false), clearSession: vi.fn() } },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: ProfileService, useValue: profileServiceMock },
        { provide: LocationContextStore, useValue: locationContextMock },
        { provide: WeatherStore, useValue: weatherStoreMock },
        { provide: GeographyService, useValue: { getProvinces: vi.fn(() => of([])), getLocalities: vi.fn(() => of([])) } },
        { provide: LocationService, useValue: locationServiceMock },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(new Map()) } },
        { provide: PushNotificationService, useValue: {} },
        { provide: TelegramService, useValue: { pendingLink: signal(false) } },
        { provide: EmailNotificationService, useValue: emailServiceMock },
      ],
    });

    component = TestBed.runInInjectionContext(() => new Profile());
    component.firstName = 'Facundo';
    component.lastName = 'Campodonico';
    component.email = 'facundo@unlam.edu.ar';
    component.locationName = 'Casa';
    component.provinceId = '06';
    component.localityId = '1';
  });

  it('updates the existing location instead of creating a duplicate when changing city', () => {
    const updatedLocation: UserLocation = { ...existingLocation, localityGeorefId: '2', city: 'Pilar' };
    locationServiceMock.update.mockReturnValue(of(updatedLocation));
    component.localityId = '2';

    component.saveProfile();

    expect(locationServiceMock.create).not.toHaveBeenCalled();
    expect(locationServiceMock.update).toHaveBeenCalledWith('loc-1', {
      name: 'Casa',
      provinceId: '06',
      localityId: '2',
      isDefault: true,
    });
    expect(profileServiceMock.updateMe).toHaveBeenCalledWith(
      expect.objectContaining({
        locationId: 'loc-1',
        locationName: 'Casa',
      }),
    );
    expect(locationContextMock.load).toHaveBeenCalled();
    expect(weatherStoreMock.refresh).toHaveBeenCalled();
    expect(component.saveMessage()).toBe('Cambios guardados correctamente.');
    expect(component.saveError()).toBeNull();
  });

  it('creates a location when the user has no active location yet', () => {
    activeLocation.set(null);
    activeLocationId.set(null);
    locationServiceMock.create.mockReturnValue(of(existingLocation));

    component.saveProfile();

    expect(locationServiceMock.create).toHaveBeenCalledWith({
      name: 'Casa',
      provinceId: '06',
      localityId: '1',
      isDefault: true,
    });
    expect(locationServiceMock.update).not.toHaveBeenCalled();
    expect(weatherStoreMock.refresh).toHaveBeenCalled();
  });

  it('requires selecting a city when a province is selected', () => {
    component.localityId = '';

    component.saveProfile();

    expect(locationServiceMock.update).not.toHaveBeenCalled();
    expect(profileServiceMock.updateMe).not.toHaveBeenCalled();
    expect(component.saveError()).toBe('Seleccioná una ciudad para la provincia elegida.');
  });

  it('shows the backend ProblemDetails detail when saving fails', () => {
    locationServiceMock.update.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { detail: 'Ya existe un domicilio activo con ese nombre.' },
          }),
      ),
    );
    component.localityId = '2';

    component.saveProfile();

    expect(component.saving()).toBe(false);
    expect(component.saveError()).toBe('Ya existe un domicilio activo con ese nombre.');
  });

  it('uploads a valid avatar image and updates the displayed avatarUrl', () => {
    const newAvatarUrl = 'https://res.cloudinary.com/demo/image/upload/v1/botania_fotos/avatar.jpg';
    profileServiceMock.uploadAvatar.mockReturnValue(
      of({ ...updatedProfile, avatarUrl: newAvatarUrl }),
    );
    const file = new File([new Uint8Array([1, 2, 3])], 'avatar.png', { type: 'image/png' });
    const input = { files: [file], value: 'avatar.png' } as unknown as HTMLInputElement;

    component.onAvatarSelected({ target: input } as unknown as Event);

    expect(profileServiceMock.uploadAvatar).toHaveBeenCalledWith(file);
    expect(component.avatarUrl()).toBe(newAvatarUrl);
    expect(component.uploadingAvatar()).toBe(false);
    expect(component.avatarMessage()).toBe('Foto de perfil actualizada.');
    expect(component.avatarError()).toBeNull();
    expect(input.value).toBe('');
  });

  it('rejects unsupported file formats before calling the backend', () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' });
    const input = { files: [file], value: 'doc.pdf' } as unknown as HTMLInputElement;

    component.onAvatarSelected({ target: input } as unknown as Event);

    expect(profileServiceMock.uploadAvatar).not.toHaveBeenCalled();
    expect(component.avatarError()).toBe('Elegí una imagen JPG, PNG o WEBP de hasta 12 MB.');
    expect(input.value).toBe('');
  });

  it('shows backend ProblemDetails detail when avatar upload fails', () => {
    profileServiceMock.uploadAvatar.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { detail: 'El archivo no contiene una imagen compatible.' },
          }),
      ),
    );
    const file = new File([new Uint8Array([1, 2, 3])], 'broken.jpg', { type: 'image/jpeg' });
    const input = { files: [file], value: 'broken.jpg' } as unknown as HTMLInputElement;

    component.onAvatarSelected({ target: input } as unknown as Event);

    expect(component.uploadingAvatar()).toBe(false);
    expect(component.avatarError()).toBe('El archivo no contiene una imagen compatible.');
  });

  it('delegates test email sending and reflects channel enabled state', async () => {
    expect(component.isEmailChannelEnabled()).toBe(true);
    await component.testEmailNotification();
    expect(emailServiceMock.sendTestEmail).toHaveBeenCalledTimes(1);

    const emailChannel = component.otherChannels.find((channel) => channel.id === 'email');
    if (emailChannel) {
      emailChannel.enabled = false;
    }
    expect(component.isEmailChannelEnabled()).toBe(false);
  });

  it('impide iniciar vinculación de Telegram cuando el usuario es gratuito', async () => {
    const generateLink = vi.fn();
    (component as unknown as { telegramService: { generateLink: typeof generateLink } }).telegramService.generateLink = generateLink;

    expect(component.isPremium()).toBe(false);
    await component.startTelegramLink();

    expect(generateLink).not.toHaveBeenCalled();
  });
});
