import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { queryClient } from "./api/queryClient";
import { AuthProvider } from "./features/auth/AuthContext";
import { useAuth } from "./features/auth/useAuth";
import Navbar from "./components/Navbar";
import NotFound from "./components/NotFound";
import Home from "./Home";
import Catalog from "./features/catalog/Catalog";
import { PROVIDERS_CONFIGURATION } from "./configuration/providers";
import Login from "./features/auth/Login";
import Register from "./features/auth/Register";
import Dashboard from "./features/lists/Dashboard";
import ListDetails from "./features/lists/ListDetails";

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AuthInterceptor = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
      navigate("/login");
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logout, navigate]);

  return null;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <AuthInterceptor />

          <div className="min-h-screen flex flex-col">
            <Navbar />

            <Routes>
              <Route path="/" element={<Home />} />

              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/list/:id"
                element={
                  <ProtectedRoute>
                    <ListDetails />
                  </ProtectedRoute>
                }
              />

              {Object.entries(PROVIDERS_CONFIGURATION).flatMap(
                ([provider, configuration]) =>
                  configuration.types.map((typeOption) => (
                    <Route
                      key={`${provider}-${typeOption.value}`}
                      path={`/${typeOption.value}`}
                      element={
                        <Catalog provider={provider} type={typeOption.value} />
                      }
                    />
                  )),
              )}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
