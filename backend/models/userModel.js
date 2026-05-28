import mongoose from 'mongoose';
import { isUsingMongoDB, jsonDb } from '../config/db.js';

// MongoDB Schema
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, default: 'admin' },
  createdAt: { type: Date, default: Date.now }
});

let MongoUser;
try {
  MongoUser = mongoose.model('User');
} catch (e) {
  MongoUser = mongoose.model('User', UserSchema);
}

// Hybrid Repository
export const UserRepository = {
  async findByUsername(username) {
    if (isUsingMongoDB) {
      return await MongoUser.findOne({ username });
    } else {
      const db = jsonDb.read();
      return db.users.find(u => u.username === username) || null;
    }
  },

  async findByEmail(email) {
    if (isUsingMongoDB) {
      return await MongoUser.findOne({ email });
    } else {
      const db = jsonDb.read();
      return db.users.find(u => u.email === email) || null;
    }
  },

  async findById(id) {
    if (isUsingMongoDB) {
      try {
        return await MongoUser.findById(id);
      } catch (err) {
        return null;
      }
    } else {
      const db = jsonDb.read();
      return db.users.find(u => u._id === id) || null;
    }
  },

  async findAll() {
    if (isUsingMongoDB) {
      return await MongoUser.find({}, '-passwordHash');
    } else {
      const db = jsonDb.read();
      return db.users.map(({ passwordHash, ...userWithoutPassword }) => userWithoutPassword);
    }
  },

  async create(userData) {
    if (isUsingMongoDB) {
      const user = new MongoUser(userData);
      return await user.save();
    } else {
      const db = jsonDb.read();
      
      // Duplicate checks
      if (db.users.some(u => u.username === userData.username)) {
        throw new Error('Username already exists');
      }
      if (db.users.some(u => u.email === userData.email)) {
        throw new Error('Email already exists');
      }

      const newUser = {
        _id: 'usr_' + Math.random().toString(36).substr(2, 9),
        username: userData.username,
        passwordHash: userData.passwordHash,
        fullName: userData.fullName,
        email: userData.email,
        role: userData.role || 'admin',
        createdAt: new Date().toISOString()
      };
      db.users.push(newUser);
      jsonDb.write(db);
      return newUser;
    }
  },

  async update(id, updateData) {
    if (isUsingMongoDB) {
      return await MongoUser.findByIdAndUpdate(id, updateData, { new: true });
    } else {
      const db = jsonDb.read();
      const idx = db.users.findIndex(u => u._id === id);
      if (idx === -1) return null;
      
      const updatedUser = {
        ...db.users[idx],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      
      db.users[idx] = updatedUser;
      jsonDb.write(db);
      return updatedUser;
    }
  },

  async delete(id) {
    if (isUsingMongoDB) {
      return await MongoUser.findByIdAndDelete(id);
    } else {
      const db = jsonDb.read();
      const idx = db.users.findIndex(u => u._id === id);
      if (idx === -1) return null;
      const removed = db.users.splice(idx, 1);
      jsonDb.write(db);
      return removed[0];
    }
  }
};
