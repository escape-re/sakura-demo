import { DEMO_STRIP_TEXT } from '../app/copy';

/** Thin, persistent demo notice above the header. */
export function DemoStrip() {
  return (
    <div className="bg-hero px-3 py-2 text-center text-xs leading-snug text-paper sm:text-sm">
      <p>{DEMO_STRIP_TEXT}</p>
    </div>
  );
}
