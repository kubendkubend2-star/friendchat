import { useState, useEffect, useRef } from "react";
import {
  Send,
  Smile,
  ArrowLeft,
  Info,
  MessageCircle,
  Check,
  CheckCheck,
} from "lucide-react";
import Avatar from "./Avatar";
import EmojiPicker from "./EmojiPicker";

const ChatArea = ({
  currentUser,
  selectedFriend,
  messages,
  loadingMessages,
  sendingMessage,
  isTyping,
  isFriendOnline,
  onSendMessage,
  onEmitTyping,
  onEmitStopTyping,
  onBackMobile,
  onToggleRightSidebar,
  showRightSidebar,
  mobileHidden,
}) => {
  const [text, setText] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Auto-scroll to newest message or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, selectedFriend?._id]);

  // Close emoji picker when switching friend
  useEffect(() => {
    setShowEmojis(false);
    setText("");
  }, [selectedFriend?._id]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setText(val);

    if (!selectedFriend) return;
    onEmitTyping(selectedFriend._id);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      onEmitStopTyping(selectedFriend._id);
    }, 1500);
  };

  const handleEmojiSelect = (emoji) => {
    setText((prev) => prev + emoji);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !selectedFriend || sendingMessage) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    onEmitStopTyping(selectedFriend._id);
    setShowEmojis(false);
    setText("");

    await onSendMessage(trimmed);
  };

  const formatTimestamp = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!selectedFriend) {
    return (
      <main className={`chat-main ${mobileHidden ? "mobile-hidden" : ""}`}>
        <div className="empty-state">
          <div className="empty-state-icon">
            <MessageCircle size={34} />
          </div>
          <h3>Welcome to FriendConnect</h3>
          <p>
            Select a friend from the left sidebar to start a private real-time
            chat, or use the Find tab to connect with new friends.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={`chat-main ${mobileHidden ? "mobile-hidden" : ""}`}>
      {/* Chat Header */}
      <header className="chat-header">
        <div className="chat-header-left">
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onBackMobile}
            title="Back to friends"
          >
            <ArrowLeft size={18} />
          </button>

          <Avatar
            src={selectedFriend.profilePicture}
            name={selectedFriend.name}
            size={42}
            showStatus
            online={isFriendOnline}
          />

          <div className="chat-header-info">
            <h3>{selectedFriend.name}</h3>
            {isTyping ? (
              <div className="chat-status-text typing">typing...</div>
            ) : (
              <div
                className={`chat-status-text ${isFriendOnline ? "online" : ""}`}
              >
                {isFriendOnline ? "Online" : "Offline"}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`icon-btn ${showRightSidebar ? "active" : ""}`}
          onClick={onToggleRightSidebar}
          title="Friend Profile"
        >
          <Info size={18} />
        </button>
      </header>

      {/* Messages Feed */}
      <div className="chat-messages-area">
        {loadingMessages ? (
          <div style={{ margin: "auto", textAlign: "center" }}>
            <div className="spinner" style={{ margin: "0 auto 10px" }} />
            <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem" }}>
              Loading conversation...
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <Avatar
              src={selectedFriend.profilePicture}
              name={selectedFriend.name}
              size={64}
              showStatus
              online={isFriendOnline}
            />
            <h3>Say hello to {selectedFriend.name}!</h3>
            <p>
              This is the start of your private conversation with{" "}
              <strong>@{selectedFriend.username}</strong>.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine =
              (msg.sender?._id || msg.sender) === currentUser?._id;
            return (
              <div
                key={msg._id}
                className={`message-row ${isMine ? "mine" : "theirs"}`}
              >
                <div className="message-bubble">{msg.message}</div>
                <div className="message-meta">
                  <span>{formatTimestamp(msg.createdAt)}</span>
                  {isMine && (
                    <span
                      className={`read-indicator ${msg.isRead ? "read" : ""}`}
                      title={msg.isRead ? "Read" : "Sent"}
                    >
                      {msg.isRead ? (
                        <CheckCheck size={14} />
                      ) : (
                        <Check size={14} />
                      )}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isTyping && (
          <div className="typing-bubble">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input Bar */}
      <form className="chat-input-bar" onSubmit={handleSubmit}>
        {showEmojis && <EmojiPicker onSelect={handleEmojiSelect} />}

        <button
          type="button"
          className={`icon-btn ${showEmojis ? "active" : ""}`}
          onClick={() => setShowEmojis((prev) => !prev)}
          title="Insert emoji"
        >
          <Smile size={19} />
        </button>

        <input
          type="text"
          className="input-field"
          placeholder={`Message ${selectedFriend.name}...`}
          value={text}
          onChange={handleInputChange}
        />

        <button
          type="submit"
          className="btn btn-primary"
          disabled={!text.trim() || sendingMessage}
        >
          <Send size={16} />
          <span>Send</span>
        </button>
      </form>
    </main>
  );
};

export default ChatArea;
