import { buildPool } from './station.js';

async function json(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(path + ' ' + response.status);
    return response.json();
}

export const readShowcase = () => json('/lib/showcase.json');

export const readBlogPosts = () => json('/lib/blog-posts.json');

export async function readPool() {
    const { WEEKS } = await import('./week-schedules.js');
    if (!Array.isArray(WEEKS) || !WEEKS.length) throw new Error('week schedule module is empty');
    const [catalog, extra] = await Promise.all([json('/schedule.json'), json('/lib/pool.json')]);
    return { weekCount: WEEKS.length, pool: buildPool(WEEKS, catalog, extra) };
}
