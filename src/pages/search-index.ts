import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../lib/search';

export const GET: APIRoute = () =>
  new Response(buildSearchIndex(), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
