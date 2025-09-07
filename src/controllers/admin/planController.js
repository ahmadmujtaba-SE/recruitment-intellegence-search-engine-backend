import * as planService from '../../services/admin/planService.js';
import { planSchema } from '../../validation/admin/planValidator.js';

export async function createPlan(req, res) {
  try {
    console.log('Creating plan with data:', req.body);
    const { error } = planSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const plan = await planService.createPlan(req.body);
    return res.status(201).json(plan);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getAllPlans(req, res) {
  try {
    const plans = await planService.getAllPlans();
    return res.status(200).json(plans);
  } catch (err) {
    return res.status(500).json({ error: err || 'Failed to fetch plans' });
  }
}

export async function getPlanById(req, res) {
  try {
    const plan = await planService.getPlanById(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    return res.status(200).json(plan);
  } catch (err) {
    return res.status(500).json({ error: err || 'Failed to fetch plan' });
  }
}

export async function updatePlan(req, res) {
  const { error, value } = planSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const updatedPlan = await planService.updatePlan(req.params.id, value);
    if (!updatedPlan) return res.status(404).json({ error: 'Plan not found' });
    return res.status(200).json(updatedPlan);
  } catch (err) {
    return res.status(500).json({ error: err || 'Failed to update plan' });
  }
}

export async function deletePlan(req, res) {
  try {
    const deleted = await planService.deletePlan(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Plan not found' });
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err || 'Failed to delete plan' });
  }
}

export const toggleIsPublic = async (req, res) => {
  try {
    const updated = await planService.togglePublic(req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const toggleIsArchived = async (req, res) => {
  try {
    const updated = await planService.toggleArchived(req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
