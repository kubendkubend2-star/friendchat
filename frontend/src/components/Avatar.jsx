import { resolveAvatarUrl } from "../services/api";

const Avatar = ({
  src,
  name = "User",
  size = 42,
  online = undefined,
  showStatus = false,
}) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const resolvedSrc = resolveAvatarUrl(src);

  return (
    <div
      className="avatar-wrap"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {resolvedSrc ? (
        <img src={resolvedSrc} alt={name} className="avatar-img" />
      ) : (
        <div
          className="avatar-fallback"
          style={{ fontSize: `${Math.max(12, Math.round(size * 0.36))}px` }}
        >
          {initials || "FC"}
        </div>
      )}
      {showStatus && (
        <span className={`status-dot ${online ? "online" : ""}`} />
      )}
    </div>
  );
};

export default Avatar;
