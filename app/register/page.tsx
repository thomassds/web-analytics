'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { authErrorMessage } from '@/lib/auth';
import {
  AuthError,
  AuthFooter,
  AuthShell,
  Field,
  SubmitButton,
} from '@/components/auth-ui';

const PASSWORD_OK = (p: string) =>
  p.length >= 8 && /[A-Z]/.test(p) && /[0-9]/.test(p);

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Informe seu nome.');
    if (!PASSWORD_OK(password))
      return setError(
        'A senha precisa ter 8+ caracteres, com ao menos 1 maiúscula e 1 número.',
      );
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.push('/');
    } catch (err) {
      setError(authErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Grátis. Leva menos de um minuto."
    >
      <form onSubmit={onSubmit} noValidate>
        <AuthError>{error}</AuthError>
        <Field
          label="Nome"
          type="text"
          autoComplete="name"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome"
        />
        <Field
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
        />
        <Field
          label="Senha"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres, 1 maiúscula e 1 número"
        />
        <SubmitButton loading={loading}>Criar conta</SubmitButton>
      </form>
      <AuthFooter text="Já tem conta?" linkLabel="Entrar" href="/login" />
    </AuthShell>
  );
}
