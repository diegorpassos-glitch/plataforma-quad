import React, { useState, useMemo, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { Badge, Empty } from '../components/ui';
import { STATUS_COLORS, TURNO_COLORS, semanaLabel } from '../utils/dateUtils';
import './Acompanhamento.css';

// ── Helpers ──────────────────────────────────────────────────────────────────
function pct(real, total) {
  if (!total) return 0;
  return Math.min(100, Math.round((real / total) * 100));
}
function pctColor(p) {
  return p >= 100 ? 'green' : p >= 70 ? 'blue' : p >= 40 ? 'yellow' : 'red';
}
function pctLabel(p) {
  return p >= 100 ? 'Concluído' : p >= 70 ? 'Avançado' : p >= 40 ? 'Em progresso' : 'Atrasado';
}

// Barra de progresso com rótulo %
function BarraProgresso({ value, max, color, showPct = true }) {
  const p = pct(value, max);
  return (
    <div className="barra-wrap">
      <div className="barra-track">
        <div className={`barra-fill barra-fill--${color || pctColor(p)}`}
          style={{ width: `${p}%` }} />
      </div>
      {showPct && <span className={`barra-pct barra-pct--${color || pctColor(p)}`}>{p}%</span>}
    </div>
  );
}

// Anel circular de progresso (mini)
function MiniRing({ value, max, color }) {
  const p   = pct(value, max);
  const r   = 18;
  const c   = 2 * Math.PI * r;
  const off = c - (p / 100) * c;
  const cl  = color || pctColor(p);
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" className="mini-ring">
      <circle cx="23" cy="23" r={r} fill="none" stroke="var(--bd)" strokeWidth="4" />
      <circle cx="23" cy="23" r={r} fill="none"
        stroke={`var(--${cl === 'blue' ? 'qb' : cl === 'green' ? 'green' : cl === 'yellow' ? 'yellow' : 'red'})`}
        strokeWidth="4" strokeDasharray={c} strokeDashoffset={off}
        strokeLinecap="round"
        transform="rotate(-90 23 23)" />
      <text x="23" y="27" textAnchor="middle" fontSize="10" fontWeight="700"
        fill={`var(--${cl === 'blue' ? 'qm' : cl === 'green' ? 'green' : cl === 'yellow' ? 'yellow' : 'red'})`}>
        {p}%
      </text>
    </svg>
  );
}

// ── Hook: dados calculados de uma turma ──────────────────────────────────────
function useTurmaStats(turma, cronogramas, vinculos, disciplinaNichos) {
  return useMemo(() => {
    if (!turma) return null;

    const todosEncs = cronogramas
      .filter(c => c.turmaId === turma.id)
      .flatMap(c => c.encontros || []);

    const realizados = todosEncs.filter(e => e.realizado);
    const maxEncs    = Math.round((turma.cargaHoraria || 180) / 1.5);

    // Disciplinas via vínculos
    const discsVinc = [...new Set(vinculos.filter(v => v.turmaId === turma.id).map(v => v.disciplina))].sort();

    // Stats por disciplina
    const porDisc = discsVinc.map(disciplina => {
      const encsDisc     = todosEncs.filter(e => e.disciplina === disciplina);
      const realDisc     = encsDisc.filter(e => e.realizado);
      const plano        = disciplinaNichos.find(d => d.disciplina === disciplina && d.nichoId === turma.nichoId);
      const aulasPrev    = plano?.assuntos || []; // [{titulo, descricao}]
      const planTotal    = aulasPrev.length; // total de aulas planejadas

      // Aulas dadas (encontros realizados que têm assunto/aula registrada)
      const aulasDadas = [...new Set(realDisc.filter(e => e.assunto).map(e => e.assunto))];
      const aulasOK    = aulasDadas.filter(a => aulasPrev.some(p => p.titulo === a));
      const aulasExtra = aulasDadas.filter(a => !aulasPrev.some(p => p.titulo === a));
      const aulasPend  = aulasPrev.filter(p => !aulasDadas.includes(p.titulo));

      // Aderência: aulas realizadas que constam no plano / total com aula registrada
      const comAula   = realDisc.filter(e => e.assunto).length;
      const noPlano   = realDisc.filter(e => e.assunto && aulasPrev.some(a => a.titulo === e.assunto)).length;
      const aderencia = comAula > 0 ? pct(noPlano, comAula) : null;

      // Professor vinculado
      const vinc = vinculos.find(v => v.turmaId === turma.id && v.disciplina === disciplina);

      return {
        disciplina, professorId: vinc?.professorId,
        total: encsDisc.length, realizados: realDisc.length,
        planTotal, assuntosPrevistos: aulasPrev.length,
        assuntosDados: aulasDadas.length, assuntosOK: aulasOK.length,
        assuntosExtra: aulasExtra.length,
        assuntosPend: aulasPend, assuntosDadosLista: aulasDadas,
        aderencia,
      };
    });

    // Stats por semana
    const porSemana = cronogramas
      .filter(c => c.turmaId === turma.id && c.encontros?.length > 0)
      .sort((a, b) => a.semana.localeCompare(b.semana))
      .map(c => {
        const real  = c.encontros.filter(e => e.realizado).length;
        const total = c.encontros.length;
        const discsNaSemana = [...new Set(c.encontros.map(e => e.disciplina).filter(Boolean))];
        const assuntosNaSemana = [...new Set(c.encontros.filter(e => e.realizado && e.assunto).map(e => e.assunto))];
        return { semana: c.semana, total, realizados: real, discs: discsNaSemana, assuntos: assuntosNaSemana };
      });

    // Totais gerais
    const totalAulasPrev  = porDisc.reduce((s, d) => s + d.assuntosPrevistos, 0);
    const totalAulasDadas = porDisc.reduce((s, d) => s + d.assuntosDados, 0);
    const totalAulasPend  = porDisc.reduce((s, d) => s + d.assuntosPend.length, 0);
    const comAder = porDisc.filter(d => d.aderencia !== null);
    const aderenciaMedia = comAder.length > 0
      ? Math.round(comAder.reduce((s, d) => s + d.aderencia, 0) / comAder.length)
      : null;

    return {
      maxEncs, totalEncs: todosEncs.length,
      realizados: realizados.length,
      porDisc, porSemana,
      totalAulasPrev, totalAulasDadas, totalAulasPend,
      aderenciaMedia,
    };
  }, [turma, cronogramas, vinculos, disciplinaNichos]);
}

// ── Painel de uma turma (detalhe) ────────────────────────────────────────────
function PainelTurma({ turma, stats, professores, nichos, onClose }) {
  const [aba, setAba] = useState('disciplinas');

  // Agrupa por professor
  const porProfessor = useMemo(() => {
    if (!stats) return [];
    const mapa = {};
    stats.porDisc.forEach(d => {
      const pid = d.professorId || '__sem__';
      if (!mapa[pid]) mapa[pid] = { professorId: pid, disciplinas: [] };
      mapa[pid].disciplinas.push(d);
    });
    return Object.values(mapa);
  }, [stats]);

  if (!stats) return null;

  const nicho = nichos.find(n => n.id === turma.nichoId);

  return (
    <div className="painel-turma">
      {/* Cabeçalho */}
      <div className="painel-turma__header">
        <div className="painel-turma__header-esq">
          <div className="painel-turma__nome">{turma.nome}</div>
          <div className="painel-turma__meta">
            <Badge color={TURNO_COLORS[turma.turno] || 'gray'}>{turma.turno}</Badge>
            <Badge color={STATUS_COLORS[turma.status] || 'gray'}>{turma.status}</Badge>
            {nicho && <Badge color="blue">{nicho.nome}</Badge>}
            <span className="painel-turma__ch">{turma.cargaHoraria}h</span>
          </div>
        </div>
        <button className="painel-fechar" onClick={onClose}>✕ Fechar</button>
      </div>

      {/* Cards de resumo */}
      <div className="painel-cards">
        <div className="painel-card painel-card--blue">
          <MiniRing value={stats.realizados} max={stats.maxEncs} />
          <div className="painel-card__info">
            <div className="painel-card__val">{stats.realizados}<span>/{stats.maxEncs}</span></div>
            <div className="painel-card__label">Encontros Realizados</div>
            <div className="painel-card__status">{pctLabel(pct(stats.realizados, stats.maxEncs))}</div>
          </div>
        </div>
        <div className="painel-card painel-card--green">
          <MiniRing value={stats.totalAulasDadas} max={stats.totalAulasPrev} color="green" />
          <div className="painel-card__info">
            <div className="painel-card__val">{stats.totalAulasDadas}<span>/{stats.totalAulasPrev || '—'}</span></div>
            <div className="painel-card__label">Aulas Dadas</div>
            <div className="painel-card__status">{stats.totalAulasPend} pendentes</div>
          </div>
        </div>
        <div className={`painel-card painel-card--${stats.aderenciaMedia !== null ? pctColor(stats.aderenciaMedia) : 'gray'}`}>
          <MiniRing value={stats.aderenciaMedia || 0} max={100} color={stats.aderenciaMedia !== null ? pctColor(stats.aderenciaMedia) : 'gray'} />
          <div className="painel-card__info">
            <div className="painel-card__val">
              {stats.aderenciaMedia !== null ? stats.aderenciaMedia : '—'}<span>{stats.aderenciaMedia !== null ? '%' : ''}</span>
            </div>
            <div className="painel-card__label">Aderência ao Plano</div>
            <div className="painel-card__status">
              {stats.aderenciaMedia !== null ? pctLabel(stats.aderenciaMedia) : 'Sem dados'}
            </div>
          </div>
        </div>
        <div className="painel-card painel-card--purple">
          <MiniRing value={stats.porDisc.filter(d => pct(d.realizados, d.planTotal) >= 100 && d.planTotal > 0).length}
            max={stats.porDisc.filter(d => d.planTotal > 0).length} color="purple" />
          <div className="painel-card__info">
            <div className="painel-card__val">
              {stats.porDisc.filter(d => pct(d.realizados, d.planTotal) >= 100 && d.planTotal > 0).length}
              <span>/{stats.porDisc.filter(d => d.planTotal > 0).length}</span>
            </div>
            <div className="painel-card__label">Disciplinas Concluídas</div>
            <div className="painel-card__status">{stats.porDisc.length} disciplinas total</div>
          </div>
        </div>
      </div>

      {/* Abas */}
      <div className="painel-abas">
        {[
          { id:'disciplinas', label:'📚 Por Disciplina' },
          { id:'professor',   label:'👨‍🏫 Por Professor' },
          { id:'semanas',     label:'📅 Por Semana' },
        ].map(a => (
          <button key={a.id} className={`painel-aba ${aba===a.id?'painel-aba--ativa':''}`}
            onClick={() => setAba(a.id)}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Conteúdo das abas */}
      {aba === 'disciplinas' && (
        <div className="painel-secao">
          {stats.porDisc.length === 0 ? (
            <div className="painel-vazio">Nenhum vínculo de disciplina cadastrado para esta turma.</div>
          ) : (
            stats.porDisc.map(d => {
              const p   = d.planTotal > 0 ? pct(d.realizados, d.planTotal) : null;
              const cor = p !== null ? pctColor(p) : 'gray';
              const prof = professores.find(x => x.id === d.professorId);
              return (
                <div key={d.disciplina} className="disc-detalhe">
                  <div className="disc-detalhe__header">
                    <div className="disc-detalhe__esq">
                      <span className="disc-detalhe__nome">{d.disciplina}</span>
                      {prof && <span className="disc-detalhe__prof">{prof.nome}</span>}
                    </div>
                    <div className="disc-detalhe__dir">
                      {p !== null && <Badge color={cor}>{p}% · {pctLabel(p)}</Badge>}
                      {p === null && <Badge color="gray">Sem plano</Badge>}
                    </div>
                  </div>

                  {/* Barra de encontros */}
                  <div className="disc-detalhe__stats">
                    <div className="disc-stat">
                      <span className="disc-stat__label">Encontros</span>
                      <BarraProgresso value={d.realizados} max={d.planTotal || d.total || 1} color={cor} />
                      <span className="disc-stat__num">{d.realizados}{d.planTotal>0?`/${d.planTotal}`:''}</span>
                    </div>
                    {d.assuntosPrevistos > 0 && (
                      <div className="disc-stat">
                        <span className="disc-stat__label">Assuntos</span>
                        <BarraProgresso value={d.assuntosDados} max={d.assuntosPrevistos} color="green" />
                        <span className="disc-stat__num">{d.assuntosDados}/{d.assuntosPrevistos}</span>
                      </div>
                    )}
                    {d.aderencia !== null && (
                      <div className="disc-stat">
                        <span className="disc-stat__label">Aderência</span>
                        <BarraProgresso value={d.aderencia} max={100}
                          color={pctColor(d.aderencia)} />
                        <span className="disc-stat__num">{d.aderencia}%</span>
                      </div>
                    )}
                  </div>

                  {/* Assuntos pendentes */}
                  {d.assuntosPend.length > 0 && (
                    <div className="disc-detalhe__pend">
                      <span className="disc-detalhe__pend-label">Pendentes:</span>
                      {d.assuntosPend.map((a, i) => (
                        <span key={i} className="assunto-tag assunto-tag--pend">{a.titulo}</span>
                      ))}
                    </div>
                  )}
                  {d.assuntosExtra > 0 && (
                    <div className="disc-detalhe__extra">
                      <span className="disc-detalhe__pend-label">Extras (fora do plano):</span>
                      {d.assuntosDadosLista.filter(a => !d.assuntosPend.map(p=>p.titulo).includes(a) && d.assuntosPrevistos > 0).slice(0,5).map((a, i) => (
                        <span key={i} className="assunto-tag assunto-tag--extra">{a}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {aba === 'professor' && (
        <div className="painel-secao">
          {porProfessor.map(pp => {
            const prof = professores.find(x => x.id === pp.professorId);
            const totalReal = pp.disciplinas.reduce((s,d) => s+d.realizados, 0);
            const totalPlan = pp.disciplinas.reduce((s,d) => s+d.planTotal, 0);
            const pMedia    = totalPlan > 0 ? pct(totalReal, totalPlan) : null;
            return (
              <div key={pp.professorId} className="prof-detalhe">
                <div className="prof-detalhe__header">
                  <div className="prof-detalhe__avatar">{(prof?.nome || '?').charAt(0)}</div>
                  <div className="prof-detalhe__info">
                    <div className="prof-detalhe__nome">{prof?.nome || 'Professor não identificado'}</div>
                    <div className="prof-detalhe__meta">
                      {pp.disciplinas.length} disciplina{pp.disciplinas.length!==1?'s':''} ·{' '}
                      {totalReal} encontros realizados
                    </div>
                  </div>
                  {pMedia !== null && (
                    <div className="prof-detalhe__pct">
                      <MiniRing value={totalReal} max={totalPlan} color={pctColor(pMedia)} />
                    </div>
                  )}
                </div>
                <div className="prof-detalhe__discs">
                  {pp.disciplinas.map(d => {
                    const p = d.planTotal > 0 ? pct(d.realizados, d.planTotal) : null;
                    return (
                      <div key={d.disciplina} className="prof-disc-item">
                        <span className="prof-disc-item__nome">{d.disciplina}</span>
                        <div className="prof-disc-item__barra">
                          {p !== null
                            ? <BarraProgresso value={d.realizados} max={d.planTotal} color={pctColor(p)} />
                            : <span style={{fontSize:11,color:'var(--tx3)'}}>sem plano</span>
                          }
                        </div>
                        <span className="prof-disc-item__num">{d.realizados}{d.planTotal>0?`/${d.planTotal}`:''}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {aba === 'semanas' && (
        <div className="painel-secao">
          {stats.porSemana.length === 0 ? (
            <div className="painel-vazio">Nenhuma semana com cronograma lançado.</div>
          ) : (
            <div className="semanas-lista">
              {stats.porSemana.map(s => {
                const p = pct(s.realizados, s.total);
                return (
                  <div key={s.semana} className="semana-detalhe">
                    <div className="semana-detalhe__header">
                      <span className="semana-detalhe__label">{s.semana.replace('W','Sem. ')}</span>
                      <span className="semana-detalhe__sub">{semanaLabel(s.semana)}</span>
                      <Badge color={pctColor(p)}>{p}%</Badge>
                    </div>
                    <BarraProgresso value={s.realizados} max={s.total} />
                    <div className="semana-detalhe__info">
                      <span>{s.realizados}/{s.total} encontros realizados</span>
                      {s.discs.length > 0 && (
                        <span className="semana-detalhe__discs">
                          {s.discs.slice(0,4).map((d,i) => (
                            <span key={i} className="assunto-tag assunto-tag--disc">{d}</span>
                          ))}
                          {s.discs.length > 4 && <span className="assunto-tag assunto-tag--more">+{s.discs.length-4}</span>}
                        </span>
                      )}
                    </div>
                    {s.assuntos.length > 0 && (
                      <div className="semana-detalhe__assuntos">
                        {s.assuntos.slice(0,6).map((a,i) => (
                          <span key={i} className="assunto-tag">{a}</span>
                        ))}
                        {s.assuntos.length > 6 && <span className="assunto-tag assunto-tag--more">+{s.assuntos.length-6}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Página principal ─────────────────────────────────────────────────────────
export default function Acompanhamento() {
  const { turmas, cronogramas, vinculos, disciplinaNichos, nichos, professores } = useData();

  const [filtroStatus, setFiltroStatus] = useState('todas');
  const [turmaAberta,  setTurmaAberta]  = useState(null);

  const turmasFiltradas = useMemo(() => {
    return filtroStatus === 'todas'
      ? turmas
      : turmas.filter(t => t.status === filtroStatus);
  }, [turmas, filtroStatus]);

  // Stats da turma selecionada
  const statsAberta = useTurmaStats(turmaAberta, cronogramas, vinculos, disciplinaNichos);

  // Stats resumidas de todas as turmas (para os cards)
  const statsResumidas = useMemo(() => {
    return turmasFiltradas.map(t => {
      const encs    = cronogramas.filter(c => c.turmaId === t.id).flatMap(c => c.encontros || []);
      const real    = encs.filter(e => e.realizado).length;
      const maxE    = Math.round((t.cargaHoraria || 180) / 1.5);
      const discs   = [...new Set(vinculos.filter(v => v.turmaId === t.id).map(v => v.disciplina))];
      const nicho   = nichos.find(n => n.id === t.nichoId);
      return { turma: t, real, maxE, discs: discs.length, nicho };
    });
  }, [turmasFiltradas, cronogramas, vinculos, nichos]);

  // Totais globais
  const totaisGlobais = useMemo(() => {
    const ativas    = turmas.filter(t => t.status === 'em andamento').length;
    const totalReal = cronogramas.reduce((s,c) => s+(c.encontros?.filter(e=>e.realizado)?.length||0), 0);
    const totalEncs = cronogramas.reduce((s,c) => s+(c.encontros?.length||0), 0);
    return { ativas, totalReal, totalEncs };
  }, [turmas, cronogramas]);

  return (
    <div className="acomp-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Acompanhamento</h1>
          <p className="page-sub">
            {totaisGlobais.ativas} turmas ativas ·{' '}
            {totaisGlobais.totalReal} de {totaisGlobais.totalEncs} encontros realizados
          </p>
        </div>
      </div>

      {/* Filtros de status */}
      <div className="acomp-filtros">
        {['todas','em andamento','concluída','pausada'].map(s => (
          <button key={s}
            className={`filter-btn ${filtroStatus===s?'filter-btn--active':''}`}
            onClick={() => setFiltroStatus(s)}>
            {s.charAt(0).toUpperCase()+s.slice(1)}
          </button>
        ))}
      </div>

      {/* Grid de turmas */}
      {turmasFiltradas.length === 0 ? (
        <Empty title="Nenhuma turma" sub="Não há turmas com o filtro selecionado." />
      ) : (
        <div className="turmas-grid-acomp">
          {statsResumidas.map(({ turma: t, real, maxE, discs, nicho }) => {
            const p       = pct(real, maxE);
            const cor     = pctColor(p);
            const aberta  = turmaAberta?.id === t.id;
            return (
              <div key={t.id}
                className={`turma-card-acomp ${aberta ? 'turma-card-acomp--ativa' : ''}`}
                onClick={() => setTurmaAberta(aberta ? null : t)}>
                <div className="turma-card-acomp__topo">
                  <MiniRing value={real} max={maxE} color={cor} />
                  <div className="turma-card-acomp__info">
                    <div className="turma-card-acomp__nome">{t.nome}</div>
                    <div className="turma-card-acomp__meta">
                      <Badge color={TURNO_COLORS[t.turno]||'gray'} size="sm">{t.turno}</Badge>
                      {nicho && <Badge color="blue" size="sm">{nicho.nome}</Badge>}
                    </div>
                  </div>
                  <Badge color={STATUS_COLORS[t.status]||'gray'} size="sm">{t.status}</Badge>
                </div>
                <div className="turma-card-acomp__nums">
                  <span><b>{real}</b>/{maxE} enc.</span>
                  <span><b>{discs}</b> disc.</span>
                  <span className={`turma-card-acomp__pct turma-card-acomp__pct--${cor}`}>{p}%</span>
                </div>
                <BarraProgresso value={real} max={maxE} color={cor} showPct={false} />
                <div className="turma-card-acomp__hint">
                  {aberta ? '▲ Recolher detalhe' : '▼ Ver detalhe completo'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Painel de detalhe da turma selecionada */}
      {turmaAberta && statsAberta && (
        <PainelTurma
          turma={turmaAberta}
          stats={statsAberta}
          professores={professores}
          nichos={nichos}
          onClose={() => setTurmaAberta(null)}
        />
      )}
    </div>
  );
}
