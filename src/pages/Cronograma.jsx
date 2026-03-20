import React, { useState, useEffect, useCallback } from 'react';
import { useData } from '../context/DataContext';
import { Button, Modal, toast, Empty } from '../components/ui';
import {
  getSemanaKey, semanaLabel, prevSemana, nextSemana,
  getDiasOfWeek, formatDate, TURNO_CONFIG,
} from '../utils/dateUtils';
import './Cronograma.css';

const DIAS_SHORT   = ['SEG','TER','QUA','QUI','SEX','SÁB','DOM'];
const TURNOS_GRADE = ['manhã','tarde','noite','aulão','fórum'];
const TURNO_META   = {
  manhã: { label:'MANHÃ', cls:'manha', cor:'#c47d00' },
  tarde: { label:'TARDE', cls:'tarde', cor:'#0c6ea0' },
  noite: { label:'NOITE', cls:'noite', cor:'#6a3da8' },
  aulão: { label:'AULÃO', cls:'aulao', cor:'#d45f00' },
  fórum: { label:'FÓRUM', cls:'forum', cor:'#1a9e6c' },
};
const TURMA_CORES = [
  '#0c6ea0','#1a9e6c','#c47d00','#d45f00','#6a3da8',
  '#d63030','#0a7b8a','#4a7a00','#a05020','#505090',
];

// ── Modal de encontro ─────────────────────────────────────────────────────────
function EncontroModal({ open, onClose, onSave, onRemove, encontro, turma, proximoNum, diaIdx, turno, slot }) {
  const { professores, vinculos, getDisciplinasProfTurma,
          disciplinaNichos, getDisponibilidade } = useData();

  const turmaId = turma?.id;
  const nichoId = turma?.nichoId;
  const semana  = turma?._semana;

  // Todos os vínculos desta turma
  const vincsTurma = vinculos.filter(v => v.turmaId === turmaId);

  // Função: professor tem disponibilidade neste slot?
  function temDisp(pid) {
    if (!semana || diaIdx === undefined || !turno || slot === undefined) return true;
    return getDisponibilidade(pid, semana, diaIdx, turno, slot);
  }

  // Apenas professores COM disponibilidade neste slot (e vinculados à turma)
  const profsComDisp = [...new Set(vincsTurma.map(v => v.professorId))]
    .filter(pid => temDisp(pid));

  // Disciplinas disponíveis = só das que têm professor com disponibilidade
  const discsDisponiveis = [...new Set(
    vincsTurma
      .filter(v => temDisp(v.professorId))
      .map(v => v.disciplina)
  )].sort();

  const [numero,       setNumero]       = useState('');
  const [disc,         setDisc]         = useState('');
  const [profId,       setProfId]       = useState('');
  const [assunto,      setAssunto]      = useState('');
  const [assuntoLivre, setAssuntoLivre] = useState('');
  const [realizado,    setReal]         = useState(false);
  const [assuntosDisp, setAssuntosDisp] = useState([]);

  // Assuntos da disciplina no nicho
  useEffect(() => {
    if (disc && nichoId) {
      const dn = disciplinaNichos.find(d => d.disciplina === disc && d.nichoId === nichoId);
      setAssuntosDisp(dn?.assuntos || []);
    } else {
      setAssuntosDisp([]);
    }
  }, [disc, nichoId, disciplinaNichos]);

  useEffect(() => {
    if (open) {
      setNumero(encontro?.numero ?? proximoNum ?? '');
      setDisc(encontro?.disciplina || '');
      setProfId(encontro?.professorId || '');
      setAssunto(encontro?.assunto || '');
      setAssuntoLivre('');
      setReal(encontro?.realizado || false);
    }
  }, [open, encontro, proximoNum]);

  // Ao selecionar disciplina → auto-preenche professor (só se tiver disponibilidade)
  function handleDisc(d) {
    setDisc(d);
    setAssunto('');
    setAssuntoLivre('');
    // Achar o professor vinculado a esta disciplina nesta turma
    const vinc = vincsTurma.find(v => v.disciplina === d);
    if (vinc && temDisp(vinc.professorId)) {
      setProfId(vinc.professorId);
    } else {
      // Professor não tem disponibilidade — não preenche
      setProfId('');
    }
  }

  // Ao selecionar professor → filtra disciplinas para as deste professor
  function handleProf(pid) {
    setProfId(pid);
    // Se a disciplina atual não é deste professor, limpa
    const discsProf = getDisciplinasProfTurma(pid, turmaId);
    if (disc && !discsProf.includes(disc)) {
      setDisc('');
      setAssunto('');
      setAssuntoLivre('');
    }
  }

  // Disciplinas filtradas pelo professor selecionado (só com disponibilidade)
  const discsFiltradas = profId
    ? getDisciplinasProfTurma(profId, turmaId).filter(d => discsDisponiveis.includes(d))
    : discsDisponiveis;

  function handleSave() {
    if (!disc) { toast('Selecione uma disciplina.','error'); return; }
    const assuntoFinal = assunto === '__livre' ? assuntoLivre : assunto;
    const prof = professores.find(p => p.id === profId);
    onSave({
      numero:      Number(numero),
      disciplina:  disc,
      professor:   prof?.nome || '',
      professorId: profId,
      assunto:     assuntoFinal,
      realizado,
    });
    onClose();
  }

  const cfg      = TURNO_CONFIG[turno];
  const slotInfo = cfg?.slots?.[slot];

  return (
    <Modal open={open} onClose={onClose}
      title={`${turma?.nome || ''} — ${encontro ? 'Editar' : 'Novo'} Encontro`} size="md">
      <div className="enc-form">

        {/* Info do slot */}
        {slotInfo && (
          <div className="enc-slot-info">
            <span className="enc-slot-info__turno">{turno.charAt(0).toUpperCase()+turno.slice(1)}</span>
            <span className="enc-slot-info__hora">{slotInfo.hora}</span>
            <span className="enc-slot-info__dur">{slotInfo.duracao}h</span>
            {profsComDisp.length === 0 && (
              <span className="enc-slot-info__alerta">⚠️ Nenhum professor disponível</span>
            )}
          </div>
        )}

        <div className="enc-form__row">
          <div className="field">
            <label className="field__label">Nº do Encontro</label>
            <input className="field__input" type="number" min="1"
              value={numero} onChange={e => setNumero(e.target.value)} />
          </div>
          <div className="field">
            <label className="field__label">Realizado?</label>
            <button className={`real-toggle ${realizado ? 'real-toggle--sim' : ''}`}
              onClick={() => setReal(r => !r)}>
              {realizado ? '✓ Realizado' : '✗ Pendente'}
            </button>
          </div>
        </div>

        {/* Professor — apenas os com disponibilidade */}
        <div className="field">
          <label className="field__label">Professor</label>
          <select className="field__select" value={profId} onChange={e => handleProf(e.target.value)}>
            <option value="">
              {profsComDisp.length === 0
                ? 'Nenhum professor disponível neste horário'
                : 'Selecione o professor...'}
            </option>
            {profsComDisp.map(pid => {
              const p = professores.find(x => x.id === pid);
              return p ? <option key={pid} value={pid}>{p.nome}</option> : null;
            })}
          </select>
        </div>

        {/* Disciplina — filtrada pelo professor */}
        <div className="field">
          <label className="field__label">Disciplina</label>
          <select className="field__select" value={disc} onChange={e => handleDisc(e.target.value)}
            disabled={discsFiltradas.length === 0}>
            <option value="">
              {discsFiltradas.length === 0 ? 'Nenhuma disciplina disponível' : 'Selecione a disciplina...'}
            </option>
            {discsFiltradas.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Assunto */}
        {disc && (
          <div className="field">
            <label className="field__label">
              Aula do Plano
              {assuntosDisp.length === 0 && <span className="field__label-hint"> (sem plano cadastrado)</span>}
            </label>
            {assuntosDisp.length > 0 ? (
              <>
                <select className="field__select" value={assunto}
                  onChange={e => { setAssunto(e.target.value); setAssuntoLivre(''); }}>
                  <option value="">Selecione a aula...</option>
                  {assuntosDisp.map((a,i) => (
                    <option key={i} value={a.titulo}>
                      {i+1}. {a.titulo}{a.descricao ? ` — ${a.descricao.slice(0,50)}${a.descricao.length>50?'...':''}` : ''}
                    </option>
                  ))}
                  <option value="__livre">Aula não listada (digitar)...</option>
                </select>
                {assunto && assunto !== '__livre' && (() => {
                  const aula = assuntosDisp.find(a => a.titulo === assunto);
                  return aula?.descricao ? (
                    <div className="enc-aula-desc">{aula.descricao}</div>
                  ) : null;
                })()}
                {assunto === '__livre' && (
                  <input className="field__input" style={{marginTop:6}} placeholder="Digite o título da aula..."
                    value={assuntoLivre} onChange={e => setAssuntoLivre(e.target.value)} autoFocus />
                )}
              </>
            ) : (
              <input className="field__input" placeholder="Digite o título da aula..."
                value={assunto} onChange={e => setAssunto(e.target.value)} />
            )}
          </div>
        )}

        <div className="modal-actions">
          {encontro && <Button variant="danger" size="sm" onClick={() => { onRemove(); onClose(); }}>Remover</Button>}
          <div style={{ flex:1 }} />
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Salvar</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Célula ────────────────────────────────────────────────────────────────────
function Celula({ encontro, onClick, locked, turmaColor }) {
  if (!encontro) {
    return (
      <div className={`celula celula--vazia ${!locked ? 'celula--clicavel' : 'celula--locked'}`}
        onClick={!locked ? onClick : undefined}>
        {!locked && <span className="celula__mais">+</span>}
        {locked  && <span className="celula__lock">🔒</span>}
      </div>
    );
  }
  return (
    <div className={`celula celula--preenchida ${encontro.realizado ? 'celula--ok' : ''} ${!locked ? 'celula--clicavel' : ''}`}
      onClick={!locked ? onClick : undefined}
      style={turmaColor ? { borderLeftColor: turmaColor } : {}}>
      <div className="celula__num">Enc. {encontro.numero}</div>
      <div className="celula__disc">{encontro.disciplina}</div>
      {encontro.assunto && <div className="celula__assunto">{encontro.assunto}</div>}
      <div className="celula__prof">{encontro.professor}</div>
      {encontro.realizado && <div className="celula__check">✓</div>}
    </div>
  );
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Cronograma() {
  const { turmas, cronogramas, getCronograma, saveCronograma,
          isSemanaLocked, toggleSemanaLock, fetchSemanaLock, usuario } = useData();

  const podeTravar = usuario?.perfil === 'coordenacao' || usuario?.perfil === 'gestao';
  const soLeitura  = usuario?.perfil === 'aluno' || usuario?.perfil === 'professor';

  const [semana,      setSemana]      = useState(getSemanaKey());
  const [modal,       setModal]       = useState(null);
  const [turmaFiltro, setTurmaFiltro] = useState('');
  const [lockLoading, setLockLoading] = useState(false);

  const diasSemana = getDiasOfWeek(semana);
  const locked     = isSemanaLocked(semana);

  useEffect(() => { fetchSemanaLock(semana); }, [semana]);

  const corMap = React.useMemo(() => {
    const m = {};
    turmas.forEach((t,i) => { m[t.id] = TURMA_CORES[i % TURMA_CORES.length]; });
    return m;
  }, [turmas]);

  const turmasVisiveis = React.useMemo(() => {
    let ts = turmas.filter(t => t.status !== 'cancelada');
    if (usuario?.perfil === 'aluno') ts = ts.filter(t => t.id === usuario.turmaId);
    if (turmaFiltro) ts = ts.filter(t => t.id === turmaFiltro);
    return ts;
  }, [turmas, usuario, turmaFiltro]);

  const turnosSections = TURNOS_GRADE.map(turno => ({
    turno,
    turmas: turno === 'aulão' || turno === 'fórum'
      ? turmasVisiveis
      : turmasVisiveis.filter(t => t.turno === turno),
  })).filter(s => s.turmas.length > 0);

  function getEncontro(turmaId, diaIdx, turno, slot) {
    const cron = getCronograma(semana, turmaId);
    return cron?.encontros?.find(e => e.diaIdx === diaIdx && e.turno === turno && e.slot === slot) || null;
  }
  function proximoNum(turmaId) {
    const cron = getCronograma(semana, turmaId);
    const nums = (cron?.encontros || []).map(e => e.numero || 0);
    return nums.length > 0 ? Math.max(...nums) + 1 : 1;
  }

  function openModal(turmaId, diaIdx, turno, slot) {
    if (locked || soLeitura) { if (locked) toast('Semana bloqueada!','error'); return; }
    setModal({ turmaId, diaIdx, turno, slot });
  }

  async function handleSave(dados) {
    if (!modal) return;
    const { turmaId, diaIdx, turno, slot } = modal;
    const cron   = getCronograma(semana, turmaId);
    const atual  = cron?.encontros || [];
    const outros = atual.filter(e => !(e.diaIdx===diaIdx && e.turno===turno && e.slot===slot));
    const res    = await saveCronograma(semana, turmaId, [...outros, { ...dados, diaIdx, turno, slot }]);
    if (res?.locked) { toast('Semana bloqueada!','error'); return; }
    toast('Encontro salvo!');
  }

  async function handleRemove() {
    if (!modal) return;
    const { turmaId, diaIdx, turno, slot } = modal;
    const cron     = getCronograma(semana, turmaId);
    const filtrado = (cron?.encontros || []).filter(e => !(e.diaIdx===diaIdx && e.turno===turno && e.slot===slot));
    await saveCronograma(semana, turmaId, filtrado);
    toast('Encontro removido.','info');
  }

  async function handleToggleLock() {
    setLockLoading(true);
    const novoVal = await toggleSemanaLock(semana);
    toast(novoVal ? '🔒 Semana bloqueada!' : '🔓 Semana desbloqueada!', 'info');
    setLockLoading(false);
  }

  const modalTurma    = modal ? turmas.find(t => t.id === modal.turmaId) : null;
  const modalEncontro = modal ? getEncontro(modal.turmaId, modal.diaIdx, modal.turno, modal.slot) : null;

  const totalEncs  = turmasVisiveis.reduce((s,t) => s+(getCronograma(semana,t.id)?.encontros?.length||0), 0);
  const realizados = turmasVisiveis.reduce((s,t) => s+(getCronograma(semana,t.id)?.encontros?.filter(e=>e.realizado)?.length||0), 0);

  return (
    <div className="cron-page">
      <div className="cron-top">
        <div className="cron-top__left">
          <h1 className="cron-titulo">Cronograma Semanal</h1>
          <div className="cron-subtitulo">{semanaLabel(semana)}</div>
        </div>
        <div className="cron-top__right">
          {totalEncs > 0 && (
            <div className="cron-stats">
              <span className="cron-stat"><b>{realizados}</b> realizados</span>
              <span className="cron-stat-sep">/</span>
              <span className="cron-stat"><b>{totalEncs}</b> encontros</span>
            </div>
          )}
          {podeTravar && (
            <button className={`semana-lock-btn ${locked ? 'semana-lock-btn--locked' : 'semana-lock-btn--open'}`}
              onClick={handleToggleLock} disabled={lockLoading}>
              {lockLoading ? '...' : locked ? '🔒 Semana Bloqueada' : '🔓 Bloquear Semana'}
            </button>
          )}
          {locked && !podeTravar && <span className="semana-lock-badge">🔒 Edição bloqueada</span>}
          <button className="btn-print" onClick={() => window.print()}>🖨️ Imprimir</button>
        </div>
      </div>

      <div className="cron-controles">
        <div className="cron-nav">
          <button className="cron-nav__btn" onClick={() => setSemana(prevSemana(semana))}>‹</button>
          <span className="cron-nav__label">{semanaLabel(semana)}</span>
          <button className="cron-nav__btn" onClick={() => setSemana(nextSemana(semana))}>›</button>
          <button className="cron-nav__hoje" onClick={() => setSemana(getSemanaKey())}>Hoje</button>
        </div>
        <div className="cron-filtros">
          <select className="field__select cron-sel-turma"
            value={turmaFiltro} onChange={e => setTurmaFiltro(e.target.value)}>
            <option value="">Todas as turmas</option>
            {turmas.filter(t=>t.status!=='cancelada').map(t=>
              <option key={t.id} value={t.id}>{t.nome}</option>
            )}
          </select>
        </div>
      </div>

      {turmasVisiveis.length > 0 && (
        <div className="cron-legenda">
          {turmasVisiveis.map(t => (
            <div key={t.id} className="legenda-item">
              <span className="legenda-cor" style={{ background: corMap[t.id] }} />
              <span className="legenda-nome">{t.nome}</span>
            </div>
          ))}
        </div>
      )}

      {turmasVisiveis.length === 0 ? (
        <Empty title="Nenhuma turma" sub="Não há turmas ativas." />
      ) : (
        <div className={`cron-grade-wrap ${locked ? 'cron-grade-wrap--locked' : ''}`} id="cron-print">
          <div className="grade-header">
            <div className="grade-header__turno-label" />
            <div className="grade-header__turma-label" />
            {diasSemana.map((d,i) => (
              <div key={i} className={`grade-header__dia ${i>=5?'grade-header__dia--fim':''}`}>
                <div className="grade-header__dia-nome">{DIAS_SHORT[i]}</div>
                <div className="grade-header__dia-data">{formatDate(d)}</div>
              </div>
            ))}
          </div>

          {turnosSections.map(({ turno, turmas: turmasTurno }) => {
            const meta  = TURNO_META[turno];
            const cfg   = TURNO_CONFIG[turno];
            const slots = cfg?.slots || [{ idx:0 },{ idx:1 }];
            return (
              <div key={turno} className={`grade-turno grade-turno--${meta.cls}`}>
                <div className="grade-turno__header">
                  <span className="grade-turno__label">{meta.label}</span>
                  {cfg?.slots.map(s => (
                    <span key={s.idx} className="grade-turno__hora">{s.hora} ({s.duracao}h)</span>
                  ))}
                </div>
                {turmasTurno.map(turma => (
                  <div key={turma.id} className="grade-turma">
                    <div className="grade-turma__nome" style={{ borderLeftColor: corMap[turma.id] }}>
                      <span>{turma.nome}</span>
                    </div>
                    <div className="grade-turma__slots">
                      {diasSemana.map((_,diaIdx) => {
                        const valido = !cfg || cfg.diasValidos.includes(diaIdx);
                        return (
                          <div key={diaIdx} className={`grade-dia ${diaIdx>=5?'grade-dia--fim':''} ${!valido?'grade-dia--bloqueado':''}`}>
                            {valido && slots.map(s => (
                              <Celula key={s.idx}
                                encontro={getEncontro(turma.id, diaIdx, turno, s.idx)}
                                onClick={() => openModal(turma.id, diaIdx, turno, s.idx)}
                                locked={locked || soLeitura}
                                turmaColor={corMap[turma.id]}
                              />
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <EncontroModal
          open={!!modal} onClose={() => setModal(null)}
          onSave={handleSave} onRemove={handleRemove}
          encontro={modalEncontro}
          turma={modalTurma ? { ...modalTurma, _semana: semana } : null}
          proximoNum={proximoNum(modal?.turmaId)}
          diaIdx={modal?.diaIdx}
          turno={modal?.turno}
          slot={modal?.slot}
        />
      )}
    </div>
  );
}
