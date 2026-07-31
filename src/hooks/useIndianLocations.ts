import { useMemo } from 'react';
import { State, City } from 'country-state-city';

export interface LocationOption {
  label: string;
  value: string;
}

export function useIndianLocations(selectedStateName: string) {
  // Load, uppercase, deduplicate, and sort all Indian states
  const stateOptions = useMemo<LocationOption[]>(() => {
    const states = State.getStatesOfCountry('IN').map(s => s.name.toUpperCase());
    const uniqueStates = [...new Set(states)].sort((a, b) => a.localeCompare(b));
    return uniqueStates.map(name => ({ label: name, value: name }));
  }, []);

  // Isolate the isoCode of the currently selected state required to fetch cities (case-insensitive fallback)
  const selectedStateIsoCode = useMemo<string | null>(() => {
    if (!selectedStateName) return null;
    const stateObj = State.getStatesOfCountry('IN').find(
      (s) => s.name.toUpperCase() === selectedStateName.toUpperCase()
    );
    return stateObj ? stateObj.isoCode : null;
  }, [selectedStateName]);

  // Dynamically load, uppercase, deduplicate, and sort cities
  const cityOptions = useMemo<LocationOption[]>(() => {
    if (!selectedStateIsoCode) return [];
    const cities = City.getCitiesOfState('IN', selectedStateIsoCode).map(c => c.name.toUpperCase());
    const uniqueCities = [...new Set(cities)].sort((a, b) => a.localeCompare(b));
    return uniqueCities.map(name => ({ label: name, value: name }));
  }, [selectedStateIsoCode]);

  return {
    stateOptions,
    cityOptions,
  };
}