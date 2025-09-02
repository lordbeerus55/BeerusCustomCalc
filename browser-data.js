import state from './state.js';
import { loadRecipePriorities } from './recipes.js';
import { loadStoragePriorities } from './storage.js';
import { loadSelectedItems } from './item-selection.js';
import { ITEMS, VEHICLE_STORAGES } from './data.js';
import { canProduceItem, getStorage } from './utils.js';
import { toggleWindowedMode, updateOpacityClasses, getSavedGraphPosition } from './ui.js';
import { loadSavedNuiItems } from './nui.js';

function deserializeStorages(serialized) {
	const userId = localStorage.getItem('userId');
	const factionId = localStorage.getItem('factionId');
	if (!serialized) return [];
	return Object.entries(serialized)
		.map(([id, items]) => {
			let storage = getStorage(id, userId, factionId === -1 ? null : factionId);
			if (!storage) {
				return null;
			}

			const storageItems = Object.entries(items)
				.map(([itemId, amount]) => ({
					item: ITEMS[itemId],
					amount
				}))
				.filter(({ item, amount }) => {
					if (item == null) {
						console.warn('Could not find some of the storage items: ', items, amount);
						return false;
					}

					return true;
				});

			return {
				storage,
				items: storageItems
			};
		})
		.filter((storage) => storage != null);
}

export function serializeStorages() {
	const serialized = {};
	for (const { storage, items } of state.storages) {
		const storageItems = {};
		for (const { item, amount } of items) {
			if (amount > 0) {
				storageItems[Object.entries(ITEMS).find(([, i]) => i === item)[0]] = amount;
			}
		}
		serialized[storage.id] = storageItems;
	}
	return serialized;
}

export function loadStored() {
	const storageDataVersion = Number(localStorage.getItem('storageDataVersion') ?? -1);
	if (storageDataVersion !== state.STORAGE_DATA_VERSION) {
		console.warn('Old storage data version detected, resetting storages and priorities.');
		localStorage.setItem('storages', JSON.stringify({}));
		localStorage.setItem('storagePriorities', JSON.stringify({}));
		localStorage.setItem('storageDataVersion', state.STORAGE_DATA_VERSION);
	}

	try {
		const savedStorages = JSON.parse(localStorage.getItem('storages'));
		state.storages = deserializeStorages(savedStorages);
	} catch (e) {
		console.error('Failed to load state.storages:', e);
		state.storages = [];
	}

	loadStoragePriorities();
	loadRecipePriorities();
	loadSelectedItems();
	loadSavedNuiItems();

	const savedPosition = getSavedGraphPosition();
	if (savedPosition) {
		state.scale = savedPosition.scale ?? state.DEFAULT_SCALE;
		state.translateX = savedPosition.translateX ?? state.DEFAULT_TRANSLATE_X;
		state.translateY = savedPosition.translateY ?? state.DEFAULT_TRANSLATE_Y;
	}

	const apiKey = localStorage.getItem('apiKey');
	if (apiKey) {
		document.getElementById('apiKey').value = apiKey;
	}

	const amount = localStorage.getItem('amount');
	if (amount) {
		document.getElementById('amount').value = amount;
	} else {
		document.getElementById('amount').value = state.DEFAULT_AMOUNT;
	}

	const itemSelect = document.getElementById('itemType');
	itemSelect.innerHTML = Object.entries(ITEMS)
		.filter(([, item]) => canProduceItem(item))
		.sort(([, a], [, b]) => a.name.localeCompare(b.name))
		.map(([id, item]) => `<option value="${id}">${item.name}</option>`)
		.join('');

	const itemType = localStorage.getItem('itemType');
	if (itemType && Object.hasOwn(ITEMS, itemType)) {
		itemSelect.value = itemType;
	} else {
		itemSelect.value = state.DEFAULT_ITEM_TYPE;
		localStorage.setItem('itemType', state.DEFAULT_ITEM_TYPE);
	}

	// Populate trailer dropdown
	const trailerSelect = document.getElementById('trailer');
	trailerSelect.innerHTML = '<option value="">None</option>';

	// Get all vehicle state.storages except mk15
	const trailerOptions = Object.entries(VEHICLE_STORAGES)
		.filter(([id]) => id !== 'mk15')
		.sort(([, a], [, b]) => a.size - b.size)
		.map(([id, storage]) => `<option value="${id}">${storage.name}</option>`);

	trailerSelect.innerHTML += trailerOptions.join('');

	const userId = localStorage.getItem('userId');
	if (userId) {
		document.getElementById('userId').value = userId;
	}

	const premium = localStorage.getItem('premium') !== 'false';
	document.getElementById('premium').checked = premium;

	const alternativeApi = localStorage.getItem('alternativeApi') !== 'false';
	document.getElementById('alternativeApi').checked = alternativeApi;
	if (alternativeApi) {
		state.apiUrl = state.ALTERNATIVE_API_URL;
	}

	const farmersMilk = localStorage.getItem('farmersMilk') === 'true';
	document.getElementById('farmersMilk').checked = farmersMilk;

	// Load the perk value from localStorage
	const perk = localStorage.getItem('perk') ?? 'none';
	document.getElementById('perk').value = perk;

	const vehicles = JSON.parse(localStorage.getItem('vehicles') ?? JSON.stringify(state.DEFAULT_VEHICLES));
	document.getElementById('mk15').checked = vehicles.includes('mk15');

	// Set trailer value from vehicles array
	const savedTrailer = vehicles.find((v) => v !== 'mk15');
	if (savedTrailer && document.querySelector(`#trailer option[value="${savedTrailer}"]`)) {
		document.getElementById('trailer').value = savedTrailer;
	} else {
		document.getElementById('trailer').value = 'largetrailer';
	}

	// Populate the trucking item dropdown
	const truckingItemSelect = document.getElementById('truckingItemToTake');
	truckingItemSelect.innerHTML = '<option value="">Select Item</option>';

	// Get all trucking items and sort them alphabetically
	const truckingItems = Object.entries(ITEMS)
		.sort(([, a], [, b]) => a.name.localeCompare(b.name))
		.map(([id, { name }]) => `<option value="${id}">${name}</option>`);

	truckingItemSelect.innerHTML += truckingItems.join('');

	// Set the saved trucking item
	const savedTruckingItem = localStorage.getItem('truckingItemToTake');
	if (savedTruckingItem && document.querySelector(`#truckingItemToTake option[value="${savedTruckingItem}"]`)) {
		truckingItemSelect.value = savedTruckingItem;
	}

	const useInventory =
		localStorage.getItem('useInventory') === null
			? state.DEFAULT_USE_INVENTORY
			: localStorage.getItem('useInventory') !== 'false';
	document.getElementById('useInventory').checked = useInventory;

	const useOptimalLoading =
		localStorage.getItem('useOptimalLoading') === null
			? state.DEFAULT_USE_OPTIMAL_LOADING
			: localStorage.getItem('useOptimalLoading') !== 'false';
	document.getElementById('useOptimalLoading').checked = useOptimalLoading;

	const useItems =
		localStorage.getItem('useItems') === null
			? state.DEFAULT_USE_ITEMS
			: localStorage.getItem('useItems') !== 'false';
	document.getElementById('useItems').checked = useItems;

	const collapsed = localStorage.getItem('settingsCollapsed') === 'true';
	document.querySelector('.user-input').classList.toggle('collapsed', collapsed);

	const windowedMode = localStorage.getItem('windowedMode') === 'true';
	document.getElementById('windowedMode').checked = windowedMode;
	toggleWindowedMode(windowedMode);

	const autoRefresh = localStorage.getItem('autoRefresh') !== 'false';
	document.getElementById('autoRefresh').checked = autoRefresh;

	const takeMax = localStorage.getItem('takeMax') === 'true';
	document.getElementById('takeMax').checked = takeMax;

	const dumpBeforeExecuting = localStorage.getItem('dumpBeforeExecuting') !== 'false';
	document.getElementById('dumpBeforeExecuting').checked = dumpBeforeExecuting;

	const autoOpenTrunk = localStorage.getItem('autoOpenTrunk') === 'true';
	document.getElementById('autoOpenTrunk').checked = autoOpenTrunk;

	const autoCloseTrunk = localStorage.getItem('autoCloseTrunk') === 'true';
	document.getElementById('autoCloseTrunk').checked = autoCloseTrunk;

	const autoRecipe = localStorage.getItem('autoRecipe') === 'true';
	document.getElementById('autoRecipe').checked = autoRecipe;

	const useHighestMultiplier = localStorage.getItem('useHighestMultiplier') === 'true';
	document.getElementById('useHighestMultiplier').checked = useHighestMultiplier;

	const nodeOpacity = parseInt(localStorage.getItem('nodeOpacity') ?? `${state.DEFAULT_NODE_OPACITY}`);
	const bgOpacity = parseInt(localStorage.getItem('bgOpacity') ?? `${state.DEFAULT_BG_OPACITY}`);

	document.getElementById('nodeOpacity').value = nodeOpacity / 100;
	document.getElementById('bgOpacity').value = bgOpacity / 100;

	state.currentNodeOpacity = nodeOpacity;
	state.currentBgOpacity = bgOpacity;

	updateOpacityClasses();

	const hideGridLines = localStorage.getItem('hideGridLines') === 'true';
	document.getElementById('hideGridLines').checked = hideGridLines;
	document.getElementById('main').classList.toggle('hide-grid-lines', hideGridLines);

	const showPinPanel = localStorage.getItem('showPinPanel') === 'true';
	document.getElementById('showPinPanel').checked = showPinPanel;
	document.getElementById('pin-panel').classList.toggle('hidden', !showPinPanel);

	if (localStorage.getItem('pinPanelPosition')) {
		try {
			state.pinPanelPosition = JSON.parse(localStorage.getItem('pinPanelPosition'));
		} catch (e) {
			console.warn('Failed to parse saved pin panel position', e);
			state.pinPanelPosition = { x: null, y: null };
		}
	}

	if (localStorage.getItem('pinPanelSize')) {
		try {
			state.pinPanelSize = JSON.parse(localStorage.getItem('pinPanelSize'));
			state.pinPanelSize.width = Math.max(120, state.pinPanelSize.width ?? 300);
			state.pinPanelSize.height = Math.max(100, state.pinPanelSize.height ?? 300);
		} catch (e) {
			console.warn('Failed to parse saved pin panel size', e);
			state.pinPanelSize = { width: 300, height: 300 };
		}
	}

	state.pinnedNodeId = localStorage.getItem('pinnedNodeId');
}
