import axios from "axios";
import { clearSession, getToken } from "./auth";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://api.buyootna.cloud",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== "undefined" &&
      error?.response?.status === 401 &&
      !window.location.pathname.startsWith("/auth/")
    ) {
      clearSession();
      window.location.href = "/auth/login";
    }
    // 2-step became required (ADMIN_TWO_STEP_REQUIRED_FROM): set it up first
    if (
      typeof window !== "undefined" &&
      error?.response?.status === 403 &&
      error?.response?.data?.code === "ADMIN_TWO_STEP_REQUIRED" &&
      !window.location.pathname.startsWith("/auth/")
    ) {
      window.location.href = "/auth/two-step";
    }
    return Promise.reject(error);
  },
);
