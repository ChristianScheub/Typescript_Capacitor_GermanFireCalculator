import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { SimRange } from '../../views/MonteCarloView';

/**
 * Holds the Monte Carlo simulation range and keeps its start (capital + year)
 * in sync with the current FIRE target. The user can still edit the range;
 * it is only reset when the FIRE target or FIRE year changes.
 *
 * State is adjusted during render instead of in an effect to avoid an extra
 * cascading render:
 * https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
 */
export function useSyncedSimRange(
  fireTarget: number,
  fireYear: number,
  initialEndYear: number,
): [SimRange, Dispatch<SetStateAction<SimRange>>] {
  const [simRange, setSimRange] = useState<SimRange>({
    startCapital: fireTarget,
    startYear: fireYear,
    endYear: initialEndYear,
  });
  const [syncedFrom, setSyncedFrom] = useState({ fireTarget, fireYear });

  if (syncedFrom.fireTarget !== fireTarget || syncedFrom.fireYear !== fireYear) {
    setSyncedFrom({ fireTarget, fireYear });
    setSimRange(prev => ({ ...prev, startCapital: fireTarget, startYear: fireYear }));
  }

  return [simRange, setSimRange];
}
