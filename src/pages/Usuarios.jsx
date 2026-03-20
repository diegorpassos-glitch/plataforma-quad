import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Button, Card, Badge, Modal, Input, Select, Confirm, Empty, toast } from '../components/ui';
import './Usuarios.css';

const PERFIS = ['coordenacao','gestao','professor','aluno'];
const PERFIL_COLOR = { coordenacao:'accent', gestao:'purple', professor:'blue', aluno:'green' };
const PERFIL_LABEL = { coordenacao:'Coordenação', gestao:'Gestão', professor:'Professor', aluno:'Aluno' };

function UsuarioModal({ open, onClose, usuario: u }) {
  const { addUsuario, updateUsuario, professores, turmas } = useData();
  const [nome, setNome]         = useState('');
  const [email, setEmail]       = useState('');
  const [senha, setSenha]       = useState('');
  const [perfil, setPerfil]     = useState('aluno');
  const [profId, setProfId]     = useState('');
  const [turmaId, setTurmaId]   = useState('');
  const [errors, setErrors]     = useState({});

  React.useEffect(() => {
    if (open) {
      setNome(u?.nome || '');
      setEmail(u?.email || '');
      setSenha('');
      setPerfil(u?.perfil || 'aluno');
      setProfId(u?.professorId || '');
      setTurmaId(u?.turmaId || '');
      setErrors({});
    }
  }, [open, u]);

  function handleSave() {
    const e = {};
    if (!nome.trim())  e.nome  = 'Obrigatório';
    if (!email.trim()) e.email = 'Obrigatório';
    if (!u && !senha.trim()) e.senha = 'Obrigatório para novo usuário';
    if (Object.keys(e).length) { setErrors(e); return; }
    const dados = {
      nome: nome.trim(), email: email.trim(), perfil,
      ...(senha.trim() ? { senha: senha.trim() } : {}),
      ...(perfil === 'professor' ? { professorId: profId } : {}),
      ...(perfil === 'aluno'     ? { turmaId }             : {}),
    };
    if (u) updateUsuario(u.id, dados); else addUsuario(dados);
    toast(u ? 'Usuário atualizado!' : 'Usuário criado!');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={u ? 'Editar Usuário' : 'Novo Usuário'} size="md">
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Input label="Nome" value={nome} onChange={e=>setNome(e.target.value)} error={errors.nome} />
          <Select label="Perfil" value={perfil} onChange={e=>setPerfil(e.target.value)}>
            {PERFIS.map(p => <option key={p} value={p}>{PERFIL_LABEL[p]}</option>)}
          </Select>
        </div>
        <Input label="E-mail" type="email" value={email} onChange={e=>setEmail(e.target.value)} error={errors.email} />
        <Input label={u ? 'Nova Senha (deixe em branco para manter)' : 'Senha'} type="password"
          value={senha} onChange={e=>setSenha(e.target.value)} error={errors.senha} />
        {perfil === 'professor' && (
          <Select label="Vincular ao Professor" value={profId} onChange={e=>setProfId(e.target.value)}>
            <option value="">Selecione...</option>
            {professores.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </Select>
        )}
        {perfil === 'aluno' && (
          <Select label="Turma do Aluno" value={turmaId} onChange={e=>setTurmaId(e.target.value)}>
            <option value="">Selecione...</option>
            {turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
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

export default function Usuarios() {
  const { usuarios, removeUsuario, usuario: eu } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser]   = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [busca, setBusca]         = useState('');

  const filtrados = usuarios.filter(u =>
    u.nome.toLowerCase().includes(busca.toLowerCase()) ||
    u.email.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Usuários</h1>
          <p className="page-sub">{usuarios.length} usuário{usuarios.length!==1?'s':''} cadastrado{usuarios.length!==1?'s':''}</p>
        </div>
        <Button variant="primary" onClick={()=>{ setEditUser(null); setModalOpen(true); }}>+ Novo Usuário</Button>
      </div>

      <div style={{marginBottom:16}}>
        <Input placeholder="Buscar por nome ou e-mail..." value={busca} onChange={e=>setBusca(e.target.value)} />
      </div>

      {filtrados.length === 0 ? (
        <Empty title="Nenhum usuário" sub="Cadastre o primeiro usuário." />
      ) : (
        <div className="users-grid">
          {filtrados.map(u => (
            <Card key={u.id} className="user-card">
              <div className="user-card__avatar" data-perfil={u.perfil}>
                {u.nome.charAt(0).toUpperCase()}
              </div>
              <div className="user-card__info">
                <div className="user-card__nome">{u.nome} {u.id === eu?.id && <span className="user-card__eu">(você)</span>}</div>
                <div className="user-card__email">{u.email}</div>
                <Badge color={PERFIL_COLOR[u.perfil]||'gray'}>{PERFIL_LABEL[u.perfil]||u.perfil}</Badge>
              </div>
              <div className="user-card__actions">
                <Button variant="ghost" size="sm" onClick={()=>{ setEditUser(u); setModalOpen(true); }}>Editar</Button>
                {u.id !== eu?.id && (
                  <Button variant="danger" size="sm" onClick={()=>setConfirmId(u.id)}>Excluir</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <UsuarioModal open={modalOpen} onClose={()=>setModalOpen(false)} usuario={editUser} />
      <Confirm
        open={!!confirmId} onClose={()=>setConfirmId(null)}
        title="Excluir Usuário" message="Tem certeza? Esta ação não pode ser desfeita."
        onConfirm={()=>{ removeUsuario(confirmId); toast('Usuário excluído.','error'); }}
      />
    </div>
  );
}
