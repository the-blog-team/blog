// The first words of a text, for the list of posts.
function firstWords(text, count = 8) {
  const words = text.trim().split(/\s+/)
  if (words.length <= count) return words.join(' ')
  return words.slice(0, count).join(' ') + '…'
}

module.exports = { firstWords }
