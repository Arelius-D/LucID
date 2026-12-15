// Minimal SigV4 client for the tests only (talks to the Versity container directly).
import crypto from 'node:crypto';

export const S3CFG = {
  endpoint: process.env.T_S3_ENDPOINT || 'http://127.0.0.1:4290',
  bucket: process.env.T_S3_BUCKET || 'lucid-test',
  keyId: 'testkey',
  secret: 'testsecret12345',
  // Versity refuses "auto": it signs as us-east-1.
  region: process.env.T_S3_REGION || 'us-east-1'
};

const rfc3986 = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d, 'utf8').digest();

export async function s3(method, key, { body, query = {}, headers = {}, cfg = S3CFG } = {}) {
  const base = new URL(cfg.endpoint);
  const path = base.pathname.replace(/\/+$/, '') + '/' + rfc3986(cfg.bucket) + (key ? '/' + key.split('/').map(rfc3986).join('/') : '');
  const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(body === undefined ? '' : body).digest('hex');
  const qs = Object.keys(query).sort().map(k => rfc3986(k) + '=' + rfc3986(String(query[k]))).join('&');
  const signed = { host: base.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  for (const [k, v] of Object.entries(headers)) signed[k.toLowerCase()] = String(v);
  const names = Object.keys(signed).sort();
  const creq = [method, path, qs, names.map(n => `${n}:${signed[n].trim()}\n`).join(''), names.join(';'), payloadHash].join('\n');
  const scope = `${day}/${cfg.region}/s3/aws4_request`;
  const sts = ['AWS4-HMAC-SHA256', amzDate, scope, crypto.createHash('sha256').update(creq).digest('hex')].join('\n');
  let k = hmac('AWS4' + cfg.secret, day);
  for (const p of [cfg.region, 's3', 'aws4_request']) k = hmac(k, p);
  const sig = crypto.createHmac('sha256', k).update(sts).digest('hex');
  const { host, ...sent } = signed;
  sent.authorization = `AWS4-HMAC-SHA256 Credential=${cfg.keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}`;
  return fetch(base.origin + path + (qs ? '?' + qs : ''), { method, headers: sent, body });
}

export async function list(prefix, cfg = S3CFG) {
  const out = [];
  let token = null;
  do {
    const query = { 'list-type': '2', prefix };
    if (token) query['continuation-token'] = token;
    const res = await s3('GET', '', { query, cfg });
    const xml = await res.text();
    if (!res.ok) throw new Error('list ' + res.status + ' ' + xml);
    for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const key = (/<Key>([^<]*)<\/Key>/.exec(m[1]) || [])[1];
      const lm = (/<LastModified>([^<]*)<\/LastModified>/.exec(m[1]) || [])[1];
      out.push({ key, lastModified: lm });
    }
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml) || [])[1] : null;
  } while (token);
  return out;
}
