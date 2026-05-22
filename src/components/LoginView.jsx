import { useState } from "react";

export default function LoginView({ onLoginSuccess, apiBaseUrl }) {
  const [role, setRole] = useState("admin");
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId,
          password: password,
          role: role,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || "Authentication failed. Incorrect credential parameters.");
      } else {
        onLoginSuccess(data.token, data.role, data.userId);
      }
    } catch (err) {
      setErrorMsg("Cannot connect to backend service. Enter credentials again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page container animate-fade-in" id="loginPage" style={{ maxWidth: "440px", marginTop: "80px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "26px", textAlign: "center" }}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="url(#loginBrandGradient)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ width: "48px", height: "48px", marginBottom: "12px", filter: "drop-shadow(0 4px 12px rgba(49, 46, 129, 0.15))" }}
        >
          <defs>
            <linearGradient id="loginBrandGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="50%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
          </defs>
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.9a2 2 0 0 1-1.69-.9L13 3.5a2 2 0 0 0-1.69-.9H5a2 2 0 0 0-2 2v13.4" />
          <path d="M22 10H11a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h11" />
          <rect x="2" y="14" width="5" height="8" rx="1" />
          <path d="M6 10H3a2 2 0 0 0-2 2v2" />
          <circle cx="15.5" cy="15.5" r="1.5" />
        </svg>
        <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: "900", letterSpacing: "-0.03em", background: "linear-gradient(115deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
          Inventory Management System
        </h1>
      </div>
      <section className="panel login-panel">
        <div className="login-tabs">
          <button
            type="button"
            id="loginTabAdmin"
            onClick={() => {
              setRole("admin");
              setErrorMsg("");
            }}
            className={`login-tab ${role === "admin" ? "login-tab-active" : ""}`}
          >
            Admin
          </button>
          <button
            type="button"
            id="loginTabStaff"
            onClick={() => {
              setRole("staff");
              setErrorMsg("");
            }}
            className={`login-tab ${role === "staff" ? "login-tab-active" : ""}`}
          >
            Staff
          </button>
        </div>

        <h2 id="loginFormTitle" className="login-title">
          {role === "admin" ? "Admin sign in" : "Staff sign in"}
        </h2>
        <p className="login-hint">Use your assigned user ID and password.</p>

        <form id="loginForm" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="loginUserId">User ID</label>
            <input
              id="loginUserId"
              name="user_id"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-row-full" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="loginPassword">Password</label>
            <div className="password-field">
              <input
                id="loginPassword"
                className="password-input"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  // Eye-Off Icon
                  <svg
                    className="icon-eye-off"
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  // Eye Icon
                  <svg
                    className="icon-eye"
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <label>&nbsp;</label>
            <button type="submit" disabled={loading}>
              {loading ? "Connecting..." : "Sign in"}
            </button>
          </div>
        </form>

        {errorMsg && (
          <p id="loginMessage" className="message error" role="status">
            {errorMsg}
          </p>
        )}

        <div style={{ marginTop: "24px", paddingTop: "14px", borderTop: "1px dashed #cbd5e1", textAlign: "center" }}>
          <span className="muted" style={{ fontSize: "11px", fontFamily: "var(--font-mono)", display: "block" }}>
            DEVELOPMENT MODE ACCOUNTS:<br />
            <strong style={{ color: "#312e81" }}>Admin:</strong> crayon / iiitbbsr<br />
            <strong style={{ color: "#312e81" }}>Staff:</strong> staff1 / staff123
          </span>
        </div>
      </section>
    </div>
  );
}
