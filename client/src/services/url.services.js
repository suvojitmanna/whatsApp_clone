import axios from "axios";
import useServerStatusStore, {
  isGatewayErrorStatus,
} from "../store/serverStatusStore";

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

axiosInstance.interceptors.response.use(
  (response) => {
    useServerStatusStore.getState().reportConnectionSuccess();
    return response;
  },
  (error) => {
    const isCanceled =
      axios.isCancel(error) ||
      error?.code === "ERR_CANCELED" ||
      error?.name === "CanceledError" ||
      error?.name === "AbortError";

    if (!isCanceled) {
      const statusCode = error?.response?.status;
      const isNetworkDown = !error?.response;
      const isGatewayDown =
        typeof statusCode === "number" && isGatewayErrorStatus(statusCode);

      if (isNetworkDown || isGatewayDown) {
        useServerStatusStore.getState().reportConnectionFailure(
          {
            statusCode: isGatewayDown ? statusCode : null,
            errorCode: isGatewayDown
              ? statusCode
              : error?.code === "ECONNABORTED"
                ? "TIMEOUT"
                : error?.code || "ERR_NETWORK",
            message: isGatewayDown
              ? error?.response?.data?.message ||
                `Server gateway error (HTTP ${statusCode}).`
              : "Could not reach the backend server.",
          },
          { immediate: isNetworkDown && error?.code !== "ECONNABORTED" },
        );
      }
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
