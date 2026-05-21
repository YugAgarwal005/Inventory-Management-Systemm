import { useState, useEffect } from "react";

export default function BillingView({
  products,
  onRefreshData,
  apiBaseUrl,
}) {
  // Client Info States
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [billNo, setBillNo] = useState("");

  // Adding Items State
  const [addingProductId, setAddingProductId] = useState("");
  const [addingQuantity, setAddingQuantity] = useState("1");
  const [addingUnitPrice, setAddingUnitPrice] = useState("");

  // Cart Collections
  const [billCart, setBillCart] = useState([]);
  const [salesMessage, setSalesMessage] = useState({ text: "", isError: false });
  const [submitting, setSubmitting] = useState(false);

  // Auto pre-fill price when addingProductId changes
  useEffect(() => {
    if (addingProductId) {
      const prod = products.find((p) => String(p.product_id) === addingProductId);
      if (prod) {
        setAddingUnitPrice(String(prod.unit_price));
      }
    } else {
      setAddingUnitPrice("");
    }
  }, [addingProductId, products]);

  const handleAddBillItemSubmit = (e) => {
    e.preventDefault();
    setSalesMessage({ text: "", isError: false });

    if (!addingProductId) {
      alert("Please select a product line first.");
      return;
    }

    const prod = products.find((p) => String(p.product_id) === addingProductId);
    if (!prod) return;

    const qty = parseInt(addingQuantity, 10);
    const rate = parseFloat(addingUnitPrice);

    if (isNaN(qty) || qty <= 0) {
      alert("Quantity must be greater than 0.");
      return;
    }

    // Safety check: Available Stock
    const currentStock = prod.stock_quantity;
    const existingInCart = billCart.find((item) => item.product_id === prod.product_id);
    const existingQty = existingInCart ? existingInCart.quantity : 0;

    if (qty + existingQty > currentStock) {
      alert(`Cannot add quantity. Available shelf stock limit is ${currentStock} units (you have ${existingQty} units in cart).`);
      return;
    }

    if (existingInCart) {
      setBillCart((prev) =>
        prev.map((item) =>
          item.product_id === prod.product_id
            ? { ...item, quantity: item.quantity + qty }
            : item
        )
      );
    } else {
      setBillCart((prev) => [
        ...prev,
        {
          product_id: prod.product_id,
          product_name: prod.product_name,
          sku: prod.sku,
          available_stock: currentStock,
          quantity: qty,
          unit_price: rate,
        },
      ]);
    }

    // Reset fields
    setAddingProductId("");
    setAddingQuantity("1");
    setAddingUnitPrice("");
  };

  const handleRemoveBillItem = (productId) => {
    setBillCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const calculateTotal = () => {
    return billCart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  // Cashout / submit invoice transaction
  const handleSubmitBill = async () => {
    setSalesMessage({ text: "", isError: false });

    if (billCart.length === 0) {
      setSalesMessage({ text: "Bill cart is empty. Queue items below first.", isError: true });
      return;
    }

    setSubmitting(true);

    const numericPhone = customerPhone.replace(/\D/g, "");
    const payload = {
      sale_date: saleDate,
      customer_name: customerName.trim() || null,
      customer_phone: numericPhone ? parseInt(numericPhone, 10) : null,
      bill_no: billNo.trim() || null,
      items: billCart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      })),
    };

    try {
      const response = await fetch(`${apiBaseUrl}/transactions/sales`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });

      const res = await response.json();
      if (!response.ok) {
        setSalesMessage({ text: res.error || res.message || "Failed to record sales invoice.", isError: true });
      } else {
        setSalesMessage({
          text: `Invoice saved successfully! Receipt / Sale ID: ${res.sale_id}, Bill No: ${res.bill_no}`,
          isError: false,
        });

        // Reset inputs
        setBillCart([]);
        setCustomerName("");
        setCustomerPhone("");
        setBillNo("");

        // Refresh database catalogues
        await onRefreshData();
      }
    } catch (err) {
      setSalesMessage({ text: "Cashout connect network error. Contact support.", isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container animate-fade-in" id="salesBillingContainerPage">
      <h1>Sales Billing (Outgoing Stock)</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px", alignItems: "start" }}>
        
        {/* PANEL 1: BACK OFFICE CLIENT INFO */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3 style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "10px", marginBottom: "16px" }}>
            Client Invoice Details
          </h3>
          <form id="salesForm" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label htmlFor="sale_date">Sale Date</label>
              <input
                id="sale_date"
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="customer_name">Customer Name</label>
              <input
                id="customer_name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
              />
            </div>
            <div>
              <label htmlFor="customer_phone">Customer Phone (Optional)</label>
              <input
                id="customer_phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9951239999"
              />
            </div>
            <div>
              <label htmlFor="bill_no">Bill No Reference</label>
              <input
                id="bill_no"
                type="text"
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
                placeholder="Auto-generated if empty"
              />
            </div>
          </form>
        </section>

        {/* PANEL 2: ADDING PRODUCT TO BILL */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3 style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "10px", marginBottom: "16px" }}>
            Add Bill Items
          </h3>
          <form id="salesItemForm" onSubmit={handleAddBillItemSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div>
              <label htmlFor="sale_item_product_id">Product Line</label>
              <select
                id="sale_item_product_id"
                value={addingProductId}
                onChange={(e) => setAddingProductId(e.target.value)}
                required
              >
                <option value="">-- Choose shelf product --</option>
                {products.map((p) => {
                  const isOut = p.stock_quantity === 0;
                  return (
                    <option key={p.product_id} value={p.product_id} disabled={isOut}>
                      {p.sku} - {p.product_name} {isOut ? "(OUT OF STOCK)" : `[${p.stock_quantity} left]`}
                    </option>
                  );
                })}
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div>
                <label htmlFor="sale_item_quantity">Billing Qty</label>
                <input
                  id="sale_item_quantity"
                  type="number"
                  min="1"
                  value={addingQuantity}
                  onChange={(e) => setAddingQuantity(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="sale_item_unit_price">Unit Price (Auto-fill)</label>
                <input
                  id="sale_item_unit_price"
                  type="number"
                  step="0.01"
                  value={addingUnitPrice}
                  readOnly
                  style={{ background: "#f8fafc", color: "#475569" }}
                />
              </div>
            </div>

            <div style={{ marginTop: "10px" }}>
              <button type="submit" style={{ background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", boxShadow: "0 2px 10px rgba(16, 185, 129, 0.3)" }}>
                Add Invoice Line
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* BILLING ITEMS GRID SHELVE CART */}
      <section className="panel" style={{ marginTop: "20px" }}>
        <h3>Current Bill Invoices Summary</h3>

        {billCart.length === 0 ? (
          <div style={{ padding: "30px", textStyle: "italic", textAlign: "center", color: "#64748b" }}>
            Client bill folder is completely empty. Select a product above to add invoice lines.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product details</th>
                    <th style={{ textAlign: "right" }}>Available Stock</th>
                    <th style={{ textAlign: "right" }}>Billing Qty</th>
                    <th style={{ textAlign: "right" }}>Unit Price</th>
                    <th style={{ textAlign: "right" }}>Line Total</th>
                    <th style={{ textAlign: "center" }}>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {billCart.map((item) => (
                    <tr key={item.product_id}>
                      <td style={{ fontWeight: 700 }}>
                        {item.product_name}
                        <br />
                        <span className="muted" style={{ fontStyle: "normal", fontSize: "11px", fontWeight: 400, fontFamily: "var(--font-mono)" }}>
                          {item.sku}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {item.available_stock}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: "#2563eb" }}>
                        {item.quantity}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {formatCurrency(item.unit_price)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: "#1e1b4b" }}>
                        {formatCurrency(item.quantity * item.unit_price)}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveBillItem(item.product_id)}
                          className="btn-danger"
                          style={{ width: "auto", padding: "4px 8px", fontSize: "11px" }}
                        >
                          Clear
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "16px",
                borderTop: "1px solid #cbd5e1",
                paddingTop: "16px",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <span className="muted" style={{ fontSize: "12px", textTransform: "uppercase" }}>Total Client Payment Due:</span>
                <span className="value" style={{ fontSize: "24px", fontWeight: 900, color: "#059669" }}>{formatCurrency(calculateTotal())}</span>
              </div>
              <button
                type="button"
                onClick={handleSubmitBill}
                disabled={submitting}
                style={{
                  background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                  boxShadow: "0 2px 10px rgba(5, 150, 105, 0.35)",
                  width: "auto",
                  padding: "10px 24px",
                  minWidth: "168px",
                }}
              >
                {submitting ? "Processing..." : "Checkout & Record Sale"}
              </button>
            </div>
          </>
        )}

        {salesMessage.text && (
          <p className={`message ${salesMessage.isError ? "error" : "success"}`} style={{ fontSize: "14px", marginTop: "12px", textAlign: "right" }}>
            {salesMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
