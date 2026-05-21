import { useState, useEffect } from "react";

export default function RestockView({
  products,
  suppliers,
  categories,
  queuedProductId,
  onClearQueuedProductId,
  onRefreshData,
  apiBaseUrl,
}) {
  // Supplier Mode State
  const [supplierMode, setSupplierMode] = useState("existing");
  const [existingSupplierId, setExistingSupplierId] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  
  // Trans Dates & Invoice States
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invoiceNo, setInvoiceNo] = useState("");

  // Adding Items State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [itemUnitCost, setItemUnitCost] = useState("");

  // Create New Product States (inline form)
  const [newProductName, setNewProductName] = useState("");
  const [newProductCategoryId, setNewProductCategoryId] = useState("");
  const [newProductSku, setNewProductSku] = useState("");
  const [newProductUnitPrice, setNewProductUnitPrice] = useState("");
  const [newProductReorderLevel, setNewProductReorderLevel] = useState("10");
  const [newProductMessage, setNewProductMessage] = useState({ text: "", isError: false });

  // Main Cart Collection
  const [cartItems, setCartItems] = useState([]);
  const [formMessage, setFormMessage] = useState({ text: "", isError: false });
  const [submitting, setSubmitting] = useState(false);

  // Handle queued product from Dashboard Alert
  useEffect(() => {
    if (queuedProductId !== null) {
      const prod = products.find((p) => p.product_id === queuedProductId);
      if (prod) {
        setSelectedProductId(String(prod.product_id));
        setItemQuantity("10"); // default replenishment bulk size
        setItemUnitCost(String(prod.unit_price));
        
        // Add to cart directly if not already present
        const alreadyInCart = cartItems.some((item) => item.product_id === prod.product_id);
        if (!alreadyInCart) {
          setCartItems((prev) => [
            ...prev,
            {
              product_id: prod.product_id,
              product_name: prod.product_name,
              sku: prod.sku,
              quantity: 10,
              unit_cost: prod.unit_price,
            },
          ]);
        }
      }
      onClearQueuedProductId();
    }
  }, [queuedProductId, products, cartItems, onClearQueuedProductId]);

  // Sync unit_cost field when selectedProductId changes
  useEffect(() => {
    if (selectedProductId) {
      const prod = products.find((p) => String(p.product_id) === selectedProductId);
      if (prod) {
        setItemUnitCost(String(prod.unit_price));
      }
    } else {
      setItemUnitCost("");
    }
  }, [selectedProductId, products]);

  // Add Item to Shipment list
  const handleAddItem = (e) => {
    e.preventDefault();
    if (!selectedProductId) {
      alert("Please choose a valid product catalog item first.");
      return;
    }

    const prod = products.find((p) => String(p.product_id) === selectedProductId);
    if (!prod) return;

    const qty = parseInt(itemQuantity, 10);
    const cost = parseFloat(itemUnitCost);

    if (isNaN(qty) || qty <= 0) {
      alert("Quantity must be greater than 0");
      return;
    }
    if (isNaN(cost) || cost < 0) {
      alert("Unit Cost cannot be negative");
      return;
    }

    // Check if item is already in list
    const existingIndex = cartItems.findIndex((item) => item.product_id === prod.product_id);
    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += qty;
      setCartItems(updated);
    } else {
      setCartItems((prev) => [
        ...prev,
        {
          product_id: prod.product_id,
          product_name: prod.product_name,
          sku: prod.sku,
          quantity: qty,
          unit_cost: cost,
        },
      ]);
    }

    // Reset inputs
    setSelectedProductId("");
    setItemQuantity("1");
    setItemUnitCost("");
  };

  // Add New Product callback
  const handleCreateNewProduct = async (e) => {
    e.preventDefault();
    setNewProductMessage({ text: "", isError: false });

    const name = newProductName.trim();
    const catId = newProductCategoryId;
    const skuCode = newProductSku.trim();
    const rate = parseFloat(newProductUnitPrice);
    const reorder = parseInt(newProductReorderLevel, 10);

    if (!name || !catId || !skuCode || isNaN(rate) || isNaN(reorder)) {
      setNewProductMessage({ text: "Please enter all product attributes.", isError: true });
      return;
    }

    try {
      const response = await fetch(`${apiBaseUrl}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          product_name: name,
          category_id: catId,
          sku: skuCode,
          unit_price: rate,
          stock_quantity: 0, // initially zero stock, incremented on restock
          reorder_level: reorder,
        }),
      });

      const res = await response.json();
      if (!response.ok) {
        setNewProductMessage({ text: res.error || res.message || "Failed to create product card.", isError: true });
      } else {
        setNewProductMessage({ text: `Successfully registered new core catalog item: ${name}`, isError: false });
        
        // Reset inputs
        setNewProductName("");
        setNewProductCategoryId("");
        setNewProductSku("");
        setNewProductUnitPrice("");
        setNewProductReorderLevel("10");

        // Sync main catalog
        await onRefreshData();
      }
    } catch (err) {
      setNewProductMessage({ text: "Connect failed. Ensure database server credentials are correct.", isError: true });
    }
  };

  const handleRemoveItem = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.product_id !== productId));
  };

  // Calculate Cart Summation
  const calculateTotal = () => {
    return cartItems.reduce((acc, double) => acc + double.quantity * double.unit_cost, 0);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  // Submit absolute restock payload
  const handleSubmitRestock = async () => {
    setFormMessage({ text: "", isError: false });

    if (cartItems.length === 0) {
      setFormMessage({ text: "Cart is empty. Queue some items below.", isError: true });
      return;
    }

    // Validation for supplier Sourcing
    if (supplierMode === "existing" && !existingSupplierId) {
      setFormMessage({ text: "Pick an existing registered logistics supplier brand.", isError: true });
      return;
    }
    if (supplierMode === "new" && !supplierName.trim()) {
      setFormMessage({ text: "New logistics partner name field cannot be empty.", isError: true });
      return;
    }

    setSubmitting(true);

    const payload = {
      purchase_date: purchaseDate,
      invoice_no: invoiceNo.trim() || null,
      items: cartItems.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_cost: item.unit_cost,
      })),
    };

    if (supplierMode === "existing") {
      payload.supplier_id = existingSupplierId;
    } else {
      payload.supplier_name = supplierName.trim();
      payload.contact_person = contactPerson.trim() || null;
      payload.phone = phone.trim() || null;
      payload.address = address.trim() || null;
    }

    try {
      const response = await fetch(`${apiBaseUrl}/transactions/restock`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });

      const res = await response.json();
      if (!response.ok) {
        setFormMessage({ text: res.error || res.message || "Recording purchase invoice failed.", isError: true });
      } else {
        setFormMessage({
          text: `Purchased restock saved structure successfully! Receipt / Purchase ID: ${res.purchase_id}, Invoice: ${res.invoice_no}`,
          isError: false,
        });

        // Reset inputs
        setCartItems([]);
        setInvoiceNo("");
        setSupplierName("");
        setContactPerson("");
        setPhone("");
        setAddress("");
        setExistingSupplierId("");

        // Sync inventory metrics
        await onRefreshData();
      }
    } catch (err) {
      setFormMessage({ text: "Logistics upload connect error. Trace backend routes.", isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container animate-fade-in" id="addProductsPage">
      <h1>Restock Inventory</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px", alignItems: "start" }}>
        
        {/* PANEL 1: SUPPLIER SOURCING DETAILS */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3 style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "10px", marginBottom: "16px" }}>
            1. Vendor Details
          </h3>
          <div id="restockForm" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label htmlFor="supplierMode">Supplier Mode</label>
              <select
                id="supplierMode"
                value={supplierMode}
                onChange={(e) => {
                  setSupplierMode(e.target.value);
                  setFormMessage({ text: "", isError: false });
                }}
              >
                <option value="existing">Existing Supplier</option>
                <option value="new">New Supplier</option>
              </select>
            </div>

            {supplierMode === "existing" ? (
              <div>
                <label htmlFor="existingSupplier">Select Supplier</label>
                <select
                  id="existingSupplier"
                  value={existingSupplierId}
                  onChange={(e) => setExistingSupplierId(e.target.value)}
                  required
                >
                  <option value="">-- Choose Supplying Brand --</option>
                  {suppliers.map((s) => (
                    <option key={s.supplier_id} value={s.supplier_id}>
                      {s.supplier_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div>
                  <label htmlFor="supplier_name">Supplier Name</label>
                  <input
                    id="supplier_name"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Supplier Name"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="contact_person">Contact Person</label>
                  <input
                    id="contact_person"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Jane Cooper"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label htmlFor="phone">Phone No</label>
                    <input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91..."
                    />
                  </div>
                  <div>
                    <label htmlFor="address">Address</label>
                    <input
                      id="address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Warehouse hub"
                    />
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", borderTop: "1px solid #cbd5e1", paddingTop: "12px", marginTop: "4px" }}>
              <div>
                <label htmlFor="purchase_date">Purchase Date</label>
                <input
                  id="purchase_date"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="invoice_no">Invoice No</label>
                <input
                  id="invoice_no"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  placeholder="Optional (auto)"
                />
              </div>
            </div>
          </div>
        </section>

        {/* PANEL 2: ITEM QUEUING & SELECTION */}
        <section className="panel" style={{ marginTop: 0 }}>
          <h3 style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "10px", marginBottom: "16px" }}>
            2. Add restock items
          </h3>

          <form id="restockItemForm" onSubmit={handleAddItem} style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginBottom: "18px" }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="item_product_id">Choose Product</label>
              <select
                id="item_product_id"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                required
              >
                <option value="">-- Click product item below --</option>
                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.sku} - {p.product_name} ({p.stock_quantity} left)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="item_quantity">Replenishing Qty</label>
              <input
                id="item_quantity"
                type="number"
                min="1"
                value={itemQuantity}
                onChange={(e) => setItemQuantity(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="item_unit_cost">Est. Supplier Cost (auto-fill)</label>
              <input
                id="item_unit_cost"
                type="number"
                step="0.01"
                min="0"
                value={itemUnitCost}
                readOnly
                className="bg-gray-100 cursor-not-allowed"
                required
              />
            </div>
            <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" style={{ width: "auto", minWidth: "140px", padding: "8px 16px" }}>
                Include Cart Item
              </button>
            </div>
          </form>

          {/* ADD CORE NEW PRODUCT IF NOT LISTED */}
          <div style={{ borderTop: "2px dashed #cbd5e1", paddingTop: "14px", marginTop: "14px" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 700, color: "#1e1b4b" }}>
              Add New Product (if not yet catalogued)
            </h4>
            <form id="newProductForm" onSubmit={handleCreateNewProduct} style={{ gap: "8px" }}>
              <div style={{ colSpan: 1 }}>
                <label htmlFor="new_product_name">Name</label>
                <input
                  id="new_product_name"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="Product Name"
                  required
                />
              </div>
              <div>
                <label htmlFor="new_product_category_id">Category</label>
                <select
                  id="new_product_category_id"
                  value={newProductCategoryId}
                  onChange={(e) => setNewProductCategoryId(e.target.value)}
                  required
                >
                  <option value="">-- Choose Category --</option>
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new_product_sku">SKU Code</label>
                <input
                  id="new_product_sku"
                  value={newProductSku}
                  onChange={(e) => setNewProductSku(e.target.value)}
                  placeholder="SKU Code"
                  required
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                <div>
                  <label htmlFor="new_product_unit_price">Price</label>
                  <input
                    id="new_product_unit_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newProductUnitPrice}
                    onChange={(e) => setNewProductUnitPrice(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="new_product_reorder_level">Reorder Level</label>
                  <input
                    id="new_product_reorder_level"
                    type="number"
                    min="0"
                    value={newProductReorderLevel}
                    onChange={(e) => setNewProductReorderLevel(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", marginTop: "4px" }}>
                <button type="submit" className="btn-secondary" style={{ width: "auto", fontSize: "12px", padding: "6px 12px" }}>
                  Create Catalog Card
                </button>
              </div>
            </form>
            {newProductMessage.text && (
              <p className={`message ${newProductMessage.isError ? "error" : "success"}`} style={{ fontSize: "12px" }}>
                {newProductMessage.text}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* FOOTER WAREHOUSE WORKPLACE CART */}
      <section className="panel" style={{ marginTop: "20px" }}>
        <h3>Current Stocking Cart Items ({cartItems.length})</h3>

        {cartItems.length === 0 ? (
          <div style={{ padding: "30px", textStyle: "italic", textAlign: "center", color: "#64748b" }}>
            Inventory shipment draft is empty. Queue items above to assemble purchase invoices.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product details</th>
                    <th style={{ textAlign: "right" }}>Replenishing Qty</th>
                    <th style={{ textAlign: "right" }}>Cost per Unit</th>
                    <th style={{ textAlign: "right" }}>Line Total</th>
                    <th style={{ textAlign: "center" }}>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item) => (
                    <tr key={item.product_id}>
                      <td style={{ fontWeight: 700 }}>
                        {item.product_name}
                        <br />
                        <span className="muted" style={{ fontStyle: "normal", fontSize: "11px", fontWeight: 400, fontFamily: "var(--font-mono)" }}>
                          {item.sku}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                        {item.quantity}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        {formatCurrency(item.unit_cost)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 700, color: "#4f46e5" }}>
                        {formatCurrency(item.quantity * item.unit_cost)}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.product_id)}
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
                <span className="muted" style={{ fontSize: "12px", textTransform: "uppercase" }}>Estimated Sourcing Bill Total:</span>
                <span className="value" style={{ fontSize: "22px", fontWeight: 800, color: "#1e1b4b" }}>{formatCurrency(calculateTotal())}</span>
              </div>
              <button
                type="button"
                onClick={handleSubmitRestock}
                disabled={submitting}
                style={{
                  background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                  boxShadow: "0 2px 10px rgba(22, 163, 74, 0.35)",
                  width: "auto",
                  padding: "10px 24px",
                  minWidth: "180px",
                }}
              >
                {submitting ? "Documenting..." : "Submit Restock Invoice"}
              </button>
            </div>
          </>
        )}

        {formMessage.text && (
          <p className={`message ${formMessage.isError ? "error" : "success"}`} style={{ fontSize: "14px", marginTop: "12px", textAlign: "right" }}>
            {formMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
