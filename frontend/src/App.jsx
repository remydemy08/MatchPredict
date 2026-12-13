import { useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { useAuth } from "./context/useAuth";
import Analysis from "./pages/Analysis";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import Dashboard from "./pages/Dashboard";
import HeadToHead from "./pages/HeadToHead";
import Home from "./pages/Home";
import Leagues from "./pages/Leagues";
import Matches from "./pages/Matches";
import Teams from "./pages/Teams";
import TopPredictions from "./pages/TopPredictions";

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1220] text-emerald-400">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-emerald-400/20 border-t-emerald-400" />
          <p className="text-sm text-slate-300">Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          message: "Please log in or create an account to access this section.",
        }}
      />
    );
  }

  return <Outlet />;
}

function PrivateLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  const labels = {
    "/dashboard": "Dashboard",
    "/match-predict": "Match Predict",
    "/leagues": "Leagues",
    "/teams": "Teams",
    "/matches": "Matches",
    "/analysis": "Analysis",
    "/head-to-head": "Head To Head",
    "/top-predictions": "Today's Top 10",
  };

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("We could not end your server session. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        activePage={labels[location.pathname] || "Match Predict"}
        onLogout={handleLogout}
      />
      <main className="min-h-screen md:ml-64">
        <Navbar
          activePage={labels[location.pathname] || "Match Predict"}
          user={user}
          onLogout={handleLogout}
        />
        <div className="p-4 sm:p-6 lg:p-8">
          {logoutError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {logoutError}
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<PrivateLayout />}>
          <Route path="/match-predict" element={<Analysis />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/leagues" element={<Leagues />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/head-to-head" element={<HeadToHead />} />
          <Route path="/top-predictions" element={<TopPredictions />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
