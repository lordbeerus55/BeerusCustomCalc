import { filterTransferLogs } from './transfers.js';

function openTransfersUI() {
	const modal = document.getElementById('transfers-ui-modal');
	modal.classList.remove('hidden');

	document.getElementById('transfer-search').value = '';
	document.getElementById('transfer-type-filter').value = 'all';

	generateTransferList();
}

export function closeTransfersUI() {
	const modal = document.getElementById('transfers-ui-modal');
	modal.classList.add('hidden');
}

function generateTransferList() {
	const transferList = document.getElementById('transfers-list');
	transferList.innerHTML = '';

	const searchTerm = document.getElementById('transfer-search').value;
	const typeFilter = document.getElementById('transfer-type-filter').value;

	const transfers = filterTransferLogs(typeFilter, searchTerm);

	if (transfers.length === 0) {
		transferList.innerHTML = '<div class="no-transfers">No transfers found.</div>';
		return;
	}

	const transfersByDay = {};

	transfers.forEach((transfer) => {
		const date = new Date(transfer.timestamp);
		const dateKey = date.toLocaleDateString();

		if (!transfersByDay[dateKey]) {
			transfersByDay[dateKey] = [];
		}

		transfersByDay[dateKey].push(transfer);
	});

	Object.entries(transfersByDay).forEach(([dateKey, dayTransfers]) => {
		const dayGroup = document.createElement('div');
		dayGroup.className = 'transfer-day-group';

		const dayHeader = document.createElement('div');
		dayHeader.className = 'transfer-day-header';
		dayHeader.textContent = dateKey;

		dayGroup.appendChild(dayHeader);

		dayTransfers.forEach((transfer) => {
			const transferEntry = document.createElement('div');
			transferEntry.className = `transfer-entry transfer-${transfer.type}`;

			const timestamp = new Date(transfer.timestamp);
			const timeString = timestamp.toLocaleTimeString();

			const totalItems = transfer.items.reduce((sum, item) => sum + item.amount, 0);

			const transferHeader = document.createElement('div');
			transferHeader.className = 'transfer-header';

			const transferIcon = document.createElement('span');
			transferIcon.className = `transfer-icon transfer-${transfer.type}-icon`;
			transferIcon.innerHTML = transfer.type === 'in' ? '←' : '→';

			const transferInfo = document.createElement('div');
			transferInfo.className = 'transfer-info';

			const transferTitle = document.createElement('div');
			transferTitle.className = 'transfer-title';
			transferTitle.innerHTML =
				transfer.type === 'in'
					? `<strong>${transfer.player}</strong> sent you ${totalItems} items`
					: `You sent <strong>${transfer.player}</strong> ${totalItems} items`;

			const transferTime = document.createElement('div');
			transferTime.className = 'transfer-time';
			transferTime.textContent = timeString;

			transferInfo.appendChild(transferTitle);
			transferInfo.appendChild(transferTime);

			transferHeader.appendChild(transferIcon);
			transferHeader.appendChild(transferInfo);
			transferEntry.appendChild(transferHeader);

			const itemsList = document.createElement('div');
			itemsList.className = 'transfer-items';

			transfer.items.forEach((item) => {
				const itemEntry = document.createElement('div');
				itemEntry.className = 'transfer-item';
				itemEntry.innerHTML = `<span class="item-name">${
					item.name
				}</span> <span class="item-amount">${item.amount.toLocaleString()}</span>`;
				itemsList.appendChild(itemEntry);
			});

			transferEntry.appendChild(itemsList);
			dayGroup.appendChild(transferEntry);
		});

		transferList.appendChild(dayGroup);
	});
}

function filterTransfers() {
	generateTransferList();
}

window.openTransfersUI = openTransfersUI;
window.closeTransfersUI = closeTransfersUI;
window.filterTransfers = filterTransfers;
