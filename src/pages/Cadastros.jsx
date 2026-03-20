import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Button, Card, Modal, Input, Confirm, Empty, toast } from '../components/ui';
import './Cadastros.css';

// ── Modal Professor ────────────────────────────────────────────────────────────
function ProfessorModal({ open, onClose, professor }) {
  const { addProfessor, updateProfessor, addVinculo, removeVinculo,
          getVinculosDoProfessor, turmas, nichos, getDisciplinasDoNicho } = useData();

  const [nome,    setNome]   = useState('');
  const [email,   setEmail]  = useState('');
  // Vínculos locais: [{turmaId, disciplina}]
  const [vinculos, setVinculos] = useState([]);

  React.useEffect(() => {
    if (open) {
      setNome(professor?.nome || '');
      setEmail(professor?.email || '');
      // Carregar vínculos existentes do professor
      if (professor) {
        setVinculos(getVinculosDoProfessor(professor.id).map(v => ({
          id: v.id, turmaId: v.turmaId, disciplina: v.disciplina,
        })));
      } else {
        setVinculos([]);
      }
    }
  }, [open, professor]);

  function addLinha() { setVinculos(vs => [...vs, { turmaId:'', disciplina:'' }]); }
  function updLinha(i, field, val) {
    setVinculos(vs => vs.map((v,j) => j===i ? { ...v, [field]: val, ...(field==='turmaId' ? { disciplina:'' } : {}) } : v));
  }
  function remLinha(i) { setVinculos(vs => vs.filter((_,j) => j!==i)); }

  function getDisciplinasDaTurma(turmaId) {
    const turma = turmas.find(t => t.id === turmaId);
    if (!turma?.nichoId) return [];
    return getDisciplinasDoNicho(turma.nichoId);
  }

  async function handleSave() {
    if (!nome.trim()) { toast('Nome obrigatório.','error'); return; }
    let prof = professor;
    if (professor) await updateProfessor(professor.id, { nome, email });
    else prof = await addProfessor({ nome, email });
    if (!prof) { toast('Erro ao salvar professor.','error'); return; }

    // Sincronizar vínculos
    if (professor) {
      const existentes = getVinculosDoProfessor(professor.id);
      for (const v of existentes) await removeVinculo(v.id);
    }
    for (const v of vinculos) {
      if (v.turmaId && v.disciplina) await addVinculo(prof.id, v.turmaId, v.disciplina);
    }
    toast(professor ? 'Professor atualizado!' : 'Professor cadastrado!');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose}
      title={professor ? 'Editar Professor' : 'Novo Professor'} size="lg">
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Input label="Nome" value={nome} onChange={e=>setNome(e.target.value)} placeholder="Nome completo" />
          <Input label="E-mail" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="professor@quad.com" />
        </div>

        {/* Vínculos turma + disciplina */}
        <div>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
            <label className="field__label">Turmas e Disciplinas</label>
            <Button variant="secondary" size="sm" onClick={addLinha}>+ Vínculo</Button>
          </div>

          {vinculos.length === 0 ? (
            <div className="vinc-vazio">Nenhum vínculo. Clique em <b>+ Vínculo</b> para associar este professor a turmas e disciplinas.</div>
          ) : (
            <div className="vinc-lista">
              <div className="vinc-row vinc-row--header">
                <span>Turma</span><span>Disciplina</span><span></span>
              </div>
              {vinculos.map((v, i) => {
                const discs = getDisciplinasDaTurma(v.turmaId);
                return (
                  <div key={i} className="vinc-row">
                    <select className="field__select" value={v.turmaId} onChange={e=>updLinha(i,'turmaId',e.target.value)}>
                      <option value="">Selecione a turma...</option>
                      {turmas.filter(t=>t.status!=='cancelada').map(t=>(
                        <option key={t.id} value={t.id}>{t.nome}</option>
                      ))}
                    </select>
                    <select className="field__select" value={v.disciplina} onChange={e=>updLinha(i,'disciplina',e.target.value)} disabled={!v.turmaId}>
                      <option value="">Selecione a disciplina...</option>
                      {discs.map(d=><option key={d.id} value={d.disciplina}>{d.disciplina}</option>)}
                    </select>
                    <button className="plan-remove" onClick={()=>remLinha(i)}>✕</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave}>Salvar</Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Página Professores ─────────────────────────────────────────────────────────
export function Professores() {
  const { professores, removeProfessor, getVinculosDoProfessor, turmas } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editProf,  setEditProf]  = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [busca,     setBusca]     = useState('');

  const filtrados = professores.filter(p => p.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Professores</h1>
          <p className="page-sub">{professores.length} professor{professores.length!==1?'es':''} cadastrado{professores.length!==1?'s':''}</p>
        </div>
        <Button variant="primary" onClick={()=>{ setEditProf(null); setModalOpen(true); }}>+ Novo Professor</Button>
      </div>

      <div style={{marginBottom:16}}>
        <Input placeholder="Buscar professor..." value={busca} onChange={e=>setBusca(e.target.value)} />
      </div>

      {filtrados.length === 0 ? (
        <Empty title="Nenhum professor" sub="Cadastre o primeiro professor." />
      ) : (
        <div className="prof-grid">
          {filtrados.map(p => {
            const vinculos = getVinculosDoProfessor(p.id);
            const turmasUnicas = [...new Set(vinculos.map(v => v.turmaId))];
            return (
              <Card key={p.id} className="prof-card">
                <div className="prof-card__avatar">{p.nome.charAt(0)}</div>
                <div className="prof-card__info">
                  <div className="prof-card__nome">{p.nome}</div>
                  {p.email && <div className="prof-card__email">{p.email}</div>}
                  {vinculos.length > 0 && (
                    <div className="prof-card__vinculos">
                      {turmasUnicas.slice(0,3).map(tid => {
                        const turma = turmas.find(t=>t.id===tid);
                        const discs = vinculos.filter(v=>v.turmaId===tid).map(v=>v.disciplina);
                        return turma ? (
                          <div key={tid} className="prof-vinc-item">
                            <span className="prof-vinc-item__turma">{turma.nome}</span>
                            <span className="prof-vinc-item__discs">{discs.join(', ')}</span>
                          </div>
                        ) : null;
                      })}
                      {turmasUnicas.length > 3 && <span className="prof-vinc-more">+{turmasUnicas.length-3} turmas</span>}
                    </div>
                  )}
                </div>
                <div className="prof-card__actions">
                  <Button variant="ghost" size="sm" onClick={()=>{ setEditProf(p); setModalOpen(true); }}>Editar</Button>
                  <Button variant="danger" size="sm" onClick={()=>setConfirmId(p.id)}>Excluir</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProfessorModal open={modalOpen} onClose={()=>setModalOpen(false)} professor={editProf} />
      <Confirm open={!!confirmId} onClose={()=>setConfirmId(null)}
        title="Excluir Professor" message="Tem certeza? Os vínculos serão removidos."
        onConfirm={()=>{ removeProfessor(confirmId); toast('Professor excluído.','error'); }} />
    </div>
  );
}
