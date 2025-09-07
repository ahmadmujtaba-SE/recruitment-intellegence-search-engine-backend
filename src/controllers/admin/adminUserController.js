import * as service from '../../services/admin/adminUserService.js';
import * as validator from '../../validation/admin/adminUserValidator.js';

export async function createAdminUser(req, res) {
  try {
    const data = await validator.createSchema.validateAsync(req.body);
    const result = await service.createAdminUser(data);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function getAdminUsers(req, res) {
  try {
    const result = await service.getAdminUsers(req.query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getAdminUserById(req, res) {
  try {
    const result = await service.getAdminUserById(req.params.id);
    if (!result) return res.status(404).json({ error: 'User not found' });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function updateAdminUser(req, res) {
  try {
    const data = await validator.updateSchema.validateAsync(req.body);
    const result = await service.updateAdminUser(req.params.id, data);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export const toggleAdminStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await service.toggleAdminStatus(req.params.id, status);
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getSingleAdmin = async (req, res) => {
  try {
    const admin = await service.getSingleAdmin(req.params.id);
    res.json(admin);
  } catch (err) {
    res
      .status(404)
      .json({ message: err.message || 'Failed to fetch admin user' });
  }
};

export async function deleteAdminUser(req, res) {
  try {
    await service.deleteAdminUser(req.params.id);
    res.status(200).json({ message: 'Admin user deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function login(req, res) {
  try {
    const data = await validator.loginSchema.validateAsync(req.body);
    const result = await service.login(data);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
}

export const changeAdminPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const adminId = req.params.id;

  try {
    const result = await service.changeAdminPasswordService(
      adminId,
      currentPassword,
      newPassword
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};