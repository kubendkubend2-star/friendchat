import api from "./api";

export const friendService = {
  getFriends: async () => {
    const { data } = await api.get("/friends");
    return data;
  },

  removeFriend: async (friendId) => {
    const { data } = await api.delete(`/friends/${friendId}`);
    return data;
  },

  getRequests: async () => {
    const { data } = await api.get("/friend-requests");
    return data;
  },

  sendRequest: async (receiverId) => {
    const { data } = await api.post(`/friend-requests/send/${receiverId}`);
    return data;
  },

  acceptRequest: async (requestId) => {
    const { data } = await api.put(`/friend-requests/accept/${requestId}`);
    return data;
  },

  rejectRequest: async (requestId) => {
    const { data } = await api.put(`/friend-requests/reject/${requestId}`);
    return data;
  },

  cancelRequest: async (requestId) => {
    const { data } = await api.delete(`/friend-requests/cancel/${requestId}`);
    return data;
  },
};
