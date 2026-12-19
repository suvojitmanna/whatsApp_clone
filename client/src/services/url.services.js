import axios from "axios";

const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000" : "");

export const BACKEND_URL = rawApiUrl.trim().replace(/\/+$/, "");

const apiUrl = `${BACKEND_URL}/api`;

const axiosInstance = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
});

export const getAuthToken = () => {
  const token = localStorage.getItem("auth_token");
  return token && token !== "undefined" && token !== "null" ? token : null;
};

export const sendOtp = (phoneNumber, phoneSuffix, email) => {
  return axiosInstance.post("/auth/send-otp", {
    phoneNumber,
    phoneSuffix,
    email,
  });
};

export const verifyOtp = (phoneNumber, phoneSuffix, otp, email) => {
  return axiosInstance.post("/auth/verify-otp", {
    phoneNumber,
    phoneSuffix,
    otp,
    email,
  });
};

export const updateUserProfile = (formData) => {
  return axiosInstance.put("/auth/update-profile", formData);
};

axiosInstance.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;
