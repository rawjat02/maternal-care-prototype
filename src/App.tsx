import { HashRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import PhoneFrame from "./components/PhoneFrame";
import Home from "./screens/Home";
import PatientDetail from "./screens/PatientDetail";
import Recording from "./screens/Recording";
import MeetingSummary from "./screens/MeetingSummary";
import SendToAnm from "./screens/SendToAnm";
import ClassifierHarness from "./screens/ClassifierHarness";
import { useAppStore } from "./store/useAppStore";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/patient/:id" element={<PatientDetail />} />
        <Route path="/patient/:id/record" element={<Recording />} />
        <Route path="/patient/:id/summary" element={<MeetingSummary />} />
        <Route path="/patient/:id/send/:visitId" element={<SendToAnm />} />
      </Routes>
    </AnimatePresence>
  );
}

// Temporary dev-only testing controls, rendered outside the phone mockup.
// Safe to delete this component (and its <DevControls /> usage below) after testing.
function DevControls() {
  const navigate = useNavigate();
  const location = useLocation();
  const resetVisits = useAppStore((s) => s.resetVisits);

  // Either button wipes every visit recorded this session (so a re-test
  // starts from a clean slate, not piled on top of the last run's Visit
  // 3/4/5) and drops back to the current patient's detail page — or Home
  // if there's no patient in the current route.
  function resetAndGoBack() {
    resetVisits();
    const patientId = location.pathname.match(/^\/patient\/([^/]+)/)?.[1];
    navigate(patientId ? `/patient/${patientId}` : "/");
  }

  return (
    <div className="fixed top-4 right-4 flex gap-2 z-[9999]">
      <button
        onClick={resetAndGoBack}
        className="bg-black/70 hover:bg-black/80 text-white text-[13px] font-semibold rounded-full px-4 py-2 cursor-pointer"
      >
        ← Back
      </button>
      <button
        onClick={resetAndGoBack}
        className="bg-black/70 hover:bg-black/80 text-white text-[13px] font-semibold rounded-full px-4 py-2 cursor-pointer"
      >
        Restart
      </button>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/debug/classifier" element={<ClassifierHarness />} />
        <Route
          path="*"
          element={
            <>
              <PhoneFrame>
                <AnimatedRoutes />
              </PhoneFrame>
              <DevControls />
            </>
          }
        />
      </Routes>
    </HashRouter>
  );
}
