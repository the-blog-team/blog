const crypto = require('crypto')

// A number from 0 to 99 for this reader and this flag: always the same one, and another one for another flag.
function place(flag, reader) {
  return crypto.createHash('sha256').update(`${flag}:${reader}`).digest().readUInt32BE(0) % 100
}

// At 20 percent the flag is on for the places 0 to 19. Going up to 50 adds readers and takes it from nobody.
function isOn(flag, percent, reader) {
  return place(flag, reader) < percent
}

module.exports = { place, isOn }
