import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { initialFiltersState, useFiltersStore } from '../store/useFiltersStore';
import type { Category } from '../types';

const VALID_CATEGORIES: Category[] = ['auto', 'real_estate', 'electronics'];
const VALID_SORT_COLUMNS = ['title', 'createdAt'] as const;
const VALID_SORT_DIRS = ['asc', 'desc'] as const;

type State = ReturnType<typeof useFiltersStore.getState>;

function paramsFromState(state: State): Record<string, string> {
  const out: Record<string, string> = {};
  if (state.search) out.q = state.search;
  if (state.categories.length) out.categories = state.categories.join(',');
  if (state.needsRevision) out.needsRevision = '1';
  if (state.sortColumn !== initialFiltersState.sortColumn) out.sortColumn = state.sortColumn;
  if (state.sortDirection !== initialFiltersState.sortDirection)
    out.sortDirection = state.sortDirection;
  if (state.page !== 1) out.page = String(state.page);
  return out;
}

function stateFromParams(params: URLSearchParams): Partial<State> {
  const result: Partial<State> = {};

  const q = params.get('q');
  if (q !== null) result.search = q;

  const categoriesRaw = params.get('categories');
  if (categoriesRaw !== null) {
    const parsed = categoriesRaw
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is Category => VALID_CATEGORIES.includes(s as Category));
    result.categories = parsed;
  }

  const nr = params.get('needsRevision');
  if (nr !== null) result.needsRevision = nr === '1' || nr === 'true';

  const sc = params.get('sortColumn');
  if (sc && (VALID_SORT_COLUMNS as readonly string[]).includes(sc)) {
    result.sortColumn = sc as State['sortColumn'];
  }

  const sd = params.get('sortDirection');
  if (sd && (VALID_SORT_DIRS as readonly string[]).includes(sd)) {
    result.sortDirection = sd as State['sortDirection'];
  }

  const p = params.get('page');
  if (p !== null) {
    const n = parseInt(p, 10);
    if (Number.isFinite(n) && n > 0) result.page = n;
  }

  return result;
}

function paramsRecordEqual(
  a: Record<string, string>,
  b: Record<string, string>,
): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) if (a[k] !== b[k]) return false;
  return true;
}

function searchParamsToRecord(params: URLSearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  params.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

export function useFiltersUrlSync() {
  const [searchParams, setSearchParams] = useSearchParams();
  const setSearchParamsRef = useRef(setSearchParams);
  const searchParamsRef = useRef(searchParams);
  const initialized = useRef(false);

  setSearchParamsRef.current = setSearchParams;
  searchParamsRef.current = searchParams;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const hasParams = Array.from(searchParams.keys()).length > 0;
    if (hasParams) {
      const fromUrl = stateFromParams(searchParams);
      useFiltersStore.getState().setAll({
        ...initialFiltersState,
        ...fromUrl,
      });
    } else {
      const next = paramsFromState(useFiltersStore.getState());
      if (Object.keys(next).length > 0) {
        setSearchParams(next, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsub = useFiltersStore.subscribe((state) => {
      const next = paramsFromState(state);
      const current = searchParamsToRecord(searchParamsRef.current);
      if (paramsRecordEqual(current, next)) return;
      setSearchParamsRef.current(next, { replace: true });
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!initialized.current) return;
    const fromUrl = stateFromParams(searchParams);
    const current = useFiltersStore.getState();
    const target: State = { ...current, ...initialFiltersState, ...fromUrl };

    const changed =
      target.search !== current.search ||
      target.needsRevision !== current.needsRevision ||
      target.sortColumn !== current.sortColumn ||
      target.sortDirection !== current.sortDirection ||
      target.page !== current.page ||
      target.categories.join(',') !== current.categories.join(',');

    if (changed) {
      useFiltersStore.getState().setAll({
        ...initialFiltersState,
        ...fromUrl,
      });
    }
  }, [searchParams]);
}
