import type { JSX } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'

export function Layout(): JSX.Element {
  const { itemCount } = useCart()

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-gradient-to-r from-leaf-600 to-emerald-600 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-xl font-semibold"
            data-testid="brand-link"
          >
            <span aria-hidden="true">🌿</span>
            GreenLeaf Grocers
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link to="/" className="hover:underline" data-testid="nav-catalog">
              Catalog
            </Link>
            <Link
              to="/cart"
              className="flex items-center gap-1 hover:underline"
              data-testid="nav-cart"
            >
              <span aria-hidden="true">🛒</span>
              Cart
              <span
                className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full bg-white text-leaf-700 text-xs font-bold"
                data-testid="nav-cart-count"
              >
                {itemCount}
              </span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-leaf-100 bg-white text-sm text-stone-600">
        <div className="max-w-6xl mx-auto px-4 py-4 text-center">
          GreenLeaf Grocers · Fresh, eco-friendly groceries
        </div>
      </footer>
    </div>
  )
}
