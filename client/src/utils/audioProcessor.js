/**
 * Web Audio API voice processing graph.
 * Captures mic stream -> optional AudioWorklet pitch shifter + gentle tone filter
 * -> MediaStreamAudioDestinationNode (sent over WebRTC).
 */

export const VOICE_PRESETS = {
  warm_lower: {
    label: 'Warm & Lower',
    description: 'Subtly deepens pitch with a warm low-mid presence.',
    baseShift: -0.11, // at 100% intensity -> 0.89x pitch
    filterFreq: 3200,
  },
  clear_higher: {
    label: 'Light & Clear',
    description: 'Subtly lifts pitch while keeping speech crisp.',
    baseShift: 0.11, // at 100% intensity -> 1.11x pitch
    filterFreq: 5200,
  },
  soft_radio: {
    label: 'Soft Studio',
    description: 'Gentle studio warmth with minimal pitch shift.',
    baseShift: -0.05,
    filterFreq: 2800,
  },
};

export function computePitchRatio(enabled, presetKey, intensity) {
  if (!enabled) return 1.0;
  const preset = VOICE_PRESETS[presetKey] || VOICE_PRESETS.warm_lower;
  const norm = Math.max(0, Math.min(100, Number(intensity) || 0)) / 100;
  return Number((1.0 + preset.baseShift * norm).toFixed(3));
}

export class VoiceProcessor {
  constructor() {
    this.ctx = null;
    this.rawStream = null;
    this.source = null;
    this.workletNode = null;
    this.filterNode = null;
    this.compressorNode = null;
    this.muteGain = null;
    this.analyser = null;
    this.destination = null;
    this.previewGain = null;
    this.workletReady = false;
    this.muted = false;
    this.config = {
      enabled: false,
      preset: 'warm_lower',
      intensity: 35,
    };
  }

  async init(deviceId = '') {
    const audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    };

    this.rawStream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: false,
    });

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.source = this.ctx.createMediaStreamSource(this.rawStream);
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = 18000;

    this.compressorNode = this.ctx.createDynamicsCompressor();
    this.compressorNode.threshold.value = -20;
    this.compressorNode.ratio.value = 3;

    this.muteGain = this.ctx.createGain();
    this.muteGain.gain.value = this.muted ? 0 : 1;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.75;

    this.destination = this.ctx.createMediaStreamDestination();

    this.previewGain = this.ctx.createGain();
    this.previewGain.gain.value = 0;
    this.previewGain.connect(this.ctx.destination);

    try {
      await this.ctx.audioWorklet.addModule('/worklets/pitch-shifter-processor.js');
      this.workletNode = new AudioWorkletNode(this.ctx, 'pitch-shifter-processor');
      this.workletReady = true;

      this.source
        .connect(this.workletNode)
        .connect(this.filterNode)
        .connect(this.compressorNode)
        .connect(this.muteGain);
    } catch {
      this.workletReady = false;
      this.source
        .connect(this.filterNode)
        .connect(this.compressorNode)
        .connect(this.muteGain);
    }

    this.muteGain.connect(this.analyser);
    this.muteGain.connect(this.destination);
    this.muteGain.connect(this.previewGain);

    this.applySettings(this.config);
    return this.getOutputStream();
  }

  getOutputStream() {
    if (this.destination?.stream) {
      return this.destination.stream;
    }
    return this.rawStream;
  }

  getAnalyser() {
    return this.analyser;
  }

  applySettings({ enabled, preset, intensity }) {
    this.config = {
      enabled: Boolean(enabled),
      preset: preset || this.config.preset,
      intensity: intensity ?? this.config.intensity,
    };

    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const ratio = computePitchRatio(this.config.enabled, this.config.preset, this.config.intensity);
    if (this.workletNode) {
      const pitchParam = this.workletNode.parameters.get('pitchRatio');
      const bypassParam = this.workletNode.parameters.get('bypass');
      if (pitchParam) pitchParam.setValueAtTime(ratio, this.ctx.currentTime);
      if (bypassParam) bypassParam.setValueAtTime(this.config.enabled ? 0 : 1, this.ctx.currentTime);
    }

    if (this.filterNode) {
      const presetObj = VOICE_PRESETS[this.config.preset] || VOICE_PRESETS.warm_lower;
      const freq = this.config.enabled ? presetObj.filterFreq : 18000;
      this.filterNode.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muteGain && this.ctx) {
      this.muteGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.02);
    }
    if (this.rawStream) {
      for (const track of this.rawStream.getAudioTracks()) {
        track.enabled = !this.muted;
      }
    }
  }

  setPreview(active) {
    if (this.previewGain && this.ctx) {
      this.previewGain.gain.setTargetAtTime(active ? 0.75 : 0, this.ctx.currentTime, 0.03);
    }
  }

  destroy() {
    this.setPreview(false);
    if (this.rawStream) {
      for (const track of this.rawStream.getAudioTracks()) {
        track.stop();
      }
      this.rawStream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.workletNode = null;
  }
}
