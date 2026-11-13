import { TestBed } from '@angular/core/testing';
import { AppUser } from '../models/auth.model';
import { AuthStore } from './auth.store';

const user: AppUser = {
  id: 'user-id',
  email: 'user@botania.test',
  displayName: 'Usuario BotanIA',
  planTier: 'freemium',
  timeZone: 'America/Argentina/Buenos_Aires',
};

describe('AuthStore with cookie authentication', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('stores only the user profile in local storage when remembered', () => {
    const store = TestBed.inject(AuthStore);
    store.setSession(user, true);

    expect(localStorage.getItem('botania.user')).toBe(JSON.stringify(user));
    expect(localStorage.getItem('botania.token')).toBeNull();
    expect(store.isAuthenticated()).toBe(true);
  });

  it('stores only the user profile in session storage for a temporary session', () => {
    const store = TestBed.inject(AuthStore);
    store.setSession(user, false);

    expect(sessionStorage.getItem('botania.user')).toBe(JSON.stringify(user));
    expect(localStorage.getItem('botania.user')).toBeNull();
  });

  it('identifies an admin using the role in the user profile', () => {
    const store = TestBed.inject(AuthStore);
    store.setSession({ ...user, role: 'Admin' }, false);

    expect(store.isAdmin()).toBe(true);

    store.setSession({ ...user, role: 'user' }, false);
    expect(store.isAdmin()).toBe(false);
  });

  it('removes legacy readable tokens during initialization', () => {
    localStorage.setItem('botania.token', 'legacy-token');
    localStorage.setItem('token', 'older-token');

    TestBed.inject(AuthStore);

    expect(localStorage.getItem('botania.token')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('clears malformed persisted users without failing initialization', () => {
    localStorage.setItem('botania.user', '{invalid-json');
    const store = TestBed.inject(AuthStore);

    expect(store.currentUser()).toBeNull();
    expect(localStorage.getItem('botania.user')).toBeNull();
  });
});
