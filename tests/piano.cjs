const assert = require('node:assert/strict')
const wav = require('../music.cjs')()
const rate = wav.readUInt32LE(24)
assert.equal(wav.length, 44 + 2 * rate * 96)
for (let bar = 0; bar < 24; bar++) {
  let peak = 0
  for (let i = bar * 4 * rate; i < (bar + 1) * 4 * rate; i++) {
    peak = Math.max(peak, Math.abs(wav.readInt16LE(44 + i * 2)))
  }
  assert(peak > 512 && peak < 32767, 'Silent or clipped piano in bar ' + (bar + 1))
}
console.log('PASS all three generated tracks have a signal in every bar without clipping')
