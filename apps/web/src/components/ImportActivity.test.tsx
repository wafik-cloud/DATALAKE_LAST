import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ImportActivity, inMonth } from './ImportActivity';

const job = { id: '1', status: 'RUNNING', exportType: 'points', dateFrom: '2025-04-30 18:00:00', dateTo: '2025-05-01 00:00:00' };

it('shows a partial import only in the month being processed', () => {
  expect(inMonth(job, '2025-04')).toBe(true);
  expect(inMonth(job, '2025-05')).toBe(false);
  expect(inMonth({ ...job, dateTo: '2025-05-01' }, '2025-05')).toBe(true);
  expect(inMonth({ ...job, dateTo: '2025-05-01 01:00:00' }, '2025-05')).toBe(true);
  expect(inMonth(job, '2024-04')).toBe(false);
});

it('distinguishes in-flight, completed and empty responses from daily coverage', () => {
  const html = renderToStaticMarkup(<ImportActivity activity={{ active: [job], time: '10:00:00',
    success: { ...job, status: 'SUCCESS', rowCount: 27 },
    failure: { ...job, status: 'FAILED', errorMessage: 'Réponse vide' },
  }} />);
  expect(html).toContain('En cours');
  expect(html).toContain('30/04/2025 à 18:00');
  expect(html).toContain('27 lignes');
  expect(html).toContain('Réponse vide de PDS');
  expect(html).toContain('24 h');
});
