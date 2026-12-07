import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [80, 'Project name must be 80 characters or fewer'],
    },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#3D5AFE' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // The owner is always included in members too.
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

projectSchema.index({ members: 1 });

export default mongoose.model('Project', projectSchema);
