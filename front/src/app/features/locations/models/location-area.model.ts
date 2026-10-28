export interface LocationArea {
  id: string;
  locationId: string;
  name: string;
  areaType: string | null;
  exposure: string | null;
}

export interface CreateLocationAreaRequest {
  name: string;
  areaType?: string;
  exposure?: string;
}
