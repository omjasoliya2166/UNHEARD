import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Mic, MessageCircle, Compass, X, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getSocket } from '../services/socket.js';
import LiveWaveform from '../components/LiveWaveform.jsx';
import VoiceModifierPanel from '../components/VoiceModifierPanel.jsx';

const TOPICS = [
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
  'Random',
];

export default function MatchmakingSetupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { actor, ensureAnonymousSession, updatePreferences } = useAuth();

  const initialRole = searchParams.get('role') === 'interviewer' ? 'interviewer' : 'guest';
  const initialTopic = searchParams.get('topic');

  const [role, setRole] = useState(actor?.preferredRole || initialRole);
  const [selectedTopics, setSelectedTopics] = useState(() => {
    if (initialTopic && TOPICS.includes(initialTopic)) return [initialTopic];
    return actor?.selectedTopics || [];
  });
  const [voiceSettings, setVoiceSettings] = useState({
    enabled: actor?.preferences?.voiceModEnabled ?? false,
    preset: actor?.preferences?.voiceModPreset ?? 'warm_lower',
    intensity: actor?.preferences?.voiceModIntensity ?? 35,
  });

  const [matchState, setMatchState] = useState('idle'); // idle | requesting_mic | searching | match_found | error
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (searchParams.get('role') === 'interviewer' || searchParams.get('role') === 'guest') {
      setRole(searchParams.get('role'));
    }
  }, [searchParams]);

  const toggleTopic = (topic) => {
    if (topic === 'Random') {
      setSelectedTopics((prev) => (prev.includes('Random') ? [] : ['Random']));
      return;
    }
    setSelectedTopics((prev) => {
      const cleaned = prev.filter((t) => t !== 'Random');
      return cleaned.includes(topic)
        ? cleaned.filter((t) => t !== topic)
        : [...cleaned, topic];
    });
  };

  const handleFindSomeone = async () => {
    setErrorMsg('');
    setMatchState('requesting_mic');

    // 1. Request microphone permission (audio only, no video)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      for (const track of stream.getTracks()) {
        track.stop();
      }
    } catch {
      setMatchState('error');
      setErrorMsg('Microphone permission is required to join an audio conversation.');
      return;
    }

    // 2. Ensure guest session or registered user exists
    try {
      const activeActor = await ensureAnonymousSession({
        role,
        selectedTopics,
      });

      if (activeActor) {
        await updatePreferences({
          preferredRole: role,
          selectedTopics,
          voiceModEnabled: voiceSettings.enabled,
          voiceModPreset: voiceSettings.preset,
          voiceModIntensity: voiceSettings.intensity,
        }).catch(() => {});
      }

      const socket = getSocket();
      if (!socket) {
        throw new Error('Could not establish real-time connection');
      }

      const startQueue = () => {
        setMatchState('searching');

        const onMatchFound = (payload) => {
          socket.off('match_found', onMatchFound);
          socket.off('matching_cancelled', onCancelled);
          setMatchState('match_found');
          navigate(`/room/${payload.roomId}`, {
            state: {
              roomPayload: payload,
              voiceSettings,
              preferredRole: role,
            },
          });
        };

        const onCancelled = () => {
          socket.off('match_found', onMatchFound);
          socket.off('matching_cancelled', onCancelled);
          setMatchState('idle');
        };

        socket.on('match_found', onMatchFound);
        socket.on('matching_cancelled', onCancelled);

        socket.emit('join_queue', { role, topics: selectedTopics }, (ack) => {
          if (ack && !ack.ok) {
            socket.off('match_found', onMatchFound);
            socket.off('matching_cancelled', onCancelled);
            setMatchState('error');
            setErrorMsg(ack.error || 'Could not join matchmaking queue');
          }
        });
      };

      if (socket.connected) {
        startQueue();
      } else {
        socket.once('connect', startQueue);
        socket.once('connect_error', (err) => {
          setMatchState('error');
          setErrorMsg(err.message || 'Connection failed');
        });
      }
    } catch (err) {
      setMatchState('error');
      setErrorMsg(err.message || 'Failed to start matchmaking');
    }
  };

  const handleCancelSearch = () => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('leave_queue');
    }
    setMatchState('idle');
  };

  if (matchState === 'searching' || matchState === 'match_found') {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <div className="editorial-card w-full p-10">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#C66A45]">
            {matchState === 'match_found' ? 'Match Found' : 'Searching'}
          </p>
          <h1 className="mt-3 font-editorial text-4xl text-[#242424]">
            {matchState === 'match_found'
              ? 'Connecting your audio...'
              : 'Somewhere, someone is ready to listen.'}
          </h1>
          <p className="mt-3 text-sm text-[#77736C]">
            Role: <strong className="text-[#242424] capitalize">{role}</strong> ·{' '}
            {selectedTopics.length > 0 ? selectedTopics.join(', ') : 'Open to any topic'}
          </p>

          <div className="my-10">
            <LiveWaveform mode="idle" barCount={40} height={64} color="#C66A45" />
          </div>

          {matchState === 'searching' && (
            <button
              onClick={handleCancelSearch}
              className="inline-flex items-center gap-2 rounded border editorial-border px-5 py-2.5 text-sm font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel Search
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b editorial-border pb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
            Random Audio Matchmaking
          </p>
          <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
            Prepare for your conversation
          </h1>
        </div>
        <Link
          to="/rooms"
          className="text-xs font-medium text-[#77736C] underline underline-offset-4 hover:text-[#242424]"
        >
          Have an invite code? Open Private Rooms →
        </Link>
      </div>

      {/* Step 1: Role Selection */}
      <section className="mt-8">
        <h2 className="font-editorial text-2xl text-[#242424]">1. Choose your role</h2>
        <p className="mt-1 text-xs text-[#77736C]">
          Both participants can speak and listen freely. Roles simply set conversational intention.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRole('guest')}
            className={`text-left rounded p-6 transition-colors border cursor-pointer ${
              role === 'guest'
                ? 'border-[#C66A45] bg-white ring-1 ring-[#C66A45]'
                : 'editorial-border bg-white/70 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C66A45]">
                Guest
              </span>
              <Mic className="h-4 w-4 text-[#77736C]" />
            </div>
            <h3 className="mt-3 font-editorial text-3xl text-[#242424]">I Want to Talk.</h3>
            <p className="mt-2 text-sm text-[#77736C] leading-relaxed">
              Share your thoughts, experiences, and stories. Someone is here to listen.
            </p>
            <div className="mt-5 inline-block rounded bg-[#222321] px-4 py-2 text-xs font-medium text-white">
              {role === 'guest' ? 'Selected: Guest' : 'Continue as Guest'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRole('interviewer')}
            className={`text-left rounded p-6 transition-colors border cursor-pointer ${
              role === 'interviewer'
                ? 'border-[#C66A45] bg-white ring-1 ring-[#C66A45]'
                : 'editorial-border bg-white/70 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C66A45]">
                Interviewer
              </span>
              <MessageCircle className="h-4 w-4 text-[#77736C]" />
            </div>
            <h3 className="mt-3 font-editorial text-3xl text-[#242424]">I Want to Ask.</h3>
            <p className="mt-2 text-sm text-[#77736C] leading-relaxed">
              Ask questions, explore different perspectives, and listen to interesting stories.
            </p>
            <div className="mt-5 inline-block rounded bg-[#222321] px-4 py-2 text-xs font-medium text-white">
              {role === 'interviewer' ? 'Selected: Interviewer' : 'Become an Interviewer'}
            </div>
          </button>
        </div>
      </section>

      {/* Step 2: Optional Topic Selection */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-2xl text-[#242424]">2. Optional topics</h2>
            <p className="mt-1 text-xs text-[#77736C]">
              Select one or more topics to prioritize compatible matches, or skip for open matching.
            </p>
          </div>
          {selectedTopics.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedTopics([])}
              className="text-xs text-[#77736C] hover:text-[#242424] underline cursor-pointer"
            >
              Skip / Clear
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {TOPICS.map((topic) => {
            const active = selectedTopics.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                onClick={() => toggleTopic(topic)}
                className={`rounded border px-3.5 py-1.5 text-sm transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C66A45] bg-[#C66A45] text-white'
                    : 'editorial-border bg-white text-[#242424] hover:bg-[#ECE8DF]'
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 3: Voice Modification */}
      <section className="mt-10">
        <h2 className="font-editorial text-2xl text-[#242424] mb-3">
          3. Voice settings (optional)
        </h2>
        <VoiceModifierPanel
          enabled={voiceSettings.enabled}
          preset={voiceSettings.preset}
          intensity={voiceSettings.intensity}
          onChange={setVoiceSettings}
          preferredMicId={actor?.preferences?.preferredMicId || ''}
        />
      </section>

      {errorMsg && (
        <div className="mt-6 flex items-center gap-2 rounded border border-[#C66A45] bg-[#C66A45]/10 p-3.5 text-sm text-[#242424]">
          <AlertCircle className="h-4 w-4 text-[#C66A45] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t editorial-border pt-6">
        <p className="text-xs text-[#77736C]">
          Audio-only · Microphone permission will be requested next.
        </p>
        <button
          type="button"
          onClick={handleFindSomeone}
          disabled={matchState === 'requesting_mic'}
          className="inline-flex items-center gap-2 rounded bg-[#C66A45] px-7 py-3.5 text-sm font-medium text-white hover:bg-[#b25b38] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Compass className="h-4 w-4" />
          {matchState === 'requesting_mic' ? 'Requesting Microphone...' : 'Find Someone'}
        </button>
      </div>
    </div>
  );
}
