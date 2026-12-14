<script lang="ts">
	import PageList from '$lib/components/page-list.svelte';
	import Gmaps from '$lib/components/gmaps.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Urlaube</title>
</svelte:head>

<h1 class="mb-6 scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">Urlaube</h1>

<div class="mb-12">
	<div class="sm:hidden">
		<Gmaps
			variant="grayscale"
			location={{ lat: 20, lng: 10 }}
			zoom={0.6}
			markers={data.vacations.map((v) => {
				if (Array.isArray(v.location?.coordinates))
					return {
						lat: v.location.coordinates[1],
						lng: v.location.coordinates[0],
						href: `/vacations/${v.id}`
					};
			})}
			class="h-48 w-full rounded-2xl border bg-muted-foreground"
		/>
	</div>
	<div class="hidden sm:block">
		<Gmaps
			variant="grayscale"
			location={{ lat: 20, lng: 10 }}
			zoom={1.7}
			markers={data.vacations.map((v) => {
				if (Array.isArray(v.location?.coordinates))
					return {
						lat: v.location.coordinates[1],
						lng: v.location.coordinates[0],
						href: `/vacations/${v.id}`
					};
			})}
			class="h-96 w-full rounded-2xl border bg-muted-foreground"
		/>
	</div>
</div>

<PageList
	pages={data.vacations.map((v) => {
		const startDate = v.start_date ? new Date(v.start_date) : null;
		return {
			title: v.title ?? '',
			href: `/vacations/${v.id}`,
			date: startDate
				? `${startDate.toLocaleString('de', { month: 'long' })} ${startDate.getFullYear()}`
				: '',
			imageId: v.image
		};
	})}
/>
