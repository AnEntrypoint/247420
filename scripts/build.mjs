import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { PurgeCSS } from 'purgecss';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.argv[2] || '_site');
const read = (file) => fs.readFileSync(path.resolve(root, file), 'utf8');
const html = read('index.html');

const pin = /cdn\.jsdelivr\.net\/gh\/AnEntrypoint\/design@([0-9a-f]{40})\/dist\/247420\.css/.exec(html);
if (!pin) throw new Error('index.html does not pin the design SDK to a commit');
const sha = pin[1];
const design = path.join(root, 'node_modules', '.cache', 'design-' + sha);
if (!fs.existsSync(path.join(design, 'dist', '247420.css'))) {
    fs.mkdirSync(design, { recursive: true });
    const git = (...args) => execFileSync('git', ['-C', design, ...args], { stdio: 'inherit' });
    git('init', '-q');
    git('fetch', '-q', '--depth', '1', 'https://github.com/AnEntrypoint/design', sha);
    git('checkout', '-q', 'FETCH_HEAD');
}

const { WEEKS } = await import(path.join(root, 'lib/week-schedules.js'));
const { buildPool } = await import(path.join(root, 'lib/station.js'));
const data = {
    readShowcase: JSON.parse(read('lib/showcase.json')),
    readBlogPosts: JSON.parse(read('lib/blog-posts.json')),
    readPool: { weekCount: WEEKS.length, pool: buildPool(WEEKS, JSON.parse(read('schedule.json')), JSON.parse(read('lib/pool.json'))) },
};
const inlineData = Object.entries(data)
    .map(([name, value]) => 'export const ' + name + ' = async () => JSON.parse(' + JSON.stringify(JSON.stringify(value)) + ');')
    .join('\n');

const sitePlugin = {
    name: 'site',
    setup(build) {
        build.onResolve({ filter: /^design\// }, (args) => ({ path: path.join(design, args.path.slice('design/'.length)) }));
        build.onResolve({ filter: /^https:\/\/cdn\.jsdelivr\.net\/gh\/AnEntrypoint\/design@/ }, (args) => {
            if (!args.path.includes(sha)) throw new Error(args.importer + ' pins a different SDK commit than index.html');
            return { path: path.join(design, 'src/router.js') };
        });
        build.onLoad({ filter: /[\\/]lib[\\/]data-source\.js$/ }, () => ({ contents: inlineData, loader: 'js' }));
    },
};

const bundled = await esbuild.build({
    entryPoints: [path.join(root, 'scripts/bundle/entry.js')],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    charset: 'utf8',
    write: false,
    plugins: [sitePlugin],
});
const js = bundled.outputFiles[0].text;
if (/<\/script/i.test(js)) throw new Error('bundle would close its own script tag');

const [purged] = await new PurgeCSS().purge({
    content: [{ raw: js, extension: 'js' }, { raw: html, extension: 'html' }],
    css: [{ raw: fs.readFileSync(path.join(design, 'dist/247420.css'), 'utf8') }],
    defaultExtractor: (text) => text.match(/[A-Za-z0-9_-]+/g) || [],
    safelist: { standard: [/^ds-247420/, /^ds-alert-/, /^ds-avatar/, /^ds-dot/, /^ds-icon-btn-/, /^glyph-/, /^btn-/, /^panel-/, /^rail-/, /^tone-/, /^is-/] },
});
const sheets = [purged.css, read('styles.css'), read('theme.css')].join('\n');
const minified = (await esbuild.transform(sheets, { loader: 'css', minify: true, legalComments: 'none', charset: 'utf8' })).code;
const css = minified.replace(/url\(("?)(fonts\/[^)"]+\.woff2)\1\)/g, (all, quote, file) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(root, file)).toString('base64') + ')');
if (/url\(["']?(?!data:|#)/.test(css)) throw new Error('the stylesheet still asks for a separate file');
if (/<\/style/i.test(css)) throw new Error('stylesheet would close its own style tag');

function replaceOnce(text, pattern, value) {
    if (!pattern.test(text)) throw new Error('index.html no longer matches ' + pattern);
    return text.replace(pattern, () => value);
}
const hints = '<link rel="preconnect" href="https://discord.com" crossorigin>\n'
    + '  <link rel="preconnect" href="https://anentrypoint.github.io">';
const register = '<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch((e)=>console.error("service worker",e)))</script>';

let page = html;
page = replaceOnce(page, /href="favicon\.png"/, 'href="data:image/png;base64,' + fs.readFileSync(path.join(root, 'favicon.png')).toString('base64') + '"');
page = replaceOnce(page, /<link rel="preload" href="fonts\/[^>]+>\s*/, '');
page = replaceOnce(page, /<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net[^"]+">\s*/, '');
page = replaceOnce(page, /<link rel="stylesheet" href="styles\.css">\s*/, '');
page = replaceOnce(page, /<link rel="stylesheet" href="theme\.css">/, '<style>' + css + '</style>\n  ' + hints);
page = replaceOnce(page, /<script type="module">[\s\S]*?<\/script>\s*<script type="module" src="main\.js"><\/script>/, '<script type="module">' + js + '</script>\n  ' + register);

const version = crypto.createHash('sha256').update(page).digest('hex').slice(0, 12);
const worker = read('scripts/bundle/sw.js').replace('__VERSION__', version);

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), page);
fs.writeFileSync(path.join(out, 'sw.js'), worker);

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log('index.html ' + kb(Buffer.byteLength(page))
    + ' | gzip ' + kb(zlib.gzipSync(page, { level: 9 }).length)
    + ' | brotli ' + kb(zlib.brotliCompressSync(page).length)
    + ' | js ' + kb(Buffer.byteLength(js)) + ' | css ' + kb(Buffer.byteLength(css)));
