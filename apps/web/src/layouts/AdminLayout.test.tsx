import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import AdminLayout from './AdminLayout';

vi.mock('../api/client', () => ({ portal: true, api: {} }));
vi.mock('../lib/auth', () => ({
  screenPermissions: { '/admin': 'dashboard' },
  useAuth: () => ({ user: { name: 'Test', isAdmin: false }, can: () => true }),
}));

it('Quitter revient au portail sans déconnexion ni gestion locale du mot de passe', () => {
  const html = renderToStaticMarkup(<MemoryRouter><AdminLayout /></MemoryRouter>);
  expect(html).toMatch(/<a [^>]*href="\/"[^>]*>.*?Quitter<\/a>/);
  expect(html).not.toMatch(/Déconnexion|Mot de passe|Mon compte|\/admin\/(account|access)/);
  expect(html).toContain('Tableau de bord');
});
