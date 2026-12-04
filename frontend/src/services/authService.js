import api from "./api";

export const authService = {
  register: async (formData) => {
    const { data } = await api.post("/auth/register", formData, {
      headers:
        formData instanceof FormData
          ? { "Content-Type": "multipart/form-data" }
          : undefined,
    });
    return data;
  },

  login: async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    return data;
  },

  getMe: async () => {
    const { data } = await api.get("/auth/me");
    return data;
  },

  logout: async () => {
    const { data } = await api.post("/auth/logout");
    return data;
  },
};
