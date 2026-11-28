import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Search, Home as HomeIcon, Phone } from "lucide-react";
import StatusBar from "../components/StatusBar";
import { patients } from "../data/patients";
import { revealUp, fade, PAGE_TRANSITION } from "../lib/motion";
import { setPendingCardRect } from "../lib/cardTransitionRect";

type Filter = "all" | "pregnant" | "new-mother";

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [clickedId, setClickedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return patients.filter((p) => {
      if (filter !== "all" && p.category !== filter) return false;
      if (query && !p.name.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [query, filter]);

  const groups: { key: "today" | "tomorrow" | "later"; label: string }[] = [
    { key: "today", label: "Visits due today" },
    { key: "tomorrow", label: "Tomorrow, 27 Jun" },
    { key: "later", label: "Later this week" },
  ];

  return (
    <motion.div
      className="bg-primary-extralight flex flex-col w-full absolute inset-0 overflow-y-auto overflow-x-hidden"
      initial={false}
    >
      <StatusBar />
      <motion.div {...revealUp(0)} className="flex flex-col gap-3 px-4 pt-4 pb-6">
        <motion.h1
          layoutId="page-title"
          layout="position"
          transition={PAGE_TRANSITION}
          className="text-[20px] font-semibold text-heading tracking-tight"
        >
          Women under your care
        </motion.h1>
        <div className="flex items-center gap-2 h-[52px] bg-white border border-divider rounded-2xl px-3">
          <Search size={20} className="text-neutral-medium shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or ABHA ID"
            className="flex-1 outline-none text-[16px] text-body placeholder:text-body bg-transparent"
          />
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ["all", "All", patients.length],
              ["pregnant", "Pregnant", patients.filter((p) => p.category === "pregnant").length],
              ["new-mother", "New Mothers", patients.filter((p) => p.category === "new-mother").length],
            ] as [Filter, string, number][]
          ).map(([key, label, count]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`flex items-baseline gap-2 rounded-full px-3 py-2 border cursor-pointer ${
                filter === key ? "bg-primary border-primary text-white" : "bg-white border-divider text-body"
              }`}
            >
              <span className="text-[14px]">{label}</span>
              <span className={`text-[12px] font-semibold ${filter === key ? "text-white" : "text-heading"}`}>
                {count}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      {groups.map((group, gi) => {
        const items = filtered.filter((p) => p.dueGroup === group.key);
        if (items.length === 0) return null;
        return (
          <div
            key={group.key}
            className={
              gi === 0
                ? "flex flex-col gap-4 px-4 pt-6 pb-6 rounded-t-[32px] bg-gradient-to-b from-primary-light/70 to-transparent"
                : "flex flex-col gap-4 px-4 pt-6 pb-2"
            }
          >
            <motion.p {...revealUp(1)} className="text-[16px] font-semibold text-heading">
              {group.label}
            </motion.p>
            {items.map((p) => {
              const isClicked = p.id === clickedId;
              // The shared avatar/name/stage never get an opacity animation of
              // their own: for the tapped card they must stay fully opaque and
              // only pan/resize via layoutId; for every other card they fade
              // out with the rest of the screen since they have no destination.
              const sharedExit = isClicked ? undefined : { opacity: 0 };
              return (
                <motion.button
                  key={p.id}
                  exit={sharedExit}
                  onClick={(e) => {
                    setPendingCardRect(e.currentTarget.getBoundingClientRect());
                    setClickedId(p.id);
                    navigate(`/patient/${p.id}`);
                  }}
                  className="bg-white rounded-[24px] p-3 flex flex-col gap-3 w-full text-left cursor-pointer"
                >
                  {p.highRisk && (
                    <motion.span
                      exit={fade.exit}
                      transition={PAGE_TRANSITION}
                      className="bg-danger-bg text-danger text-[12px] rounded-full px-2 py-1 self-start"
                    >
                      High Risk Pregnancy
                    </motion.span>
                  )}
                  <div className="flex items-center gap-4 w-full">
                    <motion.img
                      layoutId={`avatar-${p.id}`}
                      layout="position"
                      animate={{ opacity: 1 }}
                      transition={PAGE_TRANSITION}
                      exit={sharedExit}
                      src={p.avatar}
                      alt=""
                      className="size-20 rounded-3xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                      <div className="flex flex-col gap-1">
                        <motion.p
                          layoutId={`name-${p.id}`}
                          layout="position"
                          animate={{ opacity: 1 }}
                          transition={PAGE_TRANSITION}
                          exit={sharedExit}
                          className="text-[20px] font-semibold text-heading tracking-[-0.4px] truncate"
                        >
                          {p.name}
                        </motion.p>
                        <motion.div
                          layoutId={`stage-${p.id}`}
                          layout="position"
                          animate={{ opacity: 1 }}
                          transition={PAGE_TRANSITION}
                          exit={sharedExit}
                          className="flex items-center gap-1.5 text-[14px] text-heading"
                        >
                          <span>{p.category === "pregnant" ? "Pregnant" : "New Mother"}</span>
                          <span className="size-[3px] rounded-full bg-heading/60" />
                          <span>{p.stage}</span>
                        </motion.div>
                      </div>
                      <motion.div exit={fade.exit} transition={PAGE_TRANSITION} className="h-px bg-neutral-light w-full" />
                      <motion.div
                        exit={fade.exit}
                        transition={PAGE_TRANSITION}
                        className="flex items-center gap-3 w-full"
                      >
                        <div className="flex items-center gap-1 flex-1 min-w-0 text-[12px] text-body">
                          <HomeIcon size={16} />
                          <span className="truncate">{p.village}</span>
                        </div>
                        <Phone size={16} className="text-heading shrink-0" />
                      </motion.div>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        );
      })}

      <motion.div {...revealUp(2)} className="p-4">
        <button className="w-full text-center text-[16px] font-semibold text-heading py-2 cursor-pointer">
          See more
        </button>
      </motion.div>
    </motion.div>
  );
}
