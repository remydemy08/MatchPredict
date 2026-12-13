import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { AuthContext } from "./contextStore";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const requestVersion = authVersion.current;

    api
      .get("/auth/me")
      .then((response) => {
        if (active && authVersion.current === requestVersion) {
          setUser(response.data.user);
        }
      })
      .catch((error) => {
        if (error.response?.status !== 401) {
          console.error("Could not check the current session:", error);
        }
        if (active && authVersion.current === requestVersion) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    authVersion.current += 1;
    setUser(response.data.user);
    return response.data.user;
  };

  const register = async (details) => {
    const response = await api.post("/auth/register", details);
    return response.data;
  };

  const logout = async () => {
    await api.post("/auth/logout");
    authVersion.current += 1;
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
