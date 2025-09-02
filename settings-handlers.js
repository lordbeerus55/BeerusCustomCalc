import { scheduleRefresh, saveVehicles } from './index.js';
import state from './state.js';

function reloadApp() {
	window.location.reload();
}

window.reloadApp = reloadApp;

document.getElementById('amount').addEventListener('change', (e) => {
	localStorage.setItem('amount', e.target.value);
	scheduleRefresh();
});

document.getElementById('itemType').addEventListener('change', (e) => {
	localStorage.setItem('itemType', e.target.value);
	scheduleRefresh();
});

document.getElementById('premium').addEventListener('change', (e) => {
	localStorage.setItem('premium', e.target.checked);
	scheduleRefresh();
});

document.getElementById('alternativeApi').addEventListener('change', (e) => {
	localStorage.setItem('alternativeApi', e.target.checked);
	if (e.target.checked) {
		state.apiUrl = state.ALTERNATIVE_API_URL;
	} else {
		state.apiUrl = state.DEFAULT_API_URL;
	}
});

document.getElementById('farmersMilk').addEventListener('change', (e) => {
	localStorage.setItem('farmersMilk', e.target.checked);
	scheduleRefresh();
});

document.getElementById('mk15').addEventListener('change', () => {
	saveVehicles();
	scheduleRefresh();
});

document.getElementById('trailer').addEventListener('change', () => {
	saveVehicles();
	scheduleRefresh();
});

document.getElementById('useOptimalLoading').addEventListener('change', (e) => {
	localStorage.setItem('useOptimalLoading', e.target.checked);
	scheduleRefresh();
});

document.getElementById('useItems').addEventListener('change', (e) => {
	localStorage.setItem('useItems', e.target.checked);
	scheduleRefresh();
});

document.getElementById('useInventory').addEventListener('change', (e) => {
	localStorage.setItem('useInventory', e.target.checked);
	scheduleRefresh();
});

document.getElementById('perk').addEventListener('change', (e) => {
	localStorage.setItem('perk', e.target.value);
	scheduleRefresh();
});

document.getElementById('takeMax').addEventListener('change', (e) => {
	localStorage.setItem('takeMax', e.target.checked);
});

document.getElementById('dumpBeforeExecuting').addEventListener('change', (e) => {
	localStorage.setItem('dumpBeforeExecuting', e.target.checked);
});

document.getElementById('autoOpenTrunk').addEventListener('change', (e) => {
	localStorage.setItem('autoOpenTrunk', e.target.checked);
});

document.getElementById('autoCloseTrunk').addEventListener('change', (e) => {
	localStorage.setItem('autoCloseTrunk', e.target.checked);
});

document.getElementById('autoRecipe').addEventListener('change', (e) => {
	localStorage.setItem('autoRecipe', e.target.checked);
	scheduleRefresh();
});

document.getElementById('useHighestMultiplier').addEventListener('change', (e) => {
	localStorage.setItem('useHighestMultiplier', e.target.checked);
	scheduleRefresh();
});

document.getElementById('truckingItemToTake').addEventListener('change', (e) => {
	localStorage.setItem('truckingItemToTake', e.target.value);
});

document.getElementById('nuiItemType').addEventListener('change', (e) => {
	localStorage.setItem('nuiItemType', e.target.value);
});

document.getElementById('nuiAmount').addEventListener('change', (e) => {
	localStorage.setItem('nuiAmount', e.target.value);
});
