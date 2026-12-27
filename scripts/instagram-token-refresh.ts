// Monthly refresh of the Instagram access token (long-lived tokens expire
// after 60 days). Reads the live token from Netlify, asks Instagram for a new
// one, writes it back to Netlify and starts a new deploy so the site uses it.
// The token is never printed. Needs NETLIFY_AUTH_TOKEN (personal access
// token, a GitHub Secret) plus NETLIFY_SITE_ID and NETLIFY_ACCOUNT_ID (set in
// the workflow).
// Run with: npm run instagram:refresh
import {
  INSTAGRAM_TOKEN_KEY,
  cleanToken,
  describeToken,
  envWrite,
  liveEnvValue,
  parseRefresh,
  safeApiMessage,
  type NetlifyEnvValue,
  type RefreshResponse,
} from '../src/lib/instagramToken';

const NETLIFY = 'https://api.netlify.com/api/v1';

function fail(message: string): never {
  console.error(`Instagram-token verversen mislukt: ${message}`);
  process.exit(1);
}

const netlifyToken = process.env.NETLIFY_AUTH_TOKEN;
const siteId = process.env.NETLIFY_SITE_ID;
const accountId = process.env.NETLIFY_ACCOUNT_ID;
if (!netlifyToken || !siteId || !accountId) {
  fail(
    'NETLIFY_AUTH_TOKEN (GitHub Secret), NETLIFY_SITE_ID of NETLIFY_ACCOUNT_ID ontbreekt.',
  );
}

async function netlify<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${NETLIFY}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${netlifyToken}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  if (!response.ok) {
    const reason = safeApiMessage(await response.text().catch(() => ''));
    fail(
      `Netlify gaf HTTP ${response.status} op ${init.method ?? 'GET'} ${path.split('?')[0]}. ${reason}`,
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as T;
}

const site = await netlify<{ name?: string }>(`/sites/${siteId}`);
const envPath = `/accounts/${accountId}/env/${INSTAGRAM_TOKEN_KEY}?site_id=${siteId}`;

const variable = await netlify<{
  values?: NetlifyEnvValue[];
  is_secret?: boolean;
}>(envPath);
if (variable.is_secret) {
  fail(
    `${INSTAGRAM_TOKEN_KEY} staat in Netlify gemarkeerd als "Contains secret values"; dan geeft Netlify de waarde niet vrij. Zet de variabele opnieuw, zonder dat vinkje.`,
  );
}
const current = liveEnvValue(variable.values ?? []);
if (!current) {
  fail(
    `${INSTAGRAM_TOKEN_KEY} heeft in Netlify geen leesbare waarde voor productie. Staat "Contains secret values" aan? Dan kan de API hem niet lezen.`,
  );
}

const refreshUrl = new URL('https://graph.instagram.com/refresh_access_token');
refreshUrl.searchParams.set('grant_type', 'ig_refresh_token');
const currentToken = cleanToken(current.value);
refreshUrl.searchParams.set('access_token', currentToken);
const refreshResponse = await fetch(refreshUrl);
const refreshed = parseRefresh(
  refreshResponse.status,
  (await refreshResponse.json().catch(() => ({}))) as RefreshResponse,
);
if ('error' in refreshed) {
  fail(
    `${refreshed.error}. De waarde in Netlify: ${describeToken(currentToken)}. Is het token verlopen of niet goed geplakt? Maak dan met de hand een nieuw token en zet het in Netlify.`,
  );
}

const write = envWrite(current.context, refreshed.token);
await netlify(envPath, {
  method: write.method,
  body: JSON.stringify(write.body),
});
await netlify(`/sites/${siteId}/builds`, { method: 'POST' });

console.log(
  `Instagram-token ververst voor ${site.name ?? 'de site'}: weer ${refreshed.expiresInDays} dagen geldig. Nieuwe deploy gestart.`,
);
