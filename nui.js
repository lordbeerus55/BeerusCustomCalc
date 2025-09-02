import state from './state.js';
import { log } from './userapp-handler.js';
import { OPEN_STORAGE, TAKE_TO_TRUNK, DUMP_FROM_TRUNK, PUT_ALL, TAKE, ITEMS } from './data.js';
import { getActiveStoragesCopy } from './browser-utils.js';

function generateNuiExecuteActionsData(actions) {
	const executionActions = [];
	for (const { item, amount, storage } of actions) {
		executionActions.push({
			actions: [
				{ action: storage === 'inventory' ? OPEN_STORAGE : TAKE_TO_TRUNK, mod: 0 },
				{ action: storage === 'inventory' ? TAKE : storage, mod: 0 },
				{ action: item.vrpName, mod: amount === Number.MAX_SAFE_INTEGER ? -1 : 0 }
			],
			amount: amount === Number.MAX_SAFE_INTEGER ? 0 : amount
		});
	}

	return executionActions;
}

function generateNuiExecuteDumpData(storages) {
	const executionActions = [];
	for (const storage of storages) {
		executionActions.push({
			actions: [
				{ action: storage === 'inventory' ? OPEN_STORAGE : DUMP_FROM_TRUNK, mod: 0 },
				{ action: storage === 'inventory' ? PUT_ALL : storage, mod: 0 }
			],
			amount: 0
		});
	}

	return executionActions;
}

function generateNuiDumpActions() {
	const useInventory = document.getElementById('useInventory').checked;
	const dumpStorages = getActiveStoragesCopy(useInventory)
		.filter(({ storage, items }) => {
			const totalWeight = items.reduce((pv, { item, amount }) => pv + item.weight * amount, 0);

			return totalWeight > 0 && storage.vrpName != null;
		})
		.map(({ storage }) => storage.vrpName);

	const actions = generateNuiExecuteDumpData(dumpStorages);

	return actions;
}

export async function nuiExecute() {
	console.log('Executing NUI recipe...');
	try {
		const useOptimalLoading = document.getElementById('useOptimalLoading').checked;
		const takeMax = document.getElementById('takeMax').checked;
		const dumpBeforeExecuting = document.getElementById('dumpBeforeExecuting').checked;

		if (!state.pinnedNodeId) {
			console.warn('No recipe pinned. Please pin a recipe first.');
			log('~r~[DTC]~w~ No recipe pinned. Please pin a recipe first.');
			return;
		}

		if (!state.currentRouteData || !state.currentRouteData.route) {
			console.warn('No route data or pinned node available.');
			log('~r~[DTC]~w~ No route data or pinned node available.');
			return null;
		}

		// Find the pinned node data from the state.currentRouteData.graph
		const pinnedNodeData = state.currentRouteData.graph.nodes.find((node) => node.id === state.pinnedNodeId);

		if (!pinnedNodeData) {
			console.warn('Pinned node not found in current graph data or is unsupported.');
			log('~r~[DTC]~w~ Pinned node not found in current graph data or is unsupported.');
			return;
		}

		const solution = pinnedNodeData.data.steps.find((step) => step.solution.type === 'recipe').solution;
		const useOptimal =
			solution.optimalProcessingRecipesPerRun === solution.maxLoadRecipesPerRun ? true : useOptimalLoading;
		const recipeItems = takeMax
			? solution[useOptimal ? 'optimalProcessingIngredientsPerRun' : 'maxLoadIngredientsPerRun']
			: pinnedNodeData.ingredientsPerRun;

		const executionData = [];

		for (const recipeItem of recipeItems) {
			for (const index in recipeItem.amounts) {
				const amount = recipeItem.amounts[index];
				const storage = recipeItem.vrpNames[index];
				const item = recipeItem.item;

				if (item.name === 'Logs') continue;

				if (amount === 0) continue;

				if (storage == null) {
					console.warn(`Missing vrp name for storage at index ${index}`);
					continue;
				}

				executionData.push({ item, amount, storage });
			}
		}

		const actions = [
			...(dumpBeforeExecuting ? generateNuiDumpActions() : []),
			...generateNuiExecuteActionsData(executionData)
		];

		if (!actions || actions.length === 0) {
			log('~r~[DTC]~w~ No valid actions to execute.');
			return;
		}

		// Execute the actions via NUI
		if (await executeActions(actions, true)) {
			log('~r~[DTC]~w~ Successfully executed actions.');
		}
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error in trigger_dtcexecute:', e);
	}
}

export async function nuiDump() {
	console.log('Executing NUI dump...');
	try {
		const actions = generateNuiDumpActions();

		if (!actions || actions.length === 0) {
			log('~r~[DTC]~w~ No valid actions to execute.');
			return;
		}

		// Execute the actions via NUI
		if (await executeActions(actions, true)) {
			log('~r~[DTC]~w~ Successfully executed dump actions.');
		}
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error in trigger_dtcexecute:', e);
	}
}

export async function nuiTake() {
	console.log('Executing NUI take...');
	try {
		const truckingItemToTake = document.getElementById('truckingItemToTake').value;
		const dumpBeforeExecuting = document.getElementById('dumpBeforeExecuting').checked;

		if (!truckingItemToTake || !ITEMS[truckingItemToTake]) {
			log('~r~[DTC]~w~ No item selected. Please select an item to take first.');
			return;
		}

		const item = ITEMS[truckingItemToTake];

		const useInventory = document.getElementById('useInventory').checked;
		const storages = getActiveStoragesCopy(useInventory).filter(({ storage }) => storage.vrpName != null);

		if (!storages || storages.length === 0) {
			log('~r~[DTC]~w~ No valid vehicle storages found.');
			return;
		}

		const executionData = [];

		for (const storage of storages) {
			executionData.push({ item, amount: Number.MAX_SAFE_INTEGER, storage: storage.storage.vrpName });
		}

		const actions = [
			...(dumpBeforeExecuting ? generateNuiDumpActions() : []),
			...generateNuiExecuteActionsData(executionData)
		];

		if (actions.length === 0) {
			log('~r~[DTC]~w~ No valid actions to execute.');
			return;
		}

		// Execute the actions via NUI
		if (await executeActions(actions, true)) {
			log(`~r~[DTC]~w~ Successfully took ${item.name} into trunks.`);
		}
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error in nuiTake:', e);
	}
}

export async function nuiSetAutoRecipe() {
	try {
		const autoRecipe = document.getElementById('autoRecipe').checked;
		const useHighestMultiplier = document.getElementById('useHighestMultiplier').checked;

		let path = [];

		while (autoRecipe) {
			if (!state.pinnedNodeId) {
				console.warn('No recipe pinned. Please pin a recipe first.');
				break;
			}

			if (!state.currentRouteData || !state.currentRouteData.route) {
				console.warn('No route data or pinned node available.');
				break;
			}

			// Find the pinned node data from the state.currentRouteData.graph
			const pinnedNodeData = state.currentRouteData.graph.nodes.find((node) => node.id === state.pinnedNodeId);

			if (!pinnedNodeData) {
				console.warn('Pinned node not found in current graph data or is unsupported.');
				break;
			}

			const recipe = pinnedNodeData.data.steps.find((step) => step.solution.type === 'recipe').solution.recipe;

			path = useHighestMultiplier ? recipe.highestMultiplierPath : recipe.path;
			break;
		}

		// Execute the actions via NUI
		await setAutoRecipe(path);
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error while setting auto recipe:', e);
	}
}

export async function nuiCustom() {
	console.log('Executing NUI custom...');
	try {
		const dumpBeforeExecuting = document.getElementById('dumpBeforeExecuting').checked;
		const useInventory = document.getElementById('useInventory').checked;

		if (!state.nuiSelectedItems || state.nuiSelectedItems.length === 0) {
			log('~r~[DTC]~w~ No items selected for custom recipe.');
			return;
		}

		const storages = getActiveStoragesCopy(useInventory).filter(({ storage }) => storage.vrpName != null);

		if (!storages || storages.length === 0) {
			log('~r~[DTC]~w~ No valid vehicle storages found.');
			return;
		}

		const executionData = [];

		const itemsToTake = state.nuiSelectedItems
			.map(({ itemId, amount }) => {
				const item = ITEMS[itemId];
				if (!item) return null;

				return {
					item,
					amount
				};
			})
			.filter((v) => v != null);
		const batchWeight = itemsToTake.reduce((pv, { item, amount }) => pv + item.weight * amount, 0);

		// Add execution data for each storage
		for (const storage of storages) {
			const batches = Math.floor(storage.storage.size / batchWeight);
			if (batches > 0) {
				for (const { item, amount } of itemsToTake) {
					executionData.push({
						item,
						amount: Math.round(batches * amount),
						storage: storage.storage.vrpName
					});
				}
			} else {
				console.warn(`Not enough space in ${storage.storage.vrpName} for custom recipe.`);
			}
		}

		const actions = [
			...(dumpBeforeExecuting ? generateNuiDumpActions() : []),
			...generateNuiExecuteActionsData(executionData)
		];

		if (actions.length === 0) {
			log('~r~[DTC]~w~ No valid actions to execute.');
			return;
		}

		// Execute the actions via NUI
		if (await executeActions(actions, true)) {
			log('~r~[DTC]~w~ Successfully executed custom recipe actions.');
		}
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error in nuiCustom:', e);
	}
}

export async function nuiCloseMenu(force = false) {
	if (state.executingNuiActions && !force) return;
	console.log('Closing NUI menu');
	window.parent.postMessage({ type: 'forceMenuBack' }, '*');
	await sleep(state.NUI_EXTRA_DELAY);
}

function sleepUntil(check, retries, timeout, error) {
	return new Promise(async (resolve, reject) => {
		while (check() === false) {
			if (retries-- <= 0) {
				return reject(error);
			}
			await sleep(timeout);
		}

		await sleep(state.NUI_EXTRA_DELAY);
		resolve(true);
	});
}

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function submitPrompt(value) {
	console.log(`Submitting prompt value: ${value}`);
	let retries = state.NUI_RETRIES;
	while (retries-- > 0) {
		window.parent.postMessage({ type: 'forceSubmitValue', value: value.toString() }, '*');
		await sleep(state.NUI_EXTRA_DELAY);
		if (!state.cache.prompt) {
			return;
		}
	}
}

async function submitMenu(choice, mod = 0) {
	const previousMenu = state.cache.menu;
	const previousMenuOpen = state.cache.menu_open;
	const previousPrompt = state.cache.prompt;
	const previousMenuChoices = JSON.stringify(state.cache.menu_choices);
	console.log(`Submitting menu choice: ${choice}, mod: ${mod}`);
	window.parent.postMessage({ type: 'forceMenuChoice', choice, mod }, '*');
	// Wait until the menu or choices or title change, indicating the menu has been updated
	try {
		if (choice.replace(/(<.+?>)|(&#.+?;)/g, '') === PUT_ALL) {
			// If PUT_ALL is selected, we return early as there is no way to detect if the menu has been updated
			await sleep(100);
			return;
		}
		await sleepUntil(
			() =>
				previousMenu !== state.cache.menu ||
				previousMenuOpen !== state.cache.menu_open ||
				previousPrompt !== state.cache.prompt ||
				previousMenuChoices !== JSON.stringify(state.cache.menu_choices),
			state.NUI_SUBMIT_RETRIES,
			state.NUI_SUBMIT_TIMEOUT
		);
		return;
	} catch {
		console.warn('Menu submission check timed out, continuing...');
	}
}

async function executeActions(executionActions, autoCloseMenu = true) {
	try {
		if (state.executingNuiActions) {
			throw new Error('Already executing NUI actions');
		}
		state.executingNuiActions = true;
		const { NUI_RETRIES, NUI_TIMEOUT, NUI_EXTRA_DELAY, cache } = state;

		for (const { actions, amount } of executionActions) {
			for (const { action, mod } of actions) {
				await sleepUntil(
					() =>
						cache.menu_open &&
						(cache.menu_choices ?? []).findIndex(
							(a) => (a ?? [])[0]?.replace(/(<.+?>)|(&#.+?;)/g, '') === action
						) !== -1,
					NUI_RETRIES,
					NUI_TIMEOUT,
					`Could not find option '${action}' in menu, exiting...`
				);

				const option = cache.menu_choices.find((a) => a[0].replace(/(<.+?>)|(&#.+?;)/g, '') === action)[0];

				await submitMenu(option, mod);
			}

			// Take item amount menu
			if (amount > 0) {
				await sleepUntil(
					() => cache.prompt === true,
					NUI_RETRIES,
					NUI_TIMEOUT,
					'Could not find prompt, exiting...'
				);

				await submitPrompt(amount);
			}

			await sleep(NUI_EXTRA_DELAY);

			if (autoCloseMenu && cache.menu_open) await nuiCloseMenu(true);
		}

		await sleep(NUI_TIMEOUT);

		if (autoCloseMenu && cache.menu_open) await nuiCloseMenu(true);
	} catch (e) {
		log(`~r~[DTC]~w~ Error: ${e?.message ?? e}`);
		console.error('Error in executeActions:', e);
		return false;
	} finally {
		state.executingNuiActions = false;
	}

	return true;
}

async function setAutoRecipe(path) {
	if (state.autoRecipeInterval) {
		clearInterval(state.autoRecipeInterval);
		state.autoRecipeInterval = null;
	}

	state.autoRecipeInterval = setInterval(async () => {
		if (state.executingNuiAutoRecipe) return;
		state.executingNuiAutoRecipe = true;
		try {
			if (
				path.length > 0 &&
				state.cache.menu_open &&
				(state.cache.menu_choices ?? []).findIndex(
					(a) => (a ?? [])[0]?.replace(/(<.+?>)|(&#.+?;)/g, '') === path[0]
				) !== -1
			) {
				await executeActions(
					[
						{
							actions: path.map((action) => ({ action, mod: 0 })),
							amount: 0
						}
					],
					false
				);
			}
		} finally {
			state.executingNuiAutoRecipe = false;
		}
	}, state.NUI_AUTO_RECIPE_INTERVAL);
}

export function addNuiItem() {
	const itemTypeSelect = document.getElementById('nuiItemType');
	const amountInput = document.getElementById('nuiAmount');

	const itemId = itemTypeSelect.value;
	const amount = parseInt(amountInput.value) || 0;

	if (!itemId || amount <= 0) {
		log('~r~[DTC]~w~ Please select an item and enter a valid amount');
		return;
	}

	// Check if the item already exists in the list
	const existingItemIndex = state.nuiSelectedItems.findIndex((item) => item.itemId === itemId);

	if (existingItemIndex !== -1) {
		// If item exists, add to its amount
		state.nuiSelectedItems[existingItemIndex].amount += amount;
	} else {
		// Add new item
		state.nuiSelectedItems.push({
			itemId: itemId,
			amount: amount
		});
	}

	// Save to localStorage
	localStorage.setItem('nuiSelectedItems', JSON.stringify(state.nuiSelectedItems));

	// Update the UI
	updateNuiSelectedItemsList();
}

export function removeNuiItem(index) {
	state.nuiSelectedItems.splice(index, 1);
	localStorage.setItem('nuiSelectedItems', JSON.stringify(state.nuiSelectedItems));
	updateNuiSelectedItemsList();
}

export function updateNuiSelectedItemsList() {
	const listContainer = document.getElementById('nui-selected-items-list');
	listContainer.innerHTML = '';

	if (state.nuiSelectedItems.length === 0) {
		listContainer.innerHTML = '<div class="no-items-message">No items for custom recipe. Add items below.</div>';
		return;
	}

	state.nuiSelectedItems.forEach((item, index) => {
		const itemName = ITEMS[item.itemId].name;
		const itemEntry = document.createElement('div');
		itemEntry.className = 'item-entry';

		const nameSpan = document.createElement('span');
		nameSpan.className = 'item-name';
		nameSpan.textContent = itemName;

		const amountSpan = document.createElement('span');
		amountSpan.className = 'item-amount';
		amountSpan.textContent = item.amount.toLocaleString();

		const removeButton = document.createElement('button');
		removeButton.className = 'remove-item';
		removeButton.title = 'Remove item';
		removeButton.textContent = '×';
		removeButton.onclick = () => removeNuiItem(index);

		itemEntry.appendChild(nameSpan);
		itemEntry.appendChild(amountSpan);
		itemEntry.appendChild(removeButton);

		listContainer.appendChild(itemEntry);
	});
}

export function loadSavedNuiItems() {
	initializeNuiItemSelector();
	try {
		const saved = localStorage.getItem('nuiSelectedItems');
		if (saved) {
			state.nuiSelectedItems = JSON.parse(saved);
			updateNuiSelectedItemsList();
		}
	} catch (e) {
		console.error('Failed to load saved NUI items:', e);
		state.nuiSelectedItems = [];
	}
}

function initializeNuiItemSelector() {
	const nuiItemSelect = document.getElementById('nuiItemType');
	if (!nuiItemSelect) return;

	nuiItemSelect.innerHTML = Object.entries(ITEMS)
		.sort(([, a], [, b]) => a.name.localeCompare(b.name))
		.map(([id, item]) => `<option value="${id}">${item.name}</option>`)
		.join('');

	const nuiAmount = localStorage.getItem('nuiAmount');
	if (nuiAmount) {
		document.getElementById('nuiAmount').value = nuiAmount;
	}

	const nuiItemType = localStorage.getItem('nuiItemType');
	if (nuiItemType && Object.hasOwn(ITEMS, nuiItemType)) {
		document.getElementById('nuiItemType').value = nuiItemType;
	}
}

window.addNuiItem = addNuiItem;
window.removeNuiItem = removeNuiItem;

window.nuiTake = nuiTake;
window.nuiDump = nuiDump;
window.nuiExecute = nuiExecute;
window.nuiCustom = nuiCustom;