import Dexie from 'dexie';
import type { Table } from 'dexie';

export interface Task {
	id: string;
	title: string;
	description?: string;
	status: 'active' | 'completed';
	createdAt: number;
}

export class AppDB extends Dexie {
	tasks!: Table<Task, string>;

	constructor() {
		super('my_todo_db');
		this.version(1).stores({
			tasks: 'id, title, status, createdAt'
		});
	}
}

export const db = new AppDB();
