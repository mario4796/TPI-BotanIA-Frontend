export interface WeatherResponse {
  location: WeatherLocation;
  current: CurrentWeather;
  hourlyForecast: ForecastPeriod[];
  dailyForecast: DailyWeather[];
  updatedAt: string;
  source: string;
}

export interface WeatherLocation {
  id: string;
  name: string;
  city: string | null;
  province: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface CurrentWeather {
  observedAt: string;
  temperatureCelsius: number;
  feelsLikeCelsius: number;
  humidityPercent: number;
  pressureHpa: number;
  windSpeedKmh: number;
  windDirectionDegrees: number | null;
  cloudinessPercent: number;
  visibilityMeters: number | null;
  rainLastHourMm: number | null;
  conditionCode: number;
  condition: string;
  description: string;
  icon: string;
}

export interface ForecastPeriod {
  forecastAt: string;
  temperatureCelsius: number;
  feelsLikeCelsius: number;
  humidityPercent: number;
  pressureHpa: number;
  windSpeedKmh: number;
  windDirectionDegrees: number | null;
  rainProbabilityPercent: number;
  rainVolumeMm: number | null;
  conditionCode: number;
  condition: string;
  description: string;
  icon: string;
}

export interface DailyWeather {
  date: string;
  minimumTemperatureCelsius: number;
  maximumTemperatureCelsius: number;
  rainProbabilityPercent: number;
  conditionCode: number;
  condition: string;
  description: string;
  icon: string;
}

export type ClimateImpactPriority = 'informational' | 'attention' | 'urgent';

export interface PlantClimateImpact {
  plantId: string;
  plantName: string;
  speciesCommonName: string | null;
  speciesScientificName: string | null;
  locationName: string | null;
  environment: string | null;
  photoStorageKey: string | null;
  priority: ClimateImpactPriority;
  title: string;
  reason: string;
  action: string;
}
