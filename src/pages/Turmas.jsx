import React, { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { Button, Card, Badge, Modal, Input, Select, Confirm, Empty, ProgressBar, toast } from '../components/ui';
import { STATUS_COLORS, TURNO_COLORS, calcularCargaHoraria, calcularMaxEncontros, TURNO_CONFIG, duracaoEncontro } from '../utils/dateUtils';
import './Turmas.css';

const STATUS_OPTS = ['em andamento','concluída','pausada','cancelada'];
const TURNOS_TURMA = ['manhã','tarde','noite','aulão'];

function TurmaModal({ open, onClose, turma }) {
  const { addTurma, updateTurma, professores, getEncontrosRealizados, nichos, getDisciplinasDoNicho } = useData();
  const [nome,      setNome]      = useState('');
  const [turno,     setTurno]     = useState('manhã');
  const [status,    setStatus]    = useState('em andamento');
  const [dataIni,   setDataIni]   = useState('');
  const [dataFim,   setDataFim]   = useState('');
  const [plan,      setPlan]      = useState([]);
  const [errors,    setErrors]    = useState({});
  const [nichoIds,  setNichoIds]  = useState([]);

  // Carga horária calculada pelas datas
  const chCalculada = useMemo(() => calcularCargaHoraria(dataIni, dataFim, turno), [dataIni, dataFim, turno]);
  const maxEncontros = useMemo(() => calcularMaxEncontros(dataIni, dataFim, turno), [dataIni, dataFim, turno]);

  // Soma dos encontros planejados
  const totalPlanejados = useMemo(() => plan.reduce((s, r) => s + (Number(r.planejados) || 0), 0), [plan]);

  // Carga usada pelos planejados (em horas)
  const chUsada = useMemo(() => {
    return plan.reduce((s, r) => {
      const dur = duracaoEncontro(turno, 0); // usa slot 0 como referência
      return s + (Number(r.planejados) || 0) * dur;
    }, 0);
  }, [plan, turno]);

  React.useEffect(() => {
    if (open) {
      setNome(turma?.nome || '');
      setTurno(turma?.turno || 'manhã');
      setStatus(turma?.status || 'em andamento');
      setDataIni(turma?.dataInicio || '');
      setDataFim(turma?.dataFim    || '');
      setPlan(turma?.planejamento || []);
      setNichoIds(turma?.nichoId ? [turma.nichoId] : []);
      setErrors({});
    }
  }, [open, turma]);

  function addPlan() { setPlan(p => [...p, { disciplina:'', professor:'', planejados:0 }]); }

  function updatePlan(idx, field, val) {
    setPlan(p => p.map((r,i) => i===idx ? {...r,[field]:val} : r));
  }

  function removePlan(idx) { setPlan(p => p.filter((_,i) => i!==idx)); }

  function handleSave() {
    const e = {};
    if (!nome.trim())    e.nome    = 'Obrigatório';
    if (!dataIni)        e.dataIni = 'Obrigatório';
    if (!dataFim)        e.dataFim = 'Obrigatório';
    if (dataFim && dataIni && dataFim < dataIni) e.dataFim = 'Fim deve ser após início';
    if (chUsada > chCalculada && chCalculada > 0) e.plan = `Carga planejada (${chUsada}h) excede a carga horária da turma (${chCalculada}h)`;
    if (Object.keys(e).length) { setErrors(e); return; }

    const dados = {
      nome: nome.trim(), turno, status,
      cargaHoraria: chCalculada,
      dataInicio: dataIni, dataFim,
      planejamento: plan,
      nichoId: nichoIds[0] || null,
    };
    if (turma) updateTurma(turma.id, dados); else addTurma(dados);
    toast(turma ? 'Turma atualizada!' : 'Turma criada!');
    onClose();
  }

  const slotConfig = TURNO_CONFIG[turno]?.slots || [];
  const duracaoSlot = slotConfig[0]?.duracao || 1.5;
  const pctUsado = chCalculada > 0 ? Math.min(100, Math.round((chUsada / chCalculada) * 100)) : 0;

  return (
    <Modal open={open} onClose={onClose} title={turma ? 'Editar Turma' : 'Nova Turma'} size="lg">
      <div className="turma-form">
        {/* Linha 1: nome + turno */}
        <div className="turma-form__row">
          <Input label="Nome da Turma" value={nome} onChange={e=>setNome(e.target.value)} error={errors.nome} placeholder="Ex: CORE MANHÃ" />
          <Select label="Turno" value={turno} onChange={e=>setTurno(e.target.value)}>
            {TURNOS_TURMA.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
          </Select>
        </div>

        {/* Linha 2: datas */}
        <div className="turma-form__row">
          <Input label="Data de Início" type="date" value={dataIni} onChange={e=>setDataIni(e.target.value)} error={errors.dataIni} />
          <Input label="Data de Término" type="date" value={dataFim}  onChange={e=>setDataFim(e.target.value)}  error={errors.dataFim} />
        </div>

        {/* Linha 3: CH calculada + status */}
        <div className="turma-form__row">
          <div className="ch-calculada">
            <label className="field__label">Carga Horária Calculada</label>
            <div className="ch-calculada__valor">
              {chCalculada > 0 ? (
                <>
                  <span className="ch-calculada__num">{chCalculada}h</span>
                  <span className="ch-calculada__sub">{maxEncontros} encontros · {duracaoSlot}h/encontro</span>
                </>
              ) : (
                <span className="ch-calculada__vazio">Preencha as datas</span>
              )}
            </div>
          </div>
          <Select label="Status" value={status} onChange={e=>setStatus(e.target.value)}>
            {STATUS_OPTS.map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>

        {/* Planejamento */}
        <div className="turma-form__plan-header">
          <span className="field__label">Planejamento de Disciplinas</span>
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            {chCalculada > 0 && (
              <span className={`ch-badge ${pctUsado > 100 ? 'ch-badge--over' : pctUsado > 80 ? 'ch-badge--warn' : 'ch-badge--ok'}`}>
                {chUsada}h / {chCalculada}h ({pctUsado}%)
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={addPlan}>+ Adicionar</Button>
          </div>
        </div>

        {errors.plan && <div className="plan-error">{errors.plan}</div>}

        {chCalculada > 0 && plan.length > 0 && (
          <div className="ch-progress-wrap">
            <ProgressBar value={chUsada} max={chCalculada} color={pctUsado > 100 ? 'red' : pctUsado > 80 ? 'yellow' : 'blue'} />
          </div>
        )}

        {plan.length > 0 && (
          <div className="turma-form__plan">
            <div className="plan-row plan-row--header">
              <span>Disciplina</span><span>Professor</span><span>Encontros</span><span></span>
            </div>
            {plan.map((row, i) => {
              // realizados automáticos pelo cronograma
              return (
                <div key={i} className="plan-row">
                  <select className="field__select" value={row.disciplina} onChange={e=>updatePlan(i,'disciplina',e.target.value)}>
                    <option value="">Selecione</option>
                    {(nichoIds[0] ? getDisciplinasDoNicho(nichoIds[0]).map(d=>d.disciplina) : []).map(d=><option key={d} value={d}>{d}</option>)}
                  </select>
                  <select className="field__select" value={row.professor} onChange={e=>updatePlan(i,'professor',e.target.value)}>
                    <option value="">Selecione</option>
                    {professores.map(p=><option key={p.id} value={p.nome}>{p.nome}</option>)}
                  </select>
                  <input className="field__input" type="number" min="0"
                    title="Encontros planejados"
                    value={row.planejados}
                    onChange={e=>updatePlan(i,'planejados',Number(e.target.value))} />
                  <button className="plan-remove" onClick={()=>removePlan(i)}>✕</button>
                </div>
              );
            })}
          </div>
        )}

        {nichos.length > 0 && (
          <Select label="Nicho de Atuação" value={nichoIds[0]||''} onChange={e=>setNichoIds(e.target.value?[e.target.value]:[])}>
            <option value="">Nenhum nicho selecionado</option>
            {nichos.map(n=><option key={n.id} value={n.id}>{n.nome}{n.descricao?' — '+n.descricao:''}</option>)}
          </Select>
        )}
        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Salvar</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function Turmas() {
  const { turmas, removeTurma, cronogramas, getEncontrosRealizados, vinculos, nichos, getDisciplinasDoNicho } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editTurma, setEditTurma] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [filtro,    setFiltro]    = useState('todas');

  const filtradas = filtro === 'todas' ? turmas : turmas.filter(t => t.status === filtro);

  function realizadosPorDisc(turmaId, disciplina) {
    return getEncontrosRealizados(turmaId, disciplina).length;
  }

  return (
    <div className="turmas-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Turmas</h1>
          <p className="page-sub">{turmas.length} turma{turmas.length!==1?'s':''} cadastrada{turmas.length!==1?'s':''}</p>
        </div>
        <Button variant="primary" onClick={()=>{ setEditTurma(null); setModalOpen(true); }}>+ Nova Turma</Button>
      </div>

      <div className="turmas-filter">
        {['todas',...STATUS_OPTS].map(s => (
          <button key={s} className={`filter-btn ${filtro===s?'filter-btn--active':''}`} onClick={()=>setFiltro(s)}>
            {s.charAt(0).toUpperCase()+s.slice(1)}
          </button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <Empty title="Nenhuma turma" sub="Crie a primeira turma." action={<Button variant="primary" onClick={()=>{ setEditTurma(null); setModalOpen(true); }}>+ Nova Turma</Button>} />
      ) : (
        <div className="turmas-grid">
          {filtradas.map(t => {
            const maxE = Math.round((t.cargaHoraria||180)/1.5);
            const real = cronogramas.filter(c=>c.turmaId===t.id).reduce((s,c)=>s+(c.encontros?.filter(e=>e.realizado)?.length||0),0);
            const pct  = maxE > 0 ? Math.round((real/maxE)*100) : 0;
            return (
              <Card key={t.id} className="turma-card-full">
                <div className="turma-card-full__top">
                  <div className="turma-card-full__nome">{t.nome}</div>
                  <div className="turma-card-full__badges">
                    <Badge color={TURNO_COLORS[t.turno]||'gray'}>{t.turno}</Badge>
                    <Badge color={STATUS_COLORS[t.status]||'gray'}>{t.status}</Badge>
                    {nichos.find(n=>n.id===t.nichoId) && (
                      <Badge color="blue" size="sm">{nichos.find(n=>n.id===t.nichoId).nome}</Badge>
                    )}
                  </div>
                </div>
                {(t.dataInicio || t.dataFim) && (
                  <div className="turma-card-full__datas">
                    {t.dataInicio && <span>📅 {new Date(t.dataInicio+'T00:00:00').toLocaleDateString('pt-BR')}</span>}
                    {t.dataFim    && <span>→ {new Date(t.dataFim+'T00:00:00').toLocaleDateString('pt-BR')}</span>}
                  </div>
                )}
                <div className="turma-card-full__info">
                  <span>{t.cargaHoraria}h · {maxE} encontros</span>
                  <span className="turma-card-full__pct">{pct}%</span>
                </div>
                <ProgressBar value={real} max={maxE} color={t.status==='concluída'?'green':'blue'} />
                {(() => {
                  const discsVinc = [...new Set(vinculos.filter(v=>v.turmaId===t.id).map(v=>v.disciplina))];
                  const nicho = nichos.find(n=>n.id===t.nichoId);
                  return discsVinc.length > 0 ? (
                    <div className="turma-card-full__plan">
                      {discsVinc.slice(0,4).map((disc,i) => {
                        const realizados = realizadosPorDisc(t.id, disc);
                        const plano = getDisciplinasDoNicho(t.nichoId||'').find(d=>d.disciplina===disc);
                        const plan  = plano?.assuntos?.reduce((s,a)=>s+(a.encontros||0),0) || 0;
                        return (
                          <div key={i} className="plan-chip">
                            <span>{disc}</span>
                            <span className={`plan-chip__enc ${plan>0&&realizados>=plan?'plan-chip__enc--ok':''}`}>
                              {realizados}{plan>0?`/${plan}`:''}
                            </span>
                          </div>
                        );
                      })}
                      {discsVinc.length > 4 && <div className="plan-chip plan-chip--more">+{discsVinc.length-4}</div>}
                    </div>
                  ) : null;
                })()}
                <div className="turma-card-full__actions">
                  <Button variant="ghost" size="sm" onClick={()=>{ setEditTurma(t); setModalOpen(true); }}>Editar</Button>
                  <Button variant="danger" size="sm" onClick={()=>setConfirmId(t.id)}>Excluir</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TurmaModal open={modalOpen} onClose={()=>setModalOpen(false)} turma={editTurma} />
      <Confirm
        open={!!confirmId} onClose={()=>setConfirmId(null)}
        title="Excluir Turma" message="Tem certeza? Esta ação não pode ser desfeita."
        onConfirm={()=>{ removeTurma(confirmId); toast('Turma excluída.','error'); }}
      />
    </div>
  );
}
