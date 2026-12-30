// Collects a tenth of a second of sound at a time and hands it over as 16-bit numbers. Used by components/interview/HostRoom.tsx.
class InterviewAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Int16Array(Math.round(sampleRate / 10));
    this.filled = 0;
  }

  process([input]) {
    const channel = input[0];
    if (!channel) return true;
    for (const x of channel) {
      this.samples[this.filled++] = Math.max(-1, Math.min(1, x)) * 32767;
      if (this.filled === this.samples.length) {
        this.port.postMessage(this.samples.buffer.slice(0));
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("interview-audio", InterviewAudio);
