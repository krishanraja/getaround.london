// Read-only look at the live site: does each part a visitor needs still answer?
// Venues are left out on purpose: that endpoint calls Google Places, which is billed.
const SITE = process.env.SITE || 'https://getaround.london';

const CHECKS = [
    ['home page', '/', async (r) => (await r.text()).includes('getaround') || 'the page does not name getaround'],
    ['live line status', '/api/status', async (r) => {
        const body = await r.json();
        return body.reason ? `TfL lookup failed (${body.reason})` : typeof body.lines === 'object' || 'no lines in the answer';
    }],
    ['preview card', '/api/og?from=brixton&to=camden-town', async (r) => {
        const type = r.headers.get('content-type') || '';
        const bytes = (await r.arrayBuffer()).byteLength;
        return (type.includes('image/png') && bytes > 10000) || `${type}, ${bytes} bytes`;
    }],
    ['shared plan page', '/p?from=brixton&to=camden-town', async (r) => /og:image/.test(await r.text()) || 'no preview image in the page'],
    ['sitemap', '/sitemap.xml', async (r) => (await r.text()).includes('<sitemapindex') || 'not a sitemap index'],
];

async function attempt(path, judge) {
    try {
        const r = await fetch(SITE + path, { signal: AbortSignal.timeout(20000) });
        if (!r.ok) return `HTTP ${r.status}`;
        const verdict = await judge(r);
        return verdict === true ? null : verdict;
    } catch (e) {
        return e.message;
    }
}

let failed = 0;
for (const [name, path, judge] of CHECKS) {
    let problem;
    for (let i = 0; i < 3; i++) {
        if (i) await new Promise((r) => setTimeout(r, 30000)); // a single slow moment is not an outage
        problem = await attempt(path, judge);
        if (!problem) break;
    }
    console.log(`${problem ? 'FAIL' : 'ok  '} ${name} ${path}${problem ? `: ${problem}` : ''}`);
    if (problem) failed++;
}
process.exit(failed ? 1 : 0);
