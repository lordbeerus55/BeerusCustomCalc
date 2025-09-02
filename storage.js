import { scheduleRefresh } from './index.js';
import { ALL_STORAGES } from './data.js';

export const DEFAULT_STORAGE_PRIORITY = 0;

let initialized = false;

function resetAllPriorities() {
	ALL_STORAGES.forEach((storage) => {
		const defaultValue = storage.defaultPriority ?? DEFAULT_STORAGE_PRIORITY;

		if (defaultValue !== undefined) {
			storage.priority = defaultValue;

			const inputElement = document.getElementById(`storage-priority-${storage.id}`);
			if (inputElement) {
				inputElement.value = defaultValue;
			}
		}
	});

	localStorage.setItem('storagePriorities', JSON.stringify({}));
	scheduleRefresh();
}

function resetStoragePriority(storageId) {
	const inputElement = document.getElementById(`storage-priority-${storageId}`);

	// Find and reset the storage directly
	const storage = ALL_STORAGES.find((s) => s.id === storageId);
	if (storage) {
		const defaultValue = storage.defaultPriority ?? DEFAULT_STORAGE_PRIORITY;

		if (inputElement) {
			inputElement.value = defaultValue;
		}

		storage.priority = defaultValue;
	} else {
		console.warn(`Storage with ID ${storageId} not found.`);
	}

	saveStoragePriorities();
	scheduleRefresh();
}

function updateStoragePriority(storageId, value) {
	const newPriority = parseInt(value);
	if (!isNaN(newPriority)) {
		// Find the storage directly using the ID
		const storage = ALL_STORAGES.find((s) => s.id === storageId);
		if (storage) {
			storage.priority = newPriority;
			saveStoragePriorities();
			scheduleRefresh();
		} else {
			console.warn(`Storage with ID ${storageId} not found.`);
		}
	}
}

function changeStoragePriority(storageId, delta) {
	const inputElement = document.getElementById(`storage-priority-${storageId}`);
	const currentValue = parseInt(inputElement.value) ?? DEFAULT_STORAGE_PRIORITY;
	const newValue = currentValue + delta;

	inputElement.value = newValue;
	updateStoragePriority(storageId, newValue);
}

export function loadStoragePriorities() {
	// Initialize default priorities if not set
	if (!initialized) {
		initialized = true;
		ALL_STORAGES.forEach((storage) => {
			// Set initial priority if not set
			if (storage.priority === undefined) {
				console.warn(`Storage ${storage.id} has no priority set. Setting to default.`);
				storage.priority = DEFAULT_STORAGE_PRIORITY;
			}

			storage.defaultPriority = storage.priority;
		});
	}

	try {
		const savedPriorities = JSON.parse(localStorage.getItem('storagePriorities') ?? '{}');

		// Apply saved priorities directly to matching storages
		ALL_STORAGES.forEach((storage) => {
			if (savedPriorities[storage.id] !== undefined) {
				storage.priority = savedPriorities[storage.id];
			} else if (storage.priority === undefined) {
				// Set default priority if not already set
				storage.priority = storage.defaultPriority;
			}
		});
	} catch (e) {
		console.error('Failed to load storage priorities:', e);
		localStorage.removeItem('storagePriorities');
	}
}

export function saveStoragePriorities() {
	const modifiedPriorities = {};

	ALL_STORAGES.forEach((storage) => {
		const defaultPriority = storage.defaultPriority ?? DEFAULT_STORAGE_PRIORITY;

		if (storage.priority !== undefined && storage.priority !== defaultPriority) {
			modifiedPriorities[storage.id] = storage.priority;
		}
	});

	localStorage.setItem('storagePriorities', JSON.stringify(modifiedPriorities));
}

// Initialize and store these functions in the global scope for use in HTML event handlers
window.resetAllStoragePriorities = resetAllPriorities;
window.resetStoragePriority = resetStoragePriority;
window.changeStoragePriority = changeStoragePriority;
window.updateStoragePriority = updateStoragePriority;
