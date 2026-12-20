import { useEffect, useState } from 'react';
import { adminApi } from '../api/client';

export interface ImportJob {
  id: string;
  exportType: string;
  dateFrom: string;
  dateTo: string;
  status: string;
  rowCount?: number;
  errorMessage?: string;
}

export function inMonth(job: ImportJob, month: string) {
  const start = month + '-01';
  const next = new Date(Date.parse(start + 'T00:00:00Z') + 32 * 86400000).toISOString().slice(0, 7) + '-01';
  // Date-only ends are inclusive. Timestamp ends are exclusive.
  const end = job.dateTo.length === 10 ? job.dateTo + ' 23:59:59' : job.dateTo.replace('T', ' ');
  return job.dateFrom < next && end > start + ' 00:00:00';
}

function period(job: ImportJob) {
  function format(value: string) {
    const date = value.slice(0, 10).split('-').reverse().join('/');
    return value.length > 10 ? date + ' à ' + value.slice(11, 16) : date;
  }
  return (job.exportType === 'points' ? 'Points GPS' : 'Trajets') + ' · ' +
    format(job.dateFrom) + ' → ' + format(job.dateTo);
}

interface Activity {
  active: ImportJob[];
  success?: ImportJob;
  failure?: ImportJob;
  time: string;
}

export function useImportActivity(enabled: boolean) {
  const [activity, setActivity] = useState<Activity | null>(null);
  useEffect(() => {
    let disposed = false;
    let busy = false;
    setActivity(null);
    if (!enabled) return;
    async function update() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const [running, success, failed] = await Promise.all([
          adminApi.pelagicJobs({ status: 'RUNNING', pageSize: 100 }),
          adminApi.pelagicJobs({ status: 'SUCCESS', pageSize: 1 }),
          adminApi.pelagicJobs({ status: 'FAILED', pageSize: 1 }),
        ]);
        if (!disposed) setActivity({
          active: running.data.items, success: success.data.items[0], failure: failed.data.items[0],
          time: new Date().toLocaleTimeString('fr-FR'),
        });
      } catch {
        if (!disposed) setActivity(null);
      } finally { busy = false; }
    }
    void update();
    const timer = window.setInterval(update, 10000);
    document.addEventListener('visibilitychange', update);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [enabled]);
  return enabled ? activity : null;
}

export function ImportActivity({ activity }: { activity: Activity }) {
  const { active, success, failure, time } = activity;
  return (
    <section className="import-activity" aria-label="Suivi des imports">
      <header><strong>Activité du serveur · toutes les années</strong><small>Vérifié à {time}</small></header>
      {active.length ? active.map(job => <div key={job.id}><b>En cours</b> {period(job)}</div>)
        : <div>Aucun import en cours.</div>}
      {success && <div><b>Dernier lot réussi</b> {period(success)}
        {success.rowCount != null && ' · ' + success.rowCount.toLocaleString('fr-FR') + ' lignes'}</div>}
      {failure && <div><b>Dernière tentative en échec</b> {period(failure)}
        {failure.errorMessage === 'Réponse vide' ? ' · Réponse vide de PDS' :
          /timeout/i.test(failure.errorMessage || '') ? ' · Délai dépassé' : ''}</div>}
      <small>Le compteur de jours augmente une fois les trajets et les points GPS disponibles sur 24 h.</small>
    </section>
  );
}
