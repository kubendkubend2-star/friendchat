import { useState } from "react";
import { UserMinus, MessageSquare, Calendar, X } from "lucide-react";
import Avatar from "./Avatar";

const RightSidebar = ({
  selectedFriend,
  isFriendOnline,
  totalSharedMessages,
  onRemoveFriend,
  onCloseMobile,
}) => {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);

  if (!selectedFriend) return null;

  const handleRemove = async () => {
    setRemoving(true);
    try {
      await onRemoveFriend(selectedFriend._id);
      setConfirmRemove(false);
    } finally {
      setRemoving(false);
    }
  };

  const joinedDate = selectedFriend.createdAt
    ? new Date(selectedFriend.createdAt).toLocaleDateString([], {
        month: "short",
        year: "numeric",
      })
    : "Member";

  return (
    <aside className="right-sidebar">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <h4
          style={{
            fontSize: "0.85rem",
            textTransform: "uppercase",
            letterSpacing: "0.7px",
            color: "var(--text-muted)",
          }}
        >
          Friend Info
        </h4>
        <button
          type="button"
          className="icon-btn"
          onClick={onCloseMobile}
          title="Close panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="right-profile-hero">
        <Avatar
          src={selectedFriend.profilePicture}
          name={selectedFriend.name}
          size={86}
          showStatus
          online={isFriendOnline}
        />
        <h3>{selectedFriend.name}</h3>
        <span className="username-pill">@{selectedFriend.username}</span>
        <div
          style={{
            fontSize: "0.8rem",
            fontWeight: 600,
            color: isFriendOnline ? "#4ade80" : "var(--text-muted)",
          }}
        >
          ● {isFriendOnline ? "Online Now" : "Offline"}
        </div>
        {selectedFriend.bio && (
          <p
            style={{
              fontSize: "0.84rem",
              color: "var(--text-secondary)",
              lineHeight: 1.45,
              marginTop: "4px",
            }}
          >
            {selectedFriend.bio}
          </p>
        )}
      </div>

      <div className="stat-card">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <MessageSquare size={18} color="#a855f7" />
          <span className="stat-card-label">Total Shared Messages</span>
        </div>
        <span className="stat-card-value">{totalSharedMessages}</span>
      </div>

      <div className="stat-card">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Calendar size={18} color="#a855f7" />
          <span className="stat-card-label">Joined</span>
        </div>
        <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>
          {joinedDate}
        </span>
      </div>

      <div style={{ marginTop: "auto" }}>
        {!confirmRemove ? (
          <button
            type="button"
            className="btn btn-danger"
            style={{ width: "100%" }}
            onClick={() => setConfirmRemove(true)}
          >
            <UserMinus size={16} /> Remove Friend
          </button>
        ) : (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "var(--radius-md)",
              padding: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Remove <strong>{selectedFriend.name}</strong> from your friends
              list?
            </p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ flex: 1 }}
                disabled={removing}
                onClick={handleRemove}
              >
                {removing ? "Removing..." : "Confirm"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => setConfirmRemove(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default RightSidebar;
