// Credentials and URLs come only from the environment (EVAL_* are supplied by the evaluator).

export type DemoRole = 'admin' | 'auditor' | 'technician';

export interface Credentials {
  username: string;
  password: string;
}

export const API_BASE_URL = (process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(
  /\/+$/,
  '',
);

export function credentials(role: DemoRole): Credentials {
  const prefix = `EVAL_${role.toUpperCase()}`;
  const username = process.env[`${prefix}_USERNAME`];
  const password = process.env[`${prefix}_PASSWORD`];
  if (!username || !password) {
    throw new Error(
      `Missing ${prefix}_USERNAME / ${prefix}_PASSWORD. Set all EVAL_* variables (see .env.example) ` +
        'and seed the API with the same values (python manage.py seed_demo) before running Playwright.',
    );
  }
  return { username, password };
}

export const ROLE_LABEL: Record<DemoRole, string> = {
  admin: 'ADMIN',
  auditor: 'AUDITOR',
  technician: 'TECHNICIAN',
};
