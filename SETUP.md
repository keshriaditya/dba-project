# Digital Agency Management System (DAMS) - Setup Guide

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v16 or higher)
- **MongoDB** (v4.4 or higher)
- **npm** or **yarn**

### Installation Steps

1. **Clone/Navigate to the project directory**
   ```bash
   cd DBA
   ```

2. **Install root dependencies**
   ```bash
   npm install
   ```

3. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   cd ..
   ```

4. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

5. **Setup Environment Variables**
   
   Create a `.env` file in the `backend` folder:
   ```bash
   cd backend
   cp env.example .env
   ```
   
   Edit the `.env` file with your configuration:
   ```env
   # Database
   MONGODB_URI=mongodb://localhost:27017/dams

   # JWT Secret (change this!)
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # CORS Origins
   CORS_ORIGINS=http://localhost:3000,http://localhost:3001
   ```

6. **Start MongoDB**
   
   Make sure MongoDB is running on your system:
   ```bash
   # On macOS with Homebrew
   brew services start mongodb-community

   # On Ubuntu/Debian
   sudo systemctl start mongod

   # On Windows
   net start MongoDB
   ```

7. **Seed the Database (Optional but Recommended)**
   ```bash
   cd backend
   npm run seed
   ```

8. **Start the Development Servers**
   
   From the root directory:
   ```bash
   npm run dev
   ```
   
   Or start them separately:
   
   **Backend** (Terminal 1):
   ```bash
   cd backend
   npm run dev
   ```
   
   **Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm start
   ```

9. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api/v1

## 🔐 Default Login Credentials

After seeding the database, you can use these credentials:

| Role | Email | Password | Access Level |
|------|-------|----------|--------------|
| Admin | admin@dams.com | admin123 | Full system access |
| Project Manager | pm@dams.com | pm123 | Manage projects, clients, tasks, invoices |
| Designer | designer@dams.com | designer123 | View projects, update assigned tasks |
| Developer | developer@dams.com | developer123 | View projects, update assigned tasks |

## 📁 Project Structure

```
DBA/
├── backend/                 # Node.js backend
│   ├── config/             # Database and environment config
│   │   └── db.js
│   ├── controllers/        # Route controllers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── clientController.js
│   │   ├── projectController.js
│   │   ├── taskController.js
│   │   ├── invoiceController.js
│   │   ├── activityLogController.js
│   │   └── dashboardController.js
│   ├── middleware/         # Custom middleware
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── validationMiddleware.js
│   ├── models/             # Mongoose schemas
│   │   ├── User.js
│   │   ├── Client.js
│   │   ├── Project.js
│   │   ├── Task.js
│   │   ├── Invoice.js
│   │   └── ActivityLog.js
│   ├── routes/             # Express routes
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── clientRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── taskRoutes.js
│   │   ├── invoiceRoutes.js
│   │   ├── activityLogRoutes.js
│   │   └── dashboardRoutes.js
│   ├── scripts/            # Utility scripts
│   │   └── seedData.js
│   ├── utils/              # Helper utilities
│   │   ├── errorHandler.js
│   │   ├── generateToken.js
│   │   └── logger.js
│   ├── .env.example        # Environment variables template
│   ├── package.json
│   └── server.js           # Entry point
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   │   ├── ui/
│   │   │   ├── Layout.js
│   │   │   ├── ProtectedRoute.js
│   │   │   └── AdminRoute.js
│   │   ├── context/        # React Context
│   │   │   └── AuthContext.js
│   │   ├── pages/          # Route pages
│   │   │   ├── Login.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Clients.js
│   │   │   ├── Projects.js
│   │   │   ├── Tasks.js
│   │   │   ├── Invoices.js
│   │   │   ├── Users.js
│   │   │   └── Profile.js
│   │   ├── services/       # API services
│   │   │   └── apiClient.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   ├── public/
│   ├── package.json
│   └── tailwind.config.js
├── package.json            # Root package file
├── README.md
└── SETUP.md               # This file
```

## 🌟 Features

### ✅ Implemented Features

- **User Authentication & Authorization**
  - JWT-based authentication
  - Role-based access control (Admin, PM, Designer, Developer)
  - Password hashing and security

- **Client Management**
  - CRUD operations for clients
  - Client information and contact details
  - Project history tracking

- **Project Management**
  - Complete project lifecycle management
  - Team member assignments
  - Progress tracking and status updates
  - Project timelines and budgets

- **Task Management**
  - Task creation and assignment
  - Status tracking and priorities
  - Due date management
  - Task categories and comments

- **Invoice Management**
  - Invoice generation and tracking
  - Payment status monitoring
  - Automated calculations
  - Client billing history

- **Dashboard & Analytics**
  - Real-time dashboard with key metrics
  - Project status overview
  - Task completion statistics
  - Revenue tracking

- **Activity Logging**
  - Comprehensive audit trail
  - User activity tracking
  - System events logging

### 🎨 UI/UX Features

- **Modern Design**
  - Clean, professional interface
  - Responsive design for all devices
  - Tailwind CSS for styling

- **User Experience**
  - Intuitive navigation
  - Real-time notifications
  - Loading states and error handling
  - Form validations

## 🔧 Configuration

### Database Configuration

The system uses MongoDB with Mongoose ODM. Key configurations:

- **Connection**: Configure `MONGODB_URI` in `.env`
- **Indexes**: Automatically created for performance
- **Validation**: Schema-level validation for data integrity

### Authentication Configuration

- **JWT Secret**: Set a strong `JWT_SECRET` in `.env`
- **Token Expiry**: Tokens expire in 7 days (configurable)
- **Refresh Tokens**: 30-day expiry for session management

### CORS Configuration

Configure allowed origins in `CORS_ORIGINS` environment variable for cross-origin requests.

## 🚀 Production Deployment

### Environment Setup

1. **Set Production Environment Variables**
   ```env
   NODE_ENV=production
   MONGODB_URI=mongodb://your-production-db/dams
   JWT_SECRET=your-production-jwt-secret
   PORT=5000
   ```

2. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   ```

3. **Start Production Server**
   ```bash
   cd backend
   npm start
   ```

### Deployment Options

- **Backend**: Heroku, Railway, DigitalOcean, AWS EC2
- **Frontend**: Vercel, Netlify, GitHub Pages
- **Database**: MongoDB Atlas, DigitalOcean Managed Databases

## 🔍 API Documentation

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication Endpoints
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user
- `PUT /auth/me` - Update profile
- `PUT /auth/change-password` - Change password

### Resource Endpoints
- **Users**: `/users`
- **Clients**: `/clients`
- **Projects**: `/projects`
- **Tasks**: `/tasks`
- **Invoices**: `/invoices`
- **Activity Logs**: `/logs`
- **Dashboard**: `/dashboard`

All endpoints support standard CRUD operations with appropriate authentication and authorization.

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check `MONGODB_URI` in `.env`
   - Verify network connectivity

2. **JWT Authentication Issues**
   - Check `JWT_SECRET` is set
   - Verify token expiry settings
   - Clear browser storage and re-login

3. **CORS Errors**
   - Update `CORS_ORIGINS` in `.env`
   - Ensure frontend URL is included

4. **Port Already in Use**
   - Change `PORT` in `.env`
   - Kill existing processes: `lsof -ti:5000 | xargs kill -9`

### Development Tips

- Use `npm run dev` for development with hot reload
- Check browser console for frontend errors
- Monitor backend logs for API issues
- Use MongoDB Compass for database inspection

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the README.md file for details.

## 🆘 Support

For support and questions:
- Check the troubleshooting section above
- Review the code comments and documentation
- Create an issue in the repository

---

**Happy coding! 🚀**
