import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StarRating } from './StarRating';

describe('star rating', () => {
  it('renders five stars and fills the last one by the fraction', () => {
    const { container } = render(<StarRating rating={4.3} />);
    const fills = container.querySelectorAll<HTMLElement>('[data-star-fill]');

    expect(fills).toHaveLength(5);
    expect(fills[0]).toHaveStyle({ width: '100%' });
    expect(fills[3]).toHaveStyle({ width: '100%' });
    expect(fills[4]).toHaveStyle({ width: '30%' });
  });

  it('shows the rating out of five and names it for assistive technology', () => {
    const { container, getByText } = render(<StarRating rating={4.3} />);

    expect(getByText('4,3 из 5')).toBeVisible();
    expect(container.firstElementChild).toHaveAttribute('aria-label', 'Оценка 4,3 из 5');
  });

  it('keeps a whole rating whole', () => {
    const { container, getByText } = render(<StarRating rating={5} />);
    const fills = [...container.querySelectorAll<HTMLElement>('[data-star-fill]')];

    expect(getByText('5 из 5')).toBeVisible();
    expect(fills).toHaveLength(5);
    expect(fills.every((fill) => fill.style.width === '100%')).toBe(true);
  });

  it.each([
    [5, '#FFC107'],
    [4, '#FFA000'],
    [3, '#F57C00'],
    [2, '#E53935'],
    [1, '#C62828'],
  ] as const)('paints a %i-star rating with %s', (rating, color) => {
    const { container } = render(<StarRating rating={rating} />);

    expect(container.querySelector('[data-star-fill]')).toHaveStyle({ color });
  });
});
