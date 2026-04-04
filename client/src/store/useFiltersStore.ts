import { create } from 'zustand';
import type { Category } from '../types';

interface FiltersState {
  search: string;
  categories: Category[];
  needsRevision: boolean;
  sortColumn: 'title' | 'createdAt' | 'price';
  sortDirection: 'asc' | 'desc';
  page: number;

  setSearch: (search: string) => void;
  toggleCategory: (category: Category) => void;
  setNeedsRevision: (value: boolean) => void;
  setSort: (column: 'title' | 'createdAt' | 'price', direction: 'asc' | 'desc') => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
}

const initialState = {
  search: '',
  categories: [] as Category[],
  needsRevision: false,
  sortColumn: 'createdAt' as const,
  sortDirection: 'desc' as const,
  page: 1,
};

export const useFiltersStore = create<FiltersState>((set) => ({
  ...initialState,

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

  setNeedsRevision: (needsRevision) => set({ needsRevision, page: 1 }),

  setSort: (sortColumn, sortDirection) => set({ sortColumn, sortDirection, page: 1 }),

  setPage: (page) => set({ page }),

  resetFilters: () => set(initialState),
}));
