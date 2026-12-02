import { useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Check,
  Copy,
  Footprints,
  MapPin,
  ShieldCheck,
  TrainFront,
  Trash2,
  X,
} from 'lucide-react';
import { evaluateItinerary } from '../lib/scoring';
import type { DiningPlace, Language, OriginLocation, TemporalSegment } from '../lib/types';

interface ItineraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  origin: OriginLocation;
  stops: DiningPlace[];
  segment: TemporalSegment;
  stepFreeMode: boolean;
  onRemoveStop: (placeId: string) => void;
  onClearAll: () => void;
  onPreviewRoute: (place: DiningPlace) => void;
  language: Language;
}

export function ItineraryDrawer({
  isOpen,
  onClose,
  origin,
  stops,
  segment,
  stepFreeMode,
  onRemoveStop,
  onClearAll,
  onPreviewRoute,
  language,
}: ItineraryDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const summary = evaluateItinerary(origin, stops, segment, stepFreeMode);

  const handleCopySummary = async () => {
    const lines = [
      `Transjapan Itinerary — Origin: ${origin.name} (${segment.toUpperCase()})`,
      ...summary.legs.map(
        (leg, i) =>
          `${i + 1}. ${leg.toPlace.name} · ${leg.recommendedMode.toUpperCase()} (${leg.durationMinutes} min, ${leg.distanceMeters}m) · PT ${leg.toPlace.ptTier}`
      ),
      `Total: ${summary.totalMinutes} min · ${(summary.totalDistanceMeters / 1000).toFixed(2)} km`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Itinerary builder drawer"
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-[400px] bg-white border-l border-[#CBD5E1] shadow-2xl flex flex-col"
    >
      <div className="px-4 py-3.5 border-b border-[#CBD5E1] flex items-center justify-between gap-2 bg-[#003366] text-white">
        <div>
          <h2 className="text-[12px] font-bold uppercase tracking-[0.12em]">
            {language === 'ja' ? '旅程プランナー' : 'ITINERARY BUILDER'}
          </h2>
          <div className="text-[11px] text-white/80 truncate">
            {language === 'ja' ? origin.nameJa : origin.name}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close itinerary drawer"
          className="p-1.5 rounded hover:bg-white/10 text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Summary Bar */}
      <div className="px-4 py-3 bg-[#F4F6F9] border-b border-[#CBD5E1] flex items-center justify-between gap-3 text-xs tabular-nums">
        <div>
          <span className="font-bold text-[#003366]">
            {stops.length} {stops.length === 1 ? 'stop' : 'stops'}
          </span>
          <span className="text-[#64748B]">
            {' '}
            · {summary.totalMinutes} min · {(summary.totalDistanceMeters / 1000).toFixed(2)} km
          </span>
        </div>
        <div className="flex items-center gap-1 font-bold">
          {summary.allReturnSafe ? (
            <span className="inline-flex items-center gap-1 text-[#004B8D]">
              <ShieldCheck className="w-4 h-4" />
              Return Safe
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#E31E24]">
              <AlertTriangle className="w-4 h-4" />
              Last-Train Risk
            </span>
          )}
        </div>
      </div>

      {/* Sequential Timeline Legs */}
      <div className="flex-1 overflow-y-auto tj-scroll p-4">
        {/* Origin Anchor */}
        <div className="flex items-start gap-3 pb-3 border-b border-[#CBD5E1]">
          <div className="w-6 h-6 rounded-full bg-[#003366] text-white flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
              {language === 'ja' ? '出発地' : 'ORIGIN ANCHOR'}
            </div>
            <div className="text-[13px] font-bold text-[#003366] truncate">
              {language === 'ja' ? origin.nameJa : origin.name}
            </div>
            <div className="text-[11px] text-[#64748B] truncate">{origin.address}</div>
          </div>
        </div>

        {stops.length === 0 ? (
          <div className="py-10 text-center">
            <div className="text-[13px] font-bold text-[#003366]">
              {language === 'ja' ? 'まだスポットが追加されていません' : 'No dining stops added yet'}
            </div>
            <p className="mt-1 text-xs text-[#64748B] max-w-xs mx-auto">
              {language === 'ja'
                ? '右側の飲食店リストまたは地図ピンから「Add」をクリックして旅程を作成できます。'
                : 'Click "Add" on any restaurant in the sidebar or map pin to validate multi-stop walk and transit legs.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#CBD5E1]">
            {summary.legs.map((leg, idx) => (
              <div key={leg.toPlace.id} className="py-3.5">
                {/* Travel Leg Header */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#004B8D] font-bold mb-2 tabular-nums">
                  <div className="inline-flex items-center gap-1.5">
                    {leg.recommendedMode === 'walk' && <Footprints className="w-3.5 h-3.5" />}
                    {leg.recommendedMode === 'rail' && <TrainFront className="w-3.5 h-3.5" />}
                    {leg.recommendedMode === 'bus' && <Bus className="w-3.5 h-3.5" />}
                    <span>
                      Leg {idx + 1}: {leg.recommendedMode.toUpperCase()} · {leg.durationMinutes} min (
                      {leg.distanceMeters}m)
                    </span>
                  </div>
                  {leg.transitLineHint && (
                    <span className="text-[10px] text-[#64748B] font-normal truncate">
                      {leg.transitLineHint}
                    </span>
                  )}
                </div>

                {/* Stop Card */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#003366] truncate">
                      {leg.toPlace.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                      {leg.toPlace.rating ? `${leg.toPlace.rating.toFixed(1)}★ · ` : ''}
                      PT Friendly {leg.toPlace.ptTier} ({leg.toPlace.ptScore}/100)
                    </div>
                    {leg.returnWarning && (
                      <div className="mt-1 text-[11px] font-bold text-[#E31E24]">
                        {leg.returnWarning}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewRoute(leg.toPlace)}
                      className="px-2 py-1 text-[11px] font-bold text-[#004B8D] hover:bg-[#F4F6F9] rounded cursor-pointer"
                    >
                      Map
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStop(leg.toPlace.id)}
                      aria-label={`Remove ${leg.toPlace.name}`}
                      className="p-1.5 text-[#64748B] hover:text-[#E31E24] rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {stops.length > 0 && (
        <div className="p-4 border-t border-[#CBD5E1] bg-[#F4F6F9] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="px-3 py-2 text-xs font-bold text-[#64748B] hover:text-[#E31E24] cursor-pointer"
          >
            {language === 'ja' ? 'すべて削除' : 'Clear All'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#004B8D] hover:bg-[#003366] text-white text-xs font-bold rounded transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copied
                ? language === 'ja'
                  ? 'コピーしました'
                  : 'Copied Plan'
                : language === 'ja'
                ? '旅程をコピー'
                : 'Copy Itinerary'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
