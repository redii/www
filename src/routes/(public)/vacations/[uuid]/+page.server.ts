import type { PageServerLoad, Actions } from './$types';

import { redirect } from '@sveltejs/kit';
import { readItem, readItems } from '$lib/utils/directus';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const vacation = await readItem('vacations', params.uuid);
		if (!vacation) redirect(302, '/vacations');

		const today = new Date().toISOString().split('T')[0];
		const sort = today <= vacation.end_date ? '-date' : 'date';

		const vacationDays = await readItems('vacation_days', {
			fields: ['*.*'],
			sort: [sort],
			filter: {
				vacation: { _eq: vacation.id },
				draft: { _eq: false }
			}
		});

		// Directus rejects an empty "_in" list, so skip the lookups when there are no days.
		const dayIds = vacationDays.map((vd) => vd.id);
		const relatedFilter = {
			related_items: { _some: { item: { _in: dayIds } } }
		};
		const [comments, reactions] = dayIds.length
			? await Promise.all([
					readItems('comments', { fields: ['*.*'], sort: ['date_created'], filter: relatedFilter }),
					readItems('reactions', { fields: ['*.*'], sort: ['date_created'], filter: relatedFilter })
				])
			: [[], []];

		const relatesTo = (entry: any, dayId: string) =>
			(entry.related_items ?? []).some(
				(i: any) => i?.item != null && String(i.item) === String(dayId)
			);

		for (const day of vacationDays) {
			// Incomplete days (e.g. without images or text) must not break the page.
			day.images = (day.images ?? []).filter((entry: any) => entry?.image);
			day.comments = comments.filter((c: any) => relatesTo(c, day.id));
			day.reactions = reactions.filter((r: any) => relatesTo(r, day.id));
		}

		return {
			title: vacation.title,
			vacation,
			vacationDays
		};
	} catch (error) {
		console.error(error);
		redirect(302, '/vacations');
	}
};

export const actions = {
	postComment: async ({ request, fetch }) => {
		const data = await request.formData();

		if (!data.get('text') || !data.get('vacation_day')) {
			return {
				success: false,
				toast: {
					type: 'warning',
					title: 'Fehler beim Speichern',
					description: 'Bitte gebe alle notwendigen Daten an.'
				}
			};
		}

		await fetch('/api/comments', {
			method: 'POST',
			body: JSON.stringify({
				author: data.get('author'),
				text: data.get('text'),
				related_items: [
					{
						collection: 'vacations_days',
						item: data.get('vacation_day')
					}
				]
			})
		});

		return {
			success: true,
			toast: {
				type: 'success',
				title: 'Kommentar gespeichert'
			}
		};
	}
} satisfies Actions;
