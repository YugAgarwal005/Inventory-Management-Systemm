export default function DashboardView({
  products,
  suppliers,
  onQueueRestock,
  onRefresh,
  loading,
}) {
  // Calculations
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.unit_price * p.stock_quantity, 0);
  const totalSuppliers = suppliers.length;

  const lowStockProducts = products.filter((p) => p.stock_quantity <= p.reorder_level);
  const lowStockCount = lowStockProducts.length;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="container animate-fade-in" id="dashboardPage">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
        <h1>Overview</h1>
        <button
          type="button"
          onClick={onRefresh}
          className="btn-secondary"
          style={{ width: "auto", padding: "6px 14px", fontFamily: "var(--font-mono)", fontSize: "12px" }}
          disabled={loading}
        >
          {loading ? "REFRESHING..." : "SYNC METRICS"}
        </button>
      </div>

      <div className="card-grid">
        <div className="card shadow-sm" id="cardTotalProducts">
          <h3>Total Products</h3>
          <div className="value">{totalProducts}</div>
        </div>

        <div className="card shadow-sm" id="cardInventoryValue">
          <h3>Total Inventory Value</h3>
          <div className="value" style={{ color: "#0d9488" }}>
            {formatCurrency(totalValue)}
          </div>
        </div>

        <div className="card shadow-sm" id="cardTotalSuppliers">
          <h3>Suppliers</h3>
          <div className="value">{totalSuppliers}</div>
        </div>

        <div className={`card shadow-sm ${lowStockCount > 0 ? "low" : ""}`} id="cardWarningCount">
          <h3>Low Stock Warnings</h3>
          <div className="value" style={{ color: lowStockCount > 0 ? "#dc2626" : "#16a34a" }}>
            {lowStockCount}
          </div>
        </div>
      </div>

      <section className="panel" id="lowStockSection">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3>Low Stock Shelf Alerts</h3>
          <span
            className="muted"
            style={{
              background: lowStockCount > 0 ? "#fef2f2" : "#f0fdf4",
              color: lowStockCount > 0 ? "#dc2626" : "#16a34a",
              border: lowStockCount > 0 ? "1px solid #fee2e2" : "1px solid #bbf7d0",
              borderRadius: "12px",
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
            }}
          >
            {lowStockCount === 0 ? "ALL SHELVES HEALTHY" : `${lowStockCount} LOW STOCK ALERT${lowStockCount > 1 ? "S" : ""}`}
          </span>
        </div>

        {lowStockCount === 0 ? (
          <div style={{ padding: "40px 10px", textAlign: "center", color: "#64748b", fontWeight: 500, fontSize: "14px" }}>
            Perfect balance! No products require restock levels.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th style={{ textAlign: "right" }}>In Stock</th>
                  <th style={{ textAlign: "right" }}>Threshold</th>
                  <th style={{ textAlign: "center" }}>Override Status</th>
                </tr>
              </thead>
              <tbody>
                {lowStockProducts.map((p) => (
                  <tr key={p.product_id} className="low-stock">
                    <td style={{ fontWeight: 700 }}>{p.product_name}</td>
                    <td>{p.category_name || `Category ${p.category_id}`}</td>
                    <td style={{ textAlign: "right", fontWeight: 700, color: p.stock_quantity === 0 ? "#dc2626" : "#b45309" }}>
                      {p.stock_quantity}
                    </td>
                    <td style={{ textAlign: "right" }}>{p.reorder_level}</td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => onQueueRestock(p.product_id)}
                        className="btn-select"
                        style={{
                          background: "linear-gradient(135deg, #4f46e5, #4338ca)",
                          boxShadow: "0 1px 4px rgba(79, 70, 229, 0.2)",
                          padding: "4px 10px",
                          fontSize: "11px",
                          width: "auto",
                        }}
                      >
                        QUEUE ORDER
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
