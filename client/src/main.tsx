import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { router } from '@/app/router';
import { Toaster } from '@/components/Toaster';
import { queryClient } from '@/lib/queryClient';
import { refreshSession } from '@/features/auth/session';
import './index.css';

// Recupera la sesión con la cookie del refresh token (si da 401, es un
// invitado). No bloquea el render: el menú es público.
void refreshSession();

const root = document.getElementById('root');
if (!root) throw new Error('No se encontro el elemento #root');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
