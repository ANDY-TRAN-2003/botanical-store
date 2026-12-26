import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Routes, Route } from 'react-router-dom'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/vietnamese-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/vietnamese-600.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/vietnamese-700.css'
import '@fontsource/manrope/latin-800.css'
import '@fontsource/manrope/vietnamese-800.css'
import './index.css'
import { StoreProvider } from './lib/store'
import { DataProvider } from './lib/data'
import { AuthProvider } from './lib/auth'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import { Wishlist, Login, Register, Tracking, OrderSuccess } from './pages/Account'
import { About, Contact, Blog, Article, Privacy, Terms, Shipping, NotFound } from './pages/Content'

const Admin = lazy(() => import('./admin/Admin'))
const Router = import.meta.env.MODE === 'single' ? HashRouter : BrowserRouter
const routes = { 'cua-hang': <Shop />, 'danh-muc/:slug': <Shop />, 'san-pham/:slug': <Product />, 'gio-hang': <Cart />, 'thanh-toan': <Checkout />, 'dat-hang-thanh-cong': <OrderSuccess />, 'tra-cuu': <Tracking />, 'gioi-thieu': <About />, 'lien-he': <Contact />, 'cam-nang': <Blog />, 'cam-nang/:slug': <Article />, 'tai-khoan': <Login />, 'dang-ky': <Register />, 'yeu-thich': <Wishlist />, 'bao-mat': <Privacy />, 'dieu-khoan': <Terms />, 'giao-hang-doi-tra': <Shipping />, '*': <NotFound /> }

createRoot(document.getElementById('root')).render(
  <AuthProvider><DataProvider><StoreProvider><Router><Routes>
    <Route path="quan-tri/*" element={<Suspense fallback={<p className="p-10">Đang tải…</p>}><Admin /></Suspense>} />
    <Route element={<Layout />}>
      <Route index element={<Home />} />
      {Object.entries(routes).map(([path, el]) => <Route key={path} path={path} element={el} />)}
    </Route>
  </Routes></Router></StoreProvider></DataProvider></AuthProvider>,
)
