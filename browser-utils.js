import { INVENTORY_STORAGE } from './data.js';
import { StorageType } from './types.js';
import { getStorage } from './utils.js';
import state from './state.js';

export function getActiveStoragesCopy(useInventory) {
	const premium = document.getElementById('premium').checked;
	const farmersMilk = document.getElementById('farmersMilk').checked;
	const perk = document.getElementById('perk').value;
	const activeStorages = useInventory ? [INVENTORY_STORAGE] : [];
	if (document.getElementById('mk15').checked) {
		const storage = getStorage('mk15');
		if (storage) {
			activeStorages.push(storage);
		} else {
			console.error('Storage not found for mk15');
		}
	}
	const trailer = document.getElementById('trailer').value;
	if (trailer) {
		const storage = getStorage(trailer);
		if (storage) {
			activeStorages.push(storage);
		} else {
			console.error(`Storage not found for trailer: ${trailer}`);
		}
	}

	const vehicleStorageMultiplier =
		1 + (premium ? 0.15 : 0) + (farmersMilk ? 0.2 : 0) + (perk === 'postop' ? 0.15 : 0);
	const inventoryStorageMultiplier =
		1 + (premium ? 0.15 : 0) + (farmersMilk ? 0.5 : 0) + (perk === 'strength' ? 1 : 0);

	const activeUserStorages = [];

	for (const storage of activeStorages) {
		const storageId = storage.id;
		const s = state.storages.find((s) => s.storage.id === storageId);
		if (s) {
			activeUserStorages.push({
				...s,
				storage: {
					...s.storage,
					size:
						s.storage.type === StorageType.Inventory
							? Math.round(s.storage.size * inventoryStorageMultiplier)
							: Math.round(s.storage.size * vehicleStorageMultiplier)
				}
			});
		} else {
			console.warn(`Active storage not found in state: ${storageId}, creating custom`);
			activeUserStorages.push({
				items: [],
				storage: {
					...storage,
					size:
						storage.type === StorageType.Inventory
							? Math.round(storage.size * inventoryStorageMultiplier)
							: Math.round(storage.size * vehicleStorageMultiplier)
				}
			});
		}
	}

	return activeUserStorages.sort((a, b) => b.storage.size - a.storage.size);
}
