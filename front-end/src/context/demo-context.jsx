import { createContext, useContext, useState } from "react";
import {
  doctors as initialDoctors,
  appointments as initialAppointments,
  plans as initialPlans,
  reviews as initialReviews,
  specialites as initialSpecialites,
} from "../data/mock";
// Demo data is shared across pages and resets when the browser reloads.
const DemoContext = createContext(null);
export function DemoProvider({ children }) {
  const [role, setRole] = useState(null);
  const [doctors, setDoctors] = useState(initialDoctors);
  const [appointments, setAppointments] = useState(initialAppointments);
  const [plans, setPlans] = useState(initialPlans);
  const [reviews, setReviews] = useState(initialReviews);
  const [specialites, setSpecialites] = useState(initialSpecialites);
  const [favorites, setFavorites] = useState([]);
  const [toast, setToast] = useState("");
  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 3500);
  };
  return (
    <DemoContext.Provider
      value={{
        role,
        setRole,
        doctors,
        setDoctors,
        appointments,
        setAppointments,
        plans,
        setPlans,
        reviews,
        setReviews,
        specialites,
        setSpecialites,
        favorites,
        setFavorites,
        notify,
      }}
    >
      {children}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </DemoContext.Provider>
  );
}
export const useDemo = () => useContext(DemoContext);
