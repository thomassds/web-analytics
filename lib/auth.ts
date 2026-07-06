import { ApiError, clearToken, postJson, setToken } from './api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

const USER_KEY = 'margem.user';

function persist(res: LoginResponse): AuthUser {
  const user: AuthUser = {
    id: res.user.id,
    name: res.user.name,
    email: res.user.email,
  };
  setToken(res.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const res = await postJson<LoginResponse>('/auth', { email, password });
  return persist(res);
}

/** Cadastro (nome/email/senha) → cria a conta e já faz login. */
export async function register(
  name: string,
  email: string,
  password: string,
): Promise<AuthUser> {
  await postJson<{ userId: string }>('/auth/onboarding', {
    name,
    email,
    password,
  });
  return login(email, password);
}

export function logout(): void {
  clearToken();
  localStorage.removeItem(USER_KEY);
}

/** Traduz o código de erro da API para uma mensagem em pt-BR. */
export function authErrorMessage(err: unknown): string {
  const code = err instanceof ApiError ? err.code : '';
  switch (code) {
    case 'INVALID_CREDENTIALS':
    case 'USER_NOT_FOUND':
      return 'E-mail ou senha incorretos.';
    case 'EMAIL_ALREADY_EXISTS':
      return 'Já existe uma conta com esse e-mail. Faça login.';
    case 'INVALID_EMAIL_FORMAT':
      return 'E-mail inválido.';
    case 'WEAK_PASSWORD':
      return 'A senha precisa ter 8+ caracteres, com ao menos 1 maiúscula e 1 número.';
    case 'VALIDATION_ERROR':
      return 'Confira os dados informados.';
    default:
      return 'Algo deu errado. Tente novamente.';
  }
}
