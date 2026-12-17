import { Link } from 'react-router-dom';
import { Mic, ShieldCheck, Sliders, Users, Lock, ArrowRight, Radio } from 'lucide-react';
import LiveWaveform from '../components/LiveWaveform.jsx';

const TOPICS_PREVIEW = [
  'Life',
  'Relationships',
  'Career',
  'Education',
  'Technology',
  'Personal Experiences',
  'Philosophy',
  'Entertainment',
  'Mental Wellbeing',
  'General Conversation',
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Anonymous by default',
    desc: 'Start talking immediately with a generated alias. No real names, no profile photos, no mandatory accounts.',
  },
  {
    icon: Mic,
    title: 'Audio-only conversations',
    desc: 'No cameras and no video feeds. Just two voices sharing a quiet, distraction-free space.',
  },
  {
    icon: Sliders,
    title: 'Optional voice modification',
    desc: 'Keep your natural voice or apply subtle real-time pitch and tone shaping before your audio is sent.',
  },
  {
    icon: Radio,
    title: 'Random connections',
    desc: 'Pair speakers with listeners around shared topics—or leave it open to serendipity.',
  },
  {
    icon: Lock,
    title: 'Private audio rooms',
    desc: 'Create an invite-only room with an unpredictable code when you want to talk with someone specific.',
  },
  {
    icon: Users,
    title: 'User-controlled conversations',
    desc: 'Mute, adjust your voice, skip to someone new, end the call, or report and block at any moment.',
  },
];

export default function LandingPage() {
  return (
    <div className="bg-[#F7F5F0]">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#C66A45]">
              Your Voice. Your Thoughts. Your Privacy.
            </p>
            <h1 className="mt-4 font-editorial text-5xl leading-[1.06] text-[#242424] sm:text-6xl lg:text-[4.25rem]">
              Sometimes, all you need is someone to listen.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#77736C] sm:text-lg">
              Talk freely. Share honestly. Connect anonymously. No cameras. No pressure. Just real conversations.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/start?role=guest"
                className="inline-flex items-center gap-2 rounded bg-[#222321] px-6 py-3.5 text-sm font-medium text-white hover:bg-[#C66A45] transition-colors"
              >
                Find Someone to Talk
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/start?role=interviewer"
                className="inline-flex items-center gap-2 rounded border editorial-border bg-white px-6 py-3.5 text-sm font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors"
              >
                Ask Someone a Question
              </Link>
            </div>

            <div className="mt-6 flex items-center gap-6 text-xs text-[#77736C]">
              <Link to="/rooms" className="underline underline-offset-4 hover:text-[#242424]">
                Or open a private audio room
              </Link>
              <span>•</span>
              <span>No sign-up required</span>
            </div>
          </div>

          {/* Artistic Representation of Two Anonymous Voices */}
          <div className="lg:col-span-5">
            <div className="editorial-card-warm p-8">
              <div className="flex items-center justify-between text-xs text-[#77736C] mb-6">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#242424]" />
                  Speaker A · Anonymous
                </span>
                <span className="flex items-center gap-2">
                  Speaker B · Anonymous
                  <span className="h-2 w-2 rounded-full bg-[#C66A45]" />
                </span>
              </div>

              <svg
                viewBox="0 0 360 140"
                className="w-full h-32 mb-4"
                aria-label="Two anonymous silhouettes connected by sound waves"
              >
                <circle cx="54" cy="70" r="28" fill="none" stroke="#242424" strokeWidth="1.25" strokeDasharray="3 3" />
                <circle cx="54" cy="70" r="10" fill="#242424" />
                <circle cx="306" cy="70" r="28" fill="none" stroke="#C66A45" strokeWidth="1.25" strokeDasharray="3 3" />
                <circle cx="306" cy="70" r="10" fill="#C66A45" />
                <path
                  d="M92 70 Q 126 36, 160 70 T 228 70 T 268 70"
                  fill="none"
                  stroke="#242424"
                  strokeWidth="1.5"
                  opacity="0.7"
                />
                <path
                  d="M92 70 Q 126 104, 160 70 T 228 70 T 268 70"
                  fill="none"
                  stroke="#C66A45"
                  strokeWidth="1.5"
                  opacity="0.85"
                />
              </svg>

              <LiveWaveform mode="idle" barCount={32} height={44} color="#C66A45" />

              <div className="mt-5 border-t editorial-border pt-4 flex items-center justify-between text-xs text-[#77736C]">
                <span>Encrypted WebRTC Audio</span>
                <span>Zero Recordings</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t editorial-border bg-[#ECE8DF]/50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
              How UNHEARD Works
            </p>
            <h2 className="mt-2 font-editorial text-4xl text-[#242424]">
              Three quiet steps to a real conversation.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Choose Your Role.',
                body: 'Enter as a Guest when you have something on your mind, or as an Interviewer when you want to ask thoughtful questions and listen.',
              },
              {
                step: '02',
                title: 'Find Someone.',
                body: 'Pick a few optional topics—or leave it to chance. Our matchmaking pairs you with a compatible listener in real time.',
              },
              {
                step: '03',
                title: 'Start Talking.',
                body: 'Connect over live peer-to-peer audio. Keep your natural voice or enable subtle voice shaping. End or switch anytime.',
              },
            ].map((item) => (
              <div key={item.step} className="editorial-card p-7">
                <span className="font-editorial text-3xl text-[#C66A45]">{item.step}</span>
                <h3 className="mt-3 font-editorial text-2xl text-[#242424]">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#77736C]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="about" className="border-t editorial-border py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
              Built for Honesty
            </p>
            <h2 className="mt-2 font-editorial text-4xl text-[#242424]">
              Designed like an intimate radio studio, not a social feed.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="border-t editorial-border pt-6">
                  <Icon className="h-5 w-5 text-[#C66A45]" />
                  <h3 className="mt-3 font-sans text-base font-semibold text-[#242424]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#77736C]">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Topics */}
      <section id="topics" className="border-t editorial-border bg-[#ECE8DF]/40 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
                Explore Topics
              </p>
              <h2 className="mt-2 font-editorial text-4xl text-[#242424]">
                Start from what matters to you today.
              </h2>
            </div>
            <Link
              to="/start"
              className="text-sm font-medium text-[#242424] underline underline-offset-4 hover:text-[#C66A45]"
            >
              Choose topics &amp; match →
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            {TOPICS_PREVIEW.map((topic) => (
              <Link
                key={topic}
                to={`/start?topic=${encodeURIComponent(topic)}`}
                className="rounded border editorial-border bg-white px-4 py-2 text-sm text-[#242424] hover:border-[#C66A45] hover:text-[#C66A45] transition-colors"
              >
                {topic}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="border-t editorial-border bg-[#222321] py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
                Privacy &amp; Safety
              </p>
              <h2 className="mt-2 font-editorial text-4xl text-white">
                Your voice is never stored. Your boundary is always respected.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/75">
                UNHEARD does not record conversations, does not generate transcripts, and never exposes your IP address publicly. Optional TURN relay routing is available in Settings for stronger network privacy.
              </p>
              <p className="mt-3 text-xs text-white/60">
                Note: No online platform can promise absolute anonymity. Voice effects alter how you sound, but cannot guarantee anonymity. UNHEARD is not an emergency service.
              </p>
            </div>
            <div className="md:col-span-5 flex flex-col gap-3">
              <Link
                to="/guidelines"
                className="rounded border border-white/20 px-5 py-3 text-center text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                Read Community Guidelines
              </Link>
              <Link
                to="/start"
                className="rounded bg-[#C66A45] px-5 py-3 text-center text-sm font-medium text-white hover:bg-[#b25b38] transition-colors"
              >
                Enter Audio Space
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
