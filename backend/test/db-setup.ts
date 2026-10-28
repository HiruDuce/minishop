import { execSync } from 'child_process';

export default async function () {
  const databaseUrl =
    process.env.DATABASE_URL_TEST ??
    'postgresql://postgres:postgres@localhost:5433/minishop_test';
  process.env.DATABASE_URL = databaseUrl;
  execSync('npx prisma migrate reset --force --skip-seed', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}
