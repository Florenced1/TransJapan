import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeOriginBuffer,
  classifyTier,
  computeCompositePTScore,
  enrichDiningPlace,
  estimateWalkMinutes,
  evaluateItinerary,
  haversineMeters,
  scoreToDots,
} from './scoring';
import { PRESET_ORIGINS } from './tokyoOpenData';

test('haversineMeters measures Roppongi to Shibuya accurately', () => {
  const grandHyatt = PRESET_ORIGINS[0].location;
  const shibuya = PRESET_ORIGINS[1].location;
  const dist = haversineMeters(grandHyatt, shibuya);
  assert.ok(dist > 2300 && dist < 2700, `Expected ~2450m, got ${dist}`);
});

test('estimateWalkMinutes reflects standard vs step-free Hokonavi speeds', () => {
  const std500 = estimateWalkMinutes(500, false, 1.5);
  const stepFree500 = estimateWalkMinutes(500, true, 3.0);
  assert.ok(std500 >= 7 && std500 <= 9, `Expected ~8 min standard walk, got ${std500}`);
  assert.ok(stepFree500 > std500, 'Step-free mode with slope penalty should take longer');
});

test('classifyTier and scoreToDots obey PRD thresholds', () => {
  assert.equal(classifyTier(85), 'HIGH');
  assert.equal(classifyTier(70), 'HIGH');
  assert.equal(classifyTier(69), 'MID');
  assert.equal(classifyTier(40), 'MID');
  assert.equal(classifyTier(39), 'LOW');

  assert.ok(scoreToDots(90) >= 8 && scoreToDots(90) <= 10);
  assert.ok(scoreToDots(55) >= 4 && scoreToDots(55) <= 7);
  assert.ok(scoreToDots(20) >= 1 && scoreToDots(20) <= 3);
});

test('computeCompositePTScore weights frequency, modes, proximity, and access accurately', () => {
  const high = computeCompositePTScore({
    departuresPerHour: 45,
    weightedRouteCount: 8.5,
    nearestNodeMeters: 50,
    barrierFreeRatio: 1,
    radiusMeters: 500,
  });
  const low = computeCompositePTScore({
    departuresPerHour: 3,
    weightedRouteCount: 1,
    nearestNodeMeters: 480,
    barrierFreeRatio: 0,
    radiusMeters: 500,
  });
  assert.ok(high >= 90, `Expected high score >= 90, got ${high}`);
  assert.ok(low < 25, `Expected low score < 25, got ${low}`);
});

test('analyzeOriginBuffer shows temporal density drop in late_night at Grand Hyatt Tokyo', () => {
  const grandHyatt = PRESET_ORIGINS[0];
  const lunch = analyzeOriginBuffer(grandHyatt, 500, 'lunch', false);
  const lateNight = analyzeOriginBuffer(grandHyatt, 500, 'late_night', false);

  assert.ok(lunch.railMetrics.stopCount >= 1, 'Roppongi Station should be inside 500m');
  assert.equal(lunch.railMetrics.tier, 'HIGH');
  assert.ok(
    lunch.railMetrics.departuresPerHour > lateNight.railMetrics.departuresPerHour,
    'Lunch departures should exceed late_night departures'
  );
  assert.ok(
    lateNight.railMetrics.score < lunch.railMetrics.score,
    'Late night rail score should drop below lunch score'
  );
  assert.equal(lateNight.lastTrainAlert.active, true);
  assert.ok(lunch.clippedBuildings.length > 0, 'PLATEAU buildings should populate inside 500m');
});

test('evaluateItinerary calculates multi-stop legs and late-night return risk', () => {
  const origin = PRESET_ORIGINS[0];
  const nearVenue = enrichDiningPlace(
    {
      id: 'place-1',
      name: 'Roppongi Dining Test',
      address: 'Roppongi, Minato-ku',
      primaryType: 'ramen_restaurant',
      location: { lat: 35.6625, lng: 139.7312 },
      rating: 4.6,
      userRatingCount: 420,
    },
    origin.location,
    500,
    'dinner',
    false
  );
  const farLowVenue = enrichDiningPlace(
    {
      id: 'place-2',
      name: 'Remote Spot Test',
      address: 'Minami-Aoyama',
      primaryType: 'restaurant',
      location: { lat: 35.658, lng: 139.718 }, // ~1.05km away, sparse micro-buffer
      rating: 4.5,
      userRatingCount: 180,
    },
    origin.location,
    500,
    'late_night',
    false
  );

  const summary = evaluateItinerary(origin, [nearVenue, farLowVenue], 'late_night', false);
  assert.equal(summary.legs.length, 2);
  assert.ok(summary.totalMinutes > 0);
  assert.ok(summary.totalDistanceMeters > 1000);
});
