<script lang="ts">
	import { db } from '$lib/db';
	import type { Task } from '$lib/db';
	import { onMount } from 'svelte';

	let tasks: Task[] = [];
	let filtered: Task[] = [];

	let title = '';
	let description = '';
	let search = '';
	let notification = '';

	let searchTimeout: ReturnType<typeof setTimeout>;
	let canAdd = false;

	let showDeleteConfirm = false;
	let taskToDelete: Task | null = null;

	let showEditModal = false;
	let taskToEdit: Task | null = null;
	let editTitle = '';
	let editDescription = '';

	onMount(async () => {
		tasks = sortByDate(await db.tasks.toArray());
		filtered = tasks;
	});

	function showNotification(msg: string) {
		notification = msg;
		setTimeout(() => (notification = ''), 2000);
	}

	function updateCanAdd() {
		canAdd = Boolean(title.trim() && description.trim());
	}

	async function addTask() {
		if (!canAdd) return;

		const newTask: Task = {
			id: crypto.randomUUID(),
			title,
			description,
			status: 'active',
			createdAt: Date.now()
		};

		await db.tasks.add(newTask);
		tasks = sortByDate(await db.tasks.toArray());
		filtered = applySearch(search);

		title = '';
		description = '';
		updateCanAdd();

		showNotification('Задача добавлена ✔');
	}

	function askDelete(task: Task) {
		taskToDelete = task;
		showDeleteConfirm = true;
	}

	function cancelDelete() {
		showDeleteConfirm = false;
		taskToDelete = null;
	}

	async function confirmDelete() {
		if (!taskToDelete) return;

		await db.tasks.delete(taskToDelete.id);
		tasks = sortByDate(await db.tasks.toArray());
		filtered = applySearch(search);

		showDeleteConfirm = false;
		taskToDelete = null;

		showNotification('Задача удалена ✖');
	}

	function openEdit(task: Task) {
		taskToEdit = task;
		editTitle = task.title;
		editDescription = task.description ?? '';
		showEditModal = true;
	}

	function cancelEdit() {
		showEditModal = false;
		taskToEdit = null;
	}

	function sortByDate(list: Task[]): Task[] {
		return list.sort((a, b) => b.createdAt - a.createdAt);
	}


	async function saveEdit() {
		if (!taskToEdit) return;

		await db.tasks.update(taskToEdit.id, {
			title: editTitle,
			description: editDescription
		});

		tasks = sortByDate(await db.tasks.toArray());
		filtered = applySearch(search);

		showEditModal = false;
		taskToEdit = null;

		showNotification('Задача обновлена ✏️');
	}

	async function toggleStatus(task: Task) {
		const newStatus = task.status === 'active' ? 'completed' : 'active';
		await db.tasks.update(task.id, { status: newStatus });

		tasks = sortByDate(await db.tasks.toArray());
		filtered = applySearch(search);

		showNotification(
			newStatus === 'completed'
				? 'Задача завершена ✔'
				: 'Задача снова активна 🔄'
		);
	}

	function onSearchInput(value: string) {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search = value;
			filtered = applySearch(search);
		}, 300);
	}

	function applySearch(query: string): Task[] {
		if (!query.trim()) return tasks;
		return tasks.filter((t) => t.title.includes(query));
	}
</script>

{#if notification}
	<div class="fixed top-4 right-4 bg-green-600 text-white px-4 py-2 rounded shadow-lg animate-fade z-50">
		{notification}
	</div>
{/if}

{#if showDeleteConfirm}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
		<div class="bg-white p-6 rounded-xl shadow-lg w-80 space-y-4">
			<h2 class="font-semibold text-lg text-gray-900">Удалить задачу?</h2>
			<p class="text-sm text-gray-500">
				Вы точно хотите удалить "<b>{taskToDelete?.title}</b>"?
			</p>

			<div class="flex justify-end gap-3 pt-2">
				<button 
					on:click={cancelDelete}
					class="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 transition"
				>
					Отмена
				</button>

				<button 
					on:click={confirmDelete}
					class="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
				>
					Удалить
				</button>
			</div>
		</div>
	</div>
{/if}

{#if showEditModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
		<div class="bg-white p-6 rounded-xl shadow-lg w-96 space-y-4">
			<h2 class="font-semibold text-lg text-gray-900">Редактировать задачу</h2>

			<input
				type="text"
				placeholder="Название"
				bind:value={editTitle}
				class="w-full p-3 border border-gray-300 rounded-lg focus:ring focus:ring-indigo-200"
			/>

			<textarea
				placeholder="Описание"
				bind:value={editDescription}
				class="w-full p-3 border border-gray-300 rounded-lg focus:ring focus:ring-indigo-200"
				rows="2"
			></textarea>

			<div class="flex justify-end gap-3 pt-2">
				<button 
					on:click={cancelEdit}
					class="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 transition"
				>
					Отмена
				</button>

				<button 
					on:click={saveEdit}
					class="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
				>
					Сохранить
				</button>
			</div>
		</div>
	</div>
{/if}

<div class="max-w-xl mx-auto p-4 space-y-6">

	<h1 class="text-3xl font-bold text-center">📝 Список задач</h1>

	<div class="p-5 rounded-xl bg-white shadow border border-gray-200 space-y-3">
		<input
			type="text"
			placeholder="Название задачи"
			bind:value={title}
			on:input={updateCanAdd}
			class="w-full p-3 border border-gray-300 rounded-lg focus:ring focus:ring-indigo-200"
		/>

		<textarea
			placeholder="Описание"
			bind:value={description}
			on:input={updateCanAdd}
			class="w-full p-3 border border-gray-300 rounded-lg focus:ring focus:ring-indigo-200"
			rows="2"
		></textarea>

		<button
			on:click={addTask}
			disabled={!canAdd}
			class="w-full px-4 py-2 rounded-lg text-white bg-indigo-600 disabled:bg-gray-300 hover:bg-indigo-700 transition"
		>
			Добавить задачу
		</button>
	</div>

	<div class="p-4 rounded-xl bg-white shadow border border-gray-200 space-y-3">
		<input
			type="text"
			placeholder="Поиск"
			on:input={(e) => onSearchInput(e.target.value)}
			class="w-full p-3 border border-gray-300 rounded-lg focus:ring focus:ring-indigo-200"
		/>

		<div class="text-right text-gray-700 font-medium">
			Всего: {filtered.length}
		</div>
	</div>

	<div class="space-y-3">
		{#each filtered as task}
			<div class="p-4 rounded-xl bg-white border border-gray-200 shadow-sm card-hover task-appear flex items-start gap-4">

				<input
					type="checkbox"
					checked={task.status === 'completed'}
					on:change={() => toggleStatus(task)}
					class="w-5 h-5 mt-1 rounded border-gray-300 text-green-600 focus:ring-green-500 cursor-pointer checkbox-anim"
				/>

				<div class="flex-1">
					<div class="{task.status === 'completed'
						? 'line-through text-gray-400 font-semibold text-lg'
						: 'text-gray-900 font-semibold text-lg'}">
						{task.title}
					</div>

					<div class="text-gray-500 text-sm">
						{task.description}
					</div>

					<div class="text-xs text-gray-400 mt-2">
						{new Date(task.createdAt).toLocaleDateString()}
					</div>
				</div>

				<button
					on:click={() => openEdit(task)}
					class="text-gray-400 hover:text-indigo-500 transition"
					title="Редактировать"
				>
					<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"
						stroke-width="1.6" stroke="currentColor" fill="none"
						stroke-linecap="round" stroke-linejoin="round">
						<path d="M12 20h9" />
						<path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
					</svg>
				</button>

				<button
					on:click={() => askDelete(task)}
					class="text-gray-400 hover:text-red-500 transition"
					title="Удалить"
				>
					<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"
						stroke-width="1.6" stroke="currentColor" fill="none"
						stroke-linecap="round" stroke-linejoin="round">
						<path d="M3 6h18" />
						<path d="M8 6v-2a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
						<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
						<path d="M10 11v6" />
						<path d="M14 11v6" />
					</svg>
				</button>
			</div>
		{/each}
	</div>
</div>

<style>
	/* --- Fade-in for notifications --- */
	@keyframes fade {
		from { opacity: 0; transform: translateY(-5px); }
		to { opacity: 1; transform: translateY(0); }
	}
	.animate-fade {
		animation: fade 0.25s ease-out forwards;
	}

	/* --- Smooth modal backdrop fade --- */
	@keyframes modal-bg {
		from { opacity: 0; }
		to { opacity: 1; }
	}
	.modal-bg {
		animation: modal-bg 0.25s ease-out;
	}

	/* --- Modal scale pop (Apple-style) --- */
	@keyframes modal-scale {
		0% { opacity: 0; transform: scale(0.92); }
		100% { opacity: 1; transform: scale(1); }
	}
	.modal-content {
		animation: modal-scale 0.25s cubic-bezier(0.16, 1, 0.3, 1);
	}

	/* --- Fade + slide for task items --- */
	@keyframes task-enter {
		0% { opacity: 0; transform: translateY(8px); }
		100% { opacity: 1; transform: translateY(0); }
	}
	.task-appear {
		animation: task-enter 0.3s ease-out;
	}

	/* --- Checkbox scale animation --- */
	.checkbox-anim {
		transition: transform 0.15s ease;
	}
	.checkbox-anim:active {
		transform: scale(0.8);
	}

	/* --- Card hover subtle animation --- */
	.card-hover {
		transition: transform 0.15s ease, box-shadow 0.15s ease;
	}
	.card-hover:hover {
		transform: translateY(-2px);
	}
</style>

