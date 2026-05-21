export default function ReportsView({
  suppliers,
  purchases,
  sales,
  movements,
}) {
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  const formatDate = (isoString) => {
    if (!isoString) return "-";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="container animate-fade-in" id="reportsPage">
      <h1>Reports</h1>

      {/* PANEL 1: SUPPLIERS */}
      <section className="panel" id="sectionSuppliersReport">
        <h3>Suppliers Directory</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Supplied Product</th>
                <th>Contact Person</th>
                <th>Phone No</th>
              </tr>
            </thead>
            <tbody id="suppliersTableBody">
              {suppliers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                    No supplier agencies cataloged.
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.supplier_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>#{s.supplier_id}</td>
                    <td style={{ fontWeight: 700 }}>{s.supplier_name}</td>
                    <td style={{ fontStyle: "italic", color: "#312e81" }}>
                      {s.product_name || "Assorted Store Inventory replenishment items"}
                    </td>
                    <td>{s.contact_person || "-"}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{s.phone || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PANEL 2: PURCHASES (Incoming Stock) */}
      <section className="panel" id="sectionPurchasesReport">
        <h3>Purchases (Incoming Stocking Invoices)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Purchase ID</th>
                <th>Date</th>
                <th>Invoice Ref No</th>
                <th>Supplier brand</th>
                <th style={{ textAlign: "right" }}>Procurement Sum</th>
              </tr>
            </thead>
            <tbody id="purchasesTableBody">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                    No purchasing invoice entries on record.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.purchase_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>#{p.purchase_id}</td>
                    <td>{formatDate(p.purchase_date)}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: "bold" }}>{p.invoice_no}</td>
                    <td style={{ fontWeight: 600 }}>{p.supplier_name || `Supplier ID #${p.purchase_id}`}</td>
                    <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: "#16a34a" }}>
                      {formatCurrency(p.total_amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PANEL 3: SALES (Outgoing Inventory) */}
      <section className="panel" id="sectionSalesReport">
        <h3>Sales (Outgoing Stock invoices)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sale ID</th>
                <th>Date</th>
                <th>Bill No</th>
                <th>Customer Name</th>
                <th>Customer Phone</th>
                <th style={{ textAlign: "right" }}>Bill Total Sum</th>
              </tr>
            </thead>
            <tbody id="salesTableBody">
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                    No client sale entries registered yet.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.sale_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>#{s.sale_id}</td>
                    <td>{formatDate(s.sale_date)}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: "bold" }}>{s.bill_no}</td>
                    <td style={{ fontWeight: 600 }}>{s.customer_name || "Gavin Belson (Walk-in)"}</td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {s.customer_phone ? String(s.customer_phone) : "Walk-in guest"}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: "#4f46e5" }}>
                      {formatCurrency(s.total_amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PANEL 4: MOVEMENT HISTORY */}
      <section className="panel" id="sectionMovementReport">
        <h3>Product Movement Timeline</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Reference ID</th>
                <th>Product Label</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Rate</th>
                <th style={{ textAlign: "right" }}>Total Amount</th>
              </tr>
            </thead>
            <tbody id="movementTableBody">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                    No shelf tracking events recorded.
                  </td>
                </tr>
              ) : (
                movements.map((m, index) => {
                  const typeLabel = m.type;
                  return (
                    <tr key={index}>
                      <td>{formatDate(m.date)}</td>
                      <td>
                        <span
                          style={{
                            background: typeLabel === "Purchase" ? "#f0fdf4" : "#eff6ff",
                            color: typeLabel === "Purchase" ? "#16a34a" : "#2563eb",
                            border: typeLabel === "Purchase" ? "1px solid #bbf7d0" : "1px solid #bfdbfe",
                            borderRadius: "10px",
                            padding: "2px 8px",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          {typeLabel === "Purchase" ? "Restock" : "POS Sale"}
                        </span>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{m.reference_no}</td>
                      <td style={{ fontWeight: 700 }}>{m.product_name}</td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                        {typeLabel === "Purchase" ? `+${m.quantity}` : `-${m.quantity}`}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {formatCurrency(m.unit_price)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: typeLabel === "Purchase" ? "#15803d" : "#1d4ed8" }}>
                        {formatCurrency(m.line_total)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
