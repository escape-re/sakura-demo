import { formatRubles, type ThresholdProgress as ThresholdProgressValue } from '../../lib/money';

interface ThresholdProgressProps {
  readonly title: string;
  readonly progress: ThresholdProgressValue;
  readonly reachedText: string;
  readonly remainingText: (remaining: string) => string;
}

/**
 * One threshold block: title, accessible progress bar and a human message.
 * Remaining amounts are formatted by the caller through the money module.
 */
export function ThresholdProgress({
  title,
  progress,
  reachedText,
  remainingText,
}: ThresholdProgressProps) {
  return (
    <div>
      <p className="text-sm font-medium text-ink">{title}</p>
      <progress
        aria-label={title}
        value={Math.min(progress.subtotal, progress.threshold)}
        max={progress.threshold}
        className="mt-2 h-2 w-full accent-vermilion"
      />
      <p className="mt-1 text-sm leading-snug text-ink/70">
        {progress.reached ? reachedText : remainingText(formatRubles(progress.remaining))}
      </p>
    </div>
  );
}
