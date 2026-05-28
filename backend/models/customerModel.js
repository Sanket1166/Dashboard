import mongoose from 'mongoose';
import { isUsingMongoDB, jsonDb } from '../config/db.js';

// MongoDB Schema
const CustomerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String },
  company: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  address: { type: String },
  notes: { type: String },
  createdBy: { type: String }, // Admin username
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

let MongoCustomer;
try {
  MongoCustomer = mongoose.model('Customer');
} catch (e) {
  MongoCustomer = mongoose.model('Customer', CustomerSchema);
}

// Hybrid Repository
export const CustomerRepository = {
  async findAll(query = {}) {
    if (isUsingMongoDB) {
      const mongoQuery = {};
      if (query.status) mongoQuery.status = query.status;
      if (query.search) {
        mongoQuery.$or = [
          { name: { $regex: query.search, $options: 'i' } },
          { email: { $regex: query.search, $options: 'i' } },
          { company: { $regex: query.search, $options: 'i' } }
        ];
      }
      return await MongoCustomer.find(mongoQuery).sort({ createdAt: -1 });
    } else {
      const db = jsonDb.read();
      let list = db.customers;
      if (query.status) {
        list = list.filter(c => c.status === query.status);
      }
      if (query.search) {
        const term = query.search.toLowerCase();
        list = list.filter(c => 
          c.name.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          (c.company && c.company.toLowerCase().includes(term))
        );
      }
      // Sort newest first
      return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  },

  async findById(id) {
    if (isUsingMongoDB) {
      try {
        return await MongoCustomer.findById(id);
      } catch (err) {
        return null;
      }
    } else {
      const db = jsonDb.read();
      return db.customers.find(c => c._id === id) || null;
    }
  },

  async findByEmail(email) {
    if (isUsingMongoDB) {
      return await MongoCustomer.findOne({ email });
    } else {
      const db = jsonDb.read();
      return db.customers.find(c => c.email === email) || null;
    }
  },

  async create(customerData) {
    if (isUsingMongoDB) {
      const customer = new MongoCustomer(customerData);
      return await customer.save();
    } else {
      const db = jsonDb.read();
      if (db.customers.some(c => c.email === customerData.email)) {
        throw new Error('Email already exists');
      }
      const newCustomer = {
        _id: 'cust_' + Math.random().toString(36).substr(2, 9),
        name: customerData.name,
        email: customerData.email,
        phone: customerData.phone || '',
        company: customerData.company || '',
        status: customerData.status || 'active',
        address: customerData.address || '',
        notes: customerData.notes || '',
        createdBy: customerData.createdBy || 'system',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.customers.push(newCustomer);
      jsonDb.write(db);
      return newCustomer;
    }
  },

  async update(id, updateData) {
    if (isUsingMongoDB) {
      return await MongoCustomer.findByIdAndUpdate(id, { ...updateData, updatedAt: Date.now() }, { new: true });
    } else {
      const db = jsonDb.read();
      const idx = db.customers.findIndex(c => c._id === id);
      if (idx === -1) return null;

      // Email duplication check if updating email
      if (updateData.email && updateData.email !== db.customers[idx].email) {
        if (db.customers.some(c => c.email === updateData.email)) {
          throw new Error('Email already exists');
        }
      }

      const updatedCustomer = {
        ...db.customers[idx],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      db.customers[idx] = updatedCustomer;
      jsonDb.write(db);
      return updatedCustomer;
    }
  },

  async delete(id) {
    if (isUsingMongoDB) {
      return await MongoCustomer.findByIdAndDelete(id);
    } else {
      const db = jsonDb.read();
      const idx = db.customers.findIndex(c => c._id === id);
      if (idx === -1) return null;
      const removed = db.customers.splice(idx, 1);
      jsonDb.write(db);
      return removed[0];
    }
  }
};
