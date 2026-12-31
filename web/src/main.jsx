import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

function Blog() {
  const [posts, setPosts] = useState([])
  const [flags, setFlags] = useState({})
  useEffect(() => {
    fetch('/api/posts')
      .then((res) => res.json())
      .then(setPosts)
    fetch('/api/flags')
      .then((res) => res.json())
      .then(setFlags)
  }, [])
  return (
    <main>
      <h1>The blog</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>
            {p.title}
            {flags['reading-time'] && <small> {p.minutes} min read</small>}
          </li>
        ))}
      </ul>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Blog />)
