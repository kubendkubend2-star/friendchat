import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { User, AtSign, Mail, Lock, Upload, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Avatar from "../components/Avatar";
import logoUrl from "../assets/logo.svg";

const RegisterPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.username.trim() || !form.email.trim() || !form.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(form.username.trim())) {
      setError(
        "Username must be 3-30 characters (letters, numbers, underscores only)."
      );
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", form.name.trim());
      payload.append("username", form.username.trim());
      payload.append("email", form.email.trim());
      payload.append("password", form.password);
      payload.append("confirmPassword", form.confirmPassword);
      if (avatarFile) {
        payload.append("profilePicture", avatarFile);
      }

      await register(payload);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src={logoUrl} alt="FriendConnect" width={40} height={40} />
          <h1>FriendConnect</h1>
        </div>
        <p className="auth-subtitle">
          Create your account and start chatting with friends in real time.
        </p>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="avatar-upload-box">
            <Avatar src={avatarPreview} name={form.name || "FC"} size={48} />
            <label className="avatar-upload-label">
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleFileChange}
              />
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <Upload size={15} />{" "}
                <strong>
                  {avatarFile ? avatarFile.name : "Upload profile picture"}
                </strong>{" "}
                (optional)
              </span>
            </label>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="input-with-icon">
                <User size={16} className="input-icon-left" />
                <input
                  type="text"
                  name="name"
                  className="input-field"
                  placeholder="Alex Mercer"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Username</label>
              <div className="input-with-icon">
                <AtSign size={16} className="input-icon-left" />
                <input
                  type="text"
                  name="username"
                  className="input-field"
                  placeholder="alex_gg"
                  value={form.username}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon-left" />
              <input
                type="email"
                name="email"
                className="input-field"
                placeholder="alex@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon-left" />
                <input
                  type="password"
                  name="password"
                  className="input-field"
                  placeholder="Min 6 chars"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon-left" />
                <input
                  type="password"
                  name="confirmPassword"
                  className="input-field"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "6px" }}
            disabled={submitting}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
