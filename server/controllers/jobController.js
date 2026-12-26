import Job, { JOB_STATUSES } from '../models/Job.js';

const ALLOWED_FIELDS = [
  'company',
  'jobTitle',
  'location',
  'status',
  'platform',
  'appliedDate',
  'jobUrl',
  'description',
  'notes',
];

const ALLOWED_SORT_FIELDS = ['appliedDate', 'createdAt'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickAllowedFields = (body = {}) => {
  const payload = {};

  for (const field of ALLOWED_FIELDS) {
    if (body[field] === undefined) continue;

    // Omit empty appliedDate / platform so create uses schema defaults and update preserves existing values
    if (
      (field === 'appliedDate' || field === 'platform') &&
      (body[field] === '' || body[field] === null)
    ) {
      continue;
    }

    payload[field] = body[field];
  }

  return payload;
};

const getStatusCounts = async (userId) => {
  const rows = await Job.aggregate([
    { $match: { user: userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { total: 0 };
  for (const status of JOB_STATUSES) {
    counts[status] = 0;
  }

  for (const row of rows) {
    if (row._id && Object.prototype.hasOwnProperty.call(counts, row._id)) {
      counts[row._id] = row.count;
    }
    counts.total += row.count;
  }

  return counts;
};

export const getJobs = async (req, res, next) => {
  try {
    const { status, q, sortBy = 'appliedDate', order = 'desc' } = req.query;
    const filter = { user: req.user._id };

    if (typeof status === 'string' && status.trim() && status.trim() !== 'All') {
      const normalizedStatus = status.trim();
      if (!JOB_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({
          message: `Invalid status filter. Allowed values: ${JOB_STATUSES.join(', ')}`,
        });
      }
      filter.status = normalizedStatus;
    }

    if (typeof q === 'string' && q.trim()) {
      const searchRegex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ company: searchRegex }, { jobTitle: searchRegex }];
    }

    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'appliedDate';
    const sortDirection = order === 'asc' ? 1 : -1;
    const sort =
      sortField === 'createdAt'
        ? { createdAt: sortDirection }
        : { appliedDate: sortDirection, createdAt: -1 };

    const [jobs, counts] = await Promise.all([
      Job.find(filter).sort(sort).lean(),
      getStatusCounts(req.user._id),
    ]);

    return res.status(200).json({ jobs, counts });
  } catch (error) {
    return next(error);
  }
};

export const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, user: req.user._id }).lean();

    if (!job) {
      return res.status(404).json({ message: 'Job application not found' });
    }

    return res.status(200).json(job);
  } catch (error) {
    return next(error);
  }
};

export const createJob = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body);
    const job = await Job.create({ ...payload, user: req.user._id });

    return res.status(201).json(job);
  } catch (error) {
    return next(error);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body);

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided for update' });
    }

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: payload },
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({ message: 'Job application not found' });
    }

    return res.status(200).json(job);
  } catch (error) {
    return next(error);
  }
};

export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!job) {
      return res.status(404).json({ message: 'Job application not found' });
    }

    return res.status(200).json({
      message: 'Job application deleted successfully',
      id: job._id,
    });
  } catch (error) {
    return next(error);
  }
};
