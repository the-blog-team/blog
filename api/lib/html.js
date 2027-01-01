const { marked } = require('marked')

// A post is written in Markdown, and read in HTML.
const toHtml = (body) => marked.parse(body)

module.exports = { toHtml }
