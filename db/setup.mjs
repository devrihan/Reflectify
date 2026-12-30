// npm run db:setup                      creates the community tables
// npm run db:setup -- --moderator <id>  makes a member a moderator
import { readFile } from 'node:fs/promises';
import pg from 'pg';

try {
  process.loadEnvFile('.env.local');
} catch {
  // The variables can also come from the shell.
}
// The website's own login is not allowed to do this, so an owner's address can be given just for setup.
const url = process.env.SETUP_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL in .env.local first.');
  process.exit(1);
}
const ca = process.env.DATABASE_CA_FILE;
const client = new pg.Client(ca ? { connectionString: url, ssl: { ca: await readFile(ca, 'utf8') } } : { connectionString: url });
await client.connect();
try {
  await client.query(await readFile(new URL('community.sql', import.meta.url), 'utf8'));
  console.log('Community tables are ready.');
  const flag = process.argv.indexOf('--moderator');
  if (flag !== -1) {
    const { rowCount } = await client.query('update reflectify.members set moderator = true where id = $1', [process.argv[flag + 1]]);
    console.log(rowCount ? 'That member is now a moderator.' : 'No member has that ID.');
    if (!rowCount) process.exitCode = 1;
  }
} finally {
  await client.end();
}
