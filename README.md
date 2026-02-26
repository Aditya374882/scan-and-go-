# 🛒 Scan & Go — Smart Self-Checkout Web Application

> **A modern, AI-powered self-checkout platform for retail stores.**  
> Scan barcodes, add to cart, pay digitally, and skip the queue — all from your browser.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 **Authentication** | JWT-based login/register with bcrypt password hashing & role-based access |
| 📷 **Barcode Scanning** | Scan product barcodes via camera or manual entry; fetches data from Open Food Facts API |
| 🛒 **Smart Cart** | Real-time cart with quantity controls, auto price calculation, and coupon support |
| 💳 **Simulated Payments** | UPI, card, and wallet payment simulation with transaction tracking |
| 📄 **Digital Billing** | Auto-generated order summaries with download/print support |
| 🤖 **AI Recommendations** | Personalized product suggestions based on purchase history & collaborative filtering |
| 📊 **Admin Dashboard** | Full analytics, product/order/user/payment management, sales predictions, fraud detection |
| 🧠 **Customer Behavior** | Top customers, shopping hours heatmap, category preferences, repeat rate analytics |
| 🔍 **Smart Search** | Live auto-suggest dropdown while typing in the product search bar |
| 🌙 **Dark/Light Mode** | System-aware theme toggle with smooth transitions |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3 (custom design system), Vanilla JavaScript (SPA) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB with Mongoose ODM |
| **Charts** | Chart.js 4.x |
| **Auth** | JWT + bcrypt |
| **Security** | Helmet, CORS, Rate Limiting, Mongo Sanitization, XSS Protection |
| **APIs** | Open Food Facts (barcode lookup) |

---

## 📁 Folder Structure

```
scan-and-go/
├── server.js                  # Express entry point
├── .env                       # Environment variables
├── package.json
├── backend/
│   ├── controllers/           # Route handlers
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   ├── paymentController.js
│   │   ├── adminController.js
│   │   ├── barcodeController.js
│   │   ├── recommendController.js
│   │   └── analyticsController.js
│   ├── models/                # Mongoose schemas
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Cart.js
│   │   ├── Order.js
│   │   ├── Payment.js
│   │   ├── Coupon.js
│   │   ├── AdminLog.js
│   │   └── LoginHistory.js
│   ├── middleware/
│   │   └── auth.js            # JWT verify + admin guard
│   ├── routes/                # Express routers
│   └── seeds/
│       └── seedData.js        # Sample data seeder
├── frontend/
│   ├── index.html             # Main SPA (home, products, cart, checkout, profile, orders)
│   ├── admin.html             # Admin dashboard (analytics, CRUD, predictions, fraud, behavior)
│   ├── css/
│   │   ├── styles.css         # Design system + all page styles
│   │   └── components.css     # Reusable component styles
│   └── js/
│       ├── app.js             # SPA router, auth, theme toggle
│       ├── auth.js            # Login/register logic
│       ├── cart.js            # Cart operations
│       ├── checkout.js        # Payment flow
│       ├── products.js        # Product listing & filtering
│       ├── scanner.js         # Barcode scanning
│       └── analytics.js       # Smart search + shopping insights
```

---

## 🚀 Installation & Setup

### Prerequisites
- **Node.js** v18+ 
- **MongoDB** (local or Atlas)
- **npm** v9+

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/scan-and-go.git
cd scan-and-go

# 2. Install dependencies
npm install

# 3. Configure environment
# Edit .env file with your MongoDB URI and settings

# 4. Seed sample data
npm run seed

# 5. Start development server
npm run dev
```

The app will run at **http://localhost:5000**

---

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@scanandgo.com` | `Admin@123` |
| **User** | Register via the signup page | — |

---

## 📡 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | — |
| POST | `/api/auth/login` | Login | — |
| GET | `/api/auth/profile` | Get user profile | ✅ |
| GET | `/api/products` | List products (filter, search, paginate) | — |
| POST | `/api/products` | Create product | Admin |
| PUT | `/api/products/:id` | Update product | Admin |
| DELETE | `/api/products/:id` | Delete product | Admin |
| GET | `/api/cart` | Get user's cart | ✅ |
| POST | `/api/cart/add` | Add item to cart | ✅ |
| PUT | `/api/cart/update` | Update item quantity | ✅ |
| DELETE | `/api/cart/remove/:id` | Remove from cart | ✅ |
| POST | `/api/orders` | Place order | ✅ |
| GET | `/api/orders` | Get user's orders | ✅ |
| POST | `/api/payments/process` | Process payment | ✅ |
| GET | `/api/barcode/:code` | Lookup barcode | ✅ |
| GET | `/api/recommend` | Get recommendations | ✅ |
| GET | `/api/analytics/my-insights` | User shopping insights | ✅ |
| GET | `/api/admin/dashboard` | Dashboard stats | Admin |
| GET | `/api/analytics/behavior` | Customer behavior | Admin |

---

## 📄 License

This project is built for academic purposes as a Final Year B.Tech Computer Science project.

---

**Built with ❤️ using Node.js, Express, MongoDB & AI-powered recommendations.**
