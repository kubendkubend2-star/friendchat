import { X, UserPlus, Check, Clock, MessageSquare } from "lucide-react";
import Avatar from "./Avatar";

const UserProfileModal = ({
  profile,
  loading,
  isOnline,
  onClose,
  onSendRequest,
  onAcceptRequest,
  onRejectRequest,
  onCancelRequest,
  onOpenChat,
}) => {
  if (!profile && !loading) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: "1.05rem" }}>User Profile</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        {loading ? (
          <div style={{ padding: "36px", textAlign: "center" }}>
            <div className="spinner" style={{ margin: "auto" }} />
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: "12px",
            }}
          >
            <Avatar
              src={profile.profilePicture}
              name={profile.name}
              size={84}
              showStatus
              online={isOnline}
            />
            <div>
              <h3 style={{ fontSize: "1.2rem" }}>{profile.name}</h3>
              <span className="username-pill">@{profile.username}</span>
            </div>

            <div
              style={{
                fontSize: "0.82rem",
                color: isOnline ? "#4ade80" : "var(--text-muted)",
                fontWeight: 600,
              }}
            >
              ● {isOnline ? "Online" : "Offline"}
            </div>

            <p
              style={{
                fontSize: "0.88rem",
                color: "var(--text-secondary)",
                lineHeight: 1.5,
              }}
            >
              {profile.bio || "No bio provided yet."}
            </p>

            <div
              style={{
                width: "100%",
                display: "flex",
                gap: "10px",
                marginTop: "8px",
              }}
            >
              {profile.relationship === "friends" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  onClick={() => {
                    onOpenChat(profile._id);
                    onClose();
                  }}
                >
                  <MessageSquare size={16} /> Open Private Chat
                </button>
              )}

              {profile.relationship === "none" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  onClick={() => onSendRequest(profile._id)}
                >
                  <UserPlus size={16} /> Send Friend Request
                </button>
              )}

              {profile.relationship === "request_sent" && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: "100%" }}
                  onClick={() => onCancelRequest(profile.requestId)}
                >
                  <Clock size={16} /> Cancel Sent Request
                </button>
              )}

              {profile.relationship === "request_received" && (
                <>
                  <button
                    type="button"
                    className="btn btn-success"
                    style={{ flex: 1 }}
                    onClick={() => onAcceptRequest(profile.requestId)}
                  >
                    <Check size={16} /> Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ flex: 1 }}
                    onClick={() => onRejectRequest(profile.requestId)}
                  >
                    <X size={16} /> Reject
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfileModal;
