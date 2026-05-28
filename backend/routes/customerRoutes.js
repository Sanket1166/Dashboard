import express from 'express';
import { CustomerRepository } from '../models/customerModel.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/customers
router.get('/', protect, async (req, res) => {
  const { search, status } = req.query;

  try {
    const customers = await CustomerRepository.findAll({ search, status });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/customers/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const customer = await CustomerRepository.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/customers
router.post('/', protect, async (req, res) => {
  const { name, email, phone, company, status, address, notes } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required fields' });
  }

  try {
    const emailExists = await CustomerRepository.findByEmail(email);
    if (emailExists) {
      return res.status(400).json({ message: 'A customer with this email already exists' });
    }

    const customer = await CustomerRepository.create({
      name,
      email,
      phone,
      company,
      status: status || 'active',
      address,
      notes,
      createdBy: req.user.username // Track creator admin
    });

    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/customers/:id
router.put('/:id', protect, async (req, res) => {
  const { name, email, phone, company, status, address, notes } = req.body;

  try {
    const customer = await CustomerRepository.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (company !== undefined) updateData.company = company;
    if (status) updateData.status = status;
    if (address !== undefined) updateData.address = address;
    if (notes !== undefined) updateData.notes = notes;

    const updated = await CustomerRepository.update(req.params.id, updateData);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/customers/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const deleted = await CustomerRepository.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
