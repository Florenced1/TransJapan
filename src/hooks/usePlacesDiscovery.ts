import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { enrichDiningPlace } from '../lib/scoring';
import type {
  DiningPlace,
  Language,
  LatLngLiteral,
  OriginLocation,
  TemporalSegment,
} from '../lib/types';

function isQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : JSON.stringify(err ?? '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

export function useOriginAutocomplete(inputValue: string, language: Language) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    setIsLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current ?? undefined,
          includedRegionCodes: ['jp'],
          language,
          locationBias: {
            center: { lat: 35.6762, lng: 139.6503 },
            radius: 30000,
          },
        });
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, inputValue, language]);

  const selectSuggestion = useCallback(
    async (
      suggestion: google.maps.places.AutocompleteSuggestion
    ): Promise<OriginLocation | null> => {
      if (!suggestion.placePrediction) return null;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
        });
        sessionTokenRef.current = null;
        setSuggestions([]);
        if (!place.location) return null;
        return {
          id: place.id ?? `origin-${Date.now()}`,
          name: place.displayName ?? suggestion.placePrediction.text.text,
          nameJa: place.displayName ?? suggestion.placePrediction.text.text,
          address: place.formattedAddress ?? 'Tokyo, Japan',
          location: {
            lat: place.location.lat(),
            lng: place.location.lng(),
          },
        };
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        return null;
      }
    },
    []
  );

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  return { suggestions, isLoading, selectSuggestion, resetSession };
}

interface RawPlaceCache {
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
}

export function useNearbyDiningPlaces(params: {
  originLocation: LatLngLiteral;
  radiusMeters: number;
  segment: TemporalSegment;
  stepFreeMode: boolean;
  includeOneStopExtension: boolean;
  minRating: number;
  language: Language;
}) {
  const {
    originLocation,
    radiusMeters,
    segment,
    stepFreeMode,
    includeOneStopExtension,
    minRating,
    language,
  } = params;

  const placesLib = useMapsLibrary('places');
  const [rawPlaces, setRawPlaces] = useState<RawPlaceCache[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryCacheRef = useRef<Record<string, RawPlaceCache[]>>({});

  const fetchRadius = includeOneStopExtension
    ? Math.min(1800, radiusMeters + 600)
    : Math.max(200, radiusMeters);

  useEffect(() => {
    if (!placesLib) return;

    const queryKey = `${originLocation.lat.toFixed(4)},${originLocation.lng.toFixed(
      4
    )}:${fetchRadius}:${language}`;

    const cached = queryCacheRef.current[queryKey];
    if (cached) {
      setRawPlaces(cached);
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const { Place, SearchNearbyRankPreference } = placesLib;
        const { places } = await Place.searchNearby({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'primaryType',
            'primaryTypeDisplayName',
            'priceLevel',
            'googleMapsURI',
            'businessStatus',
          ],
          locationRestriction: {
            center: originLocation,
            radius: fetchRadius,
          },
          includedPrimaryTypes: [
            'restaurant',
            'ramen_restaurant',
            'sushi_restaurant',
            'japanese_restaurant',
            'cafe',
            'bakery',
          ],
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.POPULARITY,
          language,
          region: 'jp',
        });

        if (cancelled) return;

        const mapped: RawPlaceCache[] = (places ?? [])
          .filter((p) => p.location != null)
          .map((p) => ({
            id: p.id,
            name: p.displayName ?? 'Unnamed Dining Spot',
            address: p.formattedAddress ?? '',
            primaryType: p.primaryTypeDisplayName ?? p.primaryType ?? 'Restaurant',
            location: {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            },
            rating: p.rating ?? null,
            userRatingCount: p.userRatingCount ?? null,
            priceLevel: p.priceLevel ? String(p.priceLevel) : undefined,
            googleMapsURI: p.googleMapsURI ?? undefined,
            attributions: p.attributions?.map((a) => ({
              provider: a.provider ?? 'Google Maps',
              providerURI: a.providerURI ?? undefined,
            })),
          }));

        queryCacheRef.current[queryKey] = mapped;
        setRawPlaces(mapped);
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError('Google Maps Places quota reached.');
        } else {
          setError('Unable to load nearby dining places right now.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, originLocation.lat, originLocation.lng, fetchRadius, language]);

  const effectiveLimit = includeOneStopExtension ? radiusMeters + 850 : radiusMeters;

  const enrichedPlaces: DiningPlace[] = rawPlaces
    .map((raw) =>
      enrichDiningPlace(raw, originLocation, radiusMeters, segment, stepFreeMode)
    )
    .filter((d) => d.distanceMeters <= effectiveLimit)
    .filter((d) => (minRating > 0 ? (d.rating ?? 0) >= minRating : true))
    .sort((a, b) => b.combinedRankScore - a.combinedRankScore);

  return {
    places: enrichedPlaces,
    totalFetchedCount: rawPlaces.length,
    isLoading,
    error,
  };
}
