import React from 'react';
import { useData } from '../../context/DataContext';
import { Badge } from '../ui';
import './Header.css';

const PERFIL_LABEL = {
  coordenacao: 'Coordenação',
  gestao:      'Gestão',
  professor:   'Professor',
  aluno:       'Aluno',
};
const PERFIL_COLOR = {
  coordenacao: 'accent',
  gestao:      'purple',
  professor:   'blue',
  aluno:       'green',
};

export default function Header({ onMenuToggle, sidebarOpen }) {
  const { usuario, logout } = useData();

  return (
    <header className="header">
      <div className="header__left">
        <button className="header__menu-btn" onClick={onMenuToggle} aria-label="Menu">
          <span className={`hamburger ${sidebarOpen ? 'hamburger--open' : ''}`}>
            <span /><span /><span />
          </span>
        </button>
        <div className="header__brand">
          <span className="header__brand-quad">QUAD</span>
          <span className="header__brand-cronos">CONCURSOS</span>
        </div>
      </div>

      <div className="header__right">
        {usuario && (
          <>
            <Badge color={PERFIL_COLOR[usuario.perfil]}>
              {PERFIL_LABEL[usuario.perfil]}
            </Badge>
            <div className="header__user">
              <div className="header__avatar">
                {usuario.nome.charAt(0).toUpperCase()}
              </div>
              <span className="header__user-name">{usuario.nome}</span>
            </div>
            <button className="header__logout" onClick={logout} title="Sair">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
