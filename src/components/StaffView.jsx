import { useState } from "react";

export default function StaffView({
  staffList,
  onRefreshStaff,
  apiBaseUrl,
}) {
  const [newUserId, setNewUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [loading, setLoading] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const handleSubmitStaff = async (e) => {
    e.preventDefault();
    setMessage({ text: "", isError: false });

    const uId = newUserId.trim();
    const passwd = newPassword;

    if (!uId || !passwd) {
      setMessage({ text: "All fields are required.", isError: true });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/staff`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          userId: uId,
          password: passwd,
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        setMessage({ text: res.error || res.message || "Failed to register staff account.", isError: true });
      } else {
        setMessage({ text: `Successfully registered staff account. ID: ${uId}`, isError: false });
        setNewUserId("");
        setNewPassword("");
        await onRefreshStaff();
      }
    } catch (err) {
      setMessage({ text: "Connect failed. Trace backend service server.", isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStaff = async (id) => {
    try {
      const response = await fetch(`${apiBaseUrl}/staff/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const res = await response.json();
      if (!response.ok) {
        setMessage({ text: res.error || res.message || "Failed to delete staff user.", isError: true });
      } else {
        setMessage({ text: "Successfully revoked staff account permissions.", isError: false });
        await onRefreshStaff();
      }
    } catch {
      setMessage({ text: "Error transmitting delete packet to database server.", isError: true });
    }
  };

  return (
    <div className="container animate-fade-in" id="staffRegistryPage">
      <h1>Staff Accounts Registry</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px", alignItems: "start" }}>
        
        {/* PANEL 1: ADD STAFF FORM */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3>Add Staff Account</h3>
          <form onSubmit={handleSubmitStaff} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label htmlFor="new_staff_user_id">User ID</label>
              <input
                id="new_staff_user_id"
                type="text"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                autoComplete="off"
                placeholder="Staff User ID"
                required
              />
            </div>

            <div className="form-row-full" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="new_staff_passwd">Password</label>
              <div className="password-field">
                <input
                  id="new_staff_passwd"
                  className="password-input"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Secret key"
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
                    // Eye-Off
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
                    // Eye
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

            <div style={{ marginTop: "4px" }}>
              <button type="submit" disabled={loading} style={{ padding: "10px" }}>
                {loading ? "Registering account..." : "Create Account"}
              </button>
            </div>
          </form>

          {message.text && (
            <p className={`message ${message.isError ? "error" : "success"}`} style={{ fontSize: "13px", marginTop: "10px" }}>
              {message.text}
            </p>
          )}
        </section>

        {/* PANEL 2: STAFF LIST */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3>Staff Accounts Directory</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Staff User ID</th>
                  <th style={{ textAlign: "center" }}>Remove Access</th>
                </tr>
              </thead>
              <tbody id="staffTableBody">
                {staffList.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                      No staff accounts currently cataloged.
                    </td>
                  </tr>
                ) : (
                  staffList.map((s, index) => (
                    <tr key={s.staff_id}>
                      <td style={{ fontFamily: "var(--font-mono)", color: "#64748b" }}>
                        #{index + 1}
                      </td>
                      <td style={{ fontWeight: 700, color: "#1e1b4b" }}>
                        {s.user_id}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {pendingDeleteId === s.staff_id ? (
                          <div style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                            <span style={{ fontSize: "11px", color: "#b91c1c", fontWeight: 700 }}>Confirm?</span>
                            <button
                              type="button"
                              onClick={() => {
                                handleDeleteStaff(s.staff_id);
                                setPendingDeleteId(null);
                              }}
                              className="btn-danger"
                              style={{
                                width: "auto",
                                padding: "4px 8px",
                                fontSize: "11px",
                                background: "linear-gradient(135deg, #ef4444, #dc2626)",
                              }}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="btn-secondary"
                              style={{
                                width: "auto",
                                padding: "4px 8px",
                                fontSize: "11px",
                                background: "linear-gradient(135deg, #94a3b8, #64748b)",
                              }}
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setMessage({ text: "", isError: false });
                              setPendingDeleteId(s.staff_id);
                            }}
                            className="btn-danger"
                            style={{
                              width: "auto",
                              padding: "4px 8px",
                              fontSize: "11px",
                            }}
                          >
                            Revoke Access
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
