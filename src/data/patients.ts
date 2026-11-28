import sunita from "../assets/people/sunita.png";
import urmiCard from "../assets/people/urmi_card2.png";
import urmiDetail from "../assets/people/urmi_detail.png";
import meena from "../assets/people/meena.png";
import lata from "../assets/people/lata.png";
import hemlata from "../assets/people/hemlata.png";
import aruna from "../assets/people/aruna.png";
import malti from "../assets/people/malti.png";

export const asha = {
  name: "Sunita Dash",
  avatar: sunita,
};

export type PastVisit = {
  id: string;
  title: string;
  date: string;
  sentToAnm: boolean;
};

export type Patient = {
  id: string;
  name: string;
  avatar: string;
  category: "pregnant" | "new-mother";
  stage: string;
  highRisk: boolean;
  village: string;
  phone: string;
  age: number;
  dueDate?: string;
  lastVisit: string;
  address: string;
  awc: string;
  ancVisits: string;
  nextVisit: string;
  dueGroup: "today" | "tomorrow" | "later";
  checksDone: number;
  checksTotal: number;
  pastVisits: PastVisit[];
};

export const patients: Patient[] = [
  {
    id: "urmi-devi",
    name: "Urmi Devi",
    avatar: urmiCard,
    category: "pregnant",
    stage: "12th week",
    highRisk: true,
    village: "Mandir Gali",
    phone: "+91 98765 43210",
    age: 36,
    dueDate: "14 Dec 2027",
    lastVisit: "26 May",
    address: "12/4, Sector 7, Noida",
    awc: "Sector 7 AWC",
    ancVisits: "3 completed",
    nextVisit: "02 Sep 2027",
    dueGroup: "today",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [
      { id: "v2", title: "Visit 2", date: "18 Aug 2026", sentToAnm: true },
      { id: "v1", title: "Registration", date: "1 Aug 2026", sentToAnm: true },
    ],
  },
  {
    id: "meena-rani",
    name: "Meena Rani",
    avatar: meena,
    category: "new-mother",
    stage: "3 months",
    highRisk: false,
    village: "Mandir Gali",
    phone: "+91 98765 12345",
    age: 24,
    lastVisit: "20 May",
    address: "4/2, Mandir Gali, Rampur",
    awc: "Rampur AWC",
    ancVisits: "4 completed",
    nextVisit: "10 Jul 2026",
    dueGroup: "today",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [{ id: "v1", title: "Registration", date: "2 Mar 2026", sentToAnm: true }],
  },
  {
    id: "lata-sah",
    name: "Lata Sah",
    avatar: lata,
    category: "pregnant",
    stage: "18th week",
    highRisk: true,
    village: "Mandir Gali",
    phone: "+91 98765 22222",
    age: 29,
    dueDate: "02 Oct 2026",
    lastVisit: "10 Jun",
    address: "7/1, Mandir Gali, Rampur",
    awc: "Rampur AWC",
    ancVisits: "2 completed",
    nextVisit: "27 Jun 2026",
    dueGroup: "tomorrow",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [{ id: "v1", title: "Registration", date: "15 Apr 2026", sentToAnm: true }],
  },
  {
    id: "hemlata-toppo",
    name: "Hemlata Toppo",
    avatar: hemlata,
    category: "new-mother",
    stage: "1 year",
    highRisk: false,
    village: "Mandir Gali",
    phone: "+91 98765 33333",
    age: 27,
    lastVisit: "5 Jun",
    address: "9/3, Mandir Gali, Rampur",
    awc: "Rampur AWC",
    ancVisits: "4 completed",
    nextVisit: "27 Jun 2026",
    dueGroup: "tomorrow",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [],
  },
  {
    id: "aruna-biju",
    name: "Aruna Biju",
    avatar: aruna,
    category: "pregnant",
    stage: "12th week",
    highRisk: false,
    village: "Mandir Gali",
    phone: "+91 98765 44444",
    age: 22,
    dueDate: "18 Dec 2026",
    lastVisit: "1 Jun",
    address: "2/9, Mandir Gali, Rampur",
    awc: "Rampur AWC",
    ancVisits: "1 completed",
    nextVisit: "30 Jun 2026",
    dueGroup: "later",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [],
  },
  {
    id: "malti-oraon",
    name: "Malti Oraon",
    avatar: malti,
    category: "pregnant",
    stage: "32nd week",
    highRisk: false,
    village: "Mandir Gali",
    phone: "+91 98765 55555",
    age: 31,
    dueDate: "04 Aug 2026",
    lastVisit: "28 May",
    address: "15/2, Mandir Gali, Rampur",
    awc: "Rampur AWC",
    ancVisits: "5 completed",
    nextVisit: "1 Jul 2026",
    dueGroup: "later",
    checksDone: 0,
    checksTotal: 5,
    pastVisits: [],
  },
];

export const patientDetailAvatar: Record<string, string> = {
  "urmi-devi": urmiDetail,
};

export function getPatient(id: string | undefined) {
  return patients.find((p) => p.id === id);
}
