import {
	createDirectus,
	staticToken,
	rest,
	createItem as d_createItem,
	readItem as d_readItem,
	readItems as d_readItems
} from '@directus/sdk';

import { env as publicEnv } from '$env/dynamic/public';
import { env as privateEnv } from '$env/dynamic/private';

// Created lazily so the runtime env ($env/dynamic) is available when the client is built.
// Server-side requests prefer the internal URL (e.g. http://directus:8055 inside the
// compose network); the public URL is still used by the browser for assets.
function createClient() {
	const url = privateEnv.PRIVATE_DIRECTUS_INTERNAL_URL || publicEnv.PUBLIC_DIRECTUS_URL || '';
	return createDirectus(url)
		.with(staticToken(privateEnv.PRIVATE_DIRECTUS_TOKEN ?? ''))
		.with(rest({ credentials: 'include' }));
}

let _client: ReturnType<typeof createClient> | undefined;

function getClient() {
	return (_client ??= createClient());
}

async function createItem(collection: string, data: object) {
	try {
		return await getClient().request(d_createItem(collection, data));
	} catch (error) {
		console.error('Error creating item:', error);
		throw error;
	}
}

async function readItem(collection: string, id: number | string) {
	try {
		return await getClient().request(d_readItem(collection, id));
	} catch (error) {
		console.error('Error reading item:', error);
		throw error;
	}
}

async function readItems(collection: string, options = {}) {
	try {
		return await getClient().request(d_readItems(collection, options));
	} catch (error) {
		console.error('Error reading items:', error);
		throw error;
	}
}

export { getClient, createItem, readItem, readItems };
