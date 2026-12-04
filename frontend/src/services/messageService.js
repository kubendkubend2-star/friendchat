import api from "./api";

export const messageService = {
  getMessages: async (friendId) => {
    const { data } = await api.get(`/messages/${friendId}`);
    return data;
  },

  sendMessage: async (receiverId, message) => {
    const { data } = await api.post(`/messages/${receiverId}`, { message });
    return data;
  },

  markAsRead: async (friendId) => {
    const { data } = await api.put(`/messages/read/${friendId}`);
    return data;
  },
};
