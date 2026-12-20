import axiosInstance from "./url.services";

export const checkUserAuth = async () => {
  try {
    const { data } = await axiosInstance.get("/auth/check-auth");

    if (data?.status === "success") {
      return {
        isAuthenticated: true,
        user: data?.data || null,
      };
    }

    if (data?.status === "error") {
      return { isAuthenticated: false };
    }
    return data;
  } catch (error) {
    if (error.response) {
      return { isAuthenticated: false, error: error.response.data };
    } else if (error.request) {
      return { isAuthenticated: false, error: "No response from server" };
    } else {
      return { isAuthenticated: false, error: error.message };
    }
  }
};

export const logoutUser = async () => {
  try {
    const response = await axiosInstance.get("/auth/logout");
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};

export const getAllUsers = async () => {
  try {
    const response = await axiosInstance.get("/auth/users");
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : error.message;
  }
};
