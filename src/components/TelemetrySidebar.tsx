import { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Bike,
  Bus,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Footprints,
  ListChecks,
  Plus,
  Route,
  TrainFront,
  Utensils,
} from 'lucide-react';
import { TEMPORAL_SEGMENTS } from '../lib/tokyoOpenData';
import type {
  BufferAnalysis,
  DiningPlace,
  Language,
  ModeSummaryMetrics,
  TemporalSegment,
} from '../lib/types';
import { DotMatrixMeter } from './DotMatrixMeter';

interface TelemetrySidebarProps {
  analysis: BufferAnalysis;
  onRadiusChange: (radiusMeters: number) => void;
  onSegmentChange: (segment: TemporalSegment) => void;
  onToggleStepFree: () => void;
  diningPlaces: DiningPlace[];
  diningLoading: boolean;
  diningError: string | null;
  includeOneStopExtension: boolean;
  onToggleOneStopExtension: () => void;
  minRatingFourPlus: boolean;
  onToggleMinRating: () => void;
  selectedDining: DiningPlace | null;
  onSelectDining: (place: DiningPlace) => void;
  onPreviewRoute: (place: DiningPlace) => void;
  onAddItinerary: (place: DiningPlace) => void;
  itineraryCount: number;
  itineraryIds: Set<string>;
  onOpenItinerary: () => void;
  language: Language;
}

function ModeTelemetryBlock({
  title,
  iconBg,
  icon,
  metrics,
  summaryText,
  segment,
  language,
}: {
  title: string;
  iconBg: string;
  icon: React.ReactNode;
  metrics: ModeSummaryMetrics;
  summaryText: string;
  segment: TemporalSegment;
  language: Language;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="py-3 border-b border-[#CBD5E1]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 rounded-full inline-flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: iconBg }}
              aria-hidden="true"
            >
              {icon}
            </span>
            <h3 className="text-[11px] leading-[14px] font-bold uppercase tracking-[0.08em] text-[#003366]">
              {title}
            </h3>
          </div>
          <div className="mt-1.5 text-[13px] leading-[18px] font-bold text-[#004B8D] tabular-nums">
            {summaryText}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-1 inline-flex items-center gap-1 text-[11px] leading-[14px] text-[#64748B] hover:text-[#003366] cursor-pointer"
          >
            <span>
              {expanded
                ? language === 'ja'
                  ? '- 詳細を閉じる'
                  : '- hide details'
                : language === 'ja'
                ? '+ 詳細を見る'
                : '+ see details'}
            </span>
            {expanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>

        <DotMatrixMeter tier={metrics.tier} dots={metrics.dots} label={title} />
      </div>

      {expanded && (
        <div className="mt-2.5 bg-[#F4F6F9] rounded-md p-2.5 space-y-2 border border-[#CBD5E1]/70">
          {metrics.stops.length === 0 ? (
            <div className="text-[11px] text-[#64748B]">
              {language === 'ja'
                ? 'この範囲内に該当する停留所はありません。範囲を広げてみてください。'
                : 'No active stops inside this buffer radius. Increase radius to expand reach.'}
            </div>
          ) : (
            metrics.stops.map(({ node, distanceMeters, walkMinutes, departuresPerHour, activeLines }) => (
              <div
                key={node.id}
                className="text-[11px] pb-2 last:pb-0 border-b last:border-b-0 border-[#CBD5E1]/70"
              >
                <div className="flex items-center justify-between gap-2 font-bold text-[#003366]">
                  <span className="truncate">
                    {language === 'ja' ? node.nameJa : node.name}
                  </span>
                  <span className="text-[#64748B] font-normal tabular-nums shrink-0">
                    {distanceMeters}m · ~{walkMinutes} min
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#64748B] tabular-nums">
                  <span>{departuresPerHour} dep/hr</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {node.hasElevator && node.stepFreeEntrance
                      ? language === 'ja'
                        ? 'バリアフリー対応 ✓'
                        : 'Step-free & Elevator ✓'
                      : language === 'ja'
                      ? '階段のみ箇所あり'
                      : 'Partial stairs'}
                  </span>
                  {node.bikeDocksAvailable !== undefined && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{node.bikeDocksAvailable} bikes ready</span>
                    </>
                  )}
                </div>
                {activeLines.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeLines.map((line) => (
                      <span
                        key={line.id}
                        className="text-[10px] font-bold text-[#003366] tabular-nums"
                      >
                        <span
                          className="inline-block w-2 h-2 rounded-xs mr-1 align-middle"
                          style={{ backgroundColor: line.color }}
                        />
                        {line.code} ({line.departuresBySegment[segment]}/hr · Last {line.lastDeparture})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function TelemetrySidebar({
  analysis,
  onRadiusChange,
  onSegmentChange,
  onToggleStepFree,
  diningPlaces,
  diningLoading,
  diningError,
  includeOneStopExtension,
  onToggleOneStopExtension,
  minRatingFourPlus,
  onToggleMinRating,
  selectedDining,
  onSelectDining,
  onPreviewRoute,
  onAddItinerary,
  itineraryCount,
  itineraryIds,
  onOpenItinerary,
  language,
}: TelemetrySidebarProps) {
  const activeSegmentMeta = TEMPORAL_SEGMENTS.find((s) => s.id === analysis.segment)!;
  const sliderPct = ((analysis.radiusMeters - 100) / (1500 - 100)) * 100;

  return (
    <aside
      aria-label="Transit and culinary telemetry sidebar"
      className="w-full lg:w-[370px] xl:w-[395px] h-full bg-white border-t lg:border-t-0 lg:border-l border-[#CBD5E1] flex flex-col shrink-0 overflow-hidden"
    >
      {/* Top Sidebar Brand Header */}
      <div className="px-4 py-3 border-b border-[#CBD5E1] flex items-center justify-between gap-3 shrink-0 bg-white">
        <div className="min-w-0">
          <h1 className="text-[12px] leading-[16px] font-bold uppercase tracking-[0.12em] text-[#003366] truncate">
            KOKOTRANSIT · TOKYO
          </h1>
          <div className="text-[11px] text-[#64748B] truncate">
            {language === 'ja' ? analysis.origin.nameJa : analysis.origin.name}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenItinerary}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#004B8D] hover:bg-[#003366] text-white text-[11px] font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>
            {language === 'ja' ? `旅程 (${itineraryCount})` : `Itinerary (${itineraryCount})`}
          </span>
        </button>
      </div>

      {/* Scrollable Telemetry Body */}
      <div className="flex-1 overflow-y-auto tj-scroll px-4 pb-6">
        {/* 1. Hero Radius Metric & Slider */}
        <section className="py-3.5 border-b border-[#CBD5E1]">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div
                data-testid="hero-radius-value"
                className="text-[42px] leading-[44px] font-bold tracking-[-0.02em] text-[#004B8D] tabular-nums"
              >
                {analysis.radiusMeters} M
              </div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#003366]">
                {language === 'ja' ? '歩行バッファ半径' : 'WALKING BUFFER RADIUS'}
              </div>
            </div>

            <div className="text-right">
              <div
                data-testid="walk-time-readout"
                className="inline-flex items-center gap-1 text-[14px] font-bold text-[#003366] tabular-nums"
              >
                <Footprints className="w-4 h-4 text-[#004B8D]" />
                <span>~{analysis.estimatedBoundaryWalkMinutes} min</span>
              </div>
              <div className="text-[11px] text-[#64748B]">Hokonavi Network</div>
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor="buffer-radius-slider" className="sr-only">
              Buffer radius in meters
            </label>
            <input
              id="buffer-radius-slider"
              type="range"
              min={100}
              max={1500}
              step={50}
              value={analysis.radiusMeters}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              className="w-full tj-slider"
              style={{
                background: `linear-gradient(to right, #004B8D ${sliderPct}%, #CBD5E1 ${sliderPct}%)`,
              }}
            />
            <div className="mt-1 flex justify-between text-[10px] text-[#64748B] tabular-nums">
              <span>100 m</span>
              <span>500 m</span>
              <span>1,000 m</span>
              <span>1,500 m</span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleStepFree}
              aria-pressed={analysis.stepFreeMode}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                analysis.stepFreeMode
                  ? 'bg-[#004B8D] text-white border-[#004B8D]'
                  : 'bg-[#F4F6F9] text-[#003366] border-[#CBD5E1] hover:border-[#004B8D]'
              }`}
            >
              <Accessibility className="w-3.5 h-3.5" />
              <span>
                {analysis.stepFreeMode
                  ? language === 'ja'
                    ? 'バリアフリー優先 (3.2 km/h)'
                    : 'Step-Free Mode ON (3.2 km/h)'
                  : language === 'ja'
                  ? '通常歩行 (4.3 km/h)'
                  : 'Standard Walk (4.3 km/h)'}
              </span>
            </button>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {analysis.barrierFreePct}% accessible
            </span>
          </div>
        </section>

        {/* 2. Temporal Density Segmentation */}
        <section className="py-3 border-b border-[#CBD5E1]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[11px] leading-[14px] font-bold uppercase tracking-[0.08em] text-[#003366]">
              {language === 'ja' ? '時間帯セグメント' : 'TEMPORAL SEGMENT'}
            </h2>
            <span className="text-[11px] font-bold text-[#004B8D] tabular-nums">
              {activeSegmentMeta.hoursLabel}
            </span>
          </div>

          <div
            role="group"
            aria-label="Temporal segment selector"
            className="grid grid-cols-5 gap-1 p-1 bg-[#F4F6F9] rounded-md border border-[#CBD5E1]/60"
          >
            {TEMPORAL_SEGMENTS.map((seg) => {
              const active = seg.id === analysis.segment;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => onSegmentChange(seg.id)}
                  aria-pressed={active}
                  className={`py-1.5 px-1 text-[11px] font-bold rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#00AEEF] text-white shadow-xs'
                      : 'text-[#003366] hover:bg-white'
                  }`}
                >
                  {language === 'ja' ? seg.shortJa : seg.shortEn}
                </button>
              );
            })}
          </div>

          {analysis.lastTrainAlert.active && (
            <div
              role="alert"
              className="mt-2.5 p-2.5 rounded-md bg-[#E31E24]/8 border border-[#E31E24]/30 flex items-start gap-2 text-[11px] text-[#003366]"
            >
              <AlertTriangle className="w-4 h-4 text-[#E31E24] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#E31E24]">
                  {language === 'ja' ? '終電・深夜運行アラート' : 'Last-Train Alert'}
                </div>
                <div className="mt-0.5 leading-snug">
                  {language === 'ja'
                    ? analysis.lastTrainAlert.messageJa
                    : analysis.lastTrainAlert.messageEn}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Culinary & PLATEAU Activation */}
        <section className="py-3 border-b border-[#CBD5E1]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[11px] leading-[14px] font-bold uppercase tracking-[0.08em] text-[#003366]">
                {language === 'ja' ? '飲食店・街区活性化 (PLATEAU)' : 'CULINARY ACTIVATION'}
              </h2>
              <div className="mt-1.5 flex items-center gap-1.5 text-[13px] leading-[18px] font-bold text-[#E31E24] tabular-nums">
                <Utensils className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {diningPlaces.length} spots · {analysis.culinaryActivationPct}% active
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                {analysis.activeBuildingsCount} / {analysis.totalBuildingsCount} PLATEAU ground-floor retail
              </div>
            </div>

            <DotMatrixMeter
              tier={analysis.culinaryActivationTier}
              dots={analysis.culinaryActivationDots}
              label="Culinary activation"
            />
          </div>
        </section>

        {/* 4. Access to Public Transport */}
        <section aria-label="Access to public transport">
          <div className="pt-3 pb-1 flex items-center justify-between gap-2">
            <h2 className="text-[11px] leading-[14px] font-bold uppercase tracking-[0.08em] text-[#003366]">
              {language === 'ja' ? '公共交通アクセス (ODPT/GTFS)' : 'ACCESS TO PUBLIC TRANS.'}
            </h2>
            <span className="text-[11px] font-bold text-[#004B8D] tabular-nums">
              S_PT {analysis.overallScore}/100 · {analysis.overallTier}
            </span>
          </div>

          <ModeTelemetryBlock
            title={language === 'ja' ? '鉄道・メトロ' : 'RAIL & METRO'}
            iconBg="#004B8D"
            icon={<TrainFront className="w-2.5 h-2.5" />}
            metrics={analysis.railMetrics}
            segment={analysis.segment}
            language={language}
            summaryText={
              analysis.railMetrics.stopCount > 0
                ? `${analysis.railMetrics.stopCount} ${
                    analysis.railMetrics.stopCount === 1 ? 'stop' : 'stops'
                  }, ${analysis.railMetrics.lineCount} ${
                    analysis.railMetrics.lineCount === 1 ? 'line' : 'lines'
                  } · ${analysis.railMetrics.departuresPerHour} dep/hr`
                : language === 'ja'
                ? '範囲内に駅なし'
                : '0 stops inside radius'
            }
          />

          <ModeTelemetryBlock
            title={language === 'ja' ? 'バス・デマンド交通' : 'BUS & DRT'}
            iconBg="#00AEEF"
            icon={<Bus className="w-2.5 h-2.5" />}
            metrics={analysis.busDrtMetrics}
            segment={analysis.segment}
            language={language}
            summaryText={
              analysis.busDrtMetrics.stopCount > 0
                ? `${analysis.busDrtMetrics.stopCount} ${
                    analysis.busDrtMetrics.stopCount === 1 ? 'stop' : 'stops'
                  }, ${analysis.busDrtMetrics.lineCount} ${
                    analysis.busDrtMetrics.lineCount === 1 ? 'route' : 'routes'
                  } · ${analysis.busDrtMetrics.departuresPerHour} dep/hr`
                : language === 'ja'
                ? '範囲内にバス停なし'
                : '0 stops inside radius'
            }
          />

          <ModeTelemetryBlock
            title={language === 'ja' ? 'シェアサイクル・水上バス' : 'BIKE & BARRIER-FREE'}
            iconBg="#003366"
            icon={<Bike className="w-2.5 h-2.5" />}
            metrics={analysis.bikeFerryMetrics}
            segment={analysis.segment}
            language={language}
            summaryText={`${analysis.bikeFerryMetrics.stopCount} ${
              analysis.bikeFerryMetrics.stopCount === 1 ? 'port' : 'ports'
            } · ${analysis.barrierFreePct}% step-free`}
          />
        </section>

        {/* 5. Top Dining in Buffer (Google Places API New) */}
        <section className="pt-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] leading-[14px] font-bold uppercase tracking-[0.08em] text-[#003366]">
              {language === 'ja' ? '周辺おすすめ飲食店' : 'TOP DINING IN BUFFER'}
            </h2>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {diningPlaces.length} results
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 pb-2 border-b border-[#CBD5E1]">
            <button
              type="button"
              onClick={onToggleMinRating}
              aria-pressed={minRatingFourPlus}
              className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                minRatingFourPlus
                  ? 'bg-[#003366] text-white border-[#003366]'
                  : 'bg-[#F4F6F9] text-[#003366] border-[#CBD5E1]'
              }`}
            >
              ≥ 4.0★ Only
            </button>
            <button
              type="button"
              onClick={onToggleOneStopExtension}
              aria-pressed={includeOneStopExtension}
              className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                includeOneStopExtension
                  ? 'bg-[#004B8D] text-white border-[#004B8D]'
                  : 'bg-[#F4F6F9] text-[#003366] border-[#CBD5E1]'
              }`}
            >
              +1 Stop Extension
            </button>
          </div>

          {diningLoading && (
            <div className="py-4 space-y-3" aria-label="Loading dining places">
              {[0, 1, 2].map((skeleton) => (
                <div key={skeleton} className="animate-pulse py-2 border-b border-[#CBD5E1]/60">
                  <div className="h-3.5 w-2/3 bg-[#F4F6F9] rounded" />
                  <div className="mt-2 h-2.5 w-1/2 bg-[#F4F6F9] rounded" />
                </div>
              ))}
            </div>
          )}

          {!diningLoading && diningError && (
            <div className="mt-3 p-3 rounded bg-[#F4F6F9] border border-[#CBD5E1] text-xs text-[#E31E24]">
              {diningError}
            </div>
          )}

          {!diningLoading && !diningError && diningPlaces.length === 0 && (
            <div className="mt-3 p-3 rounded bg-[#F4F6F9] border border-[#CBD5E1] text-xs text-[#64748B]">
              {language === 'ja'
                ? '条件に合う飲食店が範囲内にありません。半径を広げるか「+1 Stop Extension」をお試しください。'
                : 'No matching dining spots inside this buffer. Expand the radius slider or enable +1 Stop Extension.'}
            </div>
          )}

          {!diningLoading && diningPlaces.length > 0 && (
            <div className="divide-y divide-[#CBD5E1]">
              {diningPlaces.map((place, idx) => {
                const isSelected = selectedDining?.id === place.id;
                const inPlan = itineraryIds.has(place.id);
                return (
                  <div
                    key={place.id}
                    className={`py-3 transition-colors ${
                      isSelected ? 'bg-[#004B8D]/5 -mx-2 px-2 rounded' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectDining(place)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="text-[13px] leading-[17px] font-bold text-[#003366] group-hover:text-[#004B8D] truncate">
                          {idx + 1}. {place.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B] tabular-nums">
                          <span className="font-bold text-[#E31E24]">
                            {place.rating ? `${place.rating.toFixed(1)}★` : 'N/A'}
                          </span>
                          {place.userRatingCount && <span>({place.userRatingCount})</span>}
                          <span aria-hidden="true">·</span>
                          <span>{place.primaryType}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {place.distanceMeters}m (~{place.walkMinutes} min)
                          </span>
                          {place.isOneStopExtension && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-[#004B8D]">+1 Stop</span>
                            </>
                          )}
                        </div>
                      </button>

                      <DotMatrixMeter
                        tier={place.ptTier}
                        dots={place.ptDots}
                        label={`${place.name} transit score`}
                      />
                    </div>

                    {place.lateNightReturnRisk && (
                      <div className="mt-1 text-[10px] font-bold text-[#E31E24]">
                        Return transit sparse after {place.earliestReturnLastTrain ?? '23:30'}
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPreviewRoute(place)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD5E1] hover:border-[#004B8D] text-[11px] font-bold text-[#003366] cursor-pointer whitespace-nowrap"
                        >
                          <Route className="w-3 h-3 text-[#004B8D]" />
                          <span>{language === 'ja' ? 'ルート' : 'Route'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddItinerary(place)}
                          disabled={inPlan}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap ${
                            inPlan
                              ? 'bg-[#F4F6F9] text-[#64748B] cursor-default'
                              : 'bg-[#004B8D] hover:bg-[#003366] text-white cursor-pointer'
                          }`}
                        >
                          {inPlan ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{language === 'ja' ? '追加済' : 'Added'}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>{language === 'ja' ? '旅程に追加' : 'Add'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {place.googleMapsURI && (
                        <a
                          href={place.googleMapsURI}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#004B8D]"
                        >
                          <span>Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {place.attributions && place.attributions.length > 0 && (
                      <div className="mt-1 text-[10px] text-[#64748B]">
                        Data: {place.attributions.map((a) => a.provider).join(', ')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
