import { lazy } from 'react';

// Panel admin en su propio chunk (lazy): el cliente nunca lo descarga.
// Archivo aparte para que Fast Refresh funcione en router.tsx.
const admin = () => import('@/features/admin');

export const AdminLayout = lazy(() => admin().then((m) => ({ default: m.AdminLayout })));
export const DashboardPage = lazy(() => admin().then((m) => ({ default: m.DashboardPage })));
export const OrdersBoard = lazy(() => admin().then((m) => ({ default: m.OrdersBoard })));
export const ProductsPage = lazy(() => admin().then((m) => ({ default: m.ProductsPage })));
export const SettingsPage = lazy(() => admin().then((m) => ({ default: m.SettingsPage })));
export const ModifierGroupsPage = lazy(() =>
  admin().then((m) => ({ default: m.ModifierGroupsPage })),
);
