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

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.push('/');
    } catch (err) {
      setError(authErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Entrar" subtitle="Acesse sua conta Margem+.">
      <form onSubmit={onSubmit} noValidate>
        <AuthError>{error}</AuthError>
        <Field
          label="E-mail"
          type="email"
          autoComplete="email"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
        />
        <Field
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
        <SubmitButton loading={loading}>Entrar</SubmitButton>
      </form>
      <AuthFooter text="Não tem conta?" linkLabel="Criar conta" href="/register" />
    </AuthShell>
  );
}
