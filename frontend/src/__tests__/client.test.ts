import { describe, it, expect, vi, afterEach } from 'vitest';
import { apiClient } from '../api/client';

describe('apiClient.searchEvents date-range serialization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serializes same-day YYYY-MM-DD startDate and endDate using full local-day bounds', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ events: [] })
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiClient.searchEvents('test-token', {
      startDate: '2027-06-15',
      endDate: '2027-06-15'
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String(fetchMock.mock.calls[0][0]);
    const url = new URL(calledUrl, 'http://localhost');
    const startIso = url.searchParams.get('startDate');
    const endIso = url.searchParams.get('endDate');

    expect(startIso).toBe(new Date('2027-06-15T00:00:00.000').toISOString());
    expect(endIso).toBe(new Date('2027-06-15T23:59:59.999').toISOString());
    expect(new Date(startIso!).getTime()).toBeLessThan(new Date(endIso!).getTime());
  });
});
