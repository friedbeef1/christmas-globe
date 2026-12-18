// Three original eight-bar pieces at 60 bpm. No recordings or audio downloads.
// Build a mono PCM WAV. The player can start at 0, 32 or 64 seconds.
module.exports = function winterPiano() {
  const rate = 16000
  const samples = new Float32Array(rate * 96)
  const tau = 2 * Math.PI
  function key(start, midi, gain, duration, bell = false) {
    if (!Number.isFinite(midi)) throw new Error("Invalid piano note")
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    const first = Math.round(start * rate)
    for (let i = 0; i < duration * rate && first + i < samples.length; i++) {
      const t = i / rate
      const phase = tau * frequency * t
      const tone = Math.sin(phase) + .18 * Math.sin(phase * 2.002) +
        (bell ? .13 : .04) * Math.sin(phase * 3.01) * Math.exp(-3 * t)
      const envelope = (1 - Math.exp(-85 * t)) * Math.exp(-3.8 * t / duration) *
        Math.min(1, (duration - t) * 8)
      samples[first + i] += tone * gain * envelope
    }
  }
  const chords = [
    [41, 57, 60, 64], [40, 55, 59, 64], [45, 55, 60, 64], [43, 53, 57, 62],
    [38, 53, 57, 60], [43, 55, 59, 62], [36, 55, 60, 64], [36, 52, 55, 62]
  ]
  const parts = [
    [[0,1,2,3,4,5,6,7], [72,76,79,74,72,71,67,64]],
    [[4,5,1,2,0,4,5,6], [69,71,76,72,69,65,67,72]],
    [[2,1,0,6,4,3,6,7], [76,71,69,67,65,62,64,67]]
  ]
  parts.forEach(([harmony, melody], part) => {
    harmony.forEach((index, bar) => {
      const chord = chords[index]
      const start = 32 * part + 4 * bar
      key(start, chord[0], .13, 4)
      for (let i = 1; i <= 3; i++) key(start + .1 * i, chord[i], .066, 3.6)
      key(start + .5, melody[bar], .102, 3, true)
      if (bar < 7) {
        key(start + 2, chord[2] + 12, .061, 2, true)
        if ((bar + part) % 2 === 0) key(start + 2.75, chord[3] + 12, .045, 2, true)
      }
    })
  })
  const wav = Buffer.alloc(44 + samples.length * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(wav.length - 44, 40)
  samples.forEach((v, i) => wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2))
  return wav
}
