# Inventory Management System

A beautiful, premium full-stack inventory management system designed with modern styling, seamless animations, and clean workflows. 

🔗 **Live Deployment:** [https://inventory-management-systemm-nine.vercel.app/](https://inventory-management-systemm-nine.vercel.app/)

---

## 🌟 Key Features

- **Product Management:** Add, edit, and track inventory products with high resolution details.
- **Role-Based Access Control:** Distinct roles for administrators and staff members to govern actions.
- **Restock & Logistics Flow:** Direct tracking of restock arrivals, supplier updates, and physical warehousing states.
- **Sales Logging & Analytics:** Automatic updates to inventory quantities upon sales logs with visual metrics.
- **Polished Visual Interface:** Stylized typography using Inter and JetBrains Mono, soft layouts, micro-animations via `motion`, and fully responsive views.
- **Secure Persistence:** Powered by MongoDB for cloud-scalable, real-time database management and JWT for stateful authorization.

---

## 🛠️ Technology Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4
- **Animations:** Motion (motion/react)
- **Icons:** Lucide React
- **Backend:** Express, Node.js
- **Database:** MongoDB Atlas via Mongoose
- **Security:** JSON Web Tokens (JWT), bcryptjs password hashing
- **Deployment & Hosting:** Vercel Serverless Functions (as configured in `vercel.json`)

---

## 🔑 Environment Variables Setup

Configure the following environment variables to run this application:

```env
# MongoDB Connection URI (such as MongoDB Atlas connection string)
MONGODB_URI=your_mongodb_connection_string

# Secret key used for signing and verifying JSON Web Tokens
JWT_SECRET=your_jwt_secret_key

# Default Administrator login credentials (optional overrides)
ADMIN_USER_ID=crayon
ADMIN_PASSWORD=iiitbbsr
```

---

## 🚀 Quick Start (Local Development)

### 1. Clone the repository and install dependencies
```bash
npm install
```

### 2. Configure Environment variables
Create a `.env` file at the root of the project with your database URIs and secrets.

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) inside your web browser to interact with the application.

### 4. Direct Production Build
```bash
npm run build
npm start
```
