import { useState } from 'react';
import { Flag, Ban, X } from 'lucide-react';

const REPORT_REASONS = [
  'Harassment',
  'Inappropriate behaviour',
  'Threatening behaviour',
  'Spam',
  'Attempted identity exposure',
  'Other',
];

export default function ReportModal({
  open,
  onClose,
  partnerName,
  isAnonymousUser,
  onSubmitReport,
  onBlockAndLeave,
}) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSubmitReport({ reason, description, alsoBlock });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#222321]/70 px-4">
      <div className="editorial-card max-w-md w-full p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#C66A45]">
            <Flag className="h-4 w-4" />
            <h3 className="font-editorial text-2xl text-[#242424]">
              Report {partnerName || 'Participant'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#77736C] hover:text-[#242424] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#242424] mb-1.5">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm text-[#242424]"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#242424] mb-1.5">
              Additional context (optional)
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what happened..."
              className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm text-[#242424]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#242424] cursor-pointer">
            <input
              type="checkbox"
              checked={alsoBlock}
              onChange={(e) => setAlsoBlock(e.target.checked)}
              className="mt-0.5 accent-[#C66A45]"
            />
            <span>
              Block this participant and end the conversation immediately.
            </span>
          </label>

          {isAnonymousUser && (
            <p className="rounded bg-[#ECE8DF] p-2.5 text-[11px] text-[#77736C]">
              Note: Because you are in a temporary anonymous session, blocking prevents future matches within this session but cannot permanently block across deleted sessions.
            </p>
          )}

          {error && <p className="text-xs text-[#C66A45]">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onBlockAndLeave}
              className="inline-flex items-center gap-1.5 rounded border editorial-border px-3 py-2 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] cursor-pointer"
            >
              <Ban className="h-3.5 w-3.5" />
              Block Only
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-[#C66A45] px-4 py-2 text-xs font-medium text-white hover:bg-[#b25b38] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
