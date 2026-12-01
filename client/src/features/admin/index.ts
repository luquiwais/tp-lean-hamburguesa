// Punto de entrada del panel admin. El router lo importa con lazy(): Vite lo
// separa en su propio chunk y el cliente nunca lo descarga.
export { AdminLayout } from './AdminLayout';
export { DashboardPage } from './DashboardPage';
export { OrdersBoard } from './OrdersBoard';
export { ProductsPage } from './ProductsPage';
export { SettingsPage } from './SettingsPage';
export { ModifierGroupsPage } from './ModifierGroupsPage';
