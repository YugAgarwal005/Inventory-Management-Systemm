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
      <h1>Inventory System</h1>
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
