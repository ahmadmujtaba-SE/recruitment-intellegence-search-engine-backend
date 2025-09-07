import * as customerService from '../../services/admin/customerService.js';

export const getAllCustomers = async (req, res) => {
  console.log('req.query', req.query);
  const result = await customerService.getAllCustomers(req.query);
  res.status(200).json(result);
};

export const deleteCustomer = async (req, res) => {
  await customerService.deleteCustomer(req.params.id);
  res.status(200).json({ message: 'Customer deleted successfully' });
};

export const toggleCustomerStatus = async (req, res) => {
  const { active } = req.body;
  const updated = await customerService.toggleCustomerStatus(
    req.params.id,
    active
  );
  res.status(200).json(updated);
};

export const getSingleCustomer = async (req, res) => {
  try {
    const user = await customerService.fetchSingleCustomer(req.params.id);
    res.json(user);
  } catch (err) {
    res
      .status(err.status || 500)
      .json({ message: err.message || 'Server error' });
  }
};

export const updateCustomerPlanController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { planId } = req.body;

    if (!planId) {
      return res.status(400).json({ message: 'planId is required' });
    }

    const updatedUser = await customerService.updateCustomerPlan(id, planId);
    return res.status(200).json({ message: 'Plan updated', user: updatedUser });
  } catch (err) {
    next(err); // or return res.status(err.status || 500).json({ message: err.message });
  }
};
