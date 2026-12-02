import { generatePlateauBuildingsAround, TOKYO_TRANSIT_NODES } from './tokyoOpenData';
import type {
  BufferAnalysis,
  DiningPlace,
  ItineraryLeg,
  ItinerarySummary,
  LatLngLiteral,
  MeterTier,
  ModeSummaryMetrics,
  OriginLocation,
  TemporalSegment,
  TransitModeCategory,
  TransitStopNode,
} from './types';

const EARTH_RADIUS_METERS = 6371000;
const WALK_SPEED_STANDARD_M_PER_MIN = (4.3 * 1000) / 60; // 71.67 m/min
const WALK_SPEED_STEP_FREE_M_PER_MIN = (3.2 * 1000) / 60; // 53.33 m/min

export function haversineMeters(a: LatLngLiteral, b: LatLngLiteral): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function estimateWalkMinutes(
  distanceMeters: number,
  stepFreeMode: boolean,
  slopePercent = 1.5
): number {
  if (distanceMeters <= 0) return 0;
  const baseSpeed = stepFreeMode
    ? WALK_SPEED_STEP_FREE_M_PER_MIN
    : WALK_SPEED_STANDARD_M_PER_MIN;
  // Hokonavi slope impedance penalty (>2.5% grade slows wheelchair/stroller travel slightly)
  const slopePenalty = stepFreeMode && slopePercent > 2.5 ? 1.12 : 1.0;
  // Urban street-grid detour factor (~1.18x Euclidean distance)
  const effectiveDistance = distanceMeters * 1.18;
  return Math.max(1, Math.round((effectiveDistance / baseSpeed) * slopePenalty));
}

export function classifyTier(score: number): MeterTier {
  if (score >= 70) return 'HIGH';
  if (score >= 40) return 'MID';
  return 'LOW';
}

export function scoreToDots(score: number): number {
  const clamped = Math.max(0, Math.min(100, score));
  if (clamped >= 70) {
    // 70..100 -> 8..10 dots
    return Math.min(10, Math.max(8, 8 + Math.floor(((clamped - 70) / 30) * 2.99)));
  }
  if (clamped >= 40) {
    // 40..69 -> 4..7 dots
    return Math.min(7, Math.max(4, 4 + Math.floor(((clamped - 40) / 30) * 3.99)));
  }
  // 0..39 -> 1..3 dots
  return Math.min(3, Math.max(1, 1 + Math.floor((clamped / 40) * 2.99)));
}

/**
 * Composite Public Transport Friendly Score (S_PT in [0, 100]):
 * S_PT = 0.35 * S_freq + 0.30 * S_modes + 0.20 * S_prox + 0.15 * S_access
 */
export function computeCompositePTScore(params: {
  departuresPerHour: number;
  weightedRouteCount: number;
  nearestNodeMeters: number;
  barrierFreeRatio: number; // 0..1
  radiusMeters: number;
}): number {
  const sFreq = Math.min(100, (params.departuresPerHour / 45) * 100);
  const sModes = Math.min(100, (params.weightedRouteCount / 8.5) * 100);
  const effectiveRadius = Math.max(params.radiusMeters, 300);
  const sProx =
    params.nearestNodeMeters > effectiveRadius * 1.4
      ? 0
      : Math.max(
          0,
          Math.min(100, 100 * (1 - params.nearestNodeMeters / (effectiveRadius * 1.25)))
        );
  const sAccess = Math.max(0, Math.min(100, params.barrierFreeRatio * 100));

  const composite = 0.35 * sFreq + 0.30 * sModes + 0.20 * sProx + 0.15 * sAccess;
  return Math.round(Math.max(0, Math.min(100, composite)));
}

function getModeWeight(mode: TransitStopNode['mode']): number {
  switch (mode) {
    case 'rail':
      return 1.5;
    case 'bus':
    case 'drt':
    case 'ferry':
      return 1.0;
    case 'bike':
      return 0.5;
  }
}

function summarizeCategory(
  category: TransitModeCategory,
  stopsWithDist: Array<{ node: TransitStopNode; distanceMeters: number }>,
  segment: TemporalSegment,
  stepFreeMode: boolean,
  radiusMeters: number
): ModeSummaryMetrics {
  const filtered = stopsWithDist.filter((s) => s.node.category === category);
  const uniqueLineIds = new Set<string>();
  let totalDeparturesPerHour = 0;
  let weightedLines = 0;
  let stepFreeCount = 0;
  let nearestDist = Infinity;

  const detailedStops = filtered.map(({ node, distanceMeters }) => {
    if (distanceMeters < nearestDist) nearestDist = distanceMeters;
    if (node.stepFreeEntrance && node.hasElevator) stepFreeCount += 1;

    const activeLines = node.lines.filter((l) => l.departuresBySegment[segment] > 0);
    let stopDeps = 0;
    for (const line of activeLines) {
      const d = line.departuresBySegment[segment];
      stopDeps += d;
      if (!uniqueLineIds.has(line.id)) {
        uniqueLineIds.add(line.id);
        weightedLines += getModeWeight(line.mode);
      }
    }
    totalDeparturesPerHour += stopDeps;

    return {
      node,
      distanceMeters: Math.round(distanceMeters),
      walkMinutes: estimateWalkMinutes(distanceMeters, stepFreeMode, node.slopePercent),
      departuresPerHour: stopDeps,
      activeLines,
    };
  });

  detailedStops.sort((a, b) => a.distanceMeters - b.distanceMeters);

  const barrierFreeRatio = filtered.length > 0 ? stepFreeCount / filtered.length : 0;
  // Scale mode-specific target for clean per-mode meter fidelity
  const modeScore =
    filtered.length === 0 || totalDeparturesPerHour === 0
      ? Math.min(18, Math.round(barrierFreeRatio * 15))
      : computeCompositePTScore({
          departuresPerHour:
            category === 'rail'
              ? totalDeparturesPerHour * 1.45
              : category === 'bus_drt'
              ? totalDeparturesPerHour * 1.35
              : totalDeparturesPerHour * 1.8,
          weightedRouteCount:
            category === 'rail'
              ? weightedLines * 2.1
              : category === 'bus_drt'
              ? weightedLines * 1.8
              : weightedLines * 3.0,
          nearestNodeMeters: nearestDist,
          barrierFreeRatio,
          radiusMeters,
        });

  const headwayMinutes =
    totalDeparturesPerHour > 0 ? Math.max(1, Math.round(60 / totalDeparturesPerHour)) : null;

  return {
    category,
    stopCount: filtered.length,
    lineCount: uniqueLineIds.size,
    departuresPerHour: totalDeparturesPerHour,
    headwayMinutes,
    tier: classifyTier(modeScore),
    dots: scoreToDots(modeScore),
    score: modeScore,
    stops: detailedStops,
  };
}

function parseMinutesSinceMidnight(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 24 * 60;
  // Treat 00:xx as post-midnight (24:xx) for last-train comparisons
  const adjHour = h < 4 ? h + 24 : h;
  return adjHour * 60 + m;
}

export function analyzeOriginBuffer(
  origin: OriginLocation,
  radiusMeters: number,
  segment: TemporalSegment,
  stepFreeMode: boolean,
  diningLocations: LatLngLiteral[] = []
): BufferAnalysis {
  const stopsInBuffer = TOKYO_TRANSIT_NODES.map((node) => ({
    node,
    distanceMeters: Math.round(haversineMeters(origin.location, node.location)),
  }))
    .filter((item) => item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const railMetrics = summarizeCategory('rail', stopsInBuffer, segment, stepFreeMode, radiusMeters);
  const busDrtMetrics = summarizeCategory(
    'bus_drt',
    stopsInBuffer,
    segment,
    stepFreeMode,
    radiusMeters
  );
  const bikeFerryMetrics = summarizeCategory(
    'bike_ferry',
    stopsInBuffer,
    segment,
    stepFreeMode,
    radiusMeters
  );

  // Overall S_PT across all modes inside the buffer
  const totalDeps =
    railMetrics.departuresPerHour +
    busDrtMetrics.departuresPerHour +
    bikeFerryMetrics.departuresPerHour;
  const seenLines = new Set<string>();
  let totalWeightedRoutes = 0;
  let accessibleNodes = 0;
  let earliestLastTrainMinutes = Infinity;
  let earliestLastTrainStr: string | null = null;

  for (const { node } of stopsInBuffer) {
    if (node.hasElevator && node.stepFreeEntrance) accessibleNodes += 1;
    for (const line of node.lines) {
      if (line.departuresBySegment[segment] > 0 && !seenLines.has(line.id)) {
        seenLines.add(line.id);
        totalWeightedRoutes += getModeWeight(line.mode);
      }
      if (line.mode === 'rail' || line.mode === 'bus') {
        const mins = parseMinutesSinceMidnight(line.lastDeparture);
        if (mins < earliestLastTrainMinutes) {
          earliestLastTrainMinutes = mins;
          earliestLastTrainStr = line.lastDeparture;
        }
      }
    }
  }

  const barrierFreeRatio =
    stopsInBuffer.length > 0 ? accessibleNodes / stopsInBuffer.length : 0.75;
  const nearestAny = stopsInBuffer[0]?.distanceMeters ?? radiusMeters + 250;
  const overallScore =
    stopsInBuffer.length === 0
      ? 12
      : computeCompositePTScore({
          departuresPerHour: totalDeps,
          weightedRouteCount: totalWeightedRoutes,
          nearestNodeMeters: nearestAny,
          barrierFreeRatio,
          radiusMeters,
        });

  const overallTier = classifyTier(overallScore);
  const overallDots = scoreToDots(overallScore);

  // Clip PLATEAU building footprints inside the buffer circle
  const rawBuildings = generatePlateauBuildingsAround(origin.location, radiusMeters);
  const clippedBuildings = rawBuildings
    .filter((b) => haversineMeters(origin.location, b.center) <= radiusMeters - 12)
    .map((b) => {
      const hasActiveDiningMatch = diningLocations.some(
        (d) => haversineMeters(d, b.center) <= 45
      );
      return hasActiveDiningMatch ? { ...b, hasActiveDiningMatch: true } : b;
    });

  const activeBuildingsCount = clippedBuildings.filter(
    (b) => b.groundFloorUse === 'retail_dining' || b.hasActiveDiningMatch
  ).length;
  const totalBuildingsCount = clippedBuildings.length;
  const culinaryActivationPct =
    totalBuildingsCount > 0 ? Math.round((activeBuildingsCount / totalBuildingsCount) * 100) : 0;

  // Map commercial activation % (typically 15% - 45% in vibrant Tokyo wards) to 0..100 scale
  const activationScore = Math.min(100, Math.round((culinaryActivationPct / 38) * 100));

  const lateNightActive = segment === 'late_night';
  const lastTrainAlertActive =
    lateNightActive && (overallTier !== 'HIGH' || railMetrics.departuresPerHour <= 14);

  return {
    origin,
    radiusMeters,
    segment,
    stepFreeMode,
    estimatedBoundaryWalkMinutes: estimateWalkMinutes(radiusMeters, stepFreeMode),
    overallScore,
    overallTier,
    overallDots,
    culinaryActivationPct,
    culinaryActivationTier: classifyTier(activationScore),
    culinaryActivationDots: scoreToDots(activationScore),
    activeBuildingsCount,
    totalBuildingsCount,
    barrierFreePct: Math.round(barrierFreeRatio * 100),
    railMetrics,
    busDrtMetrics,
    bikeFerryMetrics,
    clippedBuildings,
    stopsInBuffer: stopsInBuffer.map((s) => ({
      node: s.node,
      distanceMeters: s.distanceMeters,
      walkMinutes: estimateWalkMinutes(s.distanceMeters, stepFreeMode, s.node.slopePercent),
    })),
    lastTrainAlert: {
      active: lastTrainAlertActive,
      earliestLastTrain: earliestLastTrainStr,
      messageEn: earliestLastTrainStr
        ? `Late-night transit density drops sharply. Earliest last train/bus at ${earliestLastTrainStr}.`
        : 'Limited late-night transit in this radius; verify walking or taxi return.',
      messageJa: earliestLastTrainStr
        ? `深夜帯は運行本数が減少します。最終便は ${earliestLastTrainStr} 頃です。`
        : '深夜帯の公共交通が限られています。徒歩またはタクシーをご検討ください。',
    },
  };
}

/**
 * Scores an individual destination restaurant using a 300 m micro-buffer
 * around the venue, then computes combined culinary + transit rank score.
 */
export function enrichDiningPlace(
  rawPlace: {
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
  },
  originLocation: LatLngLiteral,
  radiusMeters: number,
  segment: TemporalSegment,
  stepFreeMode: boolean
): DiningPlace {
  const distanceMeters = Math.round(haversineMeters(originLocation, rawPlace.location));
  const walkMinutes = estimateWalkMinutes(distanceMeters, stepFreeMode);
  const isOneStopExtension = distanceMeters > radiusMeters;

  const microStops = TOKYO_TRANSIT_NODES.map((node) => ({
    node,
    dist: haversineMeters(rawPlace.location, node.location),
  }))
    .filter((s) => s.dist <= 450)
    .sort((a, b) => a.dist - b.dist);

  let microDeps = 0;
  let weightedLines = 0;
  let accessible = 0;
  let earliestReturn: string | null = null;
  let earliestMins = Infinity;
  const seen = new Set<string>();

  for (const { node } of microStops) {
    if (node.hasElevator && node.stepFreeEntrance) accessible += 1;
    for (const line of node.lines) {
      const d = line.departuresBySegment[segment];
      microDeps += d;
      if (d > 0 && !seen.has(line.id)) {
        seen.add(line.id);
        weightedLines += getModeWeight(line.mode);
      }
      if (line.mode === 'rail' || line.mode === 'bus') {
        const mins = parseMinutesSinceMidnight(line.lastDeparture);
        if (mins < earliestMins) {
          earliestMins = mins;
          earliestReturn = line.lastDeparture;
        }
      }
    }
  }

  const nearest = microStops[0];
  const ptScore =
    microStops.length === 0
      ? 24
      : computeCompositePTScore({
          departuresPerHour: microDeps,
          weightedRouteCount: weightedLines,
          nearestNodeMeters: nearest.dist,
          barrierFreeRatio: accessible / microStops.length,
          radiusMeters: 400,
        });

  const ptTier = classifyTier(ptScore);
  const ptDots = scoreToDots(ptScore);
  const numericRating = rawPlace.rating ?? 4.0;
  // Weighted score: 55% culinary rating (normalized 0..100), 45% destination PT score
  const combinedRankScore = Math.round((numericRating / 5) * 100 * 0.55 + ptScore * 0.45);
  const lateNightReturnRisk = segment === 'late_night' && ptTier === 'LOW';

  return {
    ...rawPlace,
    distanceMeters,
    walkMinutes,
    isOneStopExtension,
    ptScore,
    ptTier,
    ptDots,
    nearestStopName: nearest?.node.name ?? 'Walkable Zone',
    nearestStopMode: nearest?.node.mode ?? 'rail',
    nearestStopStepFree: nearest ? nearest.node.hasElevator && nearest.node.stepFreeEntrance : true,
    combinedRankScore,
    lateNightReturnRisk,
    earliestReturnLastTrain: earliestReturn,
  };
}

export function evaluateItinerary(
  origin: OriginLocation,
  stops: DiningPlace[],
  segment: TemporalSegment,
  stepFreeMode: boolean
): ItinerarySummary {
  const legs: ItineraryLeg[] = [];
  let prevLoc = origin.location;
  let prevName = origin.name;
  let totalMinutes = 0;
  let totalDistanceMeters = 0;
  let allReturnSafe = true;
  let stepFreeVerified = true;

  for (const stop of stops) {
    const dist = Math.round(haversineMeters(prevLoc, stop.location));
    const walkMins = estimateWalkMinutes(dist, stepFreeMode);
    const useTransit = dist > 750;
    const durationMinutes = useTransit ? Math.max(6, Math.round(dist / 240) + 4) : walkMins;
    const recommendedMode: ItineraryLeg['recommendedMode'] = useTransit
      ? stop.nearestStopMode === 'bus' || stop.nearestStopMode === 'drt'
        ? 'bus'
        : 'rail'
      : 'walk';

    const returnViable = !(segment === 'late_night' && stop.ptTier === 'LOW' && dist > 600);
    if (!returnViable) allReturnSafe = false;
    if (stepFreeMode && !stop.nearestStopStepFree) stepFreeVerified = false;

    legs.push({
      fromName: prevName,
      toPlace: stop,
      recommendedMode,
      durationMinutes,
      distanceMeters: dist,
      transitLineHint: useTransit ? `Via ${stop.nearestStopName}` : undefined,
      returnViable,
      returnWarning: !returnViable
        ? `Last return transit ~${stop.earliestReturnLastTrain ?? '23:30'}; consider earlier dining or walking.`
        : undefined,
    });

    totalMinutes += durationMinutes;
    totalDistanceMeters += dist;
    prevLoc = stop.location;
    prevName = stop.name;
  }

  return {
    legs,
    totalMinutes,
    totalDistanceMeters,
    allReturnSafe,
    stepFreeVerified,
  };
}
