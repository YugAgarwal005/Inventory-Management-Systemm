import express from "express";
import path from "path";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import dbHelper from "./db-handler.js";

dotenv.config();

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "ims_super_token_key_991823";

// Support standard JSON formats
app.use(express.json());

// Helper for generating standard token
const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
};

// Middleware: Authenticate Request and decode JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access denied. Token is missing." });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    return res.status(403).json({ error: "Session expired or invalid key. Please log in again." });
  }
};

// Middleware: Verify Admin access
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Restricted command. Administrator privilege required." });
  }
  next();
};

// --- AUTHENTICATION API ---
app.post("/api/auth/login", async (req, res) => {
  const userId = req.body.userId || req.body.user_id;
  const password = req.body.password || req.body.passwd;
  const role = req.body.role;

  if (!userId || !password || !role) {
    return res.status(400).json({ error: "All fields: User ID, password, and role are required." });
  }

  try {
    if (role === "admin") {
      const expectedId = process.env.ADMIN_USER_ID || "crayon";
      const expectedPwd = process.env.ADMIN_PASSWORD || "iiitbbsr";

      if (userId.toLowerCase() === expectedId.toLowerCase() && password === expectedPwd) {
        const token = generateToken({ role: "admin", userId: expectedId });
        return res.json({ token, role: "admin", userId: expectedId, user_id: expectedId });
      } else {
        return res.status(401).json({ error: "Invalid Admin user identification profile or passcode override." });
      }
    } else if (role === "staff") {
      const matchStaff = await dbHelper.verifyStaffLogin(userId, password);
      if (matchStaff) {
        const token = generateToken({ id: matchStaff._id, role: "staff", userId: matchStaff.userId });
        return res.json({ token, role: "staff", userId: matchStaff.userId, user_id: matchStaff.userId });
      } else {
        return res.status(401).json({ error: "Incorrect staff credential pair. Verify ID matches." });
      }
    } else {
      return res.status(400).json({ error: "Unsupported system account classification context." });
    }
  } catch (err) {
    console.error("Auth controller failure:", err);
    res.status(500).json({ error: "General cryptographic authorization routing error." });
  }
});

// --- API ENTRANCE UTILITY ---
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    isMockMode: dbHelper.isMock(),
    connectionError: dbHelper.getConnectionError()
  });
});

// Database configuration is handled via environment variables / secrets


// --- STAFF DIRECTORY (Admin Only) ---
app.get("/api/staff", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await dbHelper.getStaff();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/staff", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const resolvedUserId = req.body.userId || req.body.user_id;
    const resolvedPassword = req.body.password || req.body.passwd;
    if (!resolvedUserId || !resolvedPassword) {
      return res.status(400).json({ error: "Character credentials cannot be blank." });
    }
    const result = await dbHelper.addStaff(resolvedUserId, resolvedPassword);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/staff/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    await dbHelper.deleteStaff(req.params.id);
    res.json({ success: true, message: "Staff catalog record cleared successfully." });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- INVENTORY CATEGORIES ---
app.get("/api/categories", authenticateToken, async (req, res) => {
  try {
    const list = await dbHelper.getCategories();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/categories", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { category_name } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ error: "Category name is required." });
    }
    const result = await dbHelper.addCategory(category_name);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- INDIVIDUAL PRODUCTS ENDPOINTS ---
app.get("/api/products", authenticateToken, async (req, res) => {
  try {
    const list = await dbHelper.getProducts();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/products", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { product_name, category_id, sku, unit_price, stock_quantity, reorder_level } = req.body;
    if (!product_name || !category_id || !sku) {
      return res.status(400).json({ error: "Missing required properties: Name, Category, SKU are required." });
    }
    const result = await dbHelper.addProduct({ product_name, category_id, sku, unit_price, stock_quantity, reorder_level });
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/products/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { product_name, category_id, sku, unit_price, stock_quantity, reorder_level } = req.body;
    if (!product_name || !category_id || !sku) {
      return res.status(400).json({ error: "Missing property values mapping on existing payload modifications." });
    }
    await dbHelper.updateProduct(req.params.id, { product_name, category_id, sku, unit_price, stock_quantity, reorder_level });
    res.json({ success: true, message: "Inventory line attributes synchronized." });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/products/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    await dbHelper.deleteProduct(req.params.id);
    res.json({ success: true, message: "Product record purged." });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- REGISTERED SUPPLIERS (Admin Only) ---
app.get("/api/suppliers", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await dbHelper.getSuppliers();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- RECORD NEW RESTOCKED INVOICES (Admin Only) ---
app.post("/api/transactions/restock", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const data = req.body; // includes supplier_id/name, contact_person, phone, address, invoice_no, items
    if (!data.items || !data.items.length) {
      return res.status(400).json({ error: "Receipt requires containing at least one item entry line." });
    }
    const result = await dbHelper.addRestock(data);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- RECORD NEW CUSTOMER BILL / SALE (Staff/Admin) ---
app.post("/api/transactions/sales", authenticateToken, async (req, res) => {
  try {
    const data = req.body; // contains customerName, customerPhone, items
    if (!data.items || !data.items.length) {
      return res.status(400).json({ error: "Customer invoice transaction requires at least one product." });
    }
    const result = await dbHelper.addSale(data);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- LIST OF TRANSACTIONS (Admin) ---
app.get("/api/transactions/purchases", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await dbHelper.getPurchases();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/transactions/sales", authenticateToken, async (req, res) => {
  try {
    const list = await dbHelper.getSales();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/transactions/movement", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const list = await dbHelper.getMovementHistory();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DASHBOARD REPORTS & ANALYSIS METRICS (Admin) ---
app.get("/api/reports/dashboard", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const summary = await dbHelper.getDashboardSummary();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- INTEGRATION OF SERVING FRONTEND STATIC FILES & VITE SPA ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode: Integrate Vite Dev Server middleware
    console.log("Starting server in DEVELOPMENT mode with Vite middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: Serve compiled assets from the dist directory
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Inventory Server listening on port ${PORT}`);
  });
}

startServer();

export default app;
