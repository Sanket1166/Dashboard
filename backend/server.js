import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import { UserRepository } from './models/userModel.js';
import { CustomerRepository } from './models/customerModel.js';

import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import customerRoutes from './routes/customerRoutes.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/customers', customerRoutes);

// Health check and root route
app.get('/', (req, res) => {
  res.json({ status: 'healthy', message: 'Customer Admin Portal API is running' });
});

// Database seeding function
async function seedDatabase() {
  try {
    // 1. Seed admin if none exist
    const admins = await UserRepository.findAll();
    if (admins.length === 0) {
      console.log('Seeding default administrator...');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('adminpassword', salt);
      
      await UserRepository.create({
        username: 'admin',
        fullName: 'System Admin',
        email: 'admin@company.com',
        passwordHash,
        role: 'admin'
      });
      console.log('✅ Default administrator seeded: username "admin", password "adminpassword"');
    }

    // 2. Seed customers if none exist
    const customers = await CustomerRepository.findAll();
    if (customers.length === 0) {
      console.log('Seeding initial customers list...');
      const seedCustomers = [
        {
          name: 'Alice Vance',
          email: 'alice@techcorp.com',
          phone: '+1 (555) 019-2834',
          company: 'TechCorp Solutions',
          status: 'active',
          address: '42 Main St, San Francisco, CA',
          notes: 'High priority enterprise account. Interested in upgrading license.',
          createdBy: 'admin'
        },
        {
          name: 'Bob Miller',
          email: 'bob@devworks.co',
          phone: '+1 (555) 012-9876',
          company: 'DevWorks Studio',
          status: 'active',
          address: '711 Broadway, New York, NY',
          notes: 'Regular developer team client. Active integrations running.',
          createdBy: 'admin'
        },
        {
          name: 'Clara Jenkins',
          email: 'clara@retailhub.org',
          phone: '+1 (555) 015-4321',
          company: 'RetailHub Logistics',
          status: 'inactive',
          address: '1098 Industrial Pkwy, Chicago, IL',
          notes: 'Client account on hold. Pending contract renewal negotiations.',
          createdBy: 'admin'
        },
        {
          name: 'David Song',
          email: 'david@globalbiz.net',
          phone: '+1 (555) 017-7654',
          company: 'GlobalBiz Enterprises',
          status: 'active',
          address: '55 Skyview Dr, Austin, TX',
          notes: 'Expanding operations. Great lead for upsell marketing.',
          createdBy: 'admin'
        },
        {
          name: 'Emma Watson',
          email: 'emma@pixelsco.uk',
          phone: '+44 20 7946 0192',
          company: 'PixelsCo Design',
          status: 'active',
          address: '22 London Wall, London, UK',
          notes: 'Creative design partner. Super satisfied with service speed.',
          createdBy: 'admin'
        }
      ];

      for (const cust of seedCustomers) {
        await CustomerRepository.create(cust);
      }
      console.log(`✅ Seeded ${seedCustomers.length} initial customers for instant visualization.`);
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
}

// Start Server after connecting to Database
async function startServer() {
  await connectDB();
  await seedDatabase();
  
  app.listen(PORT, () => {
    console.log(`\n🚀 Server listening on http://localhost:${PORT}`);
  });
}

startServer();
