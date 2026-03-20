import React, { useState } from 'react';
import { DataProvider, useData } from './context/DataContext';
import { ToastContainer } from './components/ui';
import Header          from './components/layout/Header';
import Sidebar         from './components/layout/Sidebar';
import Login           from './pages/Login';
import Dashboard       from './pages/Dashboard';
import Cronograma      from './pages/Cronograma';
import Turmas          from './pages/Turmas';
import Disponibilidade from './pages/Disponibilidade';
import Nichos          from './pages/Nichos';
import Acompanhamento  from './pages/Acompanhamento';
import Usuarios        from './pages/Usuarios';
import { Professores } from './pages/Cadastros';
import './styles/globals.css';
import './App.css';

function AppContent() {
  const { usuario, loading } = useData();
  const [page, setPage]           = useState('dashboard');
  const [sidebarOpen, setSidebar] = useState(false);

  if (loading) return (
    <div style={{height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',
      background:'linear-gradient(135deg,#0a3a52,#0c6ea0)'}}>
      <div style={{textAlign:'center'}}>
        <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:36,color:'#fff',
          letterSpacing:'.1em',fontWeight:800}}>QUAD CONCURSOS</div>
        <div style={{color:'rgba(255,255,255,.6)',fontSize:13,marginTop:8}}>Carregando...</div>
      </div>
    </div>
  );

  if (!usuario) return <Login />;
  function navigate(p) { setPage(p); setSidebar(false); }

  const pages = {
    dashboard:       <Dashboard onNavigate={navigate} />,
    cronograma:      <Cronograma />,
    turmas:          <Turmas />,
    professores:     <Professores />,
    disponibilidade: <Disponibilidade />,
    nichos:          <Nichos />,
    acompanhamento:  <Acompanhamento />,
    usuarios:        <Usuarios />,
  };

  return (
    <div className="app">
      <Header onMenuToggle={()=>setSidebar(o=>!o)} sidebarOpen={sidebarOpen} />
      <div className="app__body">
        <Sidebar open={sidebarOpen} currentPage={page} onNavigate={navigate} />
        <main className="app__main">
          <div className="app__content">{pages[page] || pages.dashboard}</div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return <DataProvider><AppContent /></DataProvider>;
}
