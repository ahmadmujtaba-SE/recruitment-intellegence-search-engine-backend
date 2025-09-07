// utils/pagination.js

export function getPagination(query) {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 10;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}


export function paginate(items, page, limit, total) {
  return {
    data: items,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function buildFilter(query, fields = []) {
  const filter = {};

  fields.forEach((field) => {
    if (query[field]) {
      filter[field] = { $regex: query[field], $options: 'i' };
    }
  });

  // Always exclude soft-deleted records by default
  filter.deletedAt = { $exists: false };

  return filter;
}
