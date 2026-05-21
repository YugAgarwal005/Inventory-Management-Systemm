import { useState } from "react";

export default function CategoriesView({
  categories,
  onRefreshData,
  apiBaseUrl,
}) {
  const [newCategoryName, setNewCategoryName] = useState("");
  const [message, setMessage] = useState({ text: "", isError: false });
  const [loading, setLoading] = useState(false);

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    setMessage({ text: "", isError: false });

    const categoryName = newCategoryName.trim();
    if (!categoryName) {
      setMessage({ text: "Category name cannot be empty.", isError: true });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          category_name: categoryName,
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        setMessage({
          text: res.error || res.message || "Failed to create category.",
          isError: true,
        });
      } else {
        setMessage({
          text: `Successfully created category "${categoryName}".`,
          isError: false,
        });
        setNewCategoryName("");
        await onRefreshData();
      }
    } catch (err) {
      setMessage({
        text: "Connection failed to reach the database backend.",
        isError: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" id="categoriesPage">
      <h1>Inventory Categories</h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "20px",
          alignItems: "start",
        }}
      >
        {/* PANEL 1: ADD CATEGORY */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3>Add Category</h3>
          <form onSubmit={handleSubmitCategory} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label htmlFor="new_category_name">Category Name</label>
              <input
                id="new_category_name"
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                autoComplete="off"
                placeholder="Product category"
                required
              />
            </div>

            <div style={{ marginTop: "4px" }}>
              <button type="submit" disabled={loading} style={{ padding: "10px" }}>
                {loading ? "Creating..." : "Create Category"}
              </button>
            </div>
          </form>

          {message.text && (
            <p
              className={`message ${message.isError ? "error" : "success"}`}
              style={{ fontSize: "13px", marginTop: "10px" }}
            >
              {message.text}
            </p>
          )}
        </section>

        {/* PANEL 2: CATEGORY DIRECTORY */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3>Category Directory</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Category ID</th>
                  <th>Category Name</th>
                </tr>
              </thead>
              <tbody id="categoriesTableBody">
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                      No categories currently registered.
                    </td>
                  </tr>
                ) : (
                  categories.map((c, index) => (
                    <tr key={c.category_id}>
                      <td style={{ fontFamily: "var(--font-mono)", color: "#64748b" }}>
                        #{index + 1}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "#475569" }}>
                        #{c.category_id}
                      </td>
                      <td style={{ fontWeight: 700, color: "#1e1b4b" }}>
                        {c.category_name}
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
