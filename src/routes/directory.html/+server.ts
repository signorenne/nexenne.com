import type { RequestHandler } from './$types';

export const prerender = true;

const FIRST = [
	'anna',
	'luca',
	'marta',
	'paolo',
	'giulia',
	'marco',
	'elena',
	'davide',
	'sara',
	'andrea'
];
const LAST = ['rossi', 'bianchi', 'ferrari', 'esposito', 'romano', 'colombo', 'ricci', 'marino'];
const DOMAINS = ['example.com', 'example.org', 'example.net'];

/** @return The honeypot page, the same on every build. */
export const GET: RequestHandler = () => {
	const addresses = FIRST.flatMap((first, i) =>
		LAST.map((last, j) => `${first}.${last}@${DOMAINS[(i + j) % DOMAINS.length]}`)
	);
	const items = addresses.map((a) => `<li><a href="mailto:${a}">${a}</a></li>`).join('\n');
	const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<title>Staff directory</title>
</head>
<body>
<h1>Staff directory</h1>
<ul>
${items}
</ul>
</body>
</html>
`;
	return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
