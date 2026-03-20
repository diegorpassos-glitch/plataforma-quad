import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Input, Button } from '../components/ui';
import './Login.css';

export default function Login() {
  const { login } = useData();
  const [email,   setEmail]   = useState('');
  const [senha,   setSenha]   = useState('');
  const [erro,    setErro]    = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setLoading(true);
    const res = await login(email, senha);
    if (!res.ok) setErro(res.erro);
    setLoading(false);
  }

  return (
    <div className="login">
      <div className="login__bg">
        <div className="login__bg-orb login__bg-orb--1" />
        <div className="login__bg-orb login__bg-orb--2" />
        <div className="login__bg-grid" />
      </div>

      <div className="login__box">
        <div className="login__brand">
          <div className="login__logo">Q</div>
          <div>
            <div className="login__title">QUAD CONCURSOS</div>
            <div className="login__sub">Plataforma de Gestão Pedagógica</div>
          </div>
        </div>

        <form className="login__form" onSubmit={handleSubmit}>
          <Input
            label="E-mail"
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <Input
            label="Senha"
            type="password"
            placeholder="••••••••"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            required
          />
          {erro && <div className="login__error">{erro}</div>}
          <Button type="submit" variant="primary" size="lg" className="login__btn" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>

        <p className="login__footer">
          Primeiro acesso? Solicite seu e-mail e senha à coordenação.
        </p>
      </div>
    </div>
  );
}
