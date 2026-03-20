import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Empty, toast } from '../components/ui';
import {
  getSemanaKey, semanaLabel, prevSemana, nextSemana,
  getDiasOfWeek, formatDate, TURNO_CONFIG,
} from '../utils/dateUtils';
import './Disponibilidade.css';

const DIAS_SHORT  = ['SEG','TER','QUA','QUI','SEX','SÁB','DOM'];
const TURNOS_DISP = ['manhã','tarde','noite','aulão','fórum'];

const TURNO_META = {
  'manhã': { label:'Manhã', cor:'#c47d00', bg:'#fff8e1', bd:'#f0d080' },
  'tarde': { label:'Tarde', cor:'#0c6ea0', bg:'#e8f4fb', bd:'#9dc8e0' },
  'noite': { label:'Noite', cor:'#6a3da8', bg:'#f0eaff', bd:'#c4a8e8' },
  'aulão': { label:'Aulão', cor:'#d45f00', bg:'#fff0e0', bd:'#f0c090' },
  'fórum': { label:'Fórum', cor:'#1a9e6c', bg:'#e8f7f1', bd:'#a3dfc7' },
};

function CelulaDisp({ disponivel, onToggle, hora, locked }) {
  return (
    <div
      className={`disp-celula ${disponivel ? 'disp-celula--sim' : 'disp-celula--nao'} ${(!locked) ? 'disp-celula--clicavel' : ''}`}
      onClick={!locked ? onToggle : undefined}
      title={locked ? 'Edição bloqueada' : (disponivel ? 'Disponível — clique para bloquear' : 'Indisponível — clique para liberar')}
    >
      <span className="disp-celula__hora">{hora}</span>
      <span className="disp-celula__status">{disponivel ? '✓' : '✗'}</span>
    </div>
  );
}

export default function Disponibilidade() {
  const { professores, getDisponibilidade, saveDisponibilidade, toggleDisponibilidadeEditavel, usuario } = useData();
  const [semana,     setSemana]     = useState(getSemanaKey());
  const [profFiltro, setProfFiltro] = useState('');
  const [saving,     setSaving]     = useState(false);

  const podeTravar = usuario?.perfil === 'coordenacao' || usuario?.perfil === 'gestao';

  const canEdit = (prof) => {
    if (prof.disponibilidadeEditavel === false) return false;
    if (podeTravar) return true;
    if (usuario?.perfil === 'professor') return usuario.professorId === prof.id;
    return false;
  };

  const profsVisiveis = React.useMemo(() => {
    let ps = professores;
    if (usuario?.perfil === 'professor') ps = ps.filter(p => p.id === usuario.professorId);
    else if (profFiltro) ps = ps.filter(p => p.id === profFiltro);
    return ps;
  }, [professores, usuario, profFiltro]);

  const diasSemana = getDiasOfWeek(semana);

  async function toggle(prof, diaIdx, turno, slot) {
    if (!canEdit(prof)) return;
    setSaving(true);
    const atual = getDisponibilidade(prof.id, semana, diaIdx, turno, slot);
    const res   = await saveDisponibilidade(prof.id, semana, diaIdx, turno, slot, !atual);
    if (res?.locked) toast('Disponibilidade bloqueada!', 'error');
    setSaving(false);
  }

  async function handleToggleLock(profId) {
    await toggleDisponibilidadeEditavel(profId);
    const prof = professores.find(p => p.id === profId);
    const novoEstado = prof?.disponibilidadeEditavel === false;
    toast(novoEstado ? 'Disponibilidade desbloqueada!' : 'Disponibilidade bloqueada!', 'info');
  }

  function resumoProf(profId) {
    let total = 0, disp = 0;
    TURNOS_DISP.forEach(turno => {
      const cfg = TURNO_CONFIG[turno];
      if (!cfg) return;
      diasSemana.forEach((_, diaIdx) => {
        if (!cfg.diasValidos.includes(diaIdx)) return;
        cfg.slots.forEach(s => {
          total++;
          if (getDisponibilidade(profId, semana, diaIdx, turno, s.idx)) disp++;
        });
      });
    });
    return { total, disp, indisponivel: total - disp };
  }

  // Marcar todos os slots de um professor como disponível ou indisponível
  async function marcarTodos(prof, disponivel) {
    if (!canEdit(prof)) return;
    setSaving(true);
    for (const turno of TURNOS_DISP) {
      const cfg = TURNO_CONFIG[turno];
      if (!cfg) continue;
      for (let diaIdx = 0; diaIdx < 7; diaIdx++) {
        if (!cfg.diasValidos.includes(diaIdx)) continue;
        for (const s of cfg.slots) {
          await saveDisponibilidade(prof.id, semana, diaIdx, turno, s.idx, disponivel);
        }
      }
    }
    setSaving(false);
    toast(disponivel ? 'Todos os slots marcados como disponível!' : 'Todos os slots marcados como indisponível!');
  }

  return (
    <div className="disp-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Disponibilidade</h1>
          <p className="page-sub">Gestão semana a semana por professor, turno e horário</p>
        </div>
        {saving && <span className="disp-saving">Salvando...</span>}
      </div>

      <div className="cron-controles">
        <div className="cron-nav">
          <button className="cron-nav__btn" onClick={() => setSemana(prevSemana(semana))}>‹</button>
          <span className="cron-nav__label">{semanaLabel(semana)}</span>
          <button className="cron-nav__btn" onClick={() => setSemana(nextSemana(semana))}>›</button>
          <button className="cron-nav__hoje" onClick={() => setSemana(getSemanaKey())}>Hoje</button>
        </div>
        {podeTravar && (
          <div className="cron-filtros">
            <select className="field__select cron-sel-turma"
              value={profFiltro} onChange={e => setProfFiltro(e.target.value)}>
              <option value="">Todos os professores</option>
              {professores.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
        )}
      </div>

      {profsVisiveis.length === 0 ? (
        <Empty title="Nenhum professor" sub="Cadastre professores para gerenciar disponibilidade." />
      ) : (
        <div className="disp-lista">
          {profsVisiveis.map(prof => {
            const resumo = resumoProf(prof.id);
            const locked = prof.disponibilidadeEditavel === false;
            const editavel = canEdit(prof);

            return (
              <div key={prof.id} className={`disp-prof-bloco ${locked ? 'disp-prof-bloco--locked' : ''}`}>
                <div className="disp-prof-header">
                  <div className="disp-prof-avatar">{prof.nome.charAt(0)}</div>
                  <div className="disp-prof-info">
                    <div className="disp-prof-nome">{prof.nome}</div>
                    {prof.email && <div className="disp-prof-email">{prof.email}</div>}
                  </div>
                  <div className="disp-prof-resumo">
                    <span className="disp-resumo-item disp-resumo-item--sim">{resumo.disp} disponíveis</span>
                    {resumo.indisponivel > 0 && (
                      <span className="disp-resumo-item disp-resumo-item--nao">{resumo.indisponivel} indisponíveis</span>
                    )}
                  </div>
                  <div className="disp-prof-acoes">
                    {editavel && (
                      <>
                        <button className="disp-acao-btn disp-acao-btn--sim"
                          onClick={() => marcarTodos(prof, true)}
                          title="Marcar todos como disponível">
                          ✓ Todos
                        </button>
                        <button className="disp-acao-btn disp-acao-btn--nao"
                          onClick={() => marcarTodos(prof, false)}
                          title="Marcar todos como indisponível">
                          ✗ Nenhum
                        </button>
                      </>
                    )}
                    {podeTravar && (
                      <button
                        className={`disp-lock-btn ${locked ? 'disp-lock-btn--locked' : 'disp-lock-btn--open'}`}
                        onClick={() => handleToggleLock(prof.id)}
                        title={locked ? 'Desbloquear edição da disponibilidade' : 'Bloquear edição da disponibilidade'}
                      >
                        {locked ? '🔒 Bloqueado' : '🔓 Edição livre'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="disp-grade-wrap">
                  <table className="disp-grade">
                    <thead>
                      <tr>
                        <th className="disp-th disp-th--turno">Turno</th>
                        <th className="disp-th disp-th--hora">Horário</th>
                        {diasSemana.map((d,i) => (
                          <th key={i} className={`disp-th ${i>=5?'disp-th--fim':''}`}>
                            <div className="disp-th__dia">{DIAS_SHORT[i]}</div>
                            <div className="disp-th__data">{formatDate(d)}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {TURNOS_DISP.map(turno => {
                        const cfg  = TURNO_CONFIG[turno];
                        const meta = TURNO_META[turno];
                        if (!cfg) return null;
                        return cfg.slots.map((slot, si) => (
                          <tr key={`${turno}-${si}`} className="disp-tr">
                            {si === 0 && (
                              <td className="disp-td-turno" rowSpan={cfg.slots.length}
                                style={{ background: meta.bg, borderLeft: `3px solid ${meta.cor}`, color: meta.cor }}>
                                {meta.label}
                              </td>
                            )}
                            <td className="disp-td-hora" style={{ background: meta.bg }}>
                              <span style={{ color: meta.cor }}>{slot.hora}</span>
                              <span className="disp-hora-dur">({slot.duracao}h)</span>
                            </td>
                            {diasSemana.map((_,diaIdx) => {
                              const valido = cfg.diasValidos.includes(diaIdx);
                              if (!valido) return <td key={diaIdx} className="disp-td disp-td--bloqueado" />;
                              const disp = getDisponibilidade(prof.id, semana, diaIdx, turno, slot.idx);
                              return (
                                <td key={diaIdx} className={`disp-td ${diaIdx>=5?'disp-td--fim':''}`}>
                                  <CelulaDisp
                                    disponivel={disp}
                                    hora={slot.hora}
                                    locked={!editavel}
                                    onToggle={() => toggle(prof, diaIdx, turno, slot.idx)}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
