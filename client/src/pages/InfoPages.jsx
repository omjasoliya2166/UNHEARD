import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

export function GuidelinesPage() {
  const [guidelines, setGuidelines] = useState(null);

  useEffect(() => {
    apiRequest('/admin/guidelines', { skipAuth: true })
      .then((res) => setGuidelines(res.guidelines))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
        Community Standards
      </p>
      <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
        {guidelines?.title || 'UNHEARD Community Guidelines'}
      </h1>
      <ul className="mt-8 space-y-4">
        {(guidelines?.items || [
          'Respect anonymity: never pressure anyone to reveal personal details.',
          'Listen with empathy and patience.',
          'Zero tolerance for harassment, threats, or hate speech.',
          'UNHEARD is not an emergency service or professional care.',
        ]).map((item, idx) => (
          <li key={idx} className="editorial-card p-5 text-sm text-[#242424] leading-relaxed">
            <span className="font-editorial text-xl text-[#C66A45] mr-3">0{idx + 1}</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14 space-y-5">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">Privacy Policy</p>
      <h1 className="font-editorial text-4xl text-[#242424]">Privacy by Architecture</h1>
      <div className="editorial-card p-7 space-y-4 text-sm text-[#77736C] leading-relaxed">
        <p>UNHEARD does not record audio conversations or store conversation transcripts.</p>
        <p>Guest sessions use temporary random identifiers that automatically expire and are removed after 24 hours.</p>
        <p>Audio is transmitted peer-to-peer via WebRTC. For stronger network privacy, you may enable TURN relay-only mode in Settings when a TURN server is configured.</p>
        <p>No online platform can guarantee absolute anonymity; please avoid sharing personally identifiable details in conversation.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14 space-y-5">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">Terms of Service</p>
      <h1 className="font-editorial text-4xl text-[#242424]">Terms of Use</h1>
      <div className="editorial-card p-7 space-y-4 text-sm text-[#77736C] leading-relaxed">
        <p>You must be at least 18 years old to use UNHEARD.</p>
        <p>You agree not to harass, threaten, spam, or attempt to expose the identity of other participants.</p>
        <p>UNHEARD is a peer social audio platform and is not an emergency service, medical service, or crisis hotline.</p>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14 space-y-5">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">Contact</p>
      <h1 className="font-editorial text-4xl text-[#242424]">Reach the UNHEARD Team</h1>
      <div className="editorial-card p-7 space-y-3 text-sm text-[#77736C] leading-relaxed">
        <p>For safety inquiries, moderation appeals, or technical feedback, contact our moderation team at <strong className="text-[#242424]">safety@unheard.local</strong>.</p>
        <p>If you are experiencing an immediate crisis, please contact your local emergency services or a qualified crisis helpline.</p>
      </div>
    </div>
  );
}
