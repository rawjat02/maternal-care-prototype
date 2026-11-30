import type { KitItemId } from "../lib/contextClassifier";

export type KitItem = {
  id: KitItemId;
  name: string;
  schedule: string;
  useFor: string;
};

// Exact text from the ASHA antenatal manual's kit table. The schedule is
// fixed national guidance — the app only ever identifies which item is
// being given and renders this text verbatim; it never generates or
// adjusts a dose itself.
export const KIT_ITEMS: Record<KitItemId, KitItem> = {
  folic_acid: {
    id: "folic_acid",
    name: "Folic acid",
    schedule: "One tablet a day through the first three months",
    useFor: "Routine, before iron begins",
  },
  iron_folic_acid: {
    id: "iron_folic_acid",
    name: "Iron and folic acid",
    schedule: "One tablet a day through the second and third trimesters",
    useFor: "Routine prevention of anaemia",
  },
  calcium: {
    id: "calcium",
    name: "Calcium",
    schedule: "Two tablets a day for at least six months, starting after the first trimester",
    useFor: "Routine. Never at the same time as the iron tablet",
  },
  albendazole: {
    id: "albendazole",
    name: "Albendazole",
    schedule: "A single dose after the first trimester",
    useFor: "Routine deworming",
  },
  ors: {
    id: "ors",
    name: "ORS",
    schedule: "Mixed and taken after each loose stool",
    useFor: "Loose motions, tier 1 only",
  },
};
