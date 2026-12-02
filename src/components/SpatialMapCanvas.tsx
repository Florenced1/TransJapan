import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, Layers, Minus, Navigation, Plus, Search, X } from 'lucide-react';
import { useOriginAutocomplete } from '../hooks/usePlacesDiscovery';
import { PRESET_ORIGINS } from '../lib/tokyoOpenData';
import type {
  BufferAnalysis,
  DiningPlace,
  Language,
  LatLngLiteral,
  OriginLocation,
  TransitStopNode,
} from '../lib/types';

interface SpatialMapCanvasProps {
  analysis: BufferAnalysis;
  diningPlaces: DiningPlace[];
  selectedDining: DiningPlace | null;
  onSelectDining: (place: DiningPlace | null) => void;
  onSelectOrigin: (origin: OriginLocation) => void;
  onAddItinerary: (place: DiningPlace) => void;
  itineraryIds: Set<string>;
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  routeTarget: DiningPlace | null;
  onClearRoute: () => void;
}

function buildCircleRing(
  center: LatLngLiteral,
  radiusMeters: number,
  points = 84,
  reverse = false
): LatLngLiteral[] {
  const latDegPerMeter = 1 / 111320;
  const lngDegPerMeter = 1 / (111320 * Math.cos((center.lat * Math.PI) / 180));
  const ring: LatLngLiteral[] = [];

  for (let i = 0; i <= points; i++) {
    const angle = ((reverse ? points - i : i) / points) * Math.PI * 2;
    ring.push({
      lat: center.lat + Math.sin(angle) * radiusMeters * latDegPerMeter,
      lng: center.lng + Math.cos(angle) * radiusMeters * lngDegPerMeter,
    });
  }
  return ring;
}

function BufferAndPlateauOverlay({
  analysis,
  showPlateau,
  routeTarget,
  stepFreeMode,
}: {
  analysis: BufferAnalysis;
  showPlateau: boolean;
  routeTarget: DiningPlace | null;
  stepFreeMode: boolean;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const dataLayerRef = useRef<google.maps.Data | null>(null);
  const dashedBorderRef = useRef<google.maps.Polyline | null>(null);
  const bufferFillRef = useRef<google.maps.Polygon | null>(null);
  const outerVeilRef = useRef<google.maps.Polygon | null>(null);
  const routePolylinesRef = useRef<google.maps.Polyline[]>([]);

  // Render dashed buffer circle, 4% tint fill, and subtle outer desaturation mask
  useEffect(() => {
    if (!map) return;

    const ring = buildCircleRing(analysis.origin.location, analysis.radiusMeters, 96, false);
    const holeRing = buildCircleRing(analysis.origin.location, analysis.radiusMeters, 96, true);

    // Subtle outer desaturation veil outside active buffer
    const outerBounds: LatLngLiteral[] = [
      { lat: analysis.origin.location.lat + 0.5, lng: analysis.origin.location.lng - 0.5 },
      { lat: analysis.origin.location.lat + 0.5, lng: analysis.origin.location.lng + 0.5 },
      { lat: analysis.origin.location.lat - 0.5, lng: analysis.origin.location.lng + 0.5 },
      { lat: analysis.origin.location.lat - 0.5, lng: analysis.origin.location.lng - 0.5 },
    ];

    if (!outerVeilRef.current) {
      outerVeilRef.current = new google.maps.Polygon({
        paths: [outerBounds, holeRing],
        strokeOpacity: 0,
        fillColor: '#F4F6F9',
        fillOpacity: 0.48,
        clickable: false,
        zIndex: 1,
        map,
      });
    } else {
      outerVeilRef.current.setPaths([outerBounds, holeRing]);
      outerVeilRef.current.setMap(map);
    }

    if (!bufferFillRef.current) {
      bufferFillRef.current = new google.maps.Polygon({
        paths: ring,
        strokeOpacity: 0,
        fillColor: '#004B8D',
        fillOpacity: 0.05,
        clickable: false,
        zIndex: 2,
        map,
      });
    } else {
      bufferFillRef.current.setPaths(ring);
      bufferFillRef.current.setMap(map);
    }

    if (!dashedBorderRef.current) {
      dashedBorderRef.current = new google.maps.Polyline({
        path: ring,
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.95,
              strokeColor: '#004B8D',
              strokeWeight: 2.5,
              scale: 3,
            },
            offset: '0',
            repeat: '12px',
          },
        ],
        clickable: false,
        zIndex: 6,
        map,
      });
    } else {
      dashedBorderRef.current.setPath(ring);
      dashedBorderRef.current.setMap(map);
    }
  }, [map, analysis.origin.location, analysis.radiusMeters]);

  // Clean up geometric overlays on unmount
  useEffect(() => {
    return () => {
      outerVeilRef.current?.setMap(null);
      outerVeilRef.current = null;
      bufferFillRef.current?.setMap(null);
      bufferFillRef.current = null;
      dashedBorderRef.current?.setMap(null);
      dashedBorderRef.current = null;
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
      dataLayerRef.current?.setMap(null);
      dataLayerRef.current = null;
    };
  }, []);

  // Render Project PLATEAU + LINKS clipped building footprints via Google Maps Data layer
  useEffect(() => {
    if (!map) return;

    if (!dataLayerRef.current) {
      dataLayerRef.current = new google.maps.Data({ map });
    } else {
      dataLayerRef.current.setMap(map);
    }
    const layer = dataLayerRef.current;

    layer.forEach((f) => layer.remove(f));

    if (!showPlateau) return;

    const geojson = {
      type: 'FeatureCollection',
      features: analysis.clippedBuildings.map((b) => ({
        type: 'Feature',
        id: b.id,
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              ...b.polygon.map((pt) => [pt.lng, pt.lat]),
              [b.polygon[0].lng, b.polygon[0].lat],
            ],
          ],
        },
        properties: {
          groundFloorUse: b.groundFloorUse,
          hasActiveDiningMatch: Boolean(b.hasActiveDiningMatch),
          heightMeters: b.heightMeters,
        },
      })),
    };

    layer.addGeoJson(geojson);
    layer.setStyle((feature) => {
      const diningMatch = Boolean(feature.getProperty('hasActiveDiningMatch'));
      const use = feature.getProperty('groundFloorUse');

      if (diningMatch) {
        return {
          fillColor: '#E31E24',
          fillOpacity: 0.78,
          strokeColor: '#991B1B',
          strokeWeight: 1,
          clickable: false,
          zIndex: 4,
        };
      }
      if (use === 'retail_dining' || use === 'commercial_service') {
        return {
          fillColor: '#00AEEF',
          fillOpacity: use === 'retail_dining' ? 0.56 : 0.34,
          strokeColor: '#004B8D',
          strokeWeight: 0.75,
          clickable: false,
          zIndex: 3,
        };
      }
      return {
        fillColor: '#94A3B8',
        fillOpacity: 0.25,
        strokeColor: '#64748B',
        strokeWeight: 0.5,
        clickable: false,
        zIndex: 2,
      };
    });
  }, [map, analysis.clippedBuildings, showPlateau]);

  // Render live route preview using modern Routes API JS SDK (Route.computeRoutes)
  useEffect(() => {
    if (!map || !routesLib) return;

    routePolylinesRef.current.forEach((p) => p.setMap(null));
    routePolylinesRef.current = [];

    if (!routeTarget) return;

    let cancelled = false;

    const computePreview = async () => {
      try {
        const travelMode =
          routeTarget.distanceMeters > 800 && !stepFreeMode
            ? routesLib.TravelMode.TRANSIT
            : routesLib.TravelMode.WALKING;

        const response = await routesLib.Route.computeRoutes({
          origin: analysis.origin.location,
          destination: routeTarget.location,
          travelMode,
          fields: ['path', 'legs'],
        });

        if (cancelled) return;
        const route = response.routes?.[0];
        if (route) {
          const polylines = route.createPolylines({
            polylineOptions: {
              strokeColor: '#E31E24',
              strokeOpacity: 0.9,
              strokeWeight: 4,
              zIndex: 10,
            },
          });
          polylines.forEach((p) => p.setMap(map));
          routePolylinesRef.current = polylines;
        }
      } catch {
        // Fallback straight guide line if Routes API quota/mode unavailable
        if (!cancelled) {
          const fallback = new google.maps.Polyline({
            path: [analysis.origin.location, routeTarget.location],
            geodesic: true,
            strokeColor: '#E31E24',
            strokeOpacity: 0.75,
            strokeWeight: 3,
            zIndex: 10,
            map,
          });
          routePolylinesRef.current = [fallback];
        }
      }
    };

    void computePreview();

    return () => {
      cancelled = true;
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
    };
  }, [map, routesLib, analysis.origin.location, routeTarget, stepFreeMode]);

  return null;
}

function TransitStopMarker({
  node,
  language,
  isSelected,
  onSelect,
  onClose,
}: {
  node: TransitStopNode;
  language: Language;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const bgColor =
    node.category === 'rail'
      ? '#004B8D'
      : node.category === 'bus_drt'
      ? '#00AEEF'
      : '#003366';

  const badgeChar =
    node.mode === 'rail'
      ? 'R'
      : node.mode === 'bus'
      ? 'B'
      : node.mode === 'drt'
      ? 'D'
      : node.mode === 'ferry'
      ? 'F'
      : 'C';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={node.location}
        title={language === 'ja' ? node.nameJa : node.name}
        onClick={onSelect}
        zIndex={15}
      >
        <button
          type="button"
          aria-label={language === 'ja' ? node.nameJa : node.name}
          className="w-6 h-6 rounded-full border-2 border-white shadow-md flex items-center justify-center text-[10px] font-bold text-white cursor-pointer hover:scale-110 transition-transform"
          style={{ backgroundColor: bgColor }}
        >
          {badgeChar}
        </button>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={260}>
          <div className="font-sans text-[#003366] p-0.5">
            <div className="text-xs font-bold leading-snug">
              {language === 'ja' ? node.nameJa : node.name}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-[#64748B]">
              <span>{node.hasElevator ? 'Elevator ✓' : 'Stairs only'}</span>
              <span aria-hidden="true">·</span>
              <span>Sidewalk {node.sidewalkWidthMeters.toFixed(1)}m</span>
            </div>
            <div className="mt-2 space-y-1 border-t border-[#CBD5E1] pt-1.5">
              {node.lines.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#003366] truncate">
                    {l.code} {language === 'ja' ? l.nameJa : l.name}
                  </span>
                  <span className="text-[#64748B] tabular-nums shrink-0">Last {l.lastDeparture}</span>
                </div>
              ))}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function DiningPlaceMarker({
  place,
  rankIndex,
  isSelected,
  inItinerary,
  onSelect,
  onClose,
  onAddItinerary,
}: {
  place: DiningPlace;
  rankIndex: number;
  isSelected: boolean;
  inItinerary: boolean;
  onSelect: () => void;
  onClose: () => void;
  onAddItinerary: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isTopRated = (place.rating ?? 0) >= 4.4;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={onSelect}
        zIndex={isSelected ? 40 : 25}
      >
        <button
          type="button"
          aria-label={`${place.name} (${place.rating ?? 'N/A'} stars, ${place.ptTier} transit)`}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full border-2 border-white shadow-md text-[11px] font-bold tabular-nums cursor-pointer transition-transform ${
            isSelected
              ? 'scale-[1.15] bg-[#003366] text-white'
              : isTopRated
              ? 'bg-[#E31E24] text-white hover:scale-105'
              : 'bg-[#004B8D] text-white hover:scale-105'
          }`}
        >
          <span>{rankIndex + 1}</span>
          {place.rating && <span className="text-[10px] opacity-95">{place.rating.toFixed(1)}★</span>}
        </button>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={280}>
          <div className="font-sans text-[#003366] p-0.5">
            <div className="text-[13px] font-bold leading-tight">{place.name}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#64748B] tabular-nums">
              <span>{place.primaryType}</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#E31E24]">
                {place.rating ? `${place.rating.toFixed(1)}★` : 'Unrated'}
              </span>
              {place.userRatingCount && <span>({place.userRatingCount})</span>}
            </div>
            <div className="mt-1.5 text-[11px] text-[#003366] tabular-nums">
              <span className="font-bold">PT Friendly: {place.ptTier}</span>
              <span className="text-[#64748B]">
                {' '}
                · {place.distanceMeters}m (~{place.walkMinutes} min)
              </span>
            </div>
            {place.address && (
              <div className="mt-1 text-[11px] text-[#64748B] line-clamp-2">{place.address}</div>
            )}
            <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#CBD5E1]">
              <button
                type="button"
                onClick={onAddItinerary}
                disabled={inItinerary}
                className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors ${
                  inItinerary
                    ? 'bg-[#F4F6F9] text-[#64748B] cursor-default'
                    : 'bg-[#004B8D] text-white hover:bg-[#003366] cursor-pointer'
                }`}
              >
                {inItinerary ? 'Added to Itinerary ✓' : '+ Add to Itinerary'}
              </button>
              {place.googleMapsURI && (
                <a
                  href={place.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#004B8D] hover:underline"
                >
                  Maps <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function SpatialMapCanvas({
  analysis,
  diningPlaces,
  selectedDining,
  onSelectDining,
  onSelectOrigin,
  onAddItinerary,
  itineraryIds,
  language,
  onToggleLanguage,
  routeTarget,
  onClearRoute,
}: SpatialMapCanvasProps) {
  const map = useMap();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showPlateau, setShowPlateau] = useState(true);
  const [selectedStop, setSelectedStop] = useState<TransitStopNode | null>(null);

  const { suggestions, isLoading: searchLoading, selectSuggestion, resetSession } =
    useOriginAutocomplete(searchQuery, language);

  // Pan map smoothly when origin changes
  useEffect(() => {
    if (!map) return;
    map.panTo(analysis.origin.location);
  }, [map, analysis.origin.location.lat, analysis.origin.location.lng]);

  // Adjust zoom gently when buffer radius crosses thresholds
  const handleZoom = useCallback(
    (delta: number) => {
      if (!map) return;
      const current = map.getZoom() ?? 16;
      map.setZoom(Math.max(12, Math.min(19, current + delta)));
    },
    [map]
  );

  const handleRecenter = useCallback(() => {
    if (!map) return;
    map.panTo(analysis.origin.location);
    map.setZoom(analysis.radiusMeters >= 1000 ? 15 : 16);
  }, [map, analysis.origin.location, analysis.radiusMeters]);

  const handlePickPreset = (preset: OriginLocation) => {
    onSelectOrigin(preset);
    setSearchQuery('');
    setSearchFocused(false);
    resetSession();
  };

  const handlePickSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    const resolved = await selectSuggestion(suggestion);
    if (resolved) {
      onSelectOrigin(resolved);
      setSearchQuery('');
      setSearchFocused(false);
    }
  };

  const handleMapClick = (ev: { detail: { latLng?: LatLngLiteral | null } }) => {
    const ll = ev.detail.latLng;
    if (!ll) return;
    setSelectedStop(null);
    onSelectDining(null);
    onSelectOrigin({
      id: `pin-${ll.lat.toFixed(4)}-${ll.lng.toFixed(4)}`,
      name: `Pinned Origin (${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)})`,
      nameJa: `指定地点 (${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)})`,
      address: 'Tokyo Custom Pin',
      location: { lat: ll.lat, lng: ll.lng },
    });
  };

  return (
    <div className="relative w-full h-full bg-[#F4F6F9]" data-testid="spatial-map-canvas">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={analysis.origin.location}
        defaultZoom={16}
        gestureHandling="greedy"
        disableDefaultUI={true}
        clickableIcons={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={handleMapClick}
        className="w-full h-full"
      >
        <BufferAndPlateauOverlay
          analysis={analysis}
          showPlateau={showPlateau}
          routeTarget={routeTarget}
          stepFreeMode={analysis.stepFreeMode}
        />

        {/* Active Origin Pin (Draggable) */}
        <AdvancedMarker
          position={analysis.origin.location}
          draggable={true}
          zIndex={50}
          title={language === 'ja' ? analysis.origin.nameJa : analysis.origin.name}
          onDragEnd={(e) => {
            if (!e.latLng) return;
            onSelectOrigin({
              id: `drag-${Date.now()}`,
              name: `Custom Origin (${e.latLng.lat().toFixed(4)}, ${e.latLng.lng().toFixed(4)})`,
              nameJa: `移動地点 (${e.latLng.lat().toFixed(4)}, ${e.latLng.lng().toFixed(4)})`,
              address: 'Tokyo Map Pin',
              location: { lat: e.latLng.lat(), lng: e.latLng.lng() },
            });
          }}
        >
          <div className="flex flex-col items-center -translate-y-1/2">
            <div className="px-2 py-0.5 bg-[#003366] text-white text-[11px] font-bold tracking-tight rounded shadow-md whitespace-nowrap mb-1 border border-white">
              {language === 'ja' ? analysis.origin.nameJa : analysis.origin.name}
            </div>
            <div className="w-5 h-5 rounded-full bg-[#003366] border-[3px] border-white shadow-lg flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[#00AEEF]" />
            </div>
          </div>
        </AdvancedMarker>

        {/* ODPT / GTFS / GBFS Transit Nodes inside active buffer */}
        {analysis.stopsInBuffer.map(({ node }) => (
          <TransitStopMarker
            key={node.id}
            node={node}
            language={language}
            isSelected={selectedStop?.id === node.id}
            onSelect={() => {
              onSelectDining(null);
              setSelectedStop(node);
            }}
            onClose={() => setSelectedStop(null)}
          />
        ))}

        {/* Nearby Dining POIs from Google Places API (New) */}
        {diningPlaces.map((place, idx) => (
          <DiningPlaceMarker
            key={place.id}
            place={place}
            rankIndex={idx}
            isSelected={selectedDining?.id === place.id}
            inItinerary={itineraryIds.has(place.id)}
            onSelect={() => {
              setSelectedStop(null);
              onSelectDining(place);
            }}
            onClose={() => onSelectDining(null)}
            onAddItinerary={() => onAddItinerary(place)}
          />
        ))}
      </GoogleMap>

      {/* Top-Left Floating Map Controls & Origin Search */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-start justify-between gap-3 pointer-events-none">
        <div className="flex items-start gap-2.5 pointer-events-auto">
          {/* Zoom + Recenter Controls */}
          <div className="flex flex-col bg-white border border-[#CBD5E1] rounded-md shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => handleZoom(1)}
              aria-label="Zoom in map"
              className="w-9 h-9 flex items-center justify-center text-[#003366] hover:bg-[#F4F6F9] border-b border-[#CBD5E1] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(-1)}
              aria-label="Zoom out map"
              className="w-9 h-9 flex items-center justify-center text-[#003366] hover:bg-[#F4F6F9] border-b border-[#CBD5E1] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Recenter map to origin"
              className="w-9 h-9 flex items-center justify-center text-[#004B8D] hover:bg-[#F4F6F9] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
            </button>
          </div>

          {/* Search Origin Input + Dropdown */}
          <div className="relative w-72 sm:w-80">
            <div className="flex items-center bg-white border border-[#CBD5E1] rounded-md shadow-sm focus-within:border-[#004B8D] focus-within:ring-2 focus-within:ring-[#004B8D]/15">
              <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                aria-label={language === 'ja' ? '出発地を検索' : 'Search origin in Tokyo'}
                placeholder={
                  language === 'ja'
                    ? '出発地を検索 (例: 渋谷駅, 東京駅)'
                    : 'Search origin (hotel, station, landmark)...'
                }
                className="w-full px-2.5 py-2 text-[13px] text-[#003366] placeholder:text-[#64748B] bg-transparent outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    resetSession();
                  }}
                  aria-label="Clear origin search"
                  className="p-1.5 mr-1 text-[#64748B] hover:text-[#003366] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchFocused && (
              <div className="mt-1.5 bg-white border border-[#CBD5E1] rounded-md shadow-lg overflow-hidden max-h-80 overflow-y-auto">
                {searchQuery.trim().length >= 2 && (
                  <div className="border-b border-[#CBD5E1]">
                    <div className="px-3 py-1.5 bg-[#F4F6F9] text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                      {searchLoading
                        ? 'Searching Google Places...'
                        : 'Places Autocomplete Results'}
                    </div>
                    {suggestions.length === 0 && !searchLoading && (
                      <div className="px-3 py-2 text-xs text-[#64748B]">
                        No matching places in Japan. Select a hub below or click the map.
                      </div>
                    )}
                    {suggestions.map((s, idx) => (
                      <button
                        key={s.placePrediction?.placeId ?? idx}
                        type="button"
                        onClick={() => void handlePickSuggestion(s)}
                        className="w-full text-left px-3 py-2 text-[12px] text-[#003366] hover:bg-[#F4F6F9] border-t border-[#CBD5E1]/50 cursor-pointer"
                      >
                        <div className="font-bold truncate">
                          {s.placePrediction?.mainText?.text ?? s.placePrediction?.text.text}
                        </div>
                        {s.placePrediction?.secondaryText?.text && (
                          <div className="text-[11px] text-[#64748B] truncate">
                            {s.placePrediction.secondaryText.text}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <div className="px-3 py-1.5 bg-[#F4F6F9] flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#003366]">
                      {language === 'ja' ? '主要東京ハブ' : 'Tokyo Anchor Hubs'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchFocused(false)}
                      className="text-[11px] text-[#64748B] hover:text-[#003366] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {PRESET_ORIGINS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePickPreset(preset)}
                      className={`w-full text-left px-3 py-2 text-[12px] hover:bg-[#F4F6F9] border-t border-[#CBD5E1]/50 flex items-center justify-between gap-2 cursor-pointer ${
                        analysis.origin.id === preset.id ? 'bg-[#004B8D]/5' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#003366] truncate">
                          {language === 'ja' ? preset.nameJa : preset.name}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">{preset.address}</div>
                      </div>
                      <Navigation className="w-3.5 h-3.5 text-[#004B8D] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Map Controls: PLATEAU Toggle + EN/JA Switcher */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {routeTarget && (
            <button
              type="button"
              onClick={onClearRoute}
              className="px-3 py-1.5 bg-white border border-[#E31E24] text-[#E31E24] rounded-md text-xs font-bold shadow-sm hover:bg-[#E31E24]/5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Route · {routeTarget.name}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPlateau((v) => !v)}
            aria-pressed={showPlateau}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-bold shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showPlateau
                ? 'bg-[#004B8D] text-white border-[#004B8D]'
                : 'bg-white text-[#003366] border-[#CBD5E1] hover:bg-[#F4F6F9]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>PLATEAU</span>
          </button>

          <div
            role="group"
            aria-label="Language toggle"
            className="flex items-center bg-white border border-[#CBD5E1] rounded-md shadow-sm p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              aria-pressed={language === 'en'}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                language === 'en'
                  ? 'bg-[#003366] text-white'
                  : 'text-[#64748B] hover:text-[#003366]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('ja')}
              aria-pressed={language === 'ja'}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                language === 'ja'
                  ? 'bg-[#003366] text-white'
                  : 'text-[#64748B] hover:text-[#003366]'
              }`}
            >
              JA
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Left Compact Spatial Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-white/95 backdrop-blur-xs border border-[#CBD5E1] rounded-md px-3 py-2 shadow-sm text-[11px] text-[#003366] flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-[#00AEEF]/70 border border-[#004B8D] inline-block" />
          <span>{language === 'ja' ? '商業活性化 (PLATEAU)' : 'Retail / Dining (PLATEAU)'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-[#E31E24]/75 border border-[#991B1B] inline-block" />
          <span>{language === 'ja' ? '高評価グルメ' : 'Top Dining Match'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#004B8D] inline-block" />
          <span>{language === 'ja' ? '鉄道' : 'Rail / Metro'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#00AEEF] inline-block" />
          <span>{language === 'ja' ? 'バス / DRT' : 'Bus / DRT'}</span>
        </div>
        <span className="text-[#64748B] hidden sm:inline">
          {language === 'ja'
            ? '地図クリックまたはピン移動で起点変更'
            : 'Click map or drag origin pin to relocate'}
        </span>
      </div>
    </div>
  );
}
