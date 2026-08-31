import { create } from "zustand";
import type { SelectedPoint } from "../types";

export interface Filters {
  country: string; // "all" or country name
  tier: string; // "all" or confidence tier
  cls: string; // "all" or class index as string
  labeled: "all" | "labeled" | "unlabeled";
  minScore: number; // 0..1
}

export const DEFAULT_FILTERS: Filters = {
  country: "all",
  tier: "all",
  cls: "all",
  labeled: "all",
  minScore: 0,
};

interface AppState {
  datasetId: string | null;
  setDatasetId: (id: string) => void;

  filters: Filters;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  setFilters: (f: Filters) => void;
  resetFilters: () => void;

  selected: SelectedPoint | null;
  setSelected: (p: SelectedPoint | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  datasetId: null,
  setDatasetId: (id) => set({ datasetId: id }),

  filters: { ...DEFAULT_FILTERS },
  setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
  setFilters: (f) => set({ filters: f }),
  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),

  selected: null,
  setSelected: (p) => set({ selected: p }),
}));
