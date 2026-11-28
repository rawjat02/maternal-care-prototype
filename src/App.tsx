import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import PhoneFrame from "./components/PhoneFrame";
import Home from "./screens/Home";
import PatientDetail from "./screens/PatientDetail";
import Recording from "./screens/Recording";
import MeetingSummary from "./screens/MeetingSummary";
import SendToAnm from "./screens/SendToAnm";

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

export default function App() {
  return (
    <HashRouter>
      <PhoneFrame>
        <AnimatedRoutes />
      </PhoneFrame>
    </HashRouter>
  );
}
