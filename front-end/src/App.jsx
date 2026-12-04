import { Route, Routes, useParams } from "react-router-dom";
import { Header, Footer } from "@/components/layout/site-layout";
import { Dashboard } from "@/components/dashboard/dashboard";
import { HomePage } from "./pages/HomePage";
import { SearchPage } from "./pages/SearchPage";
import { DoctorPage } from "./pages/DoctorPage";
import { BookingPage } from "./pages/BookingPage";
import { AuthPage } from "./pages/AuthPage";
import { PricingPage } from "./pages/PricingPage";
import { InfoPage } from "./pages/InfoPage";
import { NotFound } from "./pages/NotFound";

// Route parameters are passed to the page components here.
function DoctorRoute() {
  const { id } = useParams();
  return <DoctorPage id={id} />;
}
function BookingRoute() {
  const { id } = useParams();
  return <BookingPage id={id} />;
}
function RegisterRoute() {
  const { role } = useParams();
  return <AuthPage kind="register" role={role} />;
}
function DashboardRoute({ section }) {
  const { page } = useParams();
  return <Dashboard section={section} page={page} />;
}

export default function App() {
  return (
    <>
      <Header />
      {/* Add or change page URLs here; each page lives in the pages folder. */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/medecin/:id" element={<DoctorRoute />} />
        <Route path="/rdv/nouveau/:id" element={<BookingRoute />} />
        <Route path="/login" element={<AuthPage kind="login" />} />
        <Route path="/register/:role?" element={<RegisterRoute />} />
        <Route path="/tarifs" element={<PricingPage />} />
        {["compte", "medecin-espace", "admin"].map((section) => (
          <Route
            key={section}
            path={`/${section}/:page?`}
            element={<DashboardRoute section={section} />}
          />
        ))}
        {["a-propos", "faq", "contact", "conditions", "confidentialite"].map(
          (slug) => (
            <Route
              key={slug}
              path={`/${slug}`}
              element={<InfoPage slug={slug} />}
            />
          ),
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </>
  );
}
