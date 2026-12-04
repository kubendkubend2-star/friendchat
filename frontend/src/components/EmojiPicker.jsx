const EMOJIS = [
  "😀", "😂", "😍", "🥳", "😎", "🤩", "🙌",
  "🔥", "⚡", "💜", "🎮", "🏆", "🚀", "✨",
  "👍", "👏", "🤝", "💯", "🎉", "❤️", "👾",
  "🤔", "😅", "😭", "😴", "🤯", "👀", "💬",
];

const EmojiPicker = ({ onSelect }) => {
  return (
    <div className="emoji-popover">
      <div
        style={{
          fontSize: "0.78rem",
          fontWeight: 600,
          color: "var(--text-secondary)",
        }}
      >
        Quick Emojis
      </div>
      <div className="emoji-grid">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="emoji-btn"
            onClick={() => onSelect(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

export default EmojiPicker;
