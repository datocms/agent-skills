import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { cda } from '../lib/cda';

const HOME = 'query { home { headline spots { id name tideNote } } }';
const PROMOS = 'query { allPromos(first: 5) { id title cta } }';
const CONFIG = 'query { appConfig { minVersion maintenance } }';

export function useCatalog() {
  const [state, setState] = useState<any>({ loading: true, home: null, promos: [], config: null });

  const load = useCallback(async () => {
    const [home, promos, config] = await Promise.all([cda<any>(HOME), cda<any>(PROMOS), cda<any>(CONFIG)]);
    setState({ loading: false, home: home.home, promos: promos.allPromos, config: config.appConfig });
  }, []);

  useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') load();
    });
    return () => sub.remove();
  }, [load]);

  return state;
}
