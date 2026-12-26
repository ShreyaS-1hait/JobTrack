export const JOB_STATUSES = [
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
];

export const JOB_PLATFORMS = [
  'LinkedIn',
  'Naukri',
  'Internshala',
  'Wellfound',
  'Company Site',
  'Referral',
  'Other',
];

export const EMPTY_COUNTS = {
  total: 0,
  Applied: 0,
  Assessment: 0,
  Interview: 0,
  Selected: 0,
  Rejected: 0,
};

export const STATUS_META = {
  Applied: { label: 'Applied', className: 'status-applied' },
  Assessment: { label: 'Assessment', className: 'status-assessment' },
  Interview: { label: 'Interview', className: 'status-interview' },
  Selected: { label: 'Selected', className: 'status-selected' },
  Rejected: { label: 'Rejected', className: 'status-rejected' },
};

export const SORT_OPTIONS = [
  { value: 'appliedDate:desc', label: 'Newest applied' },
  { value: 'appliedDate:asc', label: 'Oldest applied' },
  { value: 'createdAt:desc', label: 'Recently added' },
];
