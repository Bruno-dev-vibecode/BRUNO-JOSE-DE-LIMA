import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface PerformanceBarProps {
  correct: number;
  wrong: number;
  label?: string;
  subtitle?: string;
  compact?: boolean;
}

/**
 * Dual-coded Acertos vs. Erros percentage bar with explicit icons and tabular numerals.
 * Complies with WCAG AA and never communicates semantic state by hue alone.
 */
export const PerformanceBar: React.FC<PerformanceBarProps> = ({
  correct,
  wrong,
  label,
  subtitle,
  compact = false,
}) => {
  const total = correct + wrong;
  const correctPct = total > 0 ? Math.round((correct / total) * 1000) / 10 : 0;
  const wrongPct = total > 0 ? Math.round((100 - correctPct) * 10) / 10 : 0;

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {(label || subtitle) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            {label && <p className="text-sm font-semibold text-slate-900 truncate">{label}</p>}
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {total} {total === 1 ? 'questão' : 'questões'}
          </span>
        </div>
      )}

      {/* Dual Percentage Progress Track */}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-100 flex ${compact ? 'h-2.5' : 'h-3.5'}`}
        role="img"
        aria-label={`Acertos: ${correctPct}%, Erros: ${wrongPct}%`}
      >
        {total > 0 ? (
          <>
            <div
              className="bg-emerald-600 transition-all duration-300"
              style={{ width: `${correctPct}%` }}
            />
            <div
              className="bg-red-500 transition-all duration-300"
              style={{ width: `${wrongPct}%` }}
            />
          </>
        ) : (
          <div className="w-full bg-slate-200/70" />
        )}
      </div>

      {/* Explicit Semantic Labels + Tabular Numerals */}
      <div className="flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-1.5 text-emerald-700 font-medium tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Acertos: <strong className="font-mono">{correctPct.toFixed(1)}%</strong> ({correct})
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-red-700 font-medium tabular-nums">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Erros: <strong className="font-mono">{wrongPct.toFixed(1)}%</strong> ({wrong})
          </span>
        </div>
      </div>
    </div>
  );
};
