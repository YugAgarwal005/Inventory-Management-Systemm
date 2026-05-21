import { useState } from "react";

export default function ProductsView({
  products,
  categories,
  suppliers,
  onRefreshData,
  apiBaseUrl,
}) {
  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [supplierQuery, setSupplierQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [stockStatus, setStockStatus] = useState("");

  // Edit Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editName, setEditName] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editSku, setEditSku] = useState("");
  const [editUnitPrice, setEditUnitPrice] = useState("");
  const [editStockQuantity, setEditStockQuantity] = useState("");
  const [editReorderLevel, setEditReorderLevel] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  // Filter Logic
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());

    const supName = p.supplier_name || "";
    const matchesSupplier = supName.toLowerCase().includes(supplierQuery.toLowerCase());

    const matchesCategory = selectedCategoryId ? String(p.category_id) === selectedCategoryId : true;

    let matchesStock = true;
    if (stockStatus === "low") {
      matchesStock = p.stock_quantity <= p.reorder_level;
    } else if (stockStatus === "ok") {
      matchesStock = p.stock_quantity > p.reorder_level;
    }

    return matchesSearch && matchesSupplier && matchesCategory && matchesStock;
  });

  // Edit action
  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setEditName(p.product_name);
    setEditCategoryId(String(p.category_id));
    setEditSku(p.sku);
    setEditUnitPrice(String(p.unit_price));
    setEditStockQuantity(String(p.stock_quantity));
    setEditReorderLevel(String(p.reorder_level));
    setEditMessage("");
  };

  const handleCloseEdit = () => {
    setEditingProduct(null);
    setEditMessage("");
  };

  const handleUpdateProductSubmit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    setEditLoading(true);
    setEditMessage("");

    try {
      const response = await fetch(`${apiBaseUrl}/products/${editingProduct.product_id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          product_name: editName.trim(),
          category_id: editCategoryId,
          sku: editSku.trim(),
          unit_price: parseFloat(editUnitPrice),
          stock_quantity: parseInt(editStockQuantity, 10),
          reorder_level: parseInt(editReorderLevel, 10),
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        setEditMessage(res.error || res.message || "Failed to edit product specifications");
      } else {
        await onRefreshData();
        handleCloseEdit();
      }
    } catch (err) {
      setEditMessage("Service network timeout. Retry saving again.");
    } finally {
      setEditLoading(false);
    }
  };

  // Delete Action
  const handleDeleteProduct = async (productId, productName) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${productName}" from the catalog? This cannot be undone.`);
    if (!confirmed) return;

    try {
      const response = await fetch(`${apiBaseUrl}/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const res = await response.json();
      if (!response.ok) {
        alert(res.error || res.message || "Cannot delete catalog product reference.");
      } else {
        await onRefreshData();
      }
    } catch (err) {
      alert("Error reaching back-office servers during delete sequence.");
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="container animate-fade-in" id="inventoryRegistryPage">
      <h1>Product List</h1>

      <section className="panel">
        {/* Filters Grid */}
        <div className="search-row" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            id="searchInput"
            type="text"
            placeholder="Search by product name or SKU"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <input
            id="supplierFilter"
            type="text"
            placeholder="Filter by supplying agency"
            value={supplierQuery}
            onChange={(e) => setSupplierQuery(e.target.value)}
          />
          <select
            id="categoryFilter"
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.category_name}
              </option>
            ))}
          </select>
          <select
            id="stockStatusFilter"
            value={stockStatus}
            onChange={(e) => setStockStatus(e.target.value)}
          >
            <option value="">All Stock Status</option>
            <option value="low">Low Stock</option>
            <option value="ok">In Stock</option>
          </select>
        </div>

        {/* Catalog List Table representation */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>SKU</th>
                <th style={{ textAlign: "right" }}>Unit Price</th>
                <th style={{ textAlign: "right" }}>Stock</th>
                <th style={{ textAlign: "right" }}>Reorder Level</th>
                <th style={{ textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody id="productsTableBody">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                    No product logs found matching current filter query parameters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.stock_quantity <= p.reorder_level;
                  return (
                    <tr key={p.product_id} className={isLow ? "low-stock" : ""}>
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "#475569" }}>
                        #{p.product_id}
                      </td>
                      <td style={{ fontWeight: 700 }}>{p.product_name}</td>
                      <td>{p.category_name || `Category ${p.category_id}`}</td>
                      <td style={{ fontStyle: "normal", color: "#1e293b", fontWeight: 500 }}>
                        {p.supplier_name || "-"}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "#475569" }}>
                        {p.sku}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {formatCurrency(p.unit_price)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: isLow ? "#dc2626" : "#0f172a" }}>
                        {p.stock_quantity}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {p.reorder_level}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <div style={{ display: "inline-flex", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="btn-secondary"
                            style={{
                              background: "linear-gradient(135deg, #1e3a8a, #3b82f6)",
                              width: "auto",
                              padding: "4px 10px",
                              fontSize: "12px",
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* RENDER DYNAMIC EDIT MODAL OVERLAY */}
      {editingProduct && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-box" style={{ maxWidth: "480px" }}>
            <h3>Edit Product attributes</h3>
            <p className="muted" style={{ fontSize: "12px", margin: "4px 0 16px" }}>
              Alter product specifications below. Click save to record the changes.
            </p>

            <form onSubmit={handleUpdateProductSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label htmlFor="edit_product_name">Product Name</label>
                <input
                  id="edit_product_name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label htmlFor="edit_category_id">Category</label>
                  <select
                    id="edit_category_id"
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit_sku">SKU Code</label>
                  <input
                    id="edit_sku"
                    type="text"
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label htmlFor="edit_unit_price">Unit Price</label>
                  <input
                    id="edit_unit_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editUnitPrice}
                    onChange={(e) => setEditUnitPrice(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="edit_reorder_level">Reorder level</label>
                  <input
                    id="edit_reorder_level"
                    type="number"
                    min="0"
                    value={editReorderLevel}
                    onChange={(e) => setEditReorderLevel(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit_stock_quantity">Override In-Stock Shelves Qty</label>
                <input
                  id="edit_stock_quantity"
                  type="number"
                  min="0"
                  value={editStockQuantity}
                  onChange={(e) => setEditStockQuantity(e.target.value)}
                  required
                />
              </div>

              {editMessage && <div className="message error" style={{ fontSize: "12px" }}>{editMessage}</div>}

              <div className="modal-actions" style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "14px", borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  className="btn-secondary"
                  style={{ background: "#94a3b8" }}
                  disabled={editLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  style={{
                    background: "linear-gradient(135deg, #16a34a, #15803d)",
                    boxShadow: "0 2px 10px rgba(22, 163, 74, 0.25)",
                    minWidth: "100px",
                  }}
                >
                  {editLoading ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
