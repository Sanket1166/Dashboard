import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE_PATH = path.join(__dirname, '..', 'data', 'db.json');

export let isUsingMongoDB = false;

// Fallback JSON DB structure
const initialData = {
  users: [],
  customers: []
};

// Helper to initialize and read/write JSON DB
export const jsonDb = {
  init() {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE_PATH)) {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initialData, null, 2), 'utf-8');
    }
  },
  read() {
    this.init();
    try {
      const data = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      return initialData;
    }
  },
  write(data) {
    this.init();
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  }
};

export async function connectDB() {
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/customer-admin-portal';
  console.log(`Connecting to database... Target: ${mongoURI}`);
  try {
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log('MongoDB Connected Successfully!');
    isUsingMongoDB = true;
  } catch (error) {
    console.warn('\n⚠️  MongoDB Connection Failed!');
    console.warn(`Error details: ${error.message}`);
    console.warn('⚡ Fallback Activated: Using local JSON file database (backend/data/db.json).\n');
    isUsingMongoDB = false;
    jsonDb.init();
  }
}
