import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { CurrentValueProvider, useCurrentValue } from '@/contexts/CurrentValueContext';

let probe: { project: (a: number, m: number, y: number) => number };
const Probe = () => {
  probe = useCurrentValue();
  return null;
};

const setup = (enabled: boolean, rate: number) => {
  localStorage.setItem('bwm_current_value', JSON.stringify({ enabled, rate }));
  render(<CurrentValueProvider><Probe /></CurrentValueProvider>);
};

describe('Current Value projection', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('leaves this-month savings unchanged', () => {
    setup(true, 12);
    const now = new Date();
    expect(probe.project(1000, now.getMonth() + 1, now.getFullYear())).toBe(1000);
  });

  it('compounds monthly at the set rate', () => {
    setup(true, 12);
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
    const grown = probe.project(1000, from.getMonth() + 1, from.getFullYear());
    const expected = 1000 * Math.pow(1 + 12 / 100 / 12, 12);
    expect(grown).toBeCloseTo(expected, 6);
    expect(grown).toBeGreaterThan(1000);
  });

  it('future entries stay at their invested value', () => {
    setup(true, 10);
    const now = new Date();
    const future = new Date(now.getFullYear(), now.getMonth() + 3, 1);
    expect(probe.project(500, future.getMonth() + 1, future.getFullYear())).toBe(500);
  });

  it('stores the off state so call sites show plain invested totals', () => {
    setup(false, 12);
    expect(probe.enabled).toBe(false);
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
    // project is pure math; call sites gate growth on `enabled`
    expect(probe.project(1000, from.getMonth() + 1, from.getFullYear())).toBeGreaterThan(1000);
  });
});
