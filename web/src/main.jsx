import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

function Blog() {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  useEffect(() => {
    fetch(`/api/posts?page=${page}`)
      .then((res) => res.json())
      .then(setPosts)
  }, [page])
  return (
    <main>
      <h1>The blog</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>
            {p.title} <small>{p.minutes} min read</small>
          </li>
        ))}
      </ul>
      {page > 1 && <button onClick={() => setPage(page - 1)}>Newer posts</button>}
      <button onClick={() => setPage(page + 1)}>Older posts</button>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Blog />)
