import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AgeGateModal() {
  const { ageConfirmed, confirmAge } = useAuth();

  if (ageConfirmed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#222321]/70 px-4 backdrop-blur-xs">
      <div className="editorial-card max-w-md w-full p-7 shadow-lg">
        <div className="flex items-center gap-2.5 text-[#C66A45]">
          <ShieldAlert className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Community Safety &amp; Eligibility
          </span>
        </div>

        <h2 className="mt-3 font-editorial text-3xl text-[#242424]">
          Before you enter UNHEARD
        </h2>

        <div className="mt-4 space-y-3 text-sm text-[#77736C] leading-relaxed">
          <p>
            UNHEARD is an anonymous, audio-only conversation space for adults aged <strong className="text-[#242424]">18 and older</strong>.
          </p>
          <p>
            Conversations are peer-to-peer and never automatically recorded or transcribed. Please treat others with empathy and never pressure anyone to share personal details.
          </p>
          <p className="rounded bg-[#ECE8DF] p-3 text-xs text-[#242424]">
            <strong>Important:</strong> UNHEARD is not an emergency service, crisis hotline, or replacement for professional medical or mental health care.
          </p>
        </div>

        <button
          onClick={confirmAge}
          className="mt-6 w-full rounded bg-[#222321] px-5 py-3 text-sm font-medium text-white hover:bg-[#C66A45] transition-colors cursor-pointer"
        >
          I am 18+ and agree to the Community Guidelines
        </button>
      </div>
    </div>
  );
}
