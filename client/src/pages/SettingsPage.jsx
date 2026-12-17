import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import VoiceModifierPanel from '../components/VoiceModifierPanel.jsx';
import { Save, Trash2, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';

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

export default function SettingsPage() {
  const navigate = useNavigate();
  const { actor, ensureAnonymousSession, updatePreferences, logout } = useAuth();

  const [anonymousName, setAnonymousName] = useState(actor?.displayName || '');
  const [preferredRole, setPreferredRole] = useState(actor?.preferredRole || 'guest');
  const [selectedTopics, setSelectedTopics] = useState(actor?.selectedTopics || []);
  const [voiceSettings, setVoiceSettings] = useState({
    enabled: actor?.preferences?.voiceModEnabled ?? false,
    preset: actor?.preferences?.voiceModPreset ?? 'warm_lower',
    intensity: actor?.preferences?.voiceModIntensity ?? 35,
  });
  const [preferredMicId, setPreferredMicId] = useState(actor?.preferences?.preferredMicId || '');
  const [relayOnly, setRelayOnly] = useState(actor?.preferences?.relayOnly ?? false);
  const [devices, setDevices] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!actor) {
      ensureAnonymousSession().catch(() => {});
    } else {
      setAnonymousName(actor.displayName || '');
      setPreferredRole(actor.preferredRole || 'guest');
      setSelectedTopics(actor.selectedTopics || []);
      setVoiceSettings({
        enabled: actor.preferences?.voiceModEnabled ?? false,
        preset: actor.preferences?.voiceModPreset ?? 'warm_lower',
        intensity: actor.preferences?.voiceModIntensity ?? 35,
      });
      setPreferredMicId(actor.preferences?.preferredMicId || '');
      setRelayOnly(actor.preferences?.relayOnly ?? false);
    }
  }, [actor, ensureAnonymousSession]);

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((list) => setDevices(list.filter((d) => d.kind === 'audioinput')))
      .catch(() => {});
  }, []);

  const toggleTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await updatePreferences({
        anonymousName: anonymousName.trim() || undefined,
        preferredRole,
        selectedTopics,
        voiceModEnabled: voiceSettings.enabled,
        voiceModPreset: voiceSettings.preset,
        voiceModIntensity: voiceSettings.intensity,
        preferredMicId,
        relayOnly,
      });
      setMessage('Preferences saved.');
    } catch (err) {
      setError(err.message || 'Could not save preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and preferences?')) return;
    try {
      if (actor?.type === 'user') {
        await apiRequest('/users/me', { method: 'DELETE' });
      }
      await logout();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to delete account');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="border-b editorial-border pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
          {actor?.type === 'user' ? 'Account Settings' : 'Guest Session Preferences'}
        </p>
        <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
          Identity &amp; Audio Preferences
        </h1>
      </div>

      <form onSubmit={handleSave} className="mt-8 space-y-8">
        {/* Identity */}
        <div className="editorial-card p-6 space-y-4">
          <h2 className="font-editorial text-2xl text-[#242424]">Anonymous Identity</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#242424] mb-1.5">
                Anonymous Display Name
              </label>
              <input
                type="text"
                value={anonymousName}
                onChange={(e) => setAnonymousName(e.target.value)}
                maxLength={40}
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#242424] mb-1.5">
                Default Role
              </label>
              <select
                value={preferredRole}
                onChange={(e) => setPreferredRole(e.target.value)}
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
              >
                <option value="guest">Guest (I Want to Talk)</option>
                <option value="interviewer">Interviewer (I Want to Ask)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#242424] mb-2">
              Preferred Topics
            </label>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTopic(t)}
                  className={`rounded border px-3 py-1 text-xs transition-colors cursor-pointer ${
                    selectedTopics.includes(t)
                      ? 'border-[#C66A45] bg-[#C66A45] text-white'
                      : 'editorial-border bg-[#F7F5F0] text-[#242424]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Audio & Voice Mod */}
        <div className="space-y-4">
          <div className="editorial-card p-6">
            <h2 className="font-editorial text-2xl text-[#242424] mb-3">
              Microphone &amp; Network Privacy
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#242424] mb-1.5">
                  Preferred Microphone
                </label>
                <select
                  value={preferredMicId}
                  onChange={(e) => setPreferredMicId(e.target.value)}
                  className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
                >
                  <option value="">System Default</option>
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Microphone ${d.deviceId.slice(0, 6)}`}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={relayOnly}
                  onChange={(e) => setRelayOnly(e.target.checked)}
                  className="mt-0.5 accent-[#C66A45]"
                />
                <span>
                  <strong>Use TURN Relay-Only Mode</strong> (when TURN is configured on the server) to avoid direct peer-to-peer IP exposure.
                </span>
              </label>
            </div>
          </div>

          <VoiceModifierPanel
            enabled={voiceSettings.enabled}
            preset={voiceSettings.preset}
            intensity={voiceSettings.intensity}
            onChange={setVoiceSettings}
            preferredMicId={preferredMicId}
          />
        </div>

        {message && (
          <div className="flex items-center gap-2 rounded bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 rounded bg-[#C66A45]/10 p-3 text-xs text-[#C66A45]">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t editorial-border pt-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded border editorial-border px-4 py-2 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {actor?.type === 'user' ? 'Logout' : 'Reset Guest Session'}
            </button>

            {actor?.type === 'user' && (
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded border border-[#C66A45] px-4 py-2 text-xs font-medium text-[#C66A45] hover:bg-[#C66A45] hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Account
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded bg-[#222321] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#C66A45] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
