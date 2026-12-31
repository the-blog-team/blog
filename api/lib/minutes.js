// Minutes to read a text, at 200 words a minute, and never less than one.
function minutesToRead(text) {
  const words = text.trim().split(/\s+/).length
  return Math.max(1, Math.ceil(words / 100))
}

module.exports = { minutesToRead }
