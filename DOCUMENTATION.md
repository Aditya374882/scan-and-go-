# 📘 Scan & Go — System Documentation

## 1. System Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend (Browser SPA)"]
        UI["index.html / admin.html"]
        JS["JavaScript Modules"]
        CSS["CSS Design System"]
    end

    subgraph Backend["Backend (Node.js + Express)"]
        MW["Middleware Layer"]
        CTRL["Controllers"]
        ROUTES["Route Handlers"]
    end

    subgraph Database["MongoDB"]
        USERS["Users"]
        PRODUCTS["Products"]
        ORDERS["Orders"]
        PAYMENTS["Payments"]
        CART["Cart"]
        COUPONS["Coupons"]
        LOGS["AdminLogs"]
        LOGIN["LoginHistory"]
    end

    subgraph External["External Services"]
        OFF["Open Food Facts API"]
    end

    UI --> JS
    JS --> CSS
    JS -->|REST API Calls| ROUTES
    ROUTES --> MW
    MW --> CTRL
    CTRL --> Database
    CTRL -->|Barcode Lookup| OFF
```

---

## 2. Database ER Diagram

```mermaid
erDiagram
    USER {
        ObjectId _id
        string name
        string email
        string password
        string phone
        string role
        string address
        date createdAt
    }

    PRODUCT {
        ObjectId _id
        string name
        string barcode
        string category
        string brand
        number price
        number mrp
        number stock
        string image
        string unit
        boolean isActive
    }

    CART {
        ObjectId _id
        ObjectId user
        array items
        number total
    }

    ORDER {
        ObjectId _id
        ObjectId user
        string orderNumber
        array items
        number subtotal
        number discount
        number total
        string paymentMethod
        string paymentStatus
        date createdAt
    }

    PAYMENT {
        ObjectId _id
        ObjectId order
        ObjectId user
        number amount
        string method
        string transactionId
        string status
        boolean isFlagged
        date createdAt
    }

    COUPON {
        ObjectId _id
        string code
        string type
        number value
        number minOrder
        date expiresAt
        boolean isActive
    }

    ADMINLOG {
        ObjectId _id
        ObjectId admin
        string action
        string details
        date createdAt
    }

    LOGINHISTORY {
        ObjectId _id
        ObjectId user
        string ip
        string device
        boolean success
        date createdAt
    }

    USER ||--o{ ORDER : places
    USER ||--o| CART : has
    USER ||--o{ PAYMENT : makes
    USER ||--o{ LOGINHISTORY : records
    USER ||--o{ ADMINLOG : creates
    ORDER ||--|| PAYMENT : has
    ORDER }o--|| PRODUCT : contains
    CART }o--|| PRODUCT : contains
```

---

## 3. Module Descriptions

### 3.1 Authentication Module
- **Registration**: Validates input, hashes password with bcrypt (10 rounds), creates user, returns JWT
- **Login**: Verifies email/password, generates JWT token (7-day expiry), logs login history
- **Middleware**: `protect` verifies JWT from Authorization header or cookies; `adminOnly` checks role

### 3.2 Product & Barcode Module
- **CRUD**: Admin can create, read, update, delete products with full validation
- **Barcode Scan**: First checks local DB by barcode; if not found, queries Open Food Facts API
- **Search & Filter**: Supports text search, category filter, price range, sorting, and pagination

### 3.3 Cart Module
- **Add to Cart**: Creates or updates cart, calculates item totals and cart total
- **Quantity Control**: Increment/decrement with stock validation
- **Coupon System**: Apply discount codes (percentage or flat), validates min order and expiry

### 3.4 Order & Payment Module
- **Checkout**: Creates order from cart, supports UPI/Card/Wallet payment simulation
- **Payment Processing**: Generates transaction ID, marks order as completed/failed
- **Order History**: Users can view past orders with status and details

### 3.5 Admin Dashboard Module
- **Dashboard Analytics**: Revenue, orders, users, products stats with Chart.js visualizations
- **Management**: CRUD for products, view/manage orders, users, payments, coupons
- **Sales Prediction**: 7-day revenue forecast using weighted moving average algorithm
- **Fraud Detection**: Flags suspicious payments based on amount, frequency, and pattern analysis
- **Customer Behavior**: Top customers, shopping hour heatmap, category preferences, repeat rate

### 3.6 AI Recommendation Engine
- **Collaborative Filtering**: Finds users with similar purchase patterns
- **Category-Based**: Recommends products from user's most-purchased categories
- **Trending**: Falls back to best-selling products for new users

### 3.7 Analytics Module
- **User Insights**: Total spend, order count, avg order value, savings, favorite category
- **Smart Search**: Live auto-suggest dropdown with product name, category, and price

---

## 4. Security Measures

| Measure | Implementation |
|---------|---------------|
| **Password Hashing** | bcrypt with 10 salt rounds |
| **JWT Authentication** | Stateless tokens with 7-day expiry |
| **Rate Limiting** | 100 requests per 15-minute window |
| **HTTP Headers** | Helmet.js for security headers (CSP, HSTS, etc.) |
| **NoSQL Injection** | express-mongo-sanitize strips `$` and `.` from inputs |
| **XSS Protection** | Input sanitization via xss-clean middleware |
| **CORS** | Configured origin whitelist |
| **Input Validation** | Server-side validation on all endpoints |
| **Role-Based Access** | Admin-only middleware for privileged endpoints |
| **Cookie Security** | httpOnly, secure, sameSite flags |

---

## 5. API Reference

### Authentication
```
POST   /api/auth/register     { name, email, password, phone }
POST   /api/auth/login         { email, password }
GET    /api/auth/profile       [Protected]
PUT    /api/auth/profile       [Protected] { name, phone, address }
GET    /api/auth/login-history  [Protected]
```

### Products
```
GET    /api/products            ?search=&category=&sort=&page=&limit=
GET    /api/products/:id
POST   /api/products            [Admin] { name, barcode, category, brand, price, mrp, stock }
PUT    /api/products/:id        [Admin]
DELETE /api/products/:id        [Admin]
```

### Cart
```
GET    /api/cart                [Protected]
POST   /api/cart/add            [Protected] { productId, quantity }
PUT    /api/cart/update          [Protected] { productId, quantity }
DELETE /api/cart/remove/:id      [Protected]
POST   /api/cart/apply-coupon    [Protected] { code }
```

### Orders
```
POST   /api/orders              [Protected] { paymentMethod }
GET    /api/orders              [Protected]
GET    /api/orders/:id          [Protected]
```

### Payments
```
POST   /api/payments/process    [Protected] { orderId, method, cardDetails? }
```

### Admin
```
GET    /api/admin/dashboard     [Admin]
GET    /api/admin/orders        [Admin]
GET    /api/admin/users         [Admin]
GET    /api/admin/payments      [Admin]
GET    /api/admin/coupons       [Admin]
POST   /api/admin/coupons       [Admin]
DELETE /api/admin/coupons/:id   [Admin]
GET    /api/analytics/behavior  [Admin]
```

### Recommendations & Analytics
```
GET    /api/recommend           [Protected]
GET    /api/barcode/:code       [Protected]
GET    /api/analytics/my-insights [Protected]
```

---

## 6. Viva Questions & Answers

### Q1: What is the purpose of this project?
**A:** Scan & Go is a smart self-checkout web application that allows retail customers to scan product barcodes, add items to a digital cart, make payments online, and skip checkout queues — improving both customer experience and store efficiency.

### Q2: What technologies are used?
**A:** Frontend uses HTML5/CSS3/JavaScript (SPA architecture). Backend uses Node.js with Express.js framework. Database is MongoDB with Mongoose ODM. Charts use Chart.js. Authentication uses JWT and bcrypt.

### Q3: How does user authentication work?
**A:** Users register with name, email, and password. Passwords are hashed using bcrypt (10 salt rounds) before storage. On login, credentials are verified and a JWT token is issued (7-day expiry). The token is sent in the Authorization header for protected routes. Middleware decodes the token and attaches user info to the request.

### Q4: How does the barcode scanning work?
**A:** The system first searches the local MongoDB database for the barcode. If not found, it queries the Open Food Facts API (a free, open-source food product database) to fetch product details. The scanned product is displayed with options to add to cart.

### Q5: How is the cart system implemented?
**A:** Each user has one Cart document in MongoDB with an array of items (product reference, quantity, price, total). When adding items, the backend checks stock availability, calculates totals, and supports coupon discounts. The cart persists across sessions.

### Q6: How do payments work?
**A:** Payments are simulated — the system supports UPI, Credit/Debit Card, and Wallet methods. A Payment document is created with a generated transaction ID. No real payment gateway is integrated; this is a proof-of-concept for the checkout flow.

### Q7: Explain the AI recommendation system.
**A:** It uses a hybrid approach: (1) Collaborative filtering — finds users with similar purchase history and recommends products they bought. (2) Category-based — recommends products from the user's most-purchased categories. (3) Trending fallback — shows best-selling products for new users with no history.

### Q8: How does the admin dashboard work?
**A:** Admin users (role: 'admin') access a separate dashboard page with: real-time analytics (revenue, orders, users), product/order/user CRUD management, coupon management, sales prediction charts, fraud detection flags, and customer behavior analytics. All data is fetched via protected admin API endpoints.

### Q9: What is the sales prediction algorithm?
**A:** It uses a Weighted Moving Average model. It analyzes the last 30 days of order data, applies higher weights to recent days, and projects revenue for the next 7 days. The prediction accounts for day-of-week patterns and growth trends.

### Q10: How is fraud detection implemented?
**A:** The system flags payment transactions that meet suspicious criteria: unusually high amounts, rapid successive transactions from the same user, mismatched payment methods, or transactions outside normal patterns. Flagged payments are highlighted in the admin panel.

### Q11: What security measures are in place?
**A:** JWT authentication, bcrypt password hashing, Helmet.js HTTP headers, rate limiting (100 req/15min), express-mongo-sanitize for NoSQL injection prevention, XSS protection, CORS configuration, and role-based access control.

### Q12: What is the SPA architecture?
**A:** Single Page Application — the entire frontend runs in one HTML page (index.html). JavaScript dynamically shows/hides page sections without full page reloads. Navigation updates the URL hash and renders the appropriate content, providing a smooth app-like experience.

### Q13: How does the dark mode feature work?
**A:** CSS custom properties (variables) define all colors. A `data-theme` attribute on the `<html>` element switches between "light" and "dark" values. The toggle button in the navbar updates this attribute and saves the preference in localStorage.

### Q14: How is the database designed?
**A:** MongoDB with 8 collections: Users (auth + profile), Products (catalog), Cart (per-user), Orders (transaction records), Payments (payment details), Coupons (discounts), AdminLogs (audit trail), LoginHistory (security). Mongoose schemas enforce data types and validation.

### Q15: What is middleware in Express.js?
**A:** Middleware functions execute during the request-response cycle. In this project: `protect` middleware verifies JWT tokens, `adminOnly` checks user roles, `helmet` sets security headers, `cors` handles cross-origin requests, and `express-rate-limit` prevents abuse.

### Q16: How does the coupon system work?
**A:** Admin creates coupons with a code, type (percentage/flat), value, minimum order amount, and expiry date. Users apply coupons at checkout. The backend validates the code, checks expiry, verifies minimum order, and calculates the discount.

### Q17: How are charts rendered?
**A:** Chart.js library renders interactive charts on HTML `<canvas>` elements. The admin dashboard uses bar charts (revenue by day), line charts (trends), doughnut charts (categories), and horizontal bar charts (top customers). Data is fetched from the analytics API.

### Q18: What is Mongoose and why was it used?
**A:** Mongoose is an ODM (Object Data Modeling) library for MongoDB and Node.js. It provides schema definitions with data types, validation, query helpers, and middleware hooks — making MongoDB development more structured and type-safe.

### Q19: How does the customer behavior analytics work?
**A:** The backend aggregates order data using MongoDB's aggregation pipeline: grouping by user for top spenders, by hour for shopping patterns, by product category for preferences, and computing repeat customer rates. Results are visualized with Chart.js.

### Q20: How is the project deployed?
**A:** The project runs on Node.js with Express serving both the API and static frontend files. For production deployment, it can be hosted on platforms like Heroku, Railway, or a VPS with Nginx as a reverse proxy. MongoDB Atlas provides cloud database hosting.

### Q21: What is JWT and how is it used here?
**A:** JSON Web Token is a compact, URL-safe token format. After login, the server signs a token containing the user ID and expiry. The client sends this token in the Authorization header. The server verifies the signature to authenticate requests without storing session state.

### Q22: How does the search functionality work?
**A:** Products support text search via MongoDB's `$regex` operator on name, brand, and category fields. The frontend includes a smart auto-suggest feature that sends search queries as the user types (debounced at 300ms) and displays matching products in a dropdown.

### Q23: What is rate limiting and why is it important?
**A:** Rate limiting restricts the number of API requests a client can make within a time window (100 requests per 15 minutes in this project). It prevents brute-force attacks, DDoS attempts, and API abuse, ensuring fair usage and server stability.

### Q24: How does the order history feature work?
**A:** After payment, an Order document is created with all items, prices, discounts, payment method, and status. Users can view their past orders sorted by date. Each order shows items, quantities, totals, and payment status (completed/pending/failed).

### Q25: What are the advantages of this system over traditional checkout?
**A:** (1) No waiting in queues, (2) Contactless shopping, (3) Digital receipts reduce paper waste, (4) Real-time inventory management, (5) Personalized recommendations increase sales, (6) Analytics help store management make data-driven decisions, (7) Fraud detection improves security.

### Q26: How is the responsive design implemented?
**A:** CSS media queries adapt layouts at two breakpoints: 768px (tablet) and 480px (mobile). Grids collapse to single columns, the navbar switches to a hamburger menu, and font sizes adjust. CSS custom properties ensure consistent theming across viewports.

### Q27: What is the role of the `.env` file?
**A:** It stores environment-specific configuration (database URI, JWT secret, port, API keys) as key-value pairs. The `dotenv` package loads these into `process.env` at runtime, keeping sensitive data out of source code.

### Q28: How does the barcode API integration work?
**A:** The Open Food Facts API is a free, community-driven database. When a barcode isn't found locally, the backend makes an HTTP GET request to `https://world.openfoodfacts.org/api/v0/product/{barcode}.json`. The response is parsed to extract product name, brand, category, image, and nutritional data.

### Q29: What design patterns are used?
**A:** MVC (Model-View-Controller) separates data models, route controllers, and frontend views. Middleware pattern for auth and security. Module pattern in frontend JS. Observer pattern for theme toggle and cart updates. Repository pattern abstracting database operations through Mongoose models.

### Q30: How would you scale this application?
**A:** (1) Horizontal scaling with PM2 cluster mode or Docker containers, (2) MongoDB replica sets for database redundancy, (3) Redis for session caching and rate limiting, (4) CDN for static assets, (5) Microservices architecture for payment and recommendation modules, (6) Message queues (RabbitMQ) for async operations like email notifications.
