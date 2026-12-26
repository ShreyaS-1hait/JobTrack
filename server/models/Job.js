import mongoose from 'mongoose';

export const JOB_STATUSES = [
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
];

export const JOB_PLATFORMS = [
  'LinkedIn',
  'Indeed',
  'Glassdoor',
  'Wellfound',
  'HiringCafe',
  'Himalayas',
  'Y Combinator Jobs',
  'We Work Remotely',
  'Welcome to the Jungle',
  'ZipRecruiter',
  'Naukri',
  'Internshala',
  'Company Site',
  'Referral',
  'Other',
];

const jobSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: JOB_STATUSES,
        message: '{VALUE} is not a valid job status',
      },
      default: 'Applied',
      trim: true,
    },
    platform: {
      type: String,
      enum: {
        values: JOB_PLATFORMS,
        message: '{VALUE} is not a valid platform',
      },
      default: 'Other',
      trim: true,
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Job URL must be a valid http or https URL',
      },
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Job = mongoose.model('Job', jobSchema);

export default Job;
