// Runs on the browser's audio thread (not the React thread).
// Input : mic audio, usually 44.1k/48k Hz, floats between -1 and 1
// Output: 16 kHz, 16-bit integer PCM chunks (what speech engines want)
const TARGET_RATE = 16000
const CHUNK_SAMPLES = 1600 // 100 ms of audio at 16 kHz

class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.ratio = sampleRate / TARGET_RATE // e.g. 48000 / 16000 = 3
    this.acc = 0 // sum of input samples in the current window
    this.count = 0 // how many samples are in the window
    this.pos = 0 // position inside the window
    this.out = new Int16Array(CHUNK_SAMPLES)
    this.outLen = 0
  }

  process(inputs) {
    const channel = inputs[0][0]
    if (!channel) return true

    // 1) loudness for the level meter (RMS)
    let sum = 0
    for (let i = 0; i < channel.length; i++) sum += channel[i] * channel[i]
    this.port.postMessage({ type: 'level', value: Math.sqrt(sum / channel.length) })

    // 2) downsample: average each window of `ratio` samples into one output sample
    for (let i = 0; i < channel.length; i++) {
      this.acc += channel[i]
      this.count++
      this.pos += 1
      if (this.pos >= this.ratio) {
        this.pos -= this.ratio
        const avg = this.acc / this.count
        this.acc = 0
        this.count = 0

        // 3) float (-1..1) -> 16-bit integer (-32768..32767)
        const clamped = Math.max(-1, Math.min(1, avg))
        this.out[this.outLen++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff

        if (this.outLen === CHUNK_SAMPLES) {
          const chunk = this.out.slice().buffer
          this.port.postMessage({ type: 'pcm', buffer: chunk }, [chunk])
          this.outLen = 0
        }
      }
    }
    return true // keep the processor alive
  }
}

registerProcessor('pcm-processor', PCMProcessor)
