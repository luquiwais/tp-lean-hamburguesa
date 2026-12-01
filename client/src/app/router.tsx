import { createBrowserRouter, Navigate } from 'react-router';
import { MenuPage } from '@/features/menu/MenuPage';
import { ProductCustomizer } from '@/features/product-customizer/ProductCustomizer';
import { CartSheet } from '@/features/cart/CartSheet';
import { AuthDialog } from '@/features/auth/AuthDialog';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { CheckoutPage } from '@/features/checkout/CheckoutPage';
import { MyOrdersPage } from '@/features/orders/MyOrdersPage';
import { OrderPage } from '@/features/orders/OrderPage';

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
  { path: '*', element: <Navigate to="/" replace /> },
]);
