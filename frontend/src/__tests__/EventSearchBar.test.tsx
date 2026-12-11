import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventSearchBar } from '../components/EventSearchBar';
import type { EventSearchParams } from '../types';

const emptyFilters: EventSearchParams = {
  q: '',
  venue: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  includePast: false
};

describe('EventSearchBar', () => {
  it('invokes onChange when filtering by category or keyword and calls onReset', async () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <EventSearchBar
        filters={emptyFilters}
        isAdmin={false}
        onChange={onChange}
        onReset={onReset}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /concert/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ category: 'concert' }));

    await userEvent.type(
      screen.getByPlaceholderText(/search by event name/i),
      'Symphony'
    );
    expect(onChange).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: /reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
