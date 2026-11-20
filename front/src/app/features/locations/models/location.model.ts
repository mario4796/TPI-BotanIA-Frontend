export interface Province {
  id: string;
  name: string;
}

export interface Locality {
  id: string;
  name: string;
  provinceId: string;
  provinceName: string;
  latitude: number;
  longitude: number;
}

export interface UserLocation {
  id: string;
  name: string;
  provinceGeorefId: string;
  province: string;
  localityGeorefId: string;
  city: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  isDefault: boolean;
}

export interface CreateLocationRequest {
  name: string;
  provinceId: string;
  localityId: string;
  isDefault?: boolean;
}

export interface UpdateLocationRequest {
  name: string;
  provinceId: string;
  localityId: string;
  isDefault?: boolean;
}
