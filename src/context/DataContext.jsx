import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const DataContext = createContext(null);

function normalize(obj) {
  if (!obj) return obj;
  const map = {
    carga_horaria:            'cargaHoraria',
    data_inicio:              'dataInicio',
    data_fim:                 'dataFim',
    turma_id:                 'turmaId',
    professor_id:             'professorId',
    nicho_id:                 'nichoId',
    dia_idx:                  'diaIdx',
    disponibilidade_editavel: 'disponibilidadeEditavel',
    bloqueado_por:            'bloqueadoPor',
    bloqueado_em:             'bloqueadoEm',
    created_at:               'createdAt',
    updated_at:               'updatedAt',
  };
  const result = {};
  for (const key in obj) {
    const newKey = map[key] || key;
    result[newKey] = obj[key];
  }
  return result;
}

export function DataProvider({ children }) {
  const [professores,      setProfessores]      = useState([]);
  const [turmas,           setTurmas]           = useState([]);
  const [cronogramas,      setCronogramas]       = useState([]);
  const [semanaLocks,      setSemanaLocks]       = useState({});
  const [disponibilidades, setDisponibilidades]  = useState([]);
  const [nichos,           setNichos]            = useState([]);
  const [disciplinaNichos, setDisciplinaNichos]  = useState([]); // {id, disciplina, nichoId, assuntos}
  const [vinculos,         setVinculos]          = useState([]); // {id, professorId, turmaId, disciplina}
  const [usuarios,         setUsuarios]          = useState([]);
  const [usuario,          setUsuario]           = useState(null);
  const [loading,          setLoading]           = useState(true);

  // ── Auth ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) carregarPerfil(session.user.id);
      else setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (session) carregarPerfil(session.user.id);
      else { setUsuario(null); setLoading(false); }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function carregarPerfil(userId) {
    const { data } = await supabase.from('perfis').select('*').eq('id', userId).single();
    if (data) setUsuario(normalize(data));
    setLoading(false);
  }

  useEffect(() => {
    if (!usuario) return;
    Promise.all([
      fetchProfessores(), fetchTurmas(), fetchCronogramas(),
      fetchDisponibilidades(), fetchNichos(), fetchDisciplinaNichos(), fetchVinculos(),
    ]);
    if (usuario.perfil === 'coordenacao') fetchUsuarios();
  }, [usuario?.id]);

  // ── Nichos ────────────────────────────────────────────────────────────────
  async function fetchNichos() {
    const { data } = await supabase.from('nichos').select('*').order('nome');
    if (data) setNichos(data.map(normalize));
  }
  const addNicho = useCallback(async (dados) => {
    const { data } = await supabase.from('nichos')
      .insert({ nome: dados.nome.trim(), descricao: dados.descricao || '' })
      .select().single();
    if (!data) return null;
    const n = normalize(data);
    setNichos(ns => [...ns, n].sort((a,b) => a.nome.localeCompare(b.nome)));
    return n;
  }, []);
  const updateNicho = useCallback(async (id, dados) => {
    const { data } = await supabase.from('nichos')
      .update({ nome: dados.nome.trim(), descricao: dados.descricao || '' })
      .eq('id', id).select().single();
    if (!data) return;
    setNichos(ns => ns.map(n => n.id === id ? normalize(data) : n));
  }, []);
  const removeNicho = useCallback(async (id) => {
    await supabase.from('nichos').delete().eq('id', id);
    setNichos(ns => ns.filter(n => n.id !== id));
  }, []);

  // ── Disciplinas dentro do nicho ───────────────────────────────────────────
  async function fetchDisciplinaNichos() {
    const { data } = await supabase.from('disciplina_nichos').select('*').order('disciplina');
    if (data) setDisciplinaNichos(data.map(normalize));
  }
  // Disciplinas de um nicho específico
  const getDisciplinasDoNicho = useCallback((nichoId) => {
    return disciplinaNichos.filter(d => d.nichoId === nichoId);
  }, [disciplinaNichos]);

  // Adicionar disciplina ao nicho
  const addDisciplinaAoNicho = useCallback(async (nichoId, nomeDisciplina) => {
    const nome = nomeDisciplina.trim();
    if (!nome || !nichoId) return null;
    const { data, error } = await supabase.from('disciplina_nichos')
      .insert({ disciplina: nome, nicho_id: nichoId, assuntos: [] })
      .select().single();
    if (error || !data) return null;
    const d = normalize(data);
    setDisciplinaNichos(ds => [...ds, d]);
    return d;
  }, []);

  // Atualizar plano de aula (assuntos)
  const savePlanoAula = useCallback(async (disciplinaNichoId, assuntos) => {
    const { data } = await supabase.from('disciplina_nichos')
      .update({ assuntos })
      .eq('id', disciplinaNichoId).select().single();
    if (!data) return;
    setDisciplinaNichos(ds => ds.map(d => d.id === disciplinaNichoId ? normalize(data) : d));
  }, []);

  const removeDisciplinaDoNicho = useCallback(async (id) => {
    await supabase.from('disciplina_nichos').delete().eq('id', id);
    setDisciplinaNichos(ds => ds.filter(d => d.id !== id));
  }, []);

  // ── Vínculos professor ↔ turma ↔ disciplina ───────────────────────────────
  async function fetchVinculos() {
    const { data } = await supabase.from('professor_vinculos').select('*');
    if (data) setVinculos(data.map(normalize));
  }
  const addVinculo = useCallback(async (professorId, turmaId, disciplina) => {
    const { data, error } = await supabase.from('professor_vinculos')
      .insert({ professor_id: professorId, turma_id: turmaId, disciplina })
      .select().single();
    if (error || !data) return null;
    setVinculos(vs => [...vs, normalize(data)]);
    return normalize(data);
  }, []);
  const removeVinculo = useCallback(async (id) => {
    await supabase.from('professor_vinculos').delete().eq('id', id);
    setVinculos(vs => vs.filter(v => v.id !== id));
  }, []);

  // Vínculos de uma turma: [{professorId, disciplina}]
  const getVinculosDaTurma = useCallback((turmaId) => {
    return vinculos.filter(v => v.turmaId === turmaId);
  }, [vinculos]);

  // Vínculos de um professor: [{turmaId, disciplina}]
  const getVinculosDoProfessor = useCallback((professorId) => {
    return vinculos.filter(v => v.professorId === professorId);
  }, [vinculos]);

  // Disciplinas que um professor leciona em uma turma
  const getDisciplinasProfTurma = useCallback((professorId, turmaId) => {
    return vinculos.filter(v => v.professorId === professorId && v.turmaId === turmaId)
      .map(v => v.disciplina);
  }, [vinculos]);

  // Professor de uma disciplina em uma turma
  const getProfDaDisciplinaNaTurma = useCallback((turmaId, disciplina) => {
    const v = vinculos.find(v => v.turmaId === turmaId && v.disciplina === disciplina);
    return v ? v.professorId : null;
  }, [vinculos]);

  // ── Professores ───────────────────────────────────────────────────────────
  async function fetchProfessores() {
    const { data } = await supabase.from('professores').select('*').order('nome');
    if (data) setProfessores(data.map(normalize));
  }
  const addProfessor = useCallback(async (dados) => {
    const { data } = await supabase.from('professores')
      .insert({ nome: dados.nome, email: dados.email || null, disponibilidade_editavel: true })
      .select().single();
    if (!data) return null;
    const p = normalize(data);
    setProfessores(ps => [...ps, p]);
    return p;
  }, []);
  const updateProfessor = useCallback(async (id, dados) => {
    const { data } = await supabase.from('professores')
      .update({ nome: dados.nome, email: dados.email || null })
      .eq('id', id).select().single();
    if (!data) return;
    setProfessores(ps => ps.map(p => p.id === id ? normalize(data) : p));
  }, []);
  const removeProfessor = useCallback(async (id) => {
    await supabase.from('professores').delete().eq('id', id);
    setProfessores(ps => ps.filter(p => p.id !== id));
  }, []);
  const toggleDisponibilidadeEditavel = useCallback(async (id) => {
    const prof = professores.find(p => p.id === id);
    if (!prof) return;
    const novoValor = !(prof.disponibilidadeEditavel !== false);
    const { data } = await supabase.from('professores')
      .update({ disponibilidade_editavel: novoValor })
      .eq('id', id).select().single();
    if (!data) return;
    setProfessores(ps => ps.map(p => p.id === id ? normalize(data) : p));
  }, [professores]);

  // ── Turmas ────────────────────────────────────────────────────────────────
  async function fetchTurmas() {
    const { data } = await supabase.from('turmas').select('*').order('nome');
    if (data) setTurmas(data.map(normalize));
  }
  const addTurma = useCallback(async (dados) => {
    const { data } = await supabase.from('turmas').insert({
      nome: dados.nome, turno: dados.turno,
      status: dados.status || 'em andamento',
      carga_horaria: dados.cargaHoraria || 180,
      data_inicio: dados.dataInicio || null,
      data_fim: dados.dataFim || null,
      planejamento: dados.planejamento || [],
      nicho_id: dados.nichoId || null,
    }).select().single();
    if (!data) return null;
    const t = normalize(data);
    setTurmas(ts => [...ts, t]);
    return t;
  }, []);
  const updateTurma = useCallback(async (id, dados) => {
    const { data } = await supabase.from('turmas').update({
      nome: dados.nome, turno: dados.turno, status: dados.status,
      carga_horaria: dados.cargaHoraria,
      data_inicio: dados.dataInicio || null,
      data_fim: dados.dataFim || null,
      planejamento: dados.planejamento || [],
      nicho_id: dados.nichoId || null,
    }).eq('id', id).select().single();
    if (!data) return;
    setTurmas(ts => ts.map(t => t.id === id ? normalize(data) : t));
  }, []);
  const removeTurma = useCallback(async (id) => {
    await supabase.from('turmas').delete().eq('id', id);
    setTurmas(ts => ts.filter(t => t.id !== id));
  }, []);

  // ── Cronogramas ───────────────────────────────────────────────────────────
  async function fetchCronogramas() {
    const { data } = await supabase.from('cronogramas').select('*');
    if (data) setCronogramas(data.map(c => ({ ...normalize(c), turmaId: c.turma_id })));
  }
  const getCronograma = useCallback((semana, turmaId) => {
    return cronogramas.find(c => c.semana === semana && c.turmaId === turmaId) || null;
  }, [cronogramas]);
  const getEncontrosRealizados = useCallback((turmaId, disciplina) => {
    return cronogramas
      .filter(c => c.turmaId === turmaId).flatMap(c => c.encontros || [])
      .filter(e => e.realizado && (!disciplina || e.disciplina === disciplina));
  }, [cronogramas]);
  const saveCronograma = useCallback(async (semana, turmaId, encontros) => {
    if (semanaLocks[semana]?.bloqueado) return { locked: true };
    const { data } = await supabase.from('cronogramas')
      .upsert({ semana, turma_id: turmaId, encontros }, { onConflict: 'semana,turma_id' })
      .select().single();
    if (!data) return;
    const novo = { ...normalize(data), turmaId: data.turma_id };
    setCronogramas(cs => {
      const idx = cs.findIndex(c => c.semana === semana && c.turmaId === turmaId);
      if (idx >= 0) { const n = [...cs]; n[idx] = novo; return n; }
      return [...cs, novo];
    });
  }, [semanaLocks]);

  // Trava de semana
  const isSemanaLocked   = useCallback((semana) => semanaLocks[semana]?.bloqueado === true, [semanaLocks]);
  const toggleSemanaLock = useCallback(async (semana) => {
    const atual   = semanaLocks[semana]?.bloqueado === true;
    const novoVal = !atual;
    const { data: userData } = await supabase.auth.getUser();
    const { data } = await supabase.from('cronograma_semana_lock')
      .upsert({ semana, bloqueado: novoVal, bloqueado_por: novoVal ? userData?.user?.id : null, bloqueado_em: novoVal ? new Date().toISOString() : null }, { onConflict: 'semana' })
      .select().single();
    if (!data) return;
    setSemanaLocks(ls => ({ ...ls, [semana]: normalize(data) }));
    return novoVal;
  }, [semanaLocks]);
  const fetchSemanaLock = useCallback(async (semana) => {
    const { data } = await supabase.from('cronograma_semana_lock').select('*').eq('semana', semana).single();
    if (data) setSemanaLocks(ls => ({ ...ls, [semana]: normalize(data) }));
  }, []);

  // ── Disponibilidades ──────────────────────────────────────────────────────
  async function fetchDisponibilidades() {
    const { data } = await supabase.from('disponibilidades').select('*');
    if (data) setDisponibilidades(data.map(normalize));
  }
  const getDisponibilidade = useCallback((professorId, semana, diaIdx, turno, slot) => {
    const d = disponibilidades.find(d =>
      d.professorId === professorId && d.semana === semana &&
      d.diaIdx === diaIdx && d.turno === turno && d.slot === slot
    );
    return d ? d.disponivel : false;
  }, [disponibilidades]);
  const saveDisponibilidade = useCallback(async (professorId, semana, diaIdx, turno, slot, disponivel) => {
    const prof = professores.find(p => p.id === professorId);
    if (prof && prof.disponibilidadeEditavel === false) return { locked: true };
    const { data } = await supabase.from('disponibilidades')
      .upsert({ professor_id: professorId, semana, dia_idx: diaIdx, turno, slot, disponivel }, { onConflict: 'professor_id,semana,dia_idx,turno,slot' })
      .select().single();
    if (!data) return;
    const novo = normalize(data);
    setDisponibilidades(ds => {
      const idx = ds.findIndex(d => d.professorId === professorId && d.semana === semana && d.diaIdx === diaIdx && d.turno === turno && d.slot === slot);
      if (idx >= 0) { const n = [...ds]; n[idx] = novo; return n; }
      return [...ds, novo];
    });
  }, [disponibilidades, professores]);

  // ── Usuários ──────────────────────────────────────────────────────────────
  async function fetchUsuarios() {
    const { data } = await supabase.from('perfis').select('*').order('nome');
    if (data) setUsuarios(data.map(normalize));
  }
  const addUsuario = useCallback(async (dados) => {
    const { data: authData, error: authErr } = await supabase.auth.signUp({ email: dados.email, password: dados.senha });
    if (authErr || !authData.user) return { ok: false, erro: authErr?.message };
    await supabase.from('perfis').insert({ id: authData.user.id, nome: dados.nome, perfil: dados.perfil, professor_id: dados.professorId || null, turma_id: dados.turmaId || null });
    await fetchUsuarios();
    return { ok: true };
  }, []);
  const updateUsuario = useCallback(async (id, dados) => {
    await supabase.from('perfis').update({ nome: dados.nome, perfil: dados.perfil, professor_id: dados.professorId || null, turma_id: dados.turmaId || null }).eq('id', id);
    await fetchUsuarios();
    if (id === usuario?.id) await carregarPerfil(id);
  }, [usuario?.id]);
  const removeUsuario = useCallback(async (id) => {
    await supabase.from('perfis').delete().eq('id', id);
    setUsuarios(us => us.filter(u => u.id !== id));
  }, []);

  const login  = useCallback(async (email, senha) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) return { ok: false, erro: 'E-mail ou senha incorretos.' };
    return { ok: true };
  }, []);
  const logout = useCallback(async () => { await supabase.auth.signOut(); }, []);

  const getStatsGeral = useCallback(() => {
    const ativas         = turmas.filter(t => t.status === 'em andamento').length;
    const totalEncontros = cronogramas.reduce((s, c) => s + (c.encontros?.length || 0), 0);
    const realizados     = cronogramas.reduce((s, c) => s + (c.encontros?.filter(e => e.realizado)?.length || 0), 0);
    return { ativas, totalEncontros, realizados };
  }, [turmas, cronogramas]);

  const value = {
    professores, turmas, cronogramas, disponibilidades,
    nichos, disciplinaNichos, vinculos, usuarios, usuario, loading,
    login, logout,
    addNicho, updateNicho, removeNicho,
    getDisciplinasDoNicho, addDisciplinaAoNicho, savePlanoAula, removeDisciplinaDoNicho,
    addVinculo, removeVinculo, getVinculosDaTurma, getVinculosDoProfessor,
    getDisciplinasProfTurma, getProfDaDisciplinaNaTurma,
    addProfessor, updateProfessor, removeProfessor, toggleDisponibilidadeEditavel,
    addTurma, updateTurma, removeTurma,
    getCronograma, saveCronograma, getEncontrosRealizados,
    isSemanaLocked, toggleSemanaLock, fetchSemanaLock,
    getDisponibilidade, saveDisponibilidade,
    addUsuario, updateUsuario, removeUsuario,
    getStatsGeral,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve estar dentro do DataProvider');
  return ctx;
}
