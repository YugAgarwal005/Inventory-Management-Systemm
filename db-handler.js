import mongoose from "mongoose";
import bcrypt from "bcryptjs";

let connectionError = null;

// Let's configure Mongoose Models
let Category, Supplier, Product, Purchase, Sale, Staff;

// Schema declarations
const CategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
});

const SupplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contactPerson: String,
  phone: String,
  address: String
});

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  sku: { type: String, required: true, unique: true },
  unitPrice: { type: Number, default: 0 },
  stockQuantity: { type: Number, default: 0 },
  reorderLevel: { type: Number, default: 10 }
});

const PurchaseSchema = new mongoose.Schema({
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  date: { type: Date, default: Date.now },
  invoiceNo: { type: String, required: true, unique: true },
  totalAmount: { type: Number, default: 0 },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    quantity: Number,
    unitCost: Number
  }]
});

const SaleSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  customerName: String,
  customerPhone: Number,
  billNo: { type: String, required: true, unique: true },
  totalAmount: { type: Number, default: 0 },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    quantity: Number,
    unitPrice: Number
  }]
});

const StaffSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true }
});

Category = mongoose.models.Category || mongoose.model("Category", CategorySchema);
Supplier = mongoose.models.Supplier || mongoose.model("Supplier", SupplierSchema);
Product = mongoose.models.Product || mongoose.model("Product", ProductSchema);
Purchase = mongoose.models.Purchase || mongoose.model("Purchase", PurchaseSchema);
Sale = mongoose.models.Sale || mongoose.model("Sale", SaleSchema);
Staff = mongoose.models.Staff || mongoose.model("Staff", StaffSchema);

// Let query buffering run by default to handle async connecting states gracefully
mongoose.set("bufferCommands", true);

function checkConnection() {
  const state = mongoose.connection.readyState;
  // 1 = connected, 2 = connecting
  if (state !== 1 && state !== 2) {
    throw new Error("Database is currently not online. Please configure MONGODB_URI in your AI Studio secrets.");
  }
}

const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : "";

if (uri) {
  // Gracefully handle asynchronous MongoDB connection errors
  mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000
  })
    .then(() => {
      console.log("Connected to MongoDB successfully via Mongoose");
    })
    .catch(err => {
      console.error("❌ MongoDB connection error:", err.message);
      connectionError = err.message;
    });
} else {
  connectionError = "No MONGODB_URI configured in database configuration ledger.";
  console.log("⚠️ No MONGODB_URI provided. Please configure it in your AI Studio secrets.");
}

// Handle errors that occur post-connection
mongoose.connection.on("error", err => {
  console.error("⚠️ Asynchronous MongoDB connection error detected:", err.message);
  connectionError = err.message;
});

// Auto seed Category names if fresh database
const performAutoSeeding = async () => {
  try {
    const count = await Category.countDocuments({});
    if (count === 0) {
      const defaultCats = [
        "Beverages", "Snacks", "Dairy", "Bakery",
        "Personal Care", "Household", "Stationery", "Frozen Foods"
      ];
      await Category.insertMany(defaultCats.map(name => ({ name })));
      console.log("Seeded basic categories successfully");

      // Add a default staff if empty
      const staffCount = await Staff.countDocuments({});
      if (staffCount === 0) {
        await Staff.create({
          userId: "staff1",
          passwordHash: bcrypt.hashSync("staff123", 10)
        });
        console.log("Seeded basic staff user successfully");
      }
    }
  } catch (e) {
    console.error("Auto seeding failed:", e.message);
  }
};

if (mongoose.connection.readyState === 1) {
  performAutoSeeding();
} else {
  mongoose.connection.once("connected", performAutoSeeding);
}

// Global DB CRUD helper functions that query MongoDB Atlas
const dbHelper = {
  isMock: () => false,
  getConnectionError: () => connectionError,

  // CATEGORIES
  async getCategories() {
    checkConnection();
    const cats = await Category.find({}).sort({ name: 1 });
    return cats.map(c => ({ category_id: c._id.toString(), category_name: c.name }));
  },

  async addCategory(name) {
    checkConnection();
    const exists = await Category.findOne({ name: new RegExp(`^${name.trim()}$`, "i") });
    if (exists) {
      throw new Error("Category already exists.");
    }
    const newCat = await Category.create({ name: name.trim() });
    return { category_id: newCat._id.toString(), category_name: newCat.name };
  },

  // SUPPLIERS
  async getSuppliers() {
    checkConnection();
    const suppliers = await Supplier.find({}).sort({ name: 1 });
    const fullSuppliers = [];
    for (const s of suppliers) {
      // Find all purchases matching this supplier and pop products
      const purchases = await Purchase.find({ supplier: s._id }).populate('items.product');
      const prodNames = new Set();
      purchases.forEach(pu => {
        pu.items.forEach(itm => {
          if (itm.product && itm.product.name) {
            prodNames.add(itm.product.name);
          }
        });
      });
      fullSuppliers.push({
        supplier_id: s._id.toString(),
        supplier_name: s.name,
        contact_person: s.contactPerson || "-",
        phone: s.phone || "-",
        address: s.address || "-",
        supplied_product: prodNames.size ? Array.from(prodNames).join(", ") : "-",
        product_name: prodNames.size ? Array.from(prodNames).join(", ") : "-"
      });
    }
    return fullSuppliers;
  },

  // PRODUCTS
  async getProducts() {
    checkConnection();
    const products = await Product.find({}).populate('category');
    const enrichedList = [];
    for (const p of products) {
      // Latest purchase for latest supplier
      const latestPurchase = await Purchase.findOne({ 'items.product': p._id })
        .sort({ date: -1 })
        .populate('supplier');

      enrichedList.push({
        product_id: p._id.toString(),
        product_name: p.name,
        category_id: p.category ? p.category._id.toString() : "",
        category_name: p.category ? p.category.name : "-",
        sku: p.sku,
        unit_price: p.unitPrice,
        stock_quantity: p.stockQuantity,
        reorder_level: p.reorderLevel,
        supplier_name: latestPurchase && latestPurchase.supplier ? latestPurchase.supplier.name : "-"
      });
    }
    return enrichedList;
  },

  async addProduct(data) {
    checkConnection();
    const newP = await Product.create({
      name: data.product_name,
      category: data.category_id,
      sku: data.sku,
      unitPrice: Number(data.unit_price) || 0,
      stockQuantity: Number(data.stock_quantity) || 0,
      reorderLevel: Number(data.reorder_level) || 10
    });
    return { product_id: newP._id.toString() };
  },

  async updateProduct(id, data) {
    checkConnection();
    const result = await Product.findByIdAndUpdate(id, {
      name: data.product_name,
      category: data.category_id,
      sku: data.sku,
      unitPrice: Number(data.unit_price),
      stockQuantity: Number(data.stock_quantity),
      reorderLevel: Number(data.reorder_level)
    });
    if (!result) throw new Error("Product not found");
    return true;
  },

  async deleteProduct(id) {
    checkConnection();
    // Check purchase dependencies
    const purchaseCount = await Purchase.countDocuments({ 'items.product': id });
    const saleCount = await Sale.countDocuments({ 'items.product': id });
    if (purchaseCount > 0 || saleCount > 0) {
      throw new Error("Cannot delete product because it is logged inside transactions history");
    }

    const result = await Product.findByIdAndDelete(id);
    if (!result) throw new Error("Product not found");
    return true;
  },

  // STAFF
  async getStaff() {
    checkConnection();
    const staff = await Staff.find({}).sort({ userId: 1 });
    return staff.map(s => ({ staff_id: s._id.toString(), user_id: s.userId }));
  },

  async addStaff(userId, rawPassword) {
    checkConnection();
    const passwordHash = bcrypt.hashSync(rawPassword, 10);
    try {
      const newS = await Staff.create({ userId, passwordHash });
      return { staff_id: newS._id.toString() };
    } catch (e) {
      if (e.code === 11000) {
        throw new Error("This user ID is already taken");
      }
      throw e;
    }
  },

  async deleteStaff(id) {
    checkConnection();
    const result = await Staff.findByIdAndDelete(id);
    if (!result) throw new Error("Staff file not found");
    return true;
  },

  async verifyStaffLogin(userId, rawPassword) {
    checkConnection();
    const u = await Staff.findOne({ userId: new RegExp(`^${userId}$`, 'i') });
    if (!u) return false;
    const match = bcrypt.compareSync(rawPassword, u.passwordHash);
    return match ? u : false;
  },

  // PURCHASES & MOCKED PURCHASES
  async getPurchases() {
    checkConnection();
    const purchases = await Purchase.find({}).populate('supplier').sort({ date: -1 });
    return purchases.map(p => ({
      purchase_id: p._id.toString(),
      purchase_date: p.date.toISOString(),
      invoice_no: p.invoiceNo,
      supplier_name: p.supplier ? p.supplier.name : "-",
      computed_total: p.totalAmount,
      total_amount: p.totalAmount
    }));
  },

  async addRestock(data) {
    checkConnection();
    const { supplier_id, supplier_name, contact_person, phone, address, purchase_date, invoice_no, items } = data;

    let targetSupplierId = supplier_id;
    if (!targetSupplierId) {
      const newSup = await Supplier.create({
        name: supplier_name,
        contactPerson: contact_person,
        phone,
        address
      });
      targetSupplierId = newSup._id;
    }

    const payloadItems = [];
    let grossValue = 0;

    for (const itm of items) {
      const prod = await Product.findById(itm.product_id);
      if (prod) {
        const costPrice = prod.unitPrice;
        grossValue += costPrice * itm.quantity;
        payloadItems.push({
          product: prod._id,
          quantity: itm.quantity,
          unitCost: costPrice
        });
        // stock increment
        prod.stockQuantity += Number(itm.quantity);
        await prod.save();
      }
    }

    const invNo = invoice_no || "INV-P-" + Date.now();
    const newPurchase = await Purchase.create({
      supplier: targetSupplierId,
      date: purchase_date ? new Date(purchase_date) : new Date(),
      invoiceNo: invNo,
      totalAmount: grossValue,
      items: payloadItems
    });

    return { purchase_id: newPurchase._id.toString(), invoice_no: invNo };
  },

  // SALES
  async getSales() {
    checkConnection();
    const sales = await Sale.find({}).sort({ date: -1 });
    return sales.map(s => ({
      sale_id: s._id.toString(),
      sale_date: s.date.toISOString(),
      bill_no: s.billNo,
      customer_name: s.customerName || "-",
      customer_phone: s.customerPhone || "-",
      computed_total: s.totalAmount,
      total_amount: s.totalAmount
    }));
  },

  async addSale(data) {
    checkConnection();
    const { sale_date, customer_name, customer_phone, bill_no, items } = data;

    const payloadItems = [];
    let salesTotal = 0;

    for (const itm of items) {
      const prod = await Product.findById(itm.product_id);
      if (!prod) throw new Error(`Product not found`);
      if (prod.stockQuantity < itm.quantity) {
        throw new Error(`Insufficient stock available for ${prod.name}`);
      }
      prod.stockQuantity -= Number(itm.quantity);
      await prod.save();

      salesTotal += itm.quantity * prod.unitPrice;
      payloadItems.push({
        product: prod._id,
        quantity: itm.quantity,
        unitPrice: prod.unitPrice
      });
    }

    const generatedBill = bill_no || "BILL-S-" + Date.now();
    const newSale = await Sale.create({
      date: sale_date ? new Date(sale_date) : new Date(),
      customerName: customer_name,
      customerPhone: customer_phone,
      billNo: generatedBill,
      totalAmount: salesTotal,
      items: payloadItems
    });

    return { sale_id: newSale._id.toString(), bill_no: generatedBill, total_amount: salesTotal };
  },

  // ITEM MOVEMENTS FOR THE GENERAL HISTORY TAB
  async getMovementHistory() {
    checkConnection();
    const fullHistory = [];
    const purchases = await Purchase.find({}).populate('items.product').sort({ date: -1 });
    const sales = await Sale.find({}).populate('items.product').sort({ date: -1 });

    purchases.forEach(p => {
      p.items.forEach(itm => {
        fullHistory.push({
          movement_date: p.date.toISOString(),
          date: p.date.toISOString(),
          movement_type: "IN",
          type: "Purchase",
          reference_no: p.invoiceNo,
          product_name: itm.product ? itm.product.name : "-",
          quantity: itm.quantity,
          unit_rate: itm.unitCost,
          unit_price: itm.unitCost,
          line_total: itm.quantity * itm.unitCost
        });
      });
    });

    sales.forEach(s => {
      s.items.forEach(itm => {
        fullHistory.push({
          movement_date: s.date.toISOString(),
          date: s.date.toISOString(),
          movement_type: "OUT",
          type: "Sale",
          reference_no: s.billNo,
          product_name: itm.product ? itm.product.name : "-",
          quantity: itm.quantity,
          unit_rate: itm.unitPrice,
          unit_price: itm.unitPrice,
          line_total: itm.quantity * itm.unitPrice
        });
      });
    });

    return fullHistory.sort((a, b) => new Date(b.movement_date) - new Date(a.movement_date));
  },

  // METRICS SUMMARY FOR DASHBOARD CARD METRICS
  async getDashboardSummary() {
    checkConnection();
    // Mongo calculations
    const prodCount = await Product.countDocuments({});
    const supplierCount = await Supplier.countDocuments({});
    const purchaseCount = await Purchase.countDocuments({});
    const saleCount = await Sale.countDocuments({});

    const allProducts = await Product.find({});
    let totalInvValue = 0;
    let lowStockCount = 0;

    allProducts.forEach(p => {
      totalInvValue += (p.stockQuantity || 0) * (p.unitPrice || 0);
      if ((p.stockQuantity || 0) <= (p.reorderLevel || 10)) {
        lowStockCount++;
      }
    });

    return {
      total_products: prodCount,
      total_suppliers: supplierCount,
      total_purchases: purchaseCount,
      total_sales: saleCount,
      total_inventory_value: totalInvValue,
      low_stock_count: lowStockCount
    };
  }
};

export default dbHelper;
