const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Invoice = require('../models/Invoice');
const ActivityLog = require('../models/ActivityLog');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected for seeding...');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    console.log('Starting data seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Client.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});
    await Invoice.deleteMany({});
    await ActivityLog.deleteMany({});

    console.log('Cleared existing data');

    // Create users
    const users = [
      {
        name: 'System Administrator',
        email: 'admin@dams.com',
        password: 'admin123',
        role: 'Admin',
        department: 'IT',
        isActive: true
      },
      {
        name: 'John Project Manager',
        email: 'pm@dams.com',
        password: 'pm12345',
        role: 'PM',
        department: 'Management',
        isActive: true
      },
      {
        name: 'Alice Designer',
        email: 'designer@dams.com',
        password: 'designer123',
        role: 'Designer',
        department: 'Design',
        isActive: true
      },
      {
        name: 'Bob Developer',
        email: 'developer@dams.com',
        password: 'developer123',
        role: 'Developer',
        department: 'Development',
        isActive: true
      },
      {
        name: 'Charlie Frontend',
        email: 'frontend@dams.com',
        password: 'frontend123',
        role: 'Developer',
        department: 'Development',
        isActive: true
      }
    ];

    const createdUsers = await User.insertMany(users);
    console.log(`Created ${createdUsers.length} users`);

    const adminUser = createdUsers.find(u => u.role === 'Admin');
    const pmUser = createdUsers.find(u => u.role === 'PM');
    const designerUser = createdUsers.find(u => u.role === 'Designer');
    const developerUser = createdUsers.find(u => u.role === 'Developer');

    // Create clients
    const clients = [
      {
        name: 'TechCorp Solutions',
        email: 'contact@techcorp.com',
        phone: '+1-555-0101',
        industry: 'Technology',
        companySize: 'Medium (51-200)',
        contactPerson: {
          name: 'Sarah Johnson',
          title: 'CTO',
          email: 'sarah@techcorp.com',
          phone: '+1-555-0102'
        },
        address: {
          street: '123 Tech Street',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94105',
          country: 'United States'
        },
        website: 'https://techcorp.com',
        status: 'Active',
        createdBy: adminUser._id
      },
      {
        name: 'HealthPlus Medical',
        email: 'info@healthplus.com',
        phone: '+1-555-0201',
        industry: 'Healthcare',
        companySize: 'Large (201-1000)',
        contactPerson: {
          name: 'Dr. Michael Chen',
          title: 'Director of IT',
          email: 'mchen@healthplus.com',
          phone: '+1-555-0202'
        },
        address: {
          street: '456 Medical Plaza',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'United States'
        },
        website: 'https://healthplus.com',
        status: 'Active',
        createdBy: pmUser._id
      },
      {
        name: 'EduTech Learning',
        email: 'hello@edutech.com',
        phone: '+1-555-0301',
        industry: 'Education',
        companySize: 'Small (11-50)',
        contactPerson: {
          name: 'Lisa Rodriguez',
          title: 'Product Manager',
          email: 'lisa@edutech.com',
          phone: '+1-555-0302'
        },
        address: {
          street: '789 Learning Ave',
          city: 'Austin',
          state: 'TX',
          zipCode: '73301',
          country: 'United States'
        },
        website: 'https://edutech.com',
        status: 'Active',
        createdBy: pmUser._id
      }
    ];

    const createdClients = await Client.insertMany(clients);
    console.log(`Created ${createdClients.length} clients`);

    // Create projects
    const projects = [
      {
        name: 'TechCorp Website Redesign',
        description: 'Complete redesign of the corporate website with modern UI/UX',
        clientId: createdClients[0]._id,
        startDate: new Date('2024-01-15'),
        endDate: new Date('2024-03-15'),
        status: 'In Progress',
        priority: 'High',
        budget: 25000,
        projectType: 'Website',
        technologies: ['React', 'Node.js', 'MongoDB'],
        teamMembers: [
          { user: pmUser._id, role: 'Project Manager' },
          { user: designerUser._id, role: 'Designer' },
          { user: developerUser._id, role: 'Lead Developer' }
        ],
        progress: 65,
        createdBy: pmUser._id
      },
      {
        name: 'HealthPlus Patient Portal',
        description: 'Development of a secure patient portal for appointment booking and medical records',
        clientId: createdClients[1]._id,
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-05-01'),
        status: 'Planning',
        priority: 'Critical',
        budget: 45000,
        projectType: 'Web App',
        technologies: ['React', 'Express.js', 'PostgreSQL'],
        teamMembers: [
          { user: pmUser._id, role: 'Project Manager' },
          { user: developerUser._id, role: 'Lead Developer' }
        ],
        progress: 15,
        createdBy: pmUser._id
      },
      {
        name: 'EduTech Mobile App',
        description: 'Mobile learning application for students and teachers',
        clientId: createdClients[2]._id,
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-06-30'),
        status: 'Planning',
        priority: 'Medium',
        budget: 35000,
        projectType: 'Mobile App',
        technologies: ['React Native', 'Firebase'],
        teamMembers: [
          { user: pmUser._id, role: 'Project Manager' },
          { user: designerUser._id, role: 'Designer' }
        ],
        progress: 5,
        createdBy: pmUser._id
      }
    ];

    const createdProjects = await Project.insertMany(projects);
    console.log(`Created ${createdProjects.length} projects`);

    // Update clients with project references
    for (let i = 0; i < createdClients.length; i++) {
      const client = createdClients[i];
      const clientProjects = createdProjects.filter(p => p.clientId.toString() === client._id.toString());
      client.projects = clientProjects.map(p => p._id);
      await client.save();
    }

    // Create tasks
    const tasks = [
      {
        title: 'Design Homepage Layout',
        description: 'Create wireframes and mockups for the new homepage design',
        projectId: createdProjects[0]._id,
        assignedTo: designerUser._id,
        createdBy: pmUser._id,
        status: 'Done',
        priority: 'High',
        dueDate: new Date('2024-01-25'),
        completedDate: new Date('2024-01-24'),
        category: 'Design',
        estimatedHours: 16,
        actualHours: 14
      },
      {
        title: 'Setup Project Repository',
        description: 'Initialize Git repository and setup development environment',
        projectId: createdProjects[0]._id,
        assignedTo: developerUser._id,
        createdBy: pmUser._id,
        status: 'Done',
        priority: 'High',
        dueDate: new Date('2024-01-20'),
        completedDate: new Date('2024-01-18'),
        category: 'Development',
        estimatedHours: 4,
        actualHours: 3
      },
      {
        title: 'Implement Header Component',
        description: 'Build responsive header component with navigation',
        projectId: createdProjects[0]._id,
        assignedTo: developerUser._id,
        createdBy: pmUser._id,
        status: 'In Progress',
        priority: 'Medium',
        dueDate: new Date('2024-02-05'),
        category: 'Development',
        estimatedHours: 8
      },
      {
        title: 'Content Strategy Review',
        description: 'Review and plan content structure for the new website',
        projectId: createdProjects[0]._id,
        assignedTo: pmUser._id,
        createdBy: pmUser._id,
        status: 'Pending',
        priority: 'Medium',
        dueDate: new Date('2024-02-10'),
        category: 'Documentation',
        estimatedHours: 6
      }
    ];

    const createdTasks = await Task.insertMany(tasks);
    console.log(`Created ${createdTasks.length} tasks`);

    // Update projects with task references
    for (const project of createdProjects) {
      const projectTasks = createdTasks.filter(t => t.projectId.toString() === project._id.toString());
      project.tasks = projectTasks.map(t => t._id);
      await project.save();
    }

    // Update users with assigned tasks
    for (const user of createdUsers) {
      const userTasks = createdTasks.filter(t => t.assignedTo.toString() === user._id.toString());
      user.assignedTasks = userTasks.map(t => t._id);
      await user.save();
    }

    // Create invoices
    const invoices = [
      {
        invoiceNumber: 'INV-2024-0001',
        projectId: createdProjects[0]._id,
        amount: 2500,
        clientId: createdClients[0]._id,
        issueDate: new Date('2024-01-01'),
        dueDate: new Date('2024-01-31'),
        status: 'Paid',
        paidDate: new Date('2024-01-28'),
        paymentTerms: 'Net 30',
        lineItems: [
          {
            description: 'Website Design - Phase 1',
            quantity: 1,
            unitPrice: 10000,
            totalPrice: 10000,
            category: 'Design'
          },
          {
            description: 'Development Setup',
            quantity: 20,
            unitPrice: 150,
            totalPrice: 3000,
            category: 'Development'
          }
        ],
        tax: {
          rate: 8.5,
          amount: 1105
        },
        totalAmount: 14105,
        amountPaid: 14105,
        remainingAmount: 0,
        createdBy: pmUser._id
      },
      {
        invoiceNumber: 'INV-2024-0002',
        projectId: createdProjects[1]._id,
        amount: 2500,
        clientId: createdClients[1]._id,
        issueDate: new Date('2024-02-01'),
        dueDate: new Date('2024-03-01'),
        status: 'Sent',
        paymentTerms: 'Net 30',
        lineItems: [
          {
            description: 'Project Planning & Analysis',
            quantity: 1,
            unitPrice: 15000,
            totalPrice: 15000,
            category: 'Consulting'
          }
        ],
        tax: {
          rate: 8.5,
          amount: 1275
        },
        totalAmount: 16275,
        amountPaid: 0,
        remainingAmount: 16275,
        createdBy: pmUser._id
      }
    ];

    const createdInvoices = await Invoice.insertMany(invoices);
    console.log(`Created ${createdInvoices.length} invoices`);

    // Update projects with invoice references
    for (const project of createdProjects) {
      const projectInvoices = createdInvoices.filter(i => i.projectId.toString() === project._id.toString());
      project.invoices = projectInvoices.map(i => i._id);
      await project.save();
    }

    // Create sample activity logs
    const activityLogs = [
      {
        action: 'user_login',
        userId: adminUser._id,
        entityType: 'User',
        entityId: adminUser._id,
        entityName: adminUser.name,
        description: 'Admin user logged in successfully',
        severity: 'Medium',
        category: 'Authentication',
        success: true,
        timestamp: new Date()
      },
      {
        action: 'project_created',
        userId: pmUser._id,
        entityType: 'Project',
        entityId: createdProjects[0]._id,
        entityName: createdProjects[0].name,
        description: `Project "${createdProjects[0].name}" created`,
        severity: 'Medium',
        category: 'CRUD',
        success: true,
        timestamp: new Date()
      },
      {
        action: 'task_created',
        userId: pmUser._id,
        entityType: 'Task',
        entityId: createdTasks[0]._id,
        entityName: createdTasks[0].title,
        description: `Task "${createdTasks[0].title}" created`,
        severity: 'Medium',
        category: 'CRUD',
        success: true,
        timestamp: new Date()
      }
    ];

    await ActivityLog.insertMany(activityLogs);
    console.log(`Created ${activityLogs.length} activity logs`);

    console.log('\n✅ Data seeding completed successfully!');
    console.log('\n📋 Sample Login Credentials:');
    console.log('Admin: admin@dams.com / admin123');
    console.log('PM: pm@dams.com / pm123');
    console.log('Designer: designer@dams.com / designer123');
    console.log('Developer: developer@dams.com / developer123');

  } catch (error) {
    console.error('Error seeding data:', error);
  }
};

const main = async () => {
  await connectDB();
  await seedData();
  await mongoose.connection.close();
  console.log('\nDatabase connection closed.');
  process.exit(0);
};

main();
