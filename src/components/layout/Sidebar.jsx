import React from 'react';
import { useData } from '../../context/DataContext';
import './Sidebar.css';

const NAV = [
  { icon:'⊞', label:'Dashboard',       page:'dashboard',       perfis:['coordenacao','gestao','professor','aluno'] },
  { icon:'📅', label:'Cronograma',      page:'cronograma',      perfis:['coordenacao','gestao','professor','aluno'] },
  { icon:'🏫', label:'Turmas',          page:'turmas',          perfis:['coordenacao','gestao'] },
  { icon:'👨‍🏫', label:'Professores',    page:'professores',     perfis:['coordenacao','gestao'] },
  { icon:'📋', label:'Disponibilidade', page:'disponibilidade', perfis:['coordenacao','gestao','professor'] },
  { icon:'🎯', label:'Nichos',          page:'nichos',          perfis:['coordenacao','gestao'] },
  { icon:'📊', label:'Acompanhamento',  page:'acompanhamento',  perfis:['coordenacao','gestao'] },
  { icon:'👥', label:'Usuários',        page:'usuarios',        perfis:['coordenacao'] },
];

export default function Sidebar({ open, currentPage, onNavigate }) {
  const { usuario } = useData();
  if (!usuario) return null;
  const navItems = NAV.filter(n => n.perfis.includes(usuario.perfil));
  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={() => onNavigate(currentPage)} />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <nav className="sidebar__nav">
          {navItems.map(item => (
            <button key={item.page}
              className={`sidebar__item ${currentPage === item.page ? 'sidebar__item--active' : ''}`}
              onClick={() => onNavigate(item.page)}>
              <span className="sidebar__icon">{item.icon}</span>
              <span className="sidebar__label">{item.label}</span>
              {currentPage === item.page && <span className="sidebar__indicator" />}
            </button>
          ))}
        </nav>
        <div className="sidebar__footer">
          <div className="sidebar__version">v6.0 · Quad Concursos</div>
        </div>
      </aside>
    </>
  );
}
