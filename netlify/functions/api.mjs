import { getStore } from '@netlify/blobs';
import { createApi } from '../lib/core.mjs';

export default (req, context) => createApi(getStore({ name: 'bascota', consistency: 'strong' }), { SETUP_CODE: Netlify.env.get('SETUP_CODE') })(req, context.ip);
export const config = { path: '/api/*' };
