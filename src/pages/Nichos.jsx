import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Button, Card, Modal, Input, Confirm, Empty, toast, Badge } from '../components/ui';
import './Nichos.css';

// ── Modal Nicho ───────────────────────────────────────────────────────────────
function NichoModal({ open, onClose, nicho }) {
  const { addNicho, updateNicho } = useData();
  const [nome, setNome] = useState('');
  const [desc, setDesc] = useState('');
  React.useEffect(() => { if (open) { setNome(nicho?.nome||''); setDesc(nicho?.descricao||''); } }, [open, nicho]);
  async function handleSave() {
    if (!nome.trim()) { toast('Nome obrigatório.','error'); return; }
    if (nicho) await updateNicho(nicho.id, { nome, descricao: desc });
    else await addNicho({ nome, descricao: desc });
    toast(nicho ? 'Nicho atualizado!' : 'Nicho criado!');
    onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title={nicho ? 'Editar Nicho' : 'Novo Nicho'} size="md">
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <Input label="Nome" value={nome} onChange={e=>setNome(e.target.value)} placeholder="Ex: PMBA, PCBA, Vestibular UFBA..." />
        <Input label="Descrição (opcional)" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Ex: Polícia Militar da Bahia" />
        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Salvar</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Modal Disciplina ──────────────────────────────────────────────────────────
function DisciplinaModal({ open, onClose, nichoId }) {
  const { addDisciplinaAoNicho } = useData();
  const [nome, setNome] = useState('');
  React.useEffect(() => { if (open) setNome(''); }, [open]);
  async function handleSave() {
    if (!nome.trim()) { toast('Nome obrigatório.','error'); return; }
    const ok = await addDisciplinaAoNicho(nichoId, nome);
    if (!ok) { toast('Disciplina já existe neste nicho.','error'); return; }
    toast('Disciplina adicionada!');
    onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title="Nova Disciplina" size="md">
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <Input label="Nome da Disciplina" value={nome} onChange={e=>setNome(e.target.value)}
          placeholder="Ex: Português, Matemática, D. Penal..." autoFocus />
        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Adicionar</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Modal Plano de Aula ───────────────────────────────────────────────────────
function PlanoModal({ open, onClose, disciplinaObj }) {
  const { savePlanoAula } = useData();
  const [aulas, setAulas] = useState([]);
  const [aulaAberta, setAulaAberta] = useState(null); // índice da aula expandida

  React.useEffect(() => {
    if (open && disciplinaObj) {
      // Compatibilidade: migra formato antigo {titulo, encontros} → {titulo, descricao}
      const raw = disciplinaObj.assuntos || [];
      setAulas(raw.map(a => ({
        titulo:    a.titulo    || '',
        descricao: a.descricao || (a.encontros ? `Conteúdo previsto para ${a.encontros} encontro(s)` : ''),
      })));
      setAulaAberta(null);
    }
  }, [open, disciplinaObj]);

  function add()          { setAulas(a => [...a, { titulo:'', descricao:'' }]); setAulaAberta(aulas.length); }
  function upd(i, f, v)  { setAulas(a => a.map((x,j) => j===i ? {...x,[f]:v} : x)); }
  function rem(i)         { setAulas(a => a.filter((_,j) => j!==i)); if (aulaAberta === i) setAulaAberta(null); }
  function move(i, dir) {
    setAulas(a => {
      const n = [...a]; const j = i + dir;
      if (j < 0 || j >= n.length) return n;
      [n[i], n[j]] = [n[j], n[i]]; return n;
    });
    setAulaAberta(v => v === i ? i + dir : v === i + dir ? i : v);
  }

  async function handleSave() {
    const validas = aulas.filter(a => a.titulo.trim());
    await savePlanoAula(disciplinaObj.id, validas);
    toast('Plano de aula salvo!');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose}
      title={`Plano de Aula — ${disciplinaObj?.disciplina}`} size="lg">
      <div className="plano-form">
        <div className="plano-header">
          <div>
            <span className="field__label">{aulas.length} aula{aulas.length !== 1 ? 's' : ''} cadastrada{aulas.length !== 1 ? 's' : ''}</span>
          </div>
          <Button variant="primary" size="sm" onClick={add}>+ Nova Aula</Button>
        </div>

        {aulas.length === 0 ? (
          <div className="plano-vazio">
            Nenhuma aula cadastrada ainda.<br/>
            Clique em <b>+ Nova Aula</b> para começar.
          </div>
        ) : (
          <div className="plano-lista">
            <div className="plano-row plano-row--header">
              <span></span><span>Título da Aula</span><span>Conteúdo / Assuntos</span><span></span>
            </div>
            {aulas.map((a, i) => (
              <div key={i} className="plano-aula-wrap">
                {/* Linha principal */}
                <div className="plano-aula-linha">
                  <div className="plano-ord">
                    <button onClick={() => move(i,-1)} disabled={i===0}>▲</button>
                    <button onClick={() => move(i,1)} disabled={i===aulas.length-1}>▼</button>
                  </div>
                  <div className="plano-aula-num">{i+1}</div>
                  <input className="field__input" placeholder="Ex: Fonética e Fonologia..."
                    value={a.titulo} onChange={e => upd(i,'titulo',e.target.value)}
                    onClick={() => setAulaAberta(aulaAberta === i ? null : i)} />
                  <button
                    className={`plano-toggle-desc ${aulaAberta === i ? 'plano-toggle-desc--ativo' : ''}`}
                    onClick={() => setAulaAberta(aulaAberta === i ? null : i)}
                    title="Expandir/recolher descrição">
                    {aulaAberta === i ? '▲' : '▼'}
                  </button>
                  <button className="plan-remove" onClick={() => rem(i)}>✕</button>
                </div>

                {/* Área de descrição expandível */}
                {aulaAberta === i && (
                  <div className="plano-aula-desc">
                    <label className="field__label" style={{marginBottom:4}}>
                      Assuntos / Conteúdo desta aula
                    </label>
                    <textarea
                      className="field__input plano-textarea"
                      placeholder="Descreva os assuntos que serão abordados nesta aula...&#10;Ex: Conceito de fonema, sílaba, encontros vocálicos e consonantais..."
                      value={a.descricao}
                      onChange={e => upd(i,'descricao',e.target.value)}
                      rows={4}
                      autoFocus
                    />
                    {a.descricao && (
                      <div className="plano-desc-preview">
                        {a.descricao.split('\n').filter(Boolean).map((linha, li) => (
                          <span key={li} className="assunto-tag">{linha}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Salvar Plano</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Nichos() {
  const { nichos, removeNicho, getDisciplinasDoNicho, removeDisciplinaDoNicho, turmas } = useData();

  const [nichoModal,   setNichoModal]   = useState(false);
  const [editNicho,    setEditNicho]    = useState(null);
  const [confirmNicho, setConfirmNicho] = useState(null);
  const [discModal,    setDiscModal]    = useState(null); // nichoId
  const [confirmDisc,  setConfirmDisc]  = useState(null); // {id, nome}
  const [planoModal,   setPlanoModal]   = useState(null); // disciplinaObj
  const [abertos,      setAbertos]      = useState({});   // {nichoId: bool}

  function toggleAberto(id) { setAbertos(a => ({ ...a, [id]: !a[id] })); }

  return (
    <div className="nichos-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Nichos de Atuação</h1>
          <p className="page-sub">Concursos, vestibulares e suas disciplinas</p>
        </div>
        <Button variant="primary" onClick={() => { setEditNicho(null); setNichoModal(true); }}>
          + Novo Nicho
        </Button>
      </div>

      {nichos.length === 0 ? (
        <Empty title="Nenhum nicho cadastrado"
          sub="Cadastre concursos ou vestibulares para organizar disciplinas e turmas."
          action={<Button variant="primary" onClick={() => setNichoModal(true)}>+ Novo Nicho</Button>} />
      ) : (
        <div className="nichos-lista">
          {nichos.map(n => {
            const disciplinas  = getDisciplinasDoNicho(n.id);
            const turmasDoNicho = turmas.filter(t => t.nichoId === n.id);
            const aberto       = abertos[n.id] !== false; // default aberto

            return (
              <div key={n.id} className="nicho-bloco">
                {/* Header do nicho */}
                <div className="nicho-bloco__header">
                  <div className="nicho-bloco__esq">
                    <button className="nicho-toggle" onClick={() => toggleAberto(n.id)}>
                      {aberto ? '▼' : '▶'}
                    </button>
                    <div>
                      <div className="nicho-bloco__nome">{n.nome}</div>
                      {n.descricao && <div className="nicho-bloco__desc">{n.descricao}</div>}
                    </div>
                  </div>
                  <div className="nicho-bloco__dir">
                    <Badge color="blue">{disciplinas.length} disciplina{disciplinas.length!==1?'s':''}</Badge>
                    <Badge color="green">{turmasDoNicho.length} turma{turmasDoNicho.length!==1?'s':''}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => { setEditNicho(n); setNichoModal(true); }}>Editar</Button>
                    <Button variant="danger" size="sm" onClick={() => setConfirmNicho(n.id)}>Excluir</Button>
                  </div>
                </div>

                {/* Disciplinas */}
                {aberto && (
                  <div className="nicho-bloco__body">
                    <div className="disc-table-header">
                      <span className="field__label">Disciplinas</span>
                      <Button variant="secondary" size="sm" onClick={() => setDiscModal(n.id)}>
                        + Disciplina
                      </Button>
                    </div>

                    {disciplinas.length === 0 ? (
                      <div className="disc-vazia">
                        Nenhuma disciplina cadastrada. Clique em <b>+ Disciplina</b> para adicionar.
                      </div>
                    ) : (
                      <div className="disc-table">
                        <div className="disc-row disc-row--header">
                          <span>Disciplina</span>
                          <span>Aulas</span>
                          <span></span>
                          <span>Ações</span>
                        </div>
                        {disciplinas.map(d => {
                          const totalAss  = (d.assuntos||[]).length;
                          const planoKey  = `${n.id}-${d.id}`;
                          const planoAberto = abertos[planoKey];
                          return (
                            <React.Fragment key={d.id}>
                              <div className="disc-row">
                                <span className="disc-row__nome">{d.disciplina}</span>
                                <span className="disc-row__num">{totalAss} aula{totalAss!==1?'s':''}</span>
                                <span></span>
                                <div className="disc-row__acoes">
                                  {totalAss > 0 && (
                                    <button className="disc-btn disc-btn--ver"
                                      onClick={() => setAbertos(a => ({ ...a, [planoKey]: !a[planoKey] }))}>
                                      {planoAberto ? '▲ Plano' : '▼ Plano'}
                                    </button>
                                  )}
                                  <button className="disc-btn disc-btn--plano"
                                    onClick={() => setPlanoModal(d)}>
                                    {totalAss > 0 ? '✏️' : '📋 Criar'}
                                  </button>
                                  <button className="disc-btn disc-btn--del"
                                    onClick={() => setConfirmDisc({ id: d.id, nome: d.disciplina })}>
                                    ✕
                                  </button>
                                </div>
                              </div>
                              {/* Plano expandido inline */}
                              {planoAberto && totalAss > 0 && (
                                <div className="disc-plano-inline">
                                  <div className="disc-plano-inline__header">
                                    <span>Plano de Aula — {d.disciplina}</span>
                                    <span>{totalAss} aula{totalAss!==1?'s':''}</span>
                                  </div>
                                  <div className="disc-plano-inline__lista">
                                    {(d.assuntos||[]).map((a, ai) => (
                                      <div key={ai} className="disc-plano-inline__item disc-plano-inline__item--aula">
                                        <span className="disc-plano-inline__num">{ai+1}.</span>
                                        <div className="disc-plano-inline__aula-info">
                                          <span className="disc-plano-inline__titulo">{a.titulo}</span>
                                          {a.descricao && (
                                            <span className="disc-plano-inline__descricao">{a.descricao}</span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modais */}
      <NichoModal open={nichoModal} onClose={() => setNichoModal(false)} nicho={editNicho} />

      <Confirm open={!!confirmNicho} onClose={() => setConfirmNicho(null)}
        title="Excluir Nicho"
        message="Isso removerá todas as disciplinas e planos de aula vinculados. Confirmar?"
        onConfirm={() => { removeNicho(confirmNicho); toast('Nicho excluído.','error'); }} />

      <DisciplinaModal open={!!discModal} onClose={() => setDiscModal(null)} nichoId={discModal} />

      <Confirm open={!!confirmDisc} onClose={() => setConfirmDisc(null)}
        title="Remover Disciplina"
        message={`Remover "${confirmDisc?.nome}" e seu plano de aula?`}
        onConfirm={() => { removeDisciplinaDoNicho(confirmDisc.id); toast('Disciplina removida.','error'); }} />

      {planoModal && (
        <PlanoModal open={!!planoModal} onClose={() => setPlanoModal(null)} disciplinaObj={planoModal} />
      )}
    </div>
  );
}
