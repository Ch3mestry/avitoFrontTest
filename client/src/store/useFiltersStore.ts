import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Category } from '../types';

export interface FiltersState {
  search: string;
  categories: Category[];
  needsRevision: boolean;
  sortColumn: 'title' | 'createdAt';
  sortDirection: 'asc' | 'desc';
  page: number;

  setSearch: (search: string) => void;
  toggleCategory: (category: Category) => void;
  setCategories: (categories: Category[]) => void;
  setNeedsRevision: (value: boolean) => void;
  setSort: (column: 'title' | 'createdAt', direction: 'asc' | 'desc') => void;
  setPage: (page: number) => void;
  setAll: (state: Partial<FiltersState>) => void;
  resetFilters: () => void;
}

export const initialFiltersState = {
  search: '',
  categories: [] as Category[],
  needsRevision: false,
  sortColumn: 'createdAt' as const,
  sortDirection: 'desc' as const,
  page: 1,
};

export const useFiltersStore = create<FiltersState>()(
  persist(
    (set) => ({
      ...initialFiltersState,

      setSearch: (search) => set({ search, page: 1 }),

      toggleCategory: (category) =>
        set((state) => {
          const exists = state.categories.includes(category);
          return {
            categories: exists
              ? state.categories.filter((c) => c !== category)
              : [...state.categories, category],
            page: 1,
          };
        }),

      setCategories: (categories) => set({ categories, page: 1 }),

      setNeedsRevision: (needsRevision) => set({ needsRevision, page: 1 }),

      setSort: (sortColumn, sortDirection) => set({ sortColumn, sortDirection, page: 1 }),

      setPage: (page) => set({ page }),

      setAll: (partial) => set(partial as FiltersState),

      resetFilters: () => set(initialFiltersState),
    }),
    {
      name: 'avito-filters',
      partialize: (state) => ({
        search: state.search,
        categories: state.categories,
        needsRevision: state.needsRevision,
        sortColumn: state.sortColumn,
        sortDirection: state.sortDirection,
        page: state.page,
      }),
    },
  ),
);
