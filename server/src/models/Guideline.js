import mongoose from 'mongoose';

const guidelineSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      default: 'community-guidelines',
    },
    title: {
      type: String,
      required: true,
      default: 'UNHEARD Community Guidelines',
    },
    items: {
      type: [String],
      default: [
        'Respect anonymity: never ask for or pressure someone to share personal identifying details.',
        'Listen with empathy: be present, kind, and respectful even when perspectives differ.',
        'Zero tolerance for harassment, hate speech, threats, or non-consensual sexual content.',
        'No spam, commercial solicitation, or automated audio.',
        'UNHEARD is a peer conversation space, not an emergency service or professional mental health care.',
      ],
    },
    updatedBy: {
      type: String,
      default: 'system',
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

export const Guideline = mongoose.model('Guideline', guidelineSchema);
