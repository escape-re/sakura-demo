import type { Photo } from '../menu';

interface PhotoImageProps {
  readonly photo: Photo;
  /** Matches the rendered slot so the browser picks the 600 or 1200 px file. */
  readonly sizes: string;
  readonly loading?: 'lazy' | 'eager';
  readonly fetchPriority?: 'high' | 'low' | 'auto';
  readonly className?: string;
}

/**
 * One local photo with both width candidates, explicit 4:3 dimensions and
 * async decoding. Callers own the fixed-aspect wrapper, so the reserved space
 * never shifts while the image loads.
 */
export function PhotoImage({
  photo,
  sizes,
  loading = 'lazy',
  fetchPriority,
  className,
}: PhotoImageProps) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      className={className}
    />
  );
}
