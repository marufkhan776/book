# Bangladesh Book Store 📚

A modern e-commerce website for selling books in Bangladesh with **Cash on Delivery** support. Built with Node.js, Express, MongoDB, and vanilla JavaScript.

## 🎯 Features

### Customer Features
- **Homepage** with featured books and categories
- **Book Listing** with filters, search, and pagination
- **Book Details** with descriptions and reviews
- **Shopping Cart** with persistent storage
- **Checkout** with customer information form
- **Order Confirmation** and tracking
- **Mobile-responsive** design
- **Cash on Delivery** payment method

### Admin Features
- **Secure Admin Login**
- **Book Management** (Add/Edit/Delete)
- **Order Management** with status updates
- **Stock Management**
- **Dashboard** with analytics
- **Role-based Permissions**

### Technical Features
- **Modern UI/UX** with clean design
- **Responsive Design** for all devices
- **Fast Loading** with optimized assets
- **SEO Friendly** structure
- **Security** with input validation and JWT
- **API-first** architecture

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Styling**: CSS Variables, Flexbox, Grid
- **Icons**: Font Awesome
- **Fonts**: Google Fonts (Poppins)
- **Security**: JWT, bcryptjs, Helmet, Rate Limiting

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ installed
- MongoDB Atlas account (or local MongoDB)
- Git installed

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd bangladesh-book-store
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=3000
   NODE_ENV=development
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/bangladesh-book-store
   JWT_SECRET=your-super-secure-jwt-secret-key-here
   ADMIN_EMAIL=admin@bookstore.com
   ADMIN_PASSWORD=admin123
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   - Customer Site: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin

## 📁 Project Structure

```
bangladesh-book-store/
├── models/                 # Database models
│   ├── Book.js            # Book schema
│   ├── Order.js           # Order schema
│   └── Admin.js           # Admin user schema
├── routes/                 # API routes
│   ├── books.js           # Book operations
│   ├── orders.js          # Order management
│   └── admin.js           # Admin authentication
├── middleware/             # Custom middleware
│   └── auth.js            # Authentication middleware
├── public/                 # Static frontend files
│   ├── css/               # Stylesheets
│   ├── js/                # JavaScript files
│   ├── images/            # Static images
│   ├── admin/             # Admin panel files
│   ├── index.html         # Homepage
│   ├── books.html         # Book listing
│   ├── book-details.html  # Book details
│   ├── cart.html          # Shopping cart
│   ├── checkout.html      # Checkout form
│   └── order-confirmation.html # Order confirmation
├── uploads/               # File uploads directory
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
└── README.md             # This file
```

## 🎨 Design System

### Colors
- **Primary**: Blue (#3B82F6)
- **Secondary**: Orange (#F97316)
- **Success**: Green (#10B981)
- **Error**: Red (#EF4444)
- **Text**: Dark Gray (#1F2937)

### Typography
- **Font Family**: Poppins (Google Fonts)
- **Sizes**: Responsive scale from 0.75rem to 2.25rem

### Layout
- **Container**: Max-width 1200px
- **Grid**: CSS Grid for responsive layouts
- **Spacing**: 8px base unit system

## 🌐 API Endpoints

### Books API
- `GET /api/books` - Get all books with pagination and filters
- `GET /api/books/:id` - Get single book details
- `GET /api/books/categories/list` - Get all categories
- `GET /api/books/featured/list` - Get featured books
- `POST /api/books` - Create new book (Admin)
- `PUT /api/books/:id` - Update book (Admin)
- `DELETE /api/books/:id` - Delete book (Admin)

### Orders API
- `POST /api/orders` - Create new order
- `GET /api/orders/:orderNumber` - Get order by order number
- `GET /api/orders/customer/:phone` - Get orders by phone
- `GET /api/orders` - Get all orders (Admin)
- `PATCH /api/orders/:id/status` - Update order status (Admin)

### Admin API
- `POST /api/admin/login` - Admin login
- `GET /api/admin/profile` - Get admin profile
- `POST /api/admin/setup` - Initial admin setup

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | 3000 |
| `NODE_ENV` | Environment | No | development |
| `MONGODB_URI` | MongoDB connection string | Yes | - |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `ADMIN_EMAIL` | Default admin email | No | admin@bookstore.com |
| `ADMIN_PASSWORD` | Default admin password | No | admin123 |

### MongoDB Setup

1. **Create MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Create a free cluster
   - Get connection string

2. **Database Structure**
   - `books` - Book inventory
   - `orders` - Customer orders
   - `admins` - Admin users

## 🚀 Deployment

### Deploy to Render

1. **Prepare for deployment**
   ```bash
   # Ensure all dependencies are in package.json
   npm install --production
   ```

2. **Create Render account**
   - Go to [Render](https://render.com)
   - Connect your GitHub repository

3. **Configure environment variables**
   - Set all required environment variables in Render dashboard
   - Set `NODE_ENV=production`

4. **Deploy**
   - Render will automatically deploy on code push

### Deploy to Railway

1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   ```

2. **Login and deploy**
   ```bash
   railway login
   railway init
   railway up
   ```

### Deploy to Heroku

1. **Install Heroku CLI**
   ```bash
   # Install Heroku CLI based on your OS
   ```

2. **Create and deploy**
   ```bash
   heroku create bangladesh-book-store
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=your-mongodb-uri
   heroku config:set JWT_SECRET=your-jwt-secret
   git push heroku main
   ```

## 👨‍💼 Admin Setup

### Initial Admin Account

1. **First Time Setup**
   ```bash
   # Make POST request to create initial admin
   curl -X POST http://localhost:3000/api/admin/setup \
     -H "Content-Type: application/json" \
     -d '{
       "username": "admin",
       "email": "admin@bookstore.com",
       "password": "securepassword123",
       "firstName": "Admin",
       "lastName": "User"
     }'
   ```

2. **Login to Admin Panel**
   - Go to `/admin`
   - Use the credentials you set up

### Admin Features

- **Dashboard**: Overview of orders and books
- **Book Management**: Add, edit, delete books
- **Order Management**: View and update order status
- **Stock Management**: Track inventory levels

## 📱 Mobile Support

- **Responsive Design**: Works on all screen sizes
- **Touch Friendly**: Optimized for mobile interactions
- **Progressive Enhancement**: Core features work without JavaScript
- **Fast Loading**: Optimized for mobile networks

## 🔒 Security Features

- **Input Validation**: All inputs are validated and sanitized
- **Authentication**: JWT-based admin authentication
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Configured CORS policies
- **Helmet**: Security headers with Helmet.js
- **Account Locking**: Admin accounts lock after failed attempts

## 🛒 Order Processing

### Order Flow

1. **Customer places order** with required information
2. **System validates** cart items and stock
3. **Order is created** with unique order number
4. **Admin receives order** in dashboard
5. **Admin confirms** and processes order
6. **Delivery** with cash on delivery
7. **Order completion** and customer satisfaction

### Payment

- **Cash on Delivery Only**: No online payment processing
- **Delivery Charges**: ৳60 in Dhaka, ৳120 outside Dhaka
- **Free Delivery**: Orders above ৳1000

## 📊 Analytics & Monitoring

- **Order Statistics**: Track sales and revenue
- **Book Performance**: Monitor popular books
- **Customer Insights**: Order patterns and preferences
- **Admin Activity**: Track admin actions and changes

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MongoDB URI in environment variables
   - Ensure MongoDB Atlas IP whitelist includes your server

2. **Admin Cannot Login**
   - Verify admin account exists
   - Check JWT_SECRET is set correctly
   - Clear browser localStorage and try again

3. **Images Not Loading**
   - Check uploads directory permissions
   - Verify image paths in database

4. **Orders Not Saving**
   - Check MongoDB connection
   - Verify all required fields are provided

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Email: support@bangladeshbookstore.com
- Phone: +88 01XXXXXXXXX

## 🎉 Acknowledgments

- **Font Awesome** for icons
- **Google Fonts** for typography
- **MongoDB Atlas** for database hosting
- **Render/Railway/Heroku** for deployment options

---

**Built with ❤️ for book lovers in Bangladesh** 🇧🇩