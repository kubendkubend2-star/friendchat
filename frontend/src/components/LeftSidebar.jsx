import { useState, useEffect } from "react";
import {
  MessageSquare,
  UserPlus,
  Bell,
  Settings,
  LogOut,
  Search,
  Check,
  X,
  Clock,
  Eye,
  Upload,
} from "lucide-react";
import Avatar from "./Avatar";
import logoUrl from "../assets/logo.svg";

const LeftSidebar = ({
  currentUser,
  friends,
  selectedFriend,
  onSelectFriend,
  incomingRequests,
  sentRequests,
  searchResults,
  searchQuery,
  onSearchUsers,
  searchingUsers,
  onSendRequest,
  onAcceptRequest,
  onRejectRequest,
  onCancelRequest,
  onViewProfile,
  onUpdateProfile,
  onLogout,
  isUserOnline,
  socketConnected,
  mobileHidden,
  actionLoadingId,
}) => {
  const [activeTab, setActiveTab] = useState("chats"); // chats | discover | requests | settings
  const [friendFilter, setFriendFilter] = useState("");

  // Settings form state
  const [profileName, setProfileName] = useState(currentUser?.name || "");
  const [profileBio, setProfileBio] = useState(currentUser?.bio || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    setProfileName(currentUser?.name || "");
    setProfileBio(currentUser?.bio || "");
  }, [currentUser]);

  const filteredFriends = friends.filter((f) => {
    const term = friendFilter.trim().toLowerCase();
    if (!term) return true;
    return (
      f.name.toLowerCase().includes(term) ||
      f.username.toLowerCase().includes(term)
    );
  });

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileMessage("");
    if (!profileName.trim()) {
      setProfileError("Full name cannot be empty");
      return;
    }

    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append("name", profileName.trim());
      formData.append("bio", profileBio.trim());
      if (avatarFile) {
        formData.append("profilePicture", avatarFile);
      }
      await onUpdateProfile(formData);
      setAvatarFile(null);
      setProfileMessage("Profile updated!");
    } catch (err) {
      setProfileError(
        err.response?.data?.message || "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const formatShortTime = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <aside className={`left-sidebar ${mobileHidden ? "mobile-hidden" : ""}`}>
      {/* Brand Header */}
      <div className="sidebar-brand-bar">
        <div className="brand-title-wrap">
          <img src={logoUrl} alt="FriendConnect" width={34} height={34} />
          <span>FriendConnect</span>
        </div>
        <span
          title={socketConnected ? "Real-time connected" : "Reconnecting..."}
          style={{
            fontSize: "0.72rem",
            padding: "4px 9px",
            borderRadius: "999px",
            background: socketConnected
              ? "rgba(34, 197, 94, 0.14)"
              : "rgba(245, 158, 11, 0.14)",
            color: socketConnected ? "#4ade80" : "#fbbf24",
            fontWeight: 600,
          }}
        >
          {socketConnected ? "Live" : "Syncing"}
        </span>
      </div>

      {/* My Profile Card */}
      <div className="my-profile-card">
        <div className="my-profile-info">
          <Avatar
            src={currentUser?.profilePicture}
            name={currentUser?.name}
            size={42}
            showStatus
            online={true}
          />
          <div className="my-profile-text">
            <h4>{currentUser?.name}</h4>
            <p>@{currentUser?.username}</p>
          </div>
        </div>
        <button
          type="button"
          className={`icon-btn ${activeTab === "settings" ? "active" : ""}`}
          title="Settings"
          onClick={() => setActiveTab("settings")}
        >
          <Settings size={17} />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="sidebar-nav-tabs">
        <button
          type="button"
          className={`nav-tab-btn ${activeTab === "chats" ? "active" : ""}`}
          onClick={() => setActiveTab("chats")}
        >
          <MessageSquare size={16} />
          <span>Chats</span>
        </button>
        <button
          type="button"
          className={`nav-tab-btn ${activeTab === "discover" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("discover");
            if (searchResults.length === 0) onSearchUsers(searchQuery);
          }}
        >
          <UserPlus size={16} />
          <span>Find</span>
        </button>
        <button
          type="button"
          className={`nav-tab-btn ${activeTab === "requests" ? "active" : ""}`}
          onClick={() => setActiveTab("requests")}
        >
          <Bell size={16} />
          <span>Requests</span>
          {incomingRequests.length > 0 && (
            <span className="badge-count">{incomingRequests.length}</span>
          )}
        </button>
        <button
          type="button"
          className={`nav-tab-btn ${activeTab === "settings" ? "active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          <Settings size={16} />
          <span>Settings</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "chats" && (
        <>
          <div className="sidebar-search-box">
            <div className="input-with-icon">
              <Search size={16} className="input-icon-left" />
              <input
                type="text"
                className="input-field"
                placeholder="Search friends..."
                value={friendFilter}
                onChange={(e) => setFriendFilter(e.target.value)}
              />
            </div>
          </div>

          <div className="sidebar-list">
            {filteredFriends.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "32px 14px",
                  color: "var(--text-secondary)",
                  fontSize: "0.88rem",
                }}
              >
                <p style={{ marginBottom: "10px" }}>
                  {friends.length === 0
                    ? "No friends added yet."
                    : "No friends match your search."}
                </p>
                {friends.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setActiveTab("discover");
                      onSearchUsers("");
                    }}
                  >
                    <UserPlus size={14} /> Find Friends
                  </button>
                )}
              </div>
            ) : (
              filteredFriends.map((friend) => {
                const online =
                  isUserOnline(friend._id) || Boolean(friend.onlineStatus);
                const isSelected = selectedFriend?._id === friend._id;
                return (
                  <button
                    key={friend._id}
                    type="button"
                    className={`friend-item ${isSelected ? "active" : ""}`}
                    onClick={() => onSelectFriend(friend)}
                  >
                    <Avatar
                      src={friend.profilePicture}
                      name={friend.name}
                      size={44}
                      showStatus
                      online={online}
                    />
                    <div className="friend-item-body">
                      <div className="friend-item-top">
                        <span className="friend-name">{friend.name}</span>
                        {friend.lastMessage && (
                          <span className="friend-time">
                            {formatShortTime(friend.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>
                      <div className="friend-item-bottom">
                        <span className="friend-preview">
                          {friend.lastMessage
                            ? friend.lastMessage.message
                            : `@${friend.username} • ${
                                online ? "Online" : "Offline"
                              }`}
                        </span>
                        {friend.unreadCount > 0 && (
                          <span className="unread-pill">
                            {friend.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}

      {activeTab === "discover" && (
        <>
          <div className="sidebar-search-box">
            <div className="input-with-icon">
              <Search size={16} className="input-icon-left" />
              <input
                type="text"
                className="input-field"
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => onSearchUsers(e.target.value)}
              />
            </div>
          </div>

          <div className="sidebar-list">
            {searchingUsers ? (
              <div style={{ padding: "24px", textAlign: "center" }}>
                <div className="spinner spinner-sm" style={{ margin: "auto" }} />
              </div>
            ) : searchResults.length === 0 ? (
              <p
                style={{
                  textAlign: "center",
                  padding: "28px 12px",
                  color: "var(--text-secondary)",
                  fontSize: "0.86rem",
                }}
              >
                No users found matching "{searchQuery}".
              </p>
            ) : (
              searchResults.map((user) => {
                const online = isUserOnline(user._id) || user.onlineStatus;
                const busy = actionLoadingId === user._id || actionLoadingId === user.requestId;
                return (
                  <div key={user._id} className="user-card">
                    <div className="user-card-row">
                      <Avatar
                        src={user.profilePicture}
                        name={user.name}
                        size={40}
                        showStatus
                        online={online}
                      />
                      <div className="user-card-meta">
                        <h5>{user.name}</h5>
                        <span>@{user.username}</span>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        title="View Profile"
                        onClick={() => onViewProfile(user._id)}
                      >
                        <Eye size={16} />
                      </button>
                    </div>

                    <div className="user-card-actions">
                      {user.relationship === "friends" && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ width: "100%" }}
                          onClick={() => {
                            const match = friends.find(
                              (f) => f._id === user._id
                            );
                            if (match) {
                              onSelectFriend(match);
                              setActiveTab("chats");
                            }
                          }}
                        >
                          <MessageSquare size={14} /> Message
                        </button>
                      )}

                      {user.relationship === "none" && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ width: "100%" }}
                          disabled={busy}
                          onClick={() => onSendRequest(user._id)}
                        >
                          <UserPlus size={14} />{" "}
                          {busy ? "Sending..." : "Add Friend"}
                        </button>
                      )}

                      {user.relationship === "request_sent" && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ width: "100%" }}
                          disabled={busy}
                          onClick={() => onCancelRequest(user.requestId)}
                        >
                          <Clock size={14} />{" "}
                          {busy ? "Cancelling..." : "Cancel Request"}
                        </button>
                      )}

                      {user.relationship === "request_received" && (
                        <>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            style={{ flex: 1 }}
                            disabled={busy}
                            onClick={() => onAcceptRequest(user.requestId)}
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ flex: 1 }}
                            disabled={busy}
                            onClick={() => onRejectRequest(user.requestId)}
                          >
                            <X size={14} /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {activeTab === "requests" && (
        <div className="sidebar-list">
          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              padding: "6px 4px",
              letterSpacing: "0.6px",
            }}
          >
            Incoming Requests ({incomingRequests.length})
          </div>

          {incomingRequests.length === 0 ? (
            <p
              style={{
                fontSize: "0.84rem",
                color: "var(--text-secondary)",
                padding: "8px 4px 16px",
              }}
            >
              No pending incoming requests.
            </p>
          ) : (
            incomingRequests.map((req) => (
              <div key={req._id} className="user-card">
                <div className="user-card-row">
                  <Avatar
                    src={req.sender?.profilePicture}
                    name={req.sender?.name}
                    size={40}
                  />
                  <div className="user-card-meta">
                    <h5>{req.sender?.name}</h5>
                    <span>@{req.sender?.username}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    title="View Profile"
                    onClick={() => onViewProfile(req.sender?._id)}
                  >
                    <Eye size={16} />
                  </button>
                </div>
                <div className="user-card-actions">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    style={{ flex: 1 }}
                    disabled={actionLoadingId === req._id}
                    onClick={() => onAcceptRequest(req._id)}
                  >
                    <Check size={14} /> Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ flex: 1 }}
                    disabled={actionLoadingId === req._id}
                    onClick={() => onRejectRequest(req._id)}
                  >
                    <X size={14} /> Reject
                  </button>
                </div>
              </div>
            ))
          )}

          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              padding: "12px 4px 6px",
              letterSpacing: "0.6px",
            }}
          >
            Sent Requests ({sentRequests.length})
          </div>

          {sentRequests.length === 0 ? (
            <p
              style={{
                fontSize: "0.84rem",
                color: "var(--text-secondary)",
                padding: "4px",
              }}
            >
              No pending sent requests.
            </p>
          ) : (
            sentRequests.map((req) => (
              <div key={req._id} className="user-card">
                <div className="user-card-row">
                  <Avatar
                    src={req.receiver?.profilePicture}
                    name={req.receiver?.name}
                    size={40}
                  />
                  <div className="user-card-meta">
                    <h5>{req.receiver?.name}</h5>
                    <span>@{req.receiver?.username}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={actionLoadingId === req._id}
                  onClick={() => onCancelRequest(req._id)}
                >
                  <X size={14} /> Cancel Request
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "settings" && (
        <div className="sidebar-list" style={{ padding: "14px" }}>
          <h4 style={{ marginBottom: "10px", fontSize: "0.96rem" }}>
            Profile Settings
          </h4>

          {profileError && <div className="alert alert-error">{profileError}</div>}
          {profileMessage && (
            <div className="alert alert-success">{profileMessage}</div>
          )}

          <form onSubmit={handleProfileSave} className="form-grid">
            <div className="avatar-upload-box">
              <Avatar
                src={avatarPreview || currentUser?.profilePicture}
                name={profileName || currentUser?.name}
                size={48}
              />
              <label className="avatar-upload-label">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleAvatarChange}
                />
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <Upload size={14} /> <strong>Change avatar</strong>
                </span>
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="input-field"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea
                rows={3}
                className="input-field"
                value={profileBio}
                maxLength={160}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="Tell friends about yourself..."
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingProfile}
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      )}

      {/* Footer Logout */}
      <div className="sidebar-footer">
        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
          v1.0 • Dark Violet
        </span>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={onLogout}
        >
          <LogOut size={15} /> Logout
        </button>
      </div>
    </aside>
  );
};

export default LeftSidebar;
