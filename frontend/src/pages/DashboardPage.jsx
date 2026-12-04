import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { friendService } from "../services/friendService";
import { userService } from "../services/userService";
import { messageService } from "../services/messageService";
import LeftSidebar from "../components/LeftSidebar";
import ChatArea from "../components/ChatArea";
import RightSidebar from "../components/RightSidebar";
import UserProfileModal from "../components/UserProfileModal";

const DashboardPage = () => {
  const { user, logout, updateUser } = useAuth();
  const { socket, connected, isUserOnline } = useSocket();

  const [friends, setFriends] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [totalSharedMessages, setTotalSharedMessages] = useState(0);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  const [typingUsers, setTypingUsers] = useState(new Set());
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [toast, setToast] = useState("");

  // Profile modal state
  const [viewedProfile, setViewedProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const selectedFriendRef = useRef(null);
  selectedFriendRef.current = selectedFriend;

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? "" : curr));
    }, 3200);
  }, []);

  const loadFriends = useCallback(async () => {
    try {
      const data = await friendService.getFriends();
      setFriends(data.friends || []);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load friends");
    }
  }, [showToast]);

  const loadRequests = useCallback(async () => {
    try {
      const data = await friendService.getRequests();
      setIncomingRequests(data.incoming || []);
      setSentRequests(data.sent || []);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load requests");
    }
  }, [showToast]);

  const handleSearchUsers = useCallback(async (query) => {
    setSearchQuery(query);
    setSearchingUsers(true);
    try {
      const data = await userService.searchUsers(query);
      setSearchResults(data.users || []);
    } catch (err) {
      showToast(err.response?.data?.message || "Search failed");
    } finally {
      setSearchingUsers(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFriends();
    loadRequests();
  }, [loadFriends, loadRequests]);

  // Select a friend and load chat history
  const handleSelectFriend = useCallback(
    async (friend) => {
      setSelectedFriend(friend);
      setMobileShowChat(true);
      setLoadingMessages(true);

      // Optimistically clear unread count for selected friend
      setFriends((prev) =>
        prev.map((f) =>
          f._id === friend._id ? { ...f, unreadCount: 0 } : f
        )
      );

      try {
        const data = await messageService.getMessages(friend._id);
        setMessages(data.messages || []);
        setTotalSharedMessages(data.totalMessages ?? (data.messages?.length || 0));
      } catch (err) {
        showToast(err.response?.data?.message || "Failed to load chat history");
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

  // Real-time Socket.IO event listeners
  useEffect(() => {
    if (!socket || !user) return;

    const handleNewMessage = (incomingMsg) => {
      const senderId = incomingMsg.sender?._id || incomingMsg.sender;
      const receiverId = incomingMsg.receiver?._id || incomingMsg.receiver;
      const partnerId = senderId === user._id ? receiverId : senderId;
      const activeFriend = selectedFriendRef.current;
      const isChatOpen = activeFriend && activeFriend._id === partnerId;

      if (isChatOpen) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === incomingMsg._id)) return prev;
          return [...prev, incomingMsg];
        });
        setTotalSharedMessages((c) => c + 1);

        // If message came from friend while chat is open, mark as read
        if (senderId !== user._id) {
          socket.emit("markMessagesRead", { friendId: partnerId });
        }
      }

      // Update friend preview, unread count, and reorder list
      setFriends((prev) => {
        const updated = prev.map((f) => {
          if (f._id !== partnerId) return f;
          const shouldIncrementUnread =
            senderId !== user._id && !isChatOpen;
          return {
            ...f,
            lastMessage: incomingMsg,
            totalMessages: (f.totalMessages || 0) + 1,
            unreadCount: shouldIncrementUnread
              ? (f.unreadCount || 0) + 1
              : f.unreadCount,
          };
        });

        return [...updated].sort((a, b) => {
          const tA = a.lastMessage
            ? new Date(a.lastMessage.createdAt).getTime()
            : 0;
          const tB = b.lastMessage
            ? new Date(b.lastMessage.createdAt).getTime()
            : 0;
          return tB - tA;
        });
      });
    };

    const handleMessagesRead = ({ readerId }) => {
      const activeFriend = selectedFriendRef.current;
      if (activeFriend && activeFriend._id === readerId) {
        setMessages((prev) =>
          prev.map((m) =>
            (m.sender?._id || m.sender) === user._id
              ? { ...m, isRead: true }
              : m
          )
        );
      }
    };

    const handleTyping = ({ senderId }) => {
      setTypingUsers((prev) => new Set(prev).add(senderId));
    };

    const handleStopTyping = ({ senderId }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(senderId);
        return next;
      });
    };

    const handleFriendRequestReceived = (request) => {
      setIncomingRequests((prev) => {
        if (prev.some((r) => r._id === request._id)) return prev;
        return [request, ...prev];
      });
      showToast(`New friend request from ${request.sender?.name}`);
      handleSearchUsers(searchQuery);
    };

    const handleFriendRequestAccepted = ({ friend }) => {
      loadFriends();
      loadRequests();
      handleSearchUsers(searchQuery);
      if (friend?.name) {
        showToast(`You and ${friend.name} are now friends!`);
      }
    };

    const handleRequestUpdated = () => {
      loadRequests();
      handleSearchUsers(searchQuery);
    };

    const handleFriendRemoved = ({ userId }) => {
      setFriends((prev) => prev.filter((f) => f._id !== userId));
      if (selectedFriendRef.current?._id === userId) {
        setSelectedFriend(null);
        setMessages([]);
        setMobileShowChat(false);
      }
      handleSearchUsers(searchQuery);
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messagesRead", handleMessagesRead);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    socket.on("friendRequestReceived", handleFriendRequestReceived);
    socket.on("friendRequestAccepted", handleFriendRequestAccepted);
    socket.on("friendRequestRejected", handleRequestUpdated);
    socket.on("friendRequestCancelled", handleRequestUpdated);
    socket.on("friendRemoved", handleFriendRemoved);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messagesRead", handleMessagesRead);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
      socket.off("friendRequestReceived", handleFriendRequestReceived);
      socket.off("friendRequestAccepted", handleFriendRequestAccepted);
      socket.off("friendRequestRejected", handleRequestUpdated);
      socket.off("friendRequestCancelled", handleRequestUpdated);
      socket.off("friendRemoved", handleFriendRemoved);
    };
  }, [socket, user, loadFriends, loadRequests, handleSearchUsers, searchQuery, showToast]);

  const handleSendMessage = async (text) => {
    if (!selectedFriend) return;
    setSendingMessage(true);
    try {
      const data = await messageService.sendMessage(selectedFriend._id, text);
      const sentMsg = data.data;
      setMessages((prev) => {
        if (prev.some((m) => m._id === sentMsg._id)) return prev;
        return [...prev, sentMsg];
      });
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleEmitTyping = (receiverId) => {
    socket?.emit("typing", { receiverId });
  };

  const handleEmitStopTyping = (receiverId) => {
    socket?.emit("stopTyping", { receiverId });
  };

  const handleSendRequest = async (receiverId) => {
    setActionLoadingId(receiverId);
    try {
      await friendService.sendRequest(receiverId);
      showToast("Friend request sent!");
      await Promise.all([loadRequests(), handleSearchUsers(searchQuery)]);
      if (viewedProfile?._id === receiverId) {
        const res = await userService.getUserProfile(receiverId);
        setViewedProfile(res.user);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Could not send request");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    setActionLoadingId(requestId);
    try {
      await friendService.acceptRequest(requestId);
      showToast("Friend request accepted!");
      await Promise.all([
        loadFriends(),
        loadRequests(),
        handleSearchUsers(searchQuery),
      ]);
      if (viewedProfile?.requestId === requestId) {
        const res = await userService.getUserProfile(viewedProfile._id);
        setViewedProfile(res.user);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Could not accept request");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectRequest = async (requestId) => {
    setActionLoadingId(requestId);
    try {
      await friendService.rejectRequest(requestId);
      showToast("Friend request rejected");
      await Promise.all([loadRequests(), handleSearchUsers(searchQuery)]);
      if (viewedProfile?.requestId === requestId) {
        const res = await userService.getUserProfile(viewedProfile._id);
        setViewedProfile(res.user);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Could not reject request");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelRequest = async (requestId) => {
    setActionLoadingId(requestId);
    try {
      await friendService.cancelRequest(requestId);
      showToast("Friend request cancelled");
      await Promise.all([loadRequests(), handleSearchUsers(searchQuery)]);
      if (viewedProfile?.requestId === requestId) {
        const res = await userService.getUserProfile(viewedProfile._id);
        setViewedProfile(res.user);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Could not cancel request");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveFriend = async (friendId) => {
    try {
      await friendService.removeFriend(friendId);
      showToast("Friend removed");
      setFriends((prev) => prev.filter((f) => f._id !== friendId));
      if (selectedFriend?._id === friendId) {
        setSelectedFriend(null);
        setMessages([]);
        setMobileShowChat(false);
      }
      handleSearchUsers(searchQuery);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove friend");
    }
  };

  const handleViewProfile = async (userId) => {
    setLoadingProfile(true);
    setViewedProfile(null);
    try {
      const data = await userService.getUserProfile(userId);
      setViewedProfile(data.user);
    } catch (err) {
      showToast(err.response?.data?.message || "Could not load user profile");
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleUpdateProfile = async (formData) => {
    const data = await userService.updateProfile(formData);
    updateUser(data.user);
    showToast("Profile updated!");
  };

  const selectedOnline = selectedFriend
    ? isUserOnline(selectedFriend._id) || Boolean(selectedFriend.onlineStatus)
    : false;

  const isSelectedTyping = selectedFriend
    ? typingUsers.has(selectedFriend._id)
    : false;

  return (
    <>
      {toast && <div className="toast-banner">{toast}</div>}

      <div
        className={`dashboard-shell ${
          !selectedFriend || !showRightSidebar ? "hide-right" : ""
        }`}
      >
        <LeftSidebar
          currentUser={user}
          friends={friends}
          selectedFriend={selectedFriend}
          onSelectFriend={handleSelectFriend}
          incomingRequests={incomingRequests}
          sentRequests={sentRequests}
          searchResults={searchResults}
          searchQuery={searchQuery}
          onSearchUsers={handleSearchUsers}
          searchingUsers={searchingUsers}
          onSendRequest={handleSendRequest}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onCancelRequest={handleCancelRequest}
          onViewProfile={handleViewProfile}
          onUpdateProfile={handleUpdateProfile}
          onLogout={logout}
          isUserOnline={isUserOnline}
          socketConnected={connected}
          mobileHidden={mobileShowChat}
          actionLoadingId={actionLoadingId}
        />

        <ChatArea
          currentUser={user}
          selectedFriend={selectedFriend}
          messages={messages}
          loadingMessages={loadingMessages}
          sendingMessage={sendingMessage}
          isTyping={isSelectedTyping}
          isFriendOnline={selectedOnline}
          onSendMessage={handleSendMessage}
          onEmitTyping={handleEmitTyping}
          onEmitStopTyping={handleEmitStopTyping}
          onBackMobile={() => setMobileShowChat(false)}
          onToggleRightSidebar={() => setShowRightSidebar((prev) => !prev)}
          showRightSidebar={showRightSidebar}
          mobileHidden={!mobileShowChat}
        />

        {selectedFriend && showRightSidebar && (
          <RightSidebar
            selectedFriend={selectedFriend}
            isFriendOnline={selectedOnline}
            totalSharedMessages={totalSharedMessages}
            onRemoveFriend={handleRemoveFriend}
            onCloseMobile={() => setShowRightSidebar(false)}
          />
        )}
      </div>

      <UserProfileModal
        profile={viewedProfile}
        loading={loadingProfile}
        isOnline={
          viewedProfile
            ? isUserOnline(viewedProfile._id) || viewedProfile.onlineStatus
            : false
        }
        onClose={() => {
          setViewedProfile(null);
          setLoadingProfile(false);
        }}
        onSendRequest={handleSendRequest}
        onAcceptRequest={handleAcceptRequest}
        onRejectRequest={handleRejectRequest}
        onCancelRequest={handleCancelRequest}
        onOpenChat={(friendId) => {
          const match = friends.find((f) => f._id === friendId);
          if (match) handleSelectFriend(match);
        }}
      />
    </>
  );
};

export default DashboardPage;
