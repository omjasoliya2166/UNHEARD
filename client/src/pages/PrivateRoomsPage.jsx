import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Plus, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getSocket } from '../services/socket.js';

const TOPICS = [
  'General Conversation',
  'Life',
  'Relationships',
  'Career',
  'Education',
  'Technology',
  'Personal Experiences',
  'Philosophy',
  'Entertainment',
  'Mental Wellbeing',
];

export default function PrivateRoomsPage() {
  const navigate = useNavigate();
  const { ensureAnonymousSession, actor } = useAuth();
  const [topic, setTopic] = useState('General Conversation');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ensureMicAndSocket = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    for (const t of stream.getTracks()) t.stop();

    await ensureAnonymousSession();
    const socket = getSocket();
    if (!socket) throw new Error('Unable to initialize real-time connection');

    if (!socket.connected) {
      await new Promise((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', (e) => reject(e));
      });
    }
    return socket;
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const socket = await ensureMicAndSocket();
      socket.emit('create_room', { topic }, (ack) => {
        setBusy(false);
        if (!ack?.ok) {
          setError(ack?.error || 'Could not create room');
          return;
        }
        navigate(`/room/${ack.roomId}`, {
          state: {
            roomPayload: ack,
            voiceSettings: {
              enabled: actor?.preferences?.voiceModEnabled ?? false,
              preset: actor?.preferences?.voiceModPreset ?? 'warm_lower',
              intensity: actor?.preferences?.voiceModIntensity ?? 35,
            },
          },
        });
      });
    } catch (err) {
      setBusy(false);
      setError(err.message || 'Microphone permission or connection failed');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setError('');
    if (!inviteCode.trim()) {
      setError('Please enter an invitation code.');
      return;
    }
    setBusy(true);
    try {
      const socket = await ensureMicAndSocket();
      socket.emit('join_room', { inviteCode: inviteCode.trim() }, (ack) => {
        setBusy(false);
        if (!ack?.ok) {
          setError(ack?.error || 'Invalid or expired invitation code');
          return;
        }
        navigate(`/room/${ack.roomId}`, {
          state: {
            roomPayload: ack,
            voiceSettings: {
              enabled: actor?.preferences?.voiceModEnabled ?? false,
              preset: actor?.preferences?.voiceModPreset ?? 'warm_lower',
              intensity: actor?.preferences?.voiceModIntensity ?? 35,
            },
          },
        });
      });
    } catch (err) {
      setBusy(false);
      setError(err.message || 'Could not join room');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="border-b editorial-border pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
          Private Audio Rooms
        </p>
        <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
          Invite-only conversations
        </h1>
        <p className="mt-2 text-sm text-[#77736C]">
          Create a private two-person room and share the code, or enter a code you received. No account required.
        </p>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded border border-[#C66A45] bg-[#C66A45]/10 p-3.5 text-sm text-[#242424]">
          <AlertCircle className="h-4 w-4 text-[#C66A45] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Create Room */}
        <form onSubmit={handleCreateRoom} className="editorial-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#C66A45]">
              <Plus className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Create Room</span>
            </div>
            <h2 className="mt-3 font-editorial text-3xl text-[#242424]">
              Start a private space
            </h2>
            <p className="mt-2 text-sm text-[#77736C]">
              Generate an unpredictable invitation code to share with one person.
            </p>

            <div className="mt-5">
              <label className="block text-xs font-medium text-[#242424] mb-1.5">
                Conversation Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm text-[#242424]"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded bg-[#222321] px-5 py-3 text-sm font-medium text-white hover:bg-[#C66A45] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Create Private Room
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Join Room */}
        <form onSubmit={handleJoinRoom} className="editorial-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#C66A45]">
              <Lock className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Join Room</span>
            </div>
            <h2 className="mt-3 font-editorial text-3xl text-[#242424]">
              Enter invitation code
            </h2>
            <p className="mt-2 text-sm text-[#77736C]">
              Paste or type the 8-character code shared with you.
            </p>

            <div className="mt-5">
              <label className="block text-xs font-medium text-[#242424] mb-1.5">
                Invitation Code
              </label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g. ABCD-2345"
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm font-mono tracking-wider text-[#242424]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded bg-[#C66A45] px-5 py-3 text-sm font-medium text-white hover:bg-[#b25b38] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Join Private Room
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
