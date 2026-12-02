import type { MeterTier } from '../lib/types';

interface DotMatrixMeterProps {
  tier: MeterTier;
  dots: number; // 1..10
  label?: string;
}

/**
 * Transjakarta 10-Dot Matrix Meter (2 rows x 5 columns).
 * Active dots render in TJ Red (#E31E24); inactive dots render in Neutral Grey (#CBD5E1).
 * Always paired with explicit HIGH / MID / LOW uppercase text label.
 */
export function DotMatrixMeter({ tier, dots, label }: DotMatrixMeterProps) {
  const clamped = Math.max(0, Math.min(10, Math.round(dots)));
  const topRow = [0, 1, 2, 3, 4];
  const bottomRow = [5, 6, 7, 8, 9];

  const tierColorClass =
    tier === 'HIGH'
      ? 'text-[#003366]'
      : tier === 'MID'
      ? 'text-[#004B8D]'
      : 'text-[#E31E24]';

  return (
    <div
      className="flex flex-col items-end shrink-0"
      aria-label={`${label ? `${label}: ` : ''}${tier} (${clamped} of 10)`}
    >
      <span
        className={`text-[10px] leading-[12px] font-bold uppercase tracking-[0.06em] mb-1 tabular-nums ${tierColorClass}`}
      >
        {tier}
      </span>
      <div className="flex flex-col gap-[3px]" aria-hidden="true">
        <div className="flex items-center gap-[3px]">
          {topRow.map((idx) => (
            <span
              key={idx}
              className={`inline-block w-[6px] h-[6px] rounded-full transition-colors duration-150 ${
                idx < clamped ? 'bg-[#E31E24]' : 'bg-[#CBD5E1]'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-[3px]">
          {bottomRow.map((idx) => (
            <span
              key={idx}
              className={`inline-block w-[6px] h-[6px] rounded-full transition-colors duration-150 ${
                idx < clamped ? 'bg-[#E31E24]' : 'bg-[#CBD5E1]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
