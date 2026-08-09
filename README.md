# Restaurant Ordering System

A complete restaurant ordering system with admin panel, QR code table ordering, and payment integration (eSewa, Fonepay, Cash on Delivery).

## Features

- **Customer-facing menu** - Browse categories, add to cart, checkout
- **Table QR codes** - Customers scan QR to order from their table
- **Admin panel** - Manage menu, orders, tables, settings (password protected)
- **Payment integration** - eSewa, Fonepay, Cash on Delivery
- **Real-time order management** - Update order status from admin
- **Responsive design** - Works on mobile and desktop

## Quick Start

### 1. Deploy to Netlify (Recommended)

```bash
# Push to GitHub
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/restaurant.git
git push -u origin main
```

1. Go to [Netlify](https://netlify.com) and click "Add new site" → "Import an existing project"
2. Connect your GitHub repo
3. Build settings are auto-detected from `netlify.toml`
4. Click "Deploy site"

### 2. Configure Environment Variables

In Netlify Dashboard → Site Settings → Environment Variables, add:

```
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=$2a$10$8K1p/a0dL1LXMIgoEDFrwO.5W5nN8vY7J6zQ5uU8Y3xK2vP1Q2w3e
JWT_SECRET=your-random-secret-key-here
ESEWA_MERCHANT_ID=your_esewa_merchant_id
ESEWA_SECRET_KEY=your_esewa_secret_key
ESEWA_ENV=test  # or 'production'
FONEPAY_MERCHANT_ID=your_fonepay_merchant_id
FONEPAY_SECRET_KEY=your_fonepay_secret_key
FONEPAY_APP_ID=your_fonepay_app_id
SITE_URL=https://your-site.netlify.app
```

### 3. Access Your Site

- **Customer menu**: `https://your-site.netlify.app`
- **Admin panel**: `https://your-site.netlify.app/admin`
  - Default login: `admin` / `admin123`
  - **Change password immediately** in Settings

## Local Development

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Start local dev server (with functions)
netlify dev
# Opens at http://localhost:8888
```

## Project Structure

```
├── netlify/
│   ├── functions/          # Serverless functions
│   │   ├── admin-auth.js           # Admin login/verify
│   │   ├── get-orders.js           # Fetch orders
│   │   ├── place-order.js          # Create new order
│   │   ├── update-order-status.js  # Update order status
│   │   ├── save-menu-item.js       # Add/edit menu items
│   │   ├── delete-menu-item.js     # Delete menu items
│   │   ├── save-table.js           # Add/edit tables
│   │   ├── delete-table.js         # Delete tables
│   │   ├── save-category.js        # Add/edit categories
│   │   ├── delete-category.js      # Delete categories
│   │   ├── save-restaurant.js      # Update restaurant info
│   │   ├── save-config.js          # Full config update
│   │   ├── create-esewa-payment.js # eSewa payment initiation
│   │   ├── esewa-callback.js       # eSewa payment callback
│   │   ├── create-fonepay-payment.js # Fonepay QR generation
│   │   ├── check-fonepay-status.js # Fonepay status polling
│   │   └── fonepay-callback.js     # Fonepay callback
│   └── package.json
├── public/
│   ├── index.html           # Customer ordering page
│   ├── data.json            # Restaurant config (menu, tables, etc.)
│   ├── admin/
│   │   └── index.html       # Admin panel
│   └── assets/
│       ├── style.css        # All styles
│       ├── app.js           # Customer app logic
│       └── admin.js         # Admin panel logic
└── netlify.toml             # Netlify configuration
```

## Payment Setup

### eSewa

1. Register at [eSewa Merchant](https://merchant.esewa.com.np/)
2. Get Merchant ID and Secret Key
3. Test credentials:
   - Merchant ID: `ePay_Test`
   - Secret Key: `8gBm/:&EnhH.1/q`
4. Add to Netlify env vars
5. Set `ESEWA_ENV=test` for testing, `production` for live

### Fonepay

1. Register at [Fonepay Developer](https://developer.fonepay.com/)
2. Get Merchant ID, App ID, and Secret Key
3. Add to Netlify env vars
4. Configure callback URL: `https://your-site.netlify.app/.netlify/functions/fonepay-callback`

### Cash on Delivery

Enabled by default - no setup required.

## Customization

### Menu Items
Edit `public/data.json` or use Admin Panel → Menu

### Restaurant Info
Admin Panel → Settings → Restaurant Info

### Tables & QR Codes
Admin Panel → Tables & QR → Add tables, generate QR codes

### Categories
Admin Panel → Settings → Categories

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/.netlify/functions/admin-auth` | Admin login/verify |
| GET | `/.netlify/functions/get-orders` | Get all orders |
| POST | `/.netlify/functions/place-order` | Create order |
| POST | `/.netlify/functions/update-order-status` | Update order status |
| POST | `/.netlify/functions/save-menu-item` | Save menu item |
| POST | `/.netlify/functions/delete-menu-item` | Delete menu item |
| POST | `/.netlify/functions/save-table` | Save table |
| POST | `/.netlify/functions/delete-table` | Delete table |
| POST | `/.netlify/functions/save-category` | Save category |
| POST | `/.netlify/functions/delete-category` | Delete category |
| POST | `/.netlify/functions/save-restaurant` | Save restaurant info |
| POST | `/.netlify/functions/save-config` | Save full config |
| POST | `/.netlify/functions/create-esewa-payment` | Initiate eSewa payment |
| POST | `/.netlify/functions/create-fonepay-payment` | Generate Fonepay QR |
| GET | `/.netlify/functions/check-fonepay-status` | Check Fonepay status |

## QR Code Generation

Tables automatically generate QR codes linking to:
```
https://your-site.netlify.app/?table=T1
```

Customers scan → opens menu with table pre-selected.

## Security Notes

- Change default admin password immediately
- Use strong JWT_SECRET in production
- Store payment secrets in Netlify env vars (not in code)
- Enable HTTPS (automatic on Netlify)
- Consider adding rate limiting for production

## License

MIT - Feel free to use for your restaurant!