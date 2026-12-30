import type { JSX } from 'react'
import { Link } from 'react-router-dom'

export default function NotFound(): JSX.Element {
  return (
    <section className="text-center py-16" data-testid="notfound-section">
      <h1 className="text-3xl font-bold text-stone-800">Page not found</h1>
      <p className="text-stone-600 mt-2">The page you were looking for does not exist.</p>
      <Link
        to="/"
        className="inline-block mt-6 px-4 py-2 rounded-lg bg-leaf-600 text-white font-medium hover:bg-leaf-700"
        data-testid="notfound-home-cta"
      >
        Back to Catalog
      </Link>
    </section>
  )
}
