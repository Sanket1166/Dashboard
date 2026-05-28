import express from 'express';
import bcrypt from 'bcryptjs';
import { UserRepository } from '../models/userModel.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/admins
router.get('/', protect, async (req, res) => {
  try {
    const admins = await UserRepository.findAll();
    res.json(admins);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/admins/:id
router.put('/:id', protect, async (req, res) => {
  const { fullName, email, password } = req.body;
  const adminId = req.params.id;

  try {
    const admin = await UserRepository.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (email) updateData.email = email;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.passwordHash = await bcrypt.hash(password, salt);
    }

    const updatedAdmin = await UserRepository.update(adminId, updateData);
    
    // Do not return passwordHash
    const { passwordHash, ...safeUser } = updatedAdmin.toObject ? updatedAdmin.toObject() : updatedAdmin;
    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/admins/:id
router.delete('/:id', protect, async (req, res) => {
  const adminId = req.params.id;

  try {
    // Prevent delete self
    if (req.user._id.toString() === adminId.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own administrative account' });
    }

    const deleted = await UserRepository.delete(adminId);
    if (!deleted) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    res.json({ message: 'Admin deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
