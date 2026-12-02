import { useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ItineraryDrawer } from './components/ItineraryDrawer';
import { SpatialMapCanvas } from './components/SpatialMapCanvas';
import { TelemetrySidebar } from './components/TelemetrySidebar';
import { useNearbyDiningPlaces } from './hooks/usePlacesDiscovery';
import { analyzeOriginBuffer } from './lib/scoring';
import { PRESET_ORIGINS } from './lib/tokyoOpenData';
import type {
  DiningPlace,
  Language,
  OriginLocation,
  TemporalSegment,
} from './lib/types';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

function TransjapanWorkspace({
  language,
  onToggleLanguage,
}: {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
}) {
  const [origin, setOrigin] = useState<OriginLocation>(PRESET_ORIGINS[0]);
  const [radiusMeters, setRadiusMeters] = useState<number>(500);
  const [segment, setSegment] = useState<TemporalSegment>('lunch');
  const [stepFreeMode, setStepFreeMode] = useState<boolean>(false);
  const [includeOneStopExtension, setIncludeOneStopExtension] = useState<boolean>(false);
  const [minRatingFourPlus, setMinRatingFourPlus] = useState<boolean>(true);
  const [selectedDining, setSelectedDining] = useState<DiningPlace | null>(null);
  const [routeTarget, setRouteTarget] = useState<DiningPlace | null>(null);
  const [itineraryStops, setItineraryStops] = useState<DiningPlace[]>([]);
  const [itineraryOpen, setItineraryOpen] = useState<boolean>(false);

  const {
    places: diningPlaces,
    isLoading: diningLoading,
    error: diningError,
  } = useNearbyDiningPlaces({
    originLocation: origin.location,
    radiusMeters,
    segment,
    stepFreeMode,
    includeOneStopExtension,
    minRating: minRatingFourPlus ? 4.0 : 0,
    language,
  });

  const analysis = useMemo(
    () =>
      analyzeOriginBuffer(
        origin,
        radiusMeters,
        segment,
        stepFreeMode,
        diningPlaces.map((d) => d.location)
      ),
    [origin, radiusMeters, segment, stepFreeMode, diningPlaces]
  );

  const itineraryIds = useMemo(
    () => new Set(itineraryStops.map((s) => s.id)),
    [itineraryStops]
  );

  const handleAddItinerary = (place: DiningPlace) => {
    setItineraryStops((prev) => (prev.some((s) => s.id === place.id) ? prev : [...prev, place]));
  };

  const handleRemoveItinerary = (placeId: string) => {
    setItineraryStops((prev) => prev.filter((s) => s.id !== placeId));
  };

  const handleSelectOrigin = (nextOrigin: OriginLocation) => {
    setOrigin(nextOrigin);
    setSelectedDining(null);
    setRouteTarget(null);
  };

  return (
    <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
      {/* Left 75% Spatial Map Canvas */}
      <div className="relative flex-1 min-h-[45vh] lg:min-h-0 lg:h-full">
        <SpatialMapCanvas
          analysis={analysis}
          diningPlaces={diningPlaces}
          selectedDining={selectedDining}
          onSelectDining={setSelectedDining}
          onSelectOrigin={handleSelectOrigin}
          onAddItinerary={handleAddItinerary}
          itineraryIds={itineraryIds}
          language={language}
          onToggleLanguage={onToggleLanguage}
          routeTarget={routeTarget}
          onClearRoute={() => setRouteTarget(null)}
        />
      </div>

      {/* Right 25% KPI Telemetry Sidebar */}
      <TelemetrySidebar
        analysis={analysis}
        onRadiusChange={setRadiusMeters}
        onSegmentChange={setSegment}
        onToggleStepFree={() => setStepFreeMode((v) => !v)}
        diningPlaces={diningPlaces}
        diningLoading={diningLoading}
        diningError={diningError}
        includeOneStopExtension={includeOneStopExtension}
        onToggleOneStopExtension={() => setIncludeOneStopExtension((v) => !v)}
        minRatingFourPlus={minRatingFourPlus}
        onToggleMinRating={() => setMinRatingFourPlus((v) => !v)}
        selectedDining={selectedDining}
        onSelectDining={(place) => setSelectedDining(place)}
        onPreviewRoute={(place) => {
          setSelectedDining(place);
          setRouteTarget(place);
        }}
        onAddItinerary={handleAddItinerary}
        itineraryCount={itineraryStops.length}
        itineraryIds={itineraryIds}
        onOpenItinerary={() => setItineraryOpen(true)}
        language={language}
      />

      <ItineraryDrawer
        isOpen={itineraryOpen}
        onClose={() => setItineraryOpen(false)}
        origin={origin}
        stops={itineraryStops}
        segment={segment}
        stepFreeMode={stepFreeMode}
        onRemoveStop={handleRemoveItinerary}
        onClearAll={() => setItineraryStops([])}
        onPreviewRoute={(place) => {
          setSelectedDining(place);
          setRouteTarget(place);
        }}
        language={language}
      />
    </main>
  );
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F6F9]">
      {!GOOGLE_MAPS_API_KEY && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0"
        >
          Google Maps API key is not configured for this build. Add{' '}
          <code className="font-mono font-semibold">VITE_GOOGLE_MAPS_API_KEY</code> to your
          environment or GitHub Actions secrets and rebuild.
        </div>
      )}

      {quotaExceeded && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language={language}
        region="JP"
        libraries={['places', 'marker', 'routes', 'geometry']}
      >
        <TransjapanWorkspace language={language} onToggleLanguage={setLanguage} />
      </APIProvider>
    </div>
  );
}
