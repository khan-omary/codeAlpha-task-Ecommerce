# E-Commerce Store

A full-stack e-commerce web application developed as part of the CodeAlpha Full Stack Development Internship.

The application allows customers to browse products, manage their shopping carts, place orders, and track order status. Administrators can manage products, inventory, product images, and customer orders.

## Features

### Customer Features

- User registration and login
- Product browsing
- Product details
- Shopping cart management
- Product quantity management
- Order placement
- Order history
- Order cancellation
- Responsive user interface

### Administrator Features

- Product creation
- Product updates
- Product deletion
- Product image management
- Inventory management
- Customer order management
- Order status updates

### Backend Features

- RESTful API architecture
- JWT authentication
- Role-based access control
- Password hashing using bcrypt
- Request validation using Joi
- Parameterized SQL queries
- Database transactions
- Inventory consistency management
- Duplicate checkout prevention using idempotency keys
- Automated integration testing

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Page structure |
| CSS3 | Styling and responsive design |
| JavaScript | Client-side functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MySQL / MariaDB | Relational database |
| MySQL2 | Database connectivity |
| JWT | Authentication |
| bcrypt | Password hashing |
| Joi | Input validation |
| Multer | File upload handling |
| Git | Version control |

## Project Structure

```text
CodeAlpha_EcommerceStore/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── frontend/
│   ├── assets/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── config.js
├── database/
│   └── schema.sql
├── .gitignore
└── README.md
```

## Database Design

The application uses five relational database tables.

| Table | Description |
|---|---|
| users | Stores customer and administrator accounts |
| products | Stores product information and available stock |
| cart_items | Stores shopping cart items |
| orders | Stores order information and status |
| order_items | Stores individual products and purchase prices |

The database uses primary keys, foreign keys, unique constraints, indexes, and check constraints to maintain data integrity.

## Installation

### 1. Requirements

- Node.js 24
- npm
- MySQL or MariaDB
- Git
- A modern web browser

### 2. Clone the Repository

```bash
git clone https://github.com/khan-omary/codealpha_tasks.git
cd codealpha_tasks/CodeAlpha_EcommerceStore
```

### 3. Install Backend Dependencies

```bash
cd backend
npm ci
```

### 4. Database Setup

Start the MySQL or MariaDB server.

Import the following file using phpMyAdmin or MySQL Workbench.

```text
database/schema.sql
```

The SQL script creates the database and the required tables.

Database name:

```text
codealpha_store
```

Use an empty database for the initial installation.

### 5. Environment Configuration

Create a `.env` file inside the backend directory using `.env.example`.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the environment variables.

```env
NODE_ENV=development
PORT=3000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_database_username
DB_PASSWORD=your_database_password
DB_NAME=codealpha_store

JWT_SECRET=your_generated_secret
JWT_EXPIRES_IN=2h

CLIENT_URL=http://localhost:5173
```

Generate a random JWT secret using the following command.

```bash
node -p "require('node:crypto').randomBytes(64).toString('hex')"
```

Replace the placeholder values with your local configuration.

### 6. Start the Backend

```bash
npm run dev
```

The backend runs at:

```text
http://127.0.0.1:3000
```

### 7. Start the Frontend

Open a new terminal inside the frontend directory.

```bash
npx --yes serve -l 5173
```

Open the following address in your browser.

```text
http://localhost:5173
```

Ensure that the API address in `frontend/config.js` matches the backend address.

```javascript
const API = "http://127.0.0.1:3000/api";
```

When using separate frontend and backend origins, configure the backend CORS policy to allow the frontend origin and required request headers.

## Administrator Setup

New accounts are registered as customers.

To create a local administrator account:

1. Register a new user.
2. Open the `users` table in the database.
3. Locate the intended administrator account.
4. Change its role from `customer` to `admin`.
5. Sign in again.

Administrator privileges should only be assigned by authorized database administrators.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/users/register | Register a customer |
| POST | /api/users/login | Authenticate a user |

### Products

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/products | Retrieve products |
| GET | /api/products/:id | Retrieve product details |
| POST | /api/products | Create a product |
| PATCH | /api/products/:id | Update a product |
| DELETE | /api/products/:id | Delete a product |
| PUT | /api/products/:id/image | Upload a product image |
| DELETE | /api/products/:id/image | Remove a product image |

### Shopping Cart

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/cart | Retrieve the shopping cart |
| PUT | /api/cart/items/:id | Add or update a cart item |
| DELETE | /api/cart/items/:id | Remove a cart item |
| DELETE | /api/cart | Clear the shopping cart |

### Orders

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/checkout | Checkout the shopping cart |
| GET | /api/orders | Retrieve customer orders |
| GET | /api/orders/:id | Retrieve order details |
| PATCH | /api/orders/:id/cancel | Cancel an eligible order |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/admin/orders | Retrieve all orders |
| GET | /api/admin/orders/:id | Retrieve order details |
| PATCH | /api/admin/orders/:id/status | Update order status |

## Authentication

Protected endpoints require a valid JWT access token.

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## Checkout Processing

The checkout process uses database transactions to maintain consistency between orders, order items, shopping carts, and inventory.

Each checkout request requires an idempotency key.

```http
Idempotency-Key: YOUR_UNIQUE_UUID
```

The same key should be reused when retrying the same checkout request.

The application stores the product price at the time of purchase and restores inventory when an eligible order is cancelled.

The checkout workflow creates orders without processing real online payments.

## Testing

Start the backend using an isolated test database.

Ensure that at least one product with available stock exists.

Run the following command inside the backend directory.

```bash
node --test tests/ecommerce.test.js
```

The integration tests cover:

- User registration
- User authentication
- Duplicate registration prevention
- Access control
- Product retrieval
- Shopping cart management
- Checkout validation
- Duplicate checkout prevention
- Inventory updates
- Order cancellation
- Inventory restoration
- Invalid route handling

### Recorded Test Results

| Metric | Result |
|---|---|
| Total Tests | 23 |
| Passed | 23 |
| Failed | 0 |
| Skipped | 0 |

These results were recorded during local development.

## Security

- Passwords are hashed using bcrypt.
- Protected routes require authentication.
- Administrative operations require authorization.
- SQL queries use parameterized values.
- User input is validated on the server.
- Database credentials are stored in environment variables.
- Sensitive configuration files are excluded from version control.
- Database transactions protect order consistency.

Use HTTPS and appropriate production configuration before public deployment.

## Future Improvements

- Online payment integration
- Product categories
- Product reviews and ratings
- Order notifications
- Sales analytics
- Advanced product filtering

## Author

**Mohammad Fahim Omary**

Full Stack Developer

## Internship

- Organization: CodeAlpha
- Domain: Full Stack Development
- Task 01: Simple E-Commerce Store

## Acknowledgment

This project was developed as part of the CodeAlpha internship program to gain practical experience in full-stack web development, relational database design, authentication, and RESTful API development.