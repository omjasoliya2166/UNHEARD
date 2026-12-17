/**
 * Genuine real-time pitch-shifting AudioWorkletProcessor using dual-head
 * Hann-windowed circular delay-line modulation (overlap-add).
 * Designed for subtle, natural-sounding speech pitch shifts (0.85x - 1.18x).
 */
class PitchShifterProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      {
        name: 'pitchRatio',
        defaultValue: 1.0,
        minValue: 0.75,
        maxValue: 1.35,
        automationRate: 'k-rate',
      },
      {
        name: 'bypass',
        defaultValue: 0,
        minValue: 0,
        maxValue: 1,
        automationRate: 'k-rate',
      },
    ];
  }

  constructor() {
    super();
    this.bufferSize = 4096;
    this.windowSize = 2048;
    this.buffer = new Float32Array(this.bufferSize);
    this.writeIndex = 0;
    this.phase = 0;
  }

  readInterpolated(index) {
    const wrapped = ((index % this.bufferSize) + this.bufferSize) % this.bufferSize;
    const i0 = Math.floor(wrapped);
    const i1 = (i0 + 1) % this.bufferSize;
    const frac = wrapped - i0;
    return this.buffer[i0] * (1 - frac) + this.buffer[i1] * frac;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (!output) return true;

    if (!input) {
      output.fill(0);
      return true;
    }

    const pitchRatio = parameters.pitchRatio[0];
    const bypass = parameters.bypass[0] >= 0.5;

    if (bypass || Math.abs(pitchRatio - 1.0) < 0.005) {
      output.set(input);
      for (let i = 0; i < input.length; i += 1) {
        this.buffer[this.writeIndex] = input[i];
        this.writeIndex = (this.writeIndex + 1) % this.bufferSize;
      }
      return true;
    }

    const delayRate = (1.0 - pitchRatio) / this.windowSize;

    for (let i = 0; i < input.length; i += 1) {
      this.buffer[this.writeIndex] = input[i];

      this.phase += delayRate;
      if (this.phase >= 1.0) this.phase -= 1.0;
      if (this.phase < 0.0) this.phase += 1.0;

      const phaseA = this.phase;
      const phaseB = (this.phase + 0.5) % 1.0;

      const delayA = phaseA * this.windowSize;
      const delayB = phaseB * this.windowSize;

      // Hann-like triangular/raised-cosine crossfade weights summing to 1
      const gainA = 0.5 * (1.0 - Math.cos(2.0 * Math.PI * phaseA));
      const gainB = 0.5 * (1.0 - Math.cos(2.0 * Math.PI * phaseB));

      const sampleA = this.readInterpolated(this.writeIndex - delayA);
      const sampleB = this.readInterpolated(this.writeIndex - delayB);

      output[i] = sampleA * gainA + sampleB * gainB;
      this.writeIndex = (this.writeIndex + 1) % this.bufferSize;
    }

    return true;
  }
}

registerProcessor('pitch-shifter-processor', PitchShifterProcessor);
