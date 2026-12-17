import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Flag,
  Copy,
  Check,
  Wifi,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import { getSocket } from '../services/socket.js';
import { VoiceProcessor } from '../utils/audioProcessor.js';
import LiveWaveform from '../components/LiveWaveform.jsx';
import VoiceModifierPanel from '../components/VoiceModifierPanel.jsx';
import ReportModal from '../components/ReportModal.jsx';

export default function AudioRoomPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { actor } = useAuth();

  const initialPayload = location.state?.roomPayload || null;
  const initialVoice = location.state?.voiceSettings || {
    enabled: actor?.preferences?.voiceModEnabled ?? false,
    preset: actor?.preferences?.voiceModPreset ?? 'warm_lower',
    intensity: actor?.preferences?.voiceModIntensity ?? 35,
  };

  const [roomInfo, setRoomInfo] = useState(initialPayload);
  const [partner, setPartner] = useState(initialPayload?.partner || null);
  const [connStatus, setConnStatus] = useState(
    initialPayload?.partner ? 'connecting' : 'waiting'
  ); // waiting | connecting | connected | disconnected | ended
  const [quality, setQuality] = useState('Checking');
  const [muted, setMuted] = useState(false);
  const [partnerMuted, setPartnerMuted] = useState(false);
  const [voiceSettings, setVoiceSettings] = useState(initialVoice);
  const [devices, setDevices] = useState([]);
  const [selectedMic, setSelectedMic] = useState(actor?.preferences?.preferredMicId || '');
  const [copiedCode, setCopiedCode] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [localAnalyser, setLocalAnalyser] = useState(null);
  const [remoteAnalyser, setRemoteAnalyser] = useState(null);

  const processorRef = useRef(null);
  const pcRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const remoteCtxRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const hasCleanedUpRef = useRef(false);

  const cleanupMediaAndRtc = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.destroy();
      processorRef.current = null;
    }
    if (remoteCtxRef.current) {
      remoteCtxRef.current.close().catch(() => {});
      remoteCtxRef.current = null;
    }
    pendingCandidatesRef.current = [];
  }, []);

  const setupPeerConnection = useCallback(
    async (socket, isInitiator) => {
      try {
        if (pcRef.current) {
          pcRef.current.close();
        }

        const rtcConfig = await apiRequest('/config/rtc');
        const relayOnly = Boolean(actor?.preferences?.relayOnly && rtcConfig.turnConfigured);

        const pc = new RTCPeerConnection({
          iceServers: rtcConfig.iceServers,
          iceTransportPolicy: relayOnly ? 'relay' : 'all',
        });
        pcRef.current = pc;

        // Ensure VoiceProcessor is ready
        if (!processorRef.current) {
          const proc = new VoiceProcessor();
          await proc.init(selectedMic);
          proc.applySettings(voiceSettings);
          processorRef.current = proc;
          setLocalAnalyser(proc.getAnalyser());
        }

        const localStream = processorRef.current.getOutputStream();
        for (const track of localStream.getAudioTracks()) {
          pc.addTrack(track, localStream);
        }

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('webrtc_ice_candidate', {
              roomId,
              candidate: event.candidate,
            });
          }
        };

        pc.ontrack = (event) => {
          const [remoteStream] = event.streams;
          if (!remoteStream) return;

          if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStream;
            remoteAudioRef.current.play().catch(() => {});
          }

          try {
            if (remoteCtxRef.current) {
              remoteCtxRef.current.close().catch(() => {});
            }
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const rCtx = new AudioCtx();
            const src = rCtx.createMediaStreamSource(remoteStream);
            const analyser = rCtx.createAnalyser();
            analyser.fftSize = 128;
            src.connect(analyser);
            remoteCtxRef.current = rCtx;
            setRemoteAnalyser(analyser);
          } catch {
            // Non-fatal if remote analyser fails
          }
        };

        pc.onconnectionstatechange = () => {
          const state = pc.connectionState;
          if (state === 'connected') {
            setConnStatus('connected');
            setQuality('Good');
          } else if (state === 'connecting' || state === 'new') {
            setConnStatus('connecting');
          } else if (state === 'disconnected' || state === 'failed') {
            setConnStatus('disconnected');
            setQuality('Poor');
          }
        };

        if (isInitiator) {
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          socket.emit('webrtc_offer', { roomId, sdp: offer });
        }
      } catch (err) {
        setErrorMsg(err.message || 'Failed to initialize WebRTC audio');
        setConnStatus('disconnected');
      }
    },
    [actor?.preferences?.relayOnly, roomId, selectedMic, voiceSettings]
  );

  // Enumerate audio input devices
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((list) => {
        setDevices(list.filter((d) => d.kind === 'audioinput'));
      })
      .catch(() => {});
  }, []);

  // Main Socket + WebRTC lifecycle
  useEffect(() => {
    const socket = getSocket();
    if (!socket) {
      navigate('/start');
      return undefined;
    }

    hasCleanedUpRef.current = false;

    const initLocalAudio = async () => {
      if (!processorRef.current) {
        try {
          const proc = new VoiceProcessor();
          await proc.init(selectedMic);
          proc.applySettings(voiceSettings);
          processorRef.current = proc;
          setLocalAnalyser(proc.getAnalyser());
        } catch {
          setErrorMsg('Could not access microphone. Please check browser permissions.');
        }
      }
    };

    initLocalAudio().then(() => {
      if (initialPayload?.partner) {
        setupPeerConnection(socket, Boolean(initialPayload.initiator));
      } else {
        // Ensure we are joined on socket (e.g. page refresh)
        socket.emit('join_room', { roomId }, (ack) => {
          if (ack?.ok) {
            setRoomInfo((prev) => ({ ...prev, ...ack }));
            if (ack.partner) {
              setPartner(ack.partner);
              setConnStatus('connecting');
              setupPeerConnection(socket, Boolean(ack.initiator));
            }
          }
        });
      }
    });

    const onRoomJoined = (payload) => {
      setRoomInfo((prev) => ({ ...prev, ...payload }));
      if (payload.partner) {
        setPartner(payload.partner);
        setConnStatus('connecting');
        setupPeerConnection(socket, Boolean(payload.initiator));
      }
    };

    const onOffer = async ({ sdp }) => {
      if (!pcRef.current) {
        await setupPeerConnection(socket, false);
      }
      const pc = pcRef.current;
      if (!pc) return;

      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const candidate of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc_answer', { roomId, sdp: answer });
    };

    const onAnswer = async ({ sdp }) => {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const candidate of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingCandidatesRef.current = [];
    };

    const onIceCandidate = async ({ candidate }) => {
      const pc = pcRef.current;
      if (pc && pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onPartnerMuted = () => setPartnerMuted(true);
    const onPartnerUnmuted = () => setPartnerMuted(false);

    const onPeerLeft = () => {
      setConnStatus('ended');
      setPartner(null);
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };

    socket.on('room_joined', onRoomJoined);
    socket.on('webrtc_offer', onOffer);
    socket.on('webrtc_answer', onAnswer);
    socket.on('webrtc_ice_candidate', onIceCandidate);
    socket.on('participant_muted', onPartnerMuted);
    socket.on('participant_unmuted', onPartnerUnmuted);
    socket.on('room_left', onPeerLeft);
    socket.on('room_ended', onPeerLeft);
    socket.on('participant_disconnected', onPeerLeft);

    return () => {
      socket.off('room_joined', onRoomJoined);
      socket.off('webrtc_offer', onOffer);
      socket.off('webrtc_answer', onAnswer);
      socket.off('webrtc_ice_candidate', onIceCandidate);
      socket.off('participant_muted', onPartnerMuted);
      socket.off('participant_unmuted', onPartnerUnmuted);
      socket.off('room_left', onPeerLeft);
      socket.off('room_ended', onPeerLeft);
      socket.off('participant_disconnected', onPeerLeft);

      if (!hasCleanedUpRef.current) {
        hasCleanedUpRef.current = true;
        socket.emit('room_left', { roomId });
        cleanupMediaAndRtc();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Connection stats polling
  useEffect(() => {
    const interval = setInterval(async () => {
      const pc = pcRef.current;
      if (!pc || pc.connectionState !== 'connected') return;
      try {
        const stats = await pc.getStats();
        stats.forEach((report) => {
          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            const rtt = report.currentRoundTripTime;
            if (typeof rtt === 'number') {
              setQuality(rtt < 0.15 ? 'Good' : rtt < 0.35 ? 'Fair' : 'Weak');
            }
          }
        });
      } catch {
        // ignore
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (processorRef.current) {
      processorRef.current.setMuted(next);
    }
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit(next ? 'participant_muted' : 'participant_unmuted', { roomId });
    }
  };

  const handleMicChange = async (newDeviceId) => {
    setSelectedMic(newDeviceId);
    if (!processorRef.current) return;
    try {
      processorRef.current.destroy();
      const proc = new VoiceProcessor();
      await proc.init(newDeviceId);
      proc.applySettings(voiceSettings);
      proc.setMuted(muted);
      processorRef.current = proc;
      setLocalAnalyser(proc.getAnalyser());

      const newTrack = proc.getOutputStream().getAudioTracks()[0];
      const sender = pcRef.current
        ?.getSenders()
        .find((s) => s.track?.kind === 'audio');
      if (sender && newTrack) {
        await sender.replaceTrack(newTrack);
      }
    } catch {
      setErrorMsg('Unable to switch microphone device.');
    }
  };

  const handleEndCall = (endForAll = false) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('room_left', { roomId, endForAll });
    }
    hasCleanedUpRef.current = true;
    cleanupMediaAndRtc();
    navigate('/start');
  };

  const handleFindAnother = () => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('room_left', { roomId });
    }
    hasCleanedUpRef.current = true;
    cleanupMediaAndRtc();
    navigate('/start');
  };

  const handleCopyCode = () => {
    if (!roomInfo?.inviteCode) return;
    navigator.clipboard.writeText(roomInfo.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSubmitReport = ({ reason, description, alsoBlock }) =>
    new Promise((resolve, reject) => {
      const socket = getSocket();
      if (!socket?.connected || !partner?.actorId) {
        reject(new Error('No active participant to report'));
        return;
      }
      socket.emit(
        'report_user',
        { roomId, reportedActorId: partner.actorId, reason, description },
        (ack) => {
          if (!ack?.ok) {
            reject(new Error(ack?.error || 'Failed to submit report'));
            return;
          }
          if (alsoBlock) {
            socket.emit(
              'block_user',
              { roomId, blockedActorId: partner.actorId },
              () => {
                handleEndCall(false);
                resolve();
              }
            );
          } else {
            resolve();
          }
        }
      );
    });

  const handleBlockAndLeave = () => {
    const socket = getSocket();
    if (socket?.connected && partner?.actorId) {
      socket.emit('block_user', { roomId, blockedActorId: partner.actorId }, () => {
        setReportOpen(false);
        handleEndCall(false);
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b editorial-border pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C66A45]">
            <span
              className={`h-2 w-2 rounded-full ${
                connStatus === 'connected'
                  ? 'bg-emerald-600'
                  : connStatus === 'ended'
                  ? 'bg-[#77736C]'
                  : 'bg-[#C66A45]'
              }`}
            />
            <span className="capitalize">{connStatus}</span>
            {roomInfo?.topic && <span>· {roomInfo.topic}</span>}
          </div>
          <h1 className="mt-1.5 font-editorial text-3xl text-[#242424]">
            {partner ? partner.displayName : 'Waiting for participant...'}
          </h1>
          {partner?.role && (
            <p className="text-xs text-[#77736C] capitalize">Role: {partner.role}</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded border editorial-border bg-white px-3 py-1.5 text-xs text-[#77736C]">
            <Wifi className="h-3.5 w-3.5 text-[#C66A45]" />
            <span>{connStatus === 'connected' ? `Quality: ${quality}` : connStatus}</span>
          </div>

          {partner && (
            <button
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded border editorial-border bg-white px-3 py-1.5 text-xs font-medium text-[#242424] hover:border-[#C66A45] hover:text-[#C66A45] transition-colors cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              Report / Block
            </button>
          )}
        </div>
      </div>

      {/* Private room invite code banner when waiting */}
      {roomInfo?.inviteCode && !partner && connStatus !== 'ended' && (
        <div className="mt-6 editorial-card-warm p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-[#C66A45]" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#242424]">
                Private Room Invitation Code
              </p>
              <p className="text-xs text-[#77736C]">
                Share this code with one person to let them join.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded border editorial-border bg-white px-4 py-2 font-mono text-base font-semibold tracking-widest text-[#242424]">
              {roomInfo.inviteCode}
            </span>
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded bg-[#222321] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#C66A45] transition-colors cursor-pointer"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mt-6 flex items-center gap-2 rounded border border-[#C66A45] bg-[#C66A45]/10 p-3.5 text-sm text-[#242424]">
          <AlertCircle className="h-4 w-4 text-[#C66A45]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Dual Audio Waveforms */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="editorial-card p-6">
          <div className="flex items-center justify-between text-xs text-[#77736C] mb-4">
            <span className="font-medium text-[#242424]">
              You ({actor?.displayName || 'Anonymous'})
            </span>
            <span>{muted ? 'Muted' : voiceSettings.enabled ? 'Modified Voice' : 'Original Voice'}</span>
          </div>
          <LiveWaveform
            analyser={localAnalyser}
            active={!muted}
            mode="bars"
            barCount={30}
            height={68}
            color="#242424"
          />
        </div>

        <div className="editorial-card p-6">
          <div className="flex items-center justify-between text-xs text-[#77736C] mb-4">
            <span className="font-medium text-[#242424]">
              {partner ? partner.displayName : 'Waiting for partner'}
            </span>
            <span>{partnerMuted ? 'Muted' : connStatus === 'connected' ? 'Live Audio' : connStatus}</span>
          </div>
          <LiveWaveform
            analyser={remoteAnalyser}
            active={connStatus === 'connected' && !partnerMuted}
            mode={connStatus === 'waiting' ? 'idle' : 'bars'}
            barCount={30}
            height={68}
            color="#C66A45"
          />
        </div>
      </div>

      {/* Primary Call Controls */}
      <div className="mt-8 editorial-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={toggleMute}
            className={`inline-flex items-center gap-2 rounded px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              muted
                ? 'bg-[#C66A45] text-white'
                : 'bg-[#222321] text-white hover:bg-[#363734]'
            }`}
          >
            {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {muted ? 'Unmute' : 'Mute'}
          </button>

          {devices.length > 0 && (
            <select
              value={selectedMic}
              onChange={(e) => handleMicChange(e.target.value)}
              className="max-w-[210px] rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-xs text-[#242424]"
              aria-label="Select microphone"
            >
              <option value="">Default Microphone</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Microphone ${d.deviceId.slice(0, 6)}`}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleFindAnother}
            className="inline-flex items-center gap-2 rounded border editorial-border bg-white px-4 py-2.5 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Find Another Person
          </button>

          <button
            onClick={() => handleEndCall(Boolean(roomInfo?.isCreator))}
            className="inline-flex items-center gap-2 rounded bg-[#C66A45] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#b25b38] transition-colors cursor-pointer"
          >
            <PhoneOff className="h-3.5 w-3.5" />
            End Call
          </button>
        </div>
      </div>

      {/* Ended notice */}
      {connStatus === 'ended' && (
        <div className="mt-6 editorial-card-warm p-6 text-center">
          <h2 className="font-editorial text-2xl text-[#242424]">
            The conversation has ended.
          </h2>
          <p className="mt-1 text-sm text-[#77736C]">
            You can switch roles, adjust your topics, or start a new conversation whenever you are ready.
          </p>
          <button
            onClick={handleFindAnother}
            className="mt-4 rounded bg-[#222321] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#C66A45] transition-colors cursor-pointer"
          >
            Return to Matchmaking
          </button>
        </div>
      )}

      {/* Real-time Voice Modification Controls */}
      <div className="mt-8">
        <VoiceModifierPanel
          enabled={voiceSettings.enabled}
          preset={voiceSettings.preset}
          intensity={voiceSettings.intensity}
          onChange={setVoiceSettings}
          externalProcessor={processorRef.current}
          preferredMicId={selectedMic}
        />
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        partnerName={partner?.displayName}
        isAnonymousUser={actor?.type === 'anon'}
        onSubmitReport={handleSubmitReport}
        onBlockAndLeave={handleBlockAndLeave}
      />
    </div>
  );
}
