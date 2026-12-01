import { Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { Loader2 } from 'lucide-react';
import { MenuPage } from '@/features/menu/MenuPage';
import { ProductCustomizer } from '@/features/product-customizer/ProductCustomizer';
import { CartSheet } from '@/features/cart/CartSheet';
import { AuthDialog } from '@/features/auth/AuthDialog';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { CheckoutPage } from '@/features/checkout/CheckoutPage';
import { MyOrdersPage } from '@/features/orders/MyOrdersPage';
import { OrderPage } from '@/features/orders/OrderPage';
import {
  AdminLayout,
  DashboardPage,
  ModifierGroupsPage,
  OrdersBoard,
  ProductsPage,
  SettingsPage,
} from './lazyAdmin';

const adminFallback = (
  <div className="grid min-h-dvh place-items-center bg-bone" aria-busy="true">
    <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
    <span className="sr-only">Cargando el panel</span>
  </div>
);

// El personalizador, el carrito y el login son hijas del menú: se abren
// encima (modal / drawer), tienen URL propia y el "atrás" del navegador los cierra.
// Checkout y pedidos son páginas propias y piden sesión.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <MenuPage />,
    children: [
      { path: 'menu/:slug', element: <ProductCustomizer /> },
      { path: 'carrito', element: <CartSheet /> },
      { path: 'ingresar', element: <AuthDialog /> },
    ],
  },
  {
    path: '/checkout',
    element: (
      <RequireAuth>
        <CheckoutPage />
      </RequireAuth>
    ),
  },
  {
    path: '/pedidos',
    element: (
      <RequireAuth>
        <MyOrdersPage />
      </RequireAuth>
    ),
  },
  {
    path: '/pedidos/:id',
    element: (
      <RequireAuth>
        <OrderPage />
      </RequireAuth>
    ),
  },
  {
    path: '/admin',
    element: (
      <RequireAuth role="admin">
        <Suspense fallback={adminFallback}>
          <AdminLayout />
        </Suspense>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'pedidos', element: <OrdersBoard /> },
      { path: 'productos', element: <ProductsPage /> },
      { path: 'opciones', element: <ModifierGroupsPage /> },
      { path: 'local', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
