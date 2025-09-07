import Joi from 'joi';

export const planSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional().allow(''),
  priceType: Joi.string().valid('monthly', 'yearly').required(),
  price: Joi.number().min(0).required(),
  dayLimit: Joi.number().min(1).required(),
  isFree: Joi.boolean().optional().default(false),
  isPublic: Joi.boolean().optional(),
  isArchived: Joi.boolean().optional(),
  createdBy: Joi.string().required(),

  features: Joi.array().items(
    Joi.object({
      featureKey: Joi.string().required(),
      enabled: Joi.boolean().required(),
      limit: Joi.number().allow(null),
    })
  ),
}).custom((value, helpers) => {
  if (value.isFree && value.price > 0) {
    return helpers.error('any.invalid', {
      message: 'Free plans must have a price of 0',
    });
  }

  if (!value.isFree && value.price === 0) {
    return helpers.error('any.invalid', {
      message: 'Paid plans must have a price greater than 0',
    });
  }

  return value;
});
