export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export type TemporalSegment =
  | 'morning'
  | 'lunch'
  | 'afternoon'
  | 'dinner'
  | 'late_night';

export type Language = 'en' | 'ja';

export type MeterTier = 'HIGH' | 'MID' | 'LOW';

export type TransitModeCategory = 'rail' | 'bus_drt' | 'bike_ferry';

export interface TransitLineInfo {
  id: string;
  code: string;
  name: string;
  nameJa: string;
  operator: string;
  color: string;
  mode: 'rail' | 'bus' | 'drt' | 'ferry' | 'bike';
  /** Departures per hour during each temporal segment */
  departuresBySegment: Record<TemporalSegment, number>;
  lastDeparture: string; // HH:MM
}

export interface TransitStopNode {
  id: string;
  name: string;
  nameJa: string;
  category: TransitModeCategory;
  mode: 'rail' | 'bus' | 'drt' | 'ferry' | 'bike';
  location: LatLngLiteral;
  lines: TransitLineInfo[];
  hasElevator: boolean;
  stepFreeEntrance: boolean;
  sidewalkWidthMeters: number;
  slopePercent: number;
  bikeDocksAvailable?: number;
}

export interface PlateauBuildingFootprint {
  id: string;
  center: LatLngLiteral;
  polygon: LatLngLiteral[];
  heightMeters: number;
  groundFloorUse: 'retail_dining' | 'commercial_service' | 'residential_office';
  linksVibrancyScore: number; // 0..100
  hasActiveDiningMatch?: boolean;
}

export interface OriginLocation {
  id: string;
  name: string;
  nameJa: string;
  address: string;
  location: LatLngLiteral;
}

export interface ModeSummaryMetrics {
  category: TransitModeCategory;
  stopCount: number;
  lineCount: number;
  departuresPerHour: number;
  headwayMinutes: number | null;
  tier: MeterTier;
  dots: number; // 1..10
  score: number; // 0..100
  stops: Array<{
    node: TransitStopNode;
    distanceMeters: number;
    walkMinutes: number;
    departuresPerHour: number;
    activeLines: TransitLineInfo[];
  }>;
}

export interface BufferAnalysis {
  origin: OriginLocation;
  radiusMeters: number;
  segment: TemporalSegment;
  stepFreeMode: boolean;
  estimatedBoundaryWalkMinutes: number;
  overallScore: number;
  overallTier: MeterTier;
  overallDots: number;
  culinaryActivationPct: number;
  culinaryActivationTier: MeterTier;
  culinaryActivationDots: number;
  activeBuildingsCount: number;
  totalBuildingsCount: number;
  barrierFreePct: number;
  railMetrics: ModeSummaryMetrics;
  busDrtMetrics: ModeSummaryMetrics;
  bikeFerryMetrics: ModeSummaryMetrics;
  clippedBuildings: PlateauBuildingFootprint[];
  stopsInBuffer: Array<{
    node: TransitStopNode;
    distanceMeters: number;
    walkMinutes: number;
  }>;
  lastTrainAlert: {
    active: boolean;
    earliestLastTrain: string | null;
    messageEn: string;
    messageJa: string;
  };
}

export interface DiningPlace {
  id: string;
  name: string;
  address: string;
  primaryType: string;
  location: LatLngLiteral;
  rating: number | null;
  userRatingCount: number | null;
  isOpenNow?: boolean;
  priceLevel?: string;
  googleMapsURI?: string;
  attributions?: Array<{ provider: string; providerURI?: string }>;
  distanceMeters: number;
  walkMinutes: number;
  isOneStopExtension: boolean;
  /** Individual 300m micro-buffer PT Friendly score */
  ptScore: number;
  ptTier: MeterTier;
  ptDots: number;
  nearestStopName: string;
  nearestStopMode: 'rail' | 'bus' | 'drt' | 'ferry' | 'bike';
  nearestStopStepFree: boolean;
  combinedRankScore: number;
  lateNightReturnRisk: boolean;
  earliestReturnLastTrain: string | null;
}

export interface ItineraryLeg {
  fromName: string;
  toPlace: DiningPlace;
  recommendedMode: 'walk' | 'rail' | 'bus';
  durationMinutes: number;
  distanceMeters: number;
  transitLineHint?: string;
  returnViable: boolean;
  returnWarning?: string;
}

export interface ItinerarySummary {
  legs: ItineraryLeg[];
  totalMinutes: number;
  totalDistanceMeters: number;
  allReturnSafe: boolean;
  stepFreeVerified: boolean;
}
