import api from "./api";

export const userService = {
  searchUsers: async (query) => {
    const { data } = await api.get("/users/search", {
      params: { q: query },
    });
    return data;
  },

  getUserProfile: async (userId) => {
    const { data } = await api.get(`/users/${userId}`);
    return data;
  },

  updateProfile: async (formData) => {
    const { data } = await api.put("/users/profile", formData, {
      headers:
        formData instanceof FormData
          ? { "Content-Type": "multipart/form-data" }
          : undefined,
    });
    return data;
  },
};
