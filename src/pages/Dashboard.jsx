import React from 'react';
import { useData } from '../context/DataContext';
import { StatCard, Card, Badge, ProgressBar } from '../components/ui';
import { STATUS_COLORS, TURNO_COLORS, getSemanaKey, semanaLabel } from '../utils/dateUtils';
import './Dashboard.css';

export default function Dashboard({ onNavigate }) {
  const { turmas, cronogramas, professores, usuario } = useData();

  const semanaAtual = getSemanaKey();
  const cronSemana  = cronogramas.filter(c => c.semana === semanaAtual);

  const turmasAtivas    = turmas.filter(t => t.status === 'em andamento');
  const totalEncontros  = cronogramas.reduce((s, c) => s + (c.encontros?.length || 0), 0);
  const realizados      = cronogramas.reduce((s, c) => s + (c.encontros?.filter(e => e.realizado)?.length || 0), 0);
  const encontrosSemana = cronSemana.reduce((s, c) => s + (c.encontros?.length || 0), 0);

  // Se professor, filtra turmas com cronogramas que tenham o professor
  const turmasVisiveis = usuario?.perfil === 'aluno'
    ? turmas.filter(t => t.id === usuario.turmaId)
    : turmasAtivas;

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">{semanaLabel(semanaAtual)}</p>
        </div>
      </div>

      <div className="dashboard__stats">
        <StatCard label="Turmas Ativas"    value={turmasAtivas.length} color="accent"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} />
        <StatCard label="Encontros Semana" value={encontrosSemana} color="blue"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>} />
        <StatCard label="Total Realizados"  value={realizados}       color="green"
          sub={totalEncontros > 0 ? `de ${totalEncontros} planejados` : undefined}
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>} />
        <StatCard label="Professores"       value={professores.length} color="purple"
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>} />
      </div>

      <div className="dashboard__body">
        <div className="dashboard__main">
          <div className="section-header">
            <h2 className="section-title">Turmas</h2>
            {(usuario?.perfil === 'coordenacao' || usuario?.perfil === 'gestao') && (
              <button className="link-btn" onClick={() => onNavigate('turmas')}>Ver todas →</button>
            )}
          </div>
          <div className="dashboard__turmas">
            {turmasVisiveis.length === 0 && (
              <p style={{color:'var(--text3)', fontSize:14}}>Nenhuma turma encontrada.</p>
            )}
            {turmasVisiveis.map(t => {
              const crons = cronogramas.filter(c => c.turmaId === t.id);
              const total = crons.reduce((s, c) => s + (c.encontros?.length || 0), 0);
              const real  = crons.reduce((s, c) => s + (c.encontros?.filter(e => e.realizado)?.length || 0), 0);
              const maxEncontros = Math.round((t.cargaHoraria || 180) / 1.5);
              return (
                <Card key={t.id} className="turma-card" onClick={() => onNavigate('cronograma')}>
                  <div className="turma-card__header">
                    <span className="turma-card__nome">{t.nome}</span>
                    <Badge color={STATUS_COLORS[t.status] || 'gray'}>{t.status}</Badge>
                  </div>
                  <div className="turma-card__meta">
                    <Badge color={TURNO_COLORS[t.turno] || 'gray'} size="sm">{t.turno}</Badge>
                    <span className="turma-card__ch">{t.cargaHoraria}h</span>
                  </div>
                  <div className="turma-card__progress-row">
                    <span className="turma-card__progress-label">{real} / {maxEncontros} encontros</span>
                    <span className="turma-card__progress-pct">
                      {maxEncontros > 0 ? Math.round((real/maxEncontros)*100) : 0}%
                    </span>
                  </div>
                  <ProgressBar value={real} max={maxEncontros} color={STATUS_COLORS[t.status] === 'green' ? 'green' : 'accent'} />
                </Card>
              );
            })}
          </div>
        </div>

        <div className="dashboard__side">
          <div className="section-header">
            <h2 className="section-title">Esta Semana</h2>
            <button className="link-btn" onClick={() => onNavigate('cronograma')}>Ver cronograma →</button>
          </div>
          {cronSemana.length === 0 ? (
            <Card>
              <p style={{color:'var(--text3)', fontSize:14, textAlign:'center', padding:'20px 0'}}>
                Nenhum cronograma lançado para esta semana.
              </p>
            </Card>
          ) : (
            <div className="dashboard__semana-list">
              {cronSemana.map(c => {
                const turma = turmas.find(t => t.id === c.turmaId);
                if (!turma) return null;
                const real  = c.encontros?.filter(e => e.realizado)?.length || 0;
                const total = c.encontros?.length || 0;
                return (
                  <div key={c.id} className="semana-item">
                    <div className="semana-item__nome">{turma.nome}</div>
                    <div className="semana-item__enc">
                      <span className="semana-item__real">{real}</span>
                      <span className="semana-item__sep">/</span>
                      <span className="semana-item__total">{total}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
