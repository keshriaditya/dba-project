# DBA - Digital Agency Management System

A comprehensive project management system for digital agencies built with React.js frontend and Node.js backend.

## 🚀 Features

- **Client Management**: Add, edit, and manage client information with contact details
- **Project Tracking**: Create and monitor projects with progress tracking and team assignments
- **Task Management**: Assign and track tasks with priorities and due dates
- **Invoice Management**: Generate and manage client invoices with payment tracking
- **User Management**: Handle team members with role-based access control
- **Dashboard Analytics**: Overview of projects, tasks, and business metrics

## 🛠️ Tech Stack

### Frontend
- React.js 18+
- React Query for state management
- Tailwind CSS for styling
- Lucide React for icons
- React Router for navigation

### Backend
- Node.js with Express.js
- MongoDB with Mongoose
- JWT Authentication
- bcryptjs for password hashing
- CORS enabled

## 📁 Project Structure

```
DBA/
├── frontend/          # React.js application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── services/
│   └── package.json
├── backend/           # Node.js API
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   └── package.json
└── README.md
```

## 🚀 Deployment

### Frontend (Vercel)
The React frontend is deployed on Vercel from the `/frontend` directory.

### Backend (Render)
The Node.js API is deployed on Render from the `/backend` directory.

## 🔧 Local Development

### Frontend Setup
```bash
cd frontend
npm install
npm start
```

### Backend Setup
```bash
cd backend
npm install
npm run dev
```

## 📝 Environment Variables

### Frontend (.env)
```
REACT_APP_API_URL=your_backend_url
```

### Backend (.env)
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🎯 Key Features Implemented

- ✅ Role-based authentication (Admin, PM, Designer, Developer)
- ✅ Client management with contact validation
- ✅ Project creation and status tracking
- ✅ Task assignment and progress monitoring
- ✅ Invoice generation and payment tracking
- ✅ User management and team collaboration
- ✅ Search functionality with minimum character requirements
- ✅ Form validation and error handling
- ✅ Responsive design for all screen sizes