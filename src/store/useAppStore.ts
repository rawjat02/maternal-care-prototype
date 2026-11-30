import { create } from "zustand";
import { patients as initialPatients, type PastVisit } from "../data/patients";

export type VisitRecord = PastVisit & {
  synced: boolean;
  duration: string;
  checklistDone: number;
  checklistTotal: number;
  photos: string[];
};

const EMPTY_VISITS: VisitRecord[] = [];

type AppState = {
  patients: typeof initialPatients;
  visitsByPatient: Record<string, VisitRecord[]>;
  manualOffline: boolean;
  toggleOffline: () => void;
  isOnline: () => boolean;
  saveVisit: (patientId: string, visit: Omit<VisitRecord, "synced"> & { synced?: boolean }) => VisitRecord;
  markSynced: (patientId: string, visitId: string) => void;
  markSentToAnm: (patientId: string, visitId: string) => void;
  getVisits: (patientId: string) => VisitRecord[];
  /** Drops every visit recorded this testing session, leaving each patient's seeded past visits untouched. */
  resetVisits: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  patients: initialPatients,
  visitsByPatient: {},
  manualOffline: false,
  toggleOffline: () => set((s) => ({ manualOffline: !s.manualOffline })),
  isOnline: () => {
    const { manualOffline } = get();
    if (manualOffline) return false;
    return typeof navigator === "undefined" ? true : navigator.onLine;
  },
  saveVisit: (patientId, visit) => {
    const record: VisitRecord = { ...visit, synced: visit.synced ?? false };
    set((s) => ({
      visitsByPatient: {
        ...s.visitsByPatient,
        [patientId]: [record, ...(s.visitsByPatient[patientId] ?? [])],
      },
    }));
    return record;
  },
  markSynced: (patientId, visitId) => {
    set((s) => ({
      visitsByPatient: {
        ...s.visitsByPatient,
        [patientId]: (s.visitsByPatient[patientId] ?? []).map((v) =>
          v.id === visitId ? { ...v, synced: true } : v
        ),
      },
    }));
  },
  markSentToAnm: (patientId, visitId) => {
    set((s) => ({
      visitsByPatient: {
        ...s.visitsByPatient,
        [patientId]: (s.visitsByPatient[patientId] ?? []).map((v) =>
          v.id === visitId ? { ...v, sentToAnm: true } : v
        ),
      },
    }));
  },
  getVisits: (patientId) => get().visitsByPatient[patientId] ?? EMPTY_VISITS,
  resetVisits: () => set({ visitsByPatient: {} }),
}));
