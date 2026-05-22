import { useState, useEffect, useCallback } from "react";
import LoginView from "./components/LoginView";
import DashboardView from "./components/DashboardView";
import RestockView from "./components/RestockView";
import ProductsView from "./components/ProductsView";
import ReportsView from "./components/ReportsView";
import StaffView from "./components/StaffView";
import BillingView from "./components/BillingView";
import CategoriesView from "./components/CategoriesView";

// Hardcoded to /api to route securely through dev-server proxy & container ingress
const API_BASE_URL = "/api";

export default function App() {
  // Authentication & Session state
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [userRole, setUserRole] = useState(() => localStorage.getItem("userRole"));
  const [username, setUsername] = useState(() => localStorage.getItem("userId"));

  // Navigation Panel state
  const [activeTab, setActiveTab] = useState("dashboard");

  // Core registries collections state
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [movements, setMovements] = useState([]);
  const [staffList, setStaffList] = useState([]);

  // Inter-tab helper parameters
  const [queuedProductId, setQueuedProductId] = useState(null);

  // Layout Sync State
  const [loading, setLoading] = useState(false);

  // Clean Logout Handler
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userId");
    setToken(null);
    setUserRole(null);
    setUsername(null);
    setActiveTab("dashboard");
  }, []);

  // Fetch Header Configuration with Bearer Token auth injection
  const getAuthHeaders = useCallback(() => {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }, [token]);

  // Unified Centralized Syncer
  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    setLoading(true);

    try {
      const headers = getAuthHeaders();

      // Parallel execute static and dynamic API datasets
      const [
        resProducts,
        resSuppliers,
        resCategories,
        resPurchases,
        resSales,
        resMovements,
      ] = await Promise.all([
        fetch(`${API_BASE_URL}/products`, { headers }),
        fetch(`${API_BASE_URL}/suppliers`, { headers }),
        fetch(`${API_BASE_URL}/categories`, { headers }),
        fetch(`${API_BASE_URL}/transactions/purchases`, { headers }),
        fetch(`${API_BASE_URL}/transactions/sales`, { headers }),
        fetch(`${API_BASE_URL}/transactions/movement`, { headers }),
      ]);

      // Check for token expiration or unauthorized exceptions
      if (resProducts.status === 401 || resProducts.status === 403) {
        handleLogout();
        setLoading(false);
        return;
      }

      const productsData = await resProducts.json();
      const suppliersData = await resSuppliers.json();
      const categoriesData = await resCategories.json();
      const purchasesData = await resPurchases.json();
      const salesData = await resSales.json();
      const movementsData = await resMovements.json();

      setProducts(Array.isArray(productsData) ? productsData : []);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      setPurchases(Array.isArray(purchasesData) ? purchasesData : []);
      setSales(Array.isArray(salesData) ? salesData : []);
      setMovements(Array.isArray(movementsData) ? movementsData : []);

      // If user is Admin, also pull Staff lists
      if (userRole === "admin") {
        const resStaff = await fetch(`${API_BASE_URL}/staff`, { headers });
        if (resStaff.ok) {
          const staffData = await resStaff.json();
          setStaffList(Array.isArray(staffData) ? staffData : []);
        }
      }
    } catch (err) {
      console.warn("Failed to synchronize active workspace catalogs.", err);
    } finally {
      setLoading(false);
    }
  }, [token, userRole, getAuthHeaders, handleLogout]);

  // Staff registry syncer (separate callback for inline creation)
  const refreshStaffListOnly = async () => {
    if (!token || userRole !== "admin") return;
    try {
      const response = await fetch(`${API_BASE_URL}/staff`, {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const staffData = await response.json();
        setStaffList(Array.isArray(staffData) ? staffData : []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sync effect when verification token updates
  useEffect(() => {
    if (token) {
      loadWorkspaceData();
      // Set default tab based on role privileges
      if (userRole === "staff") {
        setActiveTab("billing");
      } else {
        setActiveTab("dashboard");
      }
    }
  }, [token, userRole, loadWorkspaceData]);

  // Successful Login callback
  const handleLoginSuccess = (authToken, role, userId) => {
    localStorage.setItem("token", authToken);
    localStorage.setItem("userRole", role);
    localStorage.setItem("userId", userId);
    setToken(authToken);
    setUserRole(role);
    setUsername(userId);
  };

  // Dashboard replenishment helper
  const handleQueueRestockFromDashboard = (productId) => {
    setQueuedProductId(productId);
    setActiveTab("restock");
  };

  const handleClearQueuedProductId = () => {
    setQueuedProductId(null);
  };

  // Switch display elements
  const renderActiveView = () => {
    if (loading && products.length === 0) {
      return (
        <div className="container animate-fade-in" style={{ padding: "80px 0", textAlign: "center" }}>
          <div style={{ fontSize: "16px", fontWeight: "600", color: "#312e81" }}>
            Connecting database registry ledgers...
          </div>
          <span className="muted" style={{ fontSize: "12px", marginTop: "8px", display: "inline-block" }}>Please wait.</span>
        </div>
      );
    }

    if (userRole === "staff") {
      // Staff has only Billing panel
      return (
        <BillingView
          products={products}
          onRefreshData={loadWorkspaceData}
          apiBaseUrl={API_BASE_URL}
        />
      );
    }

    // Admin displays
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView
            products={products}
            suppliers={suppliers}
            onQueueRestock={handleQueueRestockFromDashboard}
            onRefresh={loadWorkspaceData}
            loading={loading}
          />
        );
      case "restock":
        return (
          <RestockView
            products={products}
            suppliers={suppliers}
            categories={categories}
            queuedProductId={queuedProductId}
            onClearQueuedProductId={handleClearQueuedProductId}
            onRefreshData={loadWorkspaceData}
            apiBaseUrl={API_BASE_URL}
          />
        );
      case "products":
        return (
          <ProductsView
            products={products}
            categories={categories}
            suppliers={suppliers}
            onRefreshData={loadWorkspaceData}
            apiBaseUrl={API_BASE_URL}
          />
        );
      case "categories":
        return (
          <CategoriesView
            categories={categories}
            onRefreshData={loadWorkspaceData}
            apiBaseUrl={API_BASE_URL}
          />
        );
      case "reports":
        return (
          <ReportsView
            suppliers={suppliers}
            purchases={purchases}
            sales={sales}
            movements={movements}
          />
        );
      case "staff":
        return (
          <StaffView
            staffList={staffList}
            onRefreshStaff={refreshStaffListOnly}
            apiBaseUrl={API_BASE_URL}
          />
        );
      default:
        return (
          <DashboardView
            products={products}
            suppliers={suppliers}
            onQueueRestock={handleQueueRestockFromDashboard}
            onRefresh={loadWorkspaceData}
            loading={loading}
          />
        );
    }
  };

  // If user is unauthenticated, redirect to sign in view
  if (!token) {
    return <LoginView onLoginSuccess={handleLoginSuccess} apiBaseUrl={API_BASE_URL} />;
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      
      {/* GLOBAL NAVBAR COMPONENT MATCHING STATIC LAYOUT */}
      <nav className="navbar" role="navigation">
        <div className="nav-inner">
          <div className="brand" style={{ fontSize: "18px", fontWeight: "900", display: "flex", alignItems: "center", gap: "10px" }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="url(#brandGradient)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: "24px", height: "24px", flexShrink: 0 }}
            >
              <defs>
                <linearGradient id="brandGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#c7d2fe" />
                </linearGradient>
              </defs>
              <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.9a2 2 0 0 1-1.69-.9L13 3.5a2 2 0 0 0-1.69-.9H5a2 2 0 0 0-2 2v13.4" />
              <path d="M22 10H11a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h11" />
              <rect x="2" y="14" width="5" height="8" rx="1" />
              <path d="M6 10H3a2 2 0 0 0-2 2v2" />
              <circle cx="15.5" cy="15.5" r="1.5" />
            </svg>
            <span>Inventory Management System</span>
          </div>
          <div className="nav-links">
            {userRole === "admin" ? (
              <>
                <button
                  type="button"
                  id="tabBtnDashboard"
                  onClick={() => setActiveTab("dashboard")}
                  className={`nav-link ${activeTab === "dashboard" ? "nav-link-active" : ""}`}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  id="tabBtnRestock"
                  onClick={() => setActiveTab("restock")}
                  className={`nav-link ${activeTab === "restock" ? "nav-link-active" : ""}`}
                >
                  Restock
                </button>
                <button
                  type="button"
                  id="tabBtnProducts"
                  onClick={() => setActiveTab("products")}
                  className={`nav-link ${activeTab === "products" ? "nav-link-active" : ""}`}
                >
                  Products
                </button>
                <button
                  type="button"
                  id="tabBtnCategories"
                  onClick={() => setActiveTab("categories")}
                  className={`nav-link ${activeTab === "categories" ? "nav-link-active" : ""}`}
                >
                  Categories
                </button>
                <button
                  type="button"
                  id="tabBtnReports"
                  onClick={() => setActiveTab("reports")}
                  className={`nav-link ${activeTab === "reports" ? "nav-link-active" : ""}`}
                >
                  Reports
                </button>
                <button
                  type="button"
                  id="tabBtnStaff"
                  onClick={() => setActiveTab("staff")}
                  className={`nav-link ${activeTab === "staff" ? "nav-link-active" : ""}`}
                >
                  Staff
                </button>
              </>
            ) : (
              <span className="nav-link" style={{ cursor: "default", opacity: 0.9 }}>
                Billing - Operator: <strong style={{ marginLeft: "4px", color: "#60a5fa" }}>{username}</strong>
              </span>
            )}
            
            <button
              type="button"
              id="navLogoutBtn"
              className="nav-link nav-logout"
              onClick={handleLogout}
              style={{ marginLeft: "8px" }}
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* RENDER CURRENT PANELS CONTAINER */}
      <main style={{ flex: 1, paddingBottom: "40px" }}>{renderActiveView()}</main>

      {/* DELEGATED SYSTEM FOOTER ACCENTS */}
      <footer style={{ background: "#0f172a", color: "#94a3b8", padding: "16px 0", fontSize: "12px", borderTop: "1px solid #1e293b", textAlign: "center" }}>
        <p style={{ margin: 0 }}>
          Inventory Management System ♡ Developed by Yug Agarwal
        </p>
      </footer>
    </div>
  );
}
