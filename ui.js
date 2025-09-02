import state from './state.js';
import { scheduleRefresh } from './index.js';
import { nuiSetAutoRecipe } from './nui.js';
import { closeTransfersUI } from './transfers-ui.js';

export function saveGraphPosition() {
	localStorage.setItem(
		'graphPosition',
		JSON.stringify({
			scale: state.scale,
			translateX: state.translateX,
			translateY: state.translateY
		})
	);
}

function filterRecipes() {
	const searchTerm = document.getElementById('recipe-search').value.toLowerCase();
	const recipeItems = document.querySelectorAll('.recipe-item');

	recipeItems.forEach((item) => {
		const name = item.dataset.name;
		const location = item.dataset.location;

		// Get all ingredient and product names from the recipe node
		const ingredientNames = Array.from(item.querySelectorAll('.recipe-ingredients .item-name')).map((el) =>
			el.textContent.toLowerCase()
		);
		const productNames = Array.from(item.querySelectorAll('.recipe-products .item-name')).map((el) =>
			el.textContent.toLowerCase()
		);

		// Check if the search term matches any of the recipe name, location, ingredients, or products
		const matchesName = name.includes(searchTerm) || location.includes(searchTerm);
		const matchesIngredient = ingredientNames.some((ing) => ing.includes(searchTerm));
		const matchesProduct = productNames.some((prod) => prod.includes(searchTerm));

		if (matchesName || matchesIngredient || matchesProduct) {
			item.classList.remove('hidden');
		} else {
			item.classList.add('hidden');
		}
	});

	document.querySelectorAll('.location-group').forEach((group) => {
		const hasVisibleRecipes = [...group.querySelectorAll('.recipe-item')].some(
			(item) => !item.classList.contains('hidden')
		);

		group.style.display = hasVisibleRecipes ? 'block' : 'none';
	});
}

function initializeWindowedMode() {
	const container = document.querySelector('.graph-container');
	const header = document.querySelector('.window-header');
	const resizeHandle = document.querySelector('.resize-handle');
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper?.querySelector('svg');

	if (!resizeHandle.querySelector('.resize-handle-icon')) {
		const icon = document.createElement('div');
		icon.className = 'resize-handle-icon';
		resizeHandle.appendChild(icon);
	}

	const savedPos = JSON.parse(localStorage.getItem('windowPosition') || '{}');
	if (savedPos.top) container.style.top = savedPos.top;
	if (savedPos.left) container.style.left = savedPos.left;
	if (savedPos.width) container.style.width = savedPos.width;
	if (savedPos.height) container.style.height = savedPos.height;

	const savedGraphPosition = getSavedGraphPosition();
	if (savedGraphPosition && wrapper) {
		state.scale = savedGraphPosition.scale ?? state.scale;
		state.translateX = savedGraphPosition.translateX ?? state.translateX;
		state.translateY = savedGraphPosition.translateY ?? state.translateY;

		wrapper.style.transform = `translate(${state.translateX}px, ${state.translateY}px)`;
		if (svg) {
			svg.style.transform = `scale(${state.scale})`;
		}
	}

	let isDragging = false;
	let isResizing = false;
	let dragOffsetX, dragOffsetY;
	let startWidth, startHeight, startX, startY;

	header.onmousedown = function (e) {
		isDragging = true;
		const rect = container.getBoundingClientRect();
		dragOffsetX = e.clientX - rect.left;
		dragOffsetY = e.clientY - rect.top;
		container.style.transition = 'none';
	};

	resizeHandle.onmousedown = function (e) {
		isResizing = true;
		e.stopPropagation();
		const rect = container.getBoundingClientRect();
		startWidth = rect.width;
		startHeight = rect.height;
		startX = e.clientX;
		startY = e.clientY;
		container.style.transition = 'none';
	};

	document.addEventListener('mousemove', function (e) {
		if (isDragging) {
			const x = e.clientX - dragOffsetX;
			const y = e.clientY - dragOffsetY;
			container.style.left = `${x}px`;
			container.style.top = `${y}px`;
		} else if (isResizing) {
			const width = startWidth + (e.clientX - startX);
			const height = startHeight + (e.clientY - startY);
			container.style.width = `${Math.max(100, width)}px`;
			container.style.height = `${Math.max(70, height)}px`;
		}
	});

	document.addEventListener('mouseup', function () {
		if (isDragging || isResizing) {
			isDragging = false;
			isResizing = false;
			container.style.transition = '';

			localStorage.setItem(
				'windowPosition',
				JSON.stringify({
					top: container.style.top,
					left: container.style.left,
					width: container.style.width,
					height: container.style.height
				})
			);
		}
	});
}

export function updateOpacityClasses() {
	const mainElement = document.getElementById('main');

	const nodeClasses = Array.from(mainElement.classList).filter((cls) => cls.startsWith('node-opacity-'));
	const bgClasses = Array.from(mainElement.classList).filter((cls) => cls.startsWith('bg-opacity-'));

	nodeClasses.forEach((cls) => mainElement.classList.remove(cls));
	bgClasses.forEach((cls) => mainElement.classList.remove(cls));

	const nodeOpacityRounded = Math.round(state.currentNodeOpacity / 10) * 10;
	const bgOpacityRounded = Math.round(state.currentBgOpacity / 10) * 10;

	mainElement.classList.add(`node-opacity-${nodeOpacityRounded}`);
	mainElement.classList.add(`bg-opacity-${bgOpacityRounded}`);
}

export function toggleWindowedMode(enabled) {
	const container = document.querySelector('.graph-container');
	const userInput = document.querySelector('.user-input');
	const mainElement = document.getElementById('main');
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper?.querySelector('svg');

	let referenceNode, referenceRect;

	if (state.pinnedNodeId) {
		referenceNode = document.querySelector(`.node[data-id="${state.pinnedNodeId}"]`);
	}

	if (!referenceNode) {
		referenceNode = document.querySelector('.node');
	}

	if (referenceNode) {
		referenceRect = referenceNode.getBoundingClientRect();
	}

	const oldScale = state.scale;
	const oldTranslateX = state.translateX;
	const oldTranslateY = state.translateY;

	container.classList.toggle('windowed', enabled);
	userInput.classList.toggle('with-windowed-graph', enabled);

	if (enabled && state.runningInGame) {
		container.classList.add('in-game');
		mainElement.classList.add('in-game-windowed');
	} else {
		container.classList.remove('in-game');
		mainElement.classList.remove('in-game-windowed');
	}

	if (enabled) {
		initializeWindowedMode();
	} else {
		container.style.top = '';
		container.style.left = '';
		container.style.width = '';
		container.style.height = '';
	}

	if (!referenceNode || !referenceRect) {
		const savedPosition = getSavedGraphPosition();
		if (savedPosition) {
			state.scale = savedPosition.scale ?? state.DEFAULT_SCALE;
			state.translateX = savedPosition.translateX ?? state.DEFAULT_TRANSLATE_X;
			state.translateY = savedPosition.translateY ?? state.DEFAULT_TRANSLATE_Y;
		} else {
			state.scale = oldScale;
			state.translateX = oldTranslateX;
			state.translateY = oldTranslateY;
		}

		if (wrapper) {
			wrapper.style.transform = `translate(${state.translateX}px, ${state.translateY}px)`;
			if (svg) {
				svg.style.transform = `scale(${state.scale})`;
			}
		}

		return;
	}

	const newRect = referenceNode.getBoundingClientRect();

	const dx = referenceRect.left - newRect.left;
	const dy = referenceRect.top - newRect.top;

	state.translateX = oldTranslateX + dx;
	state.translateY = oldTranslateY + dy;

	if (wrapper) {
		wrapper.style.transform = `translate(${state.translateX}px, ${state.translateY}px)`;
		if (svg) {
			svg.style.transform = `scale(${state.scale})`;
		}
	}

	saveGraphPosition();
}

function getNodeText(node) {
	const foreignDiv = node.querySelector('foreignObject div');
	if (foreignDiv) {
		return foreignDiv.textContent.trim();
	}

	const textElement = node.querySelector('text');
	if (textElement) {
		return textElement.textContent.trim();
	}

	const title = node.getAttribute('title') || node.getAttribute('data-name');
	if (title) {
		return title;
	}

	return 'Unknown';
}

export function updatePinPanel() {
	const pinnedRecipe = document.getElementById('pinned-recipe');
	const pinPanel = document.getElementById('pin-panel');

	try {
		if (!state.pinnedNodeId) {
			pinnedRecipe.innerHTML = '<p>No recipe pinned.</p>';
			return;
		}

		const wrapper = document.querySelector('.graph-wrapper:not([style*="opacity: 0"])');
		if (!wrapper) {
			pinnedRecipe.innerHTML = '<p>Graph is being updated...</p>';
			return;
		}

		const pinnedNode = wrapper.querySelector(`.node[data-id="${state.pinnedNodeId}"]`);
		if (!pinnedNode) {
			pinnedRecipe.innerHTML = '<p>Pinned recipe no longer exists in the current graph.</p>';
			return;
		}

		pinnedRecipe.innerHTML = '';

		const originalRect = pinnedNode.querySelector('rect');
		if (!originalRect) {
			throw new Error('Node rect not found');
		}

		const width = parseFloat(originalRect.getAttribute('width'));
		const height = parseFloat(originalRect.getAttribute('height'));

		const svgContainer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svgContainer.setAttribute('width', '100%');
		svgContainer.setAttribute('height', '100%');
		svgContainer.setAttribute('class', 'node-visual');
		svgContainer.setAttribute('preserveAspectRatio', 'xMidYMid meet');
		svgContainer.setAttribute('viewBox', `-5 -5 ${width + 10} ${height + 10}`);

		const clonedNode = pinnedNode.cloneNode(true);

		const clonedRect = clonedNode.querySelector('rect');
		clonedRect.setAttribute('x', '0');
		clonedRect.setAttribute('y', '0');
		clonedRect.style.filter = 'none';

		const clonedForeignObject = clonedNode.querySelector('foreignObject');
		if (clonedForeignObject) {
			clonedForeignObject.setAttribute('x', '0');
			clonedForeignObject.setAttribute('y', '0');
		}

		clonedNode.setAttribute('transform', '');

		clonedRect.setAttribute('stroke', '#ff5555');
		clonedRect.setAttribute('stroke-width', '3');

		clonedNode.querySelectorAll('*').forEach((el) => {
			if (el instanceof SVGElement) {
				el.style.outline = 'none';
			}
		});

		svgContainer.appendChild(clonedNode);

		pinnedRecipe.appendChild(svgContainer);

		const panelWidth = pinPanel.offsetWidth;
		const panelHeight = pinPanel.offsetHeight;

		pinPanel.classList.remove('small-panel', 'very-small-panel');
		if (panelWidth < 180 || panelHeight < 150) {
			pinPanel.classList.add('very-small-panel');
		} else if (panelWidth < 250 || panelHeight < 200) {
			pinPanel.classList.add('small-panel');
		}
	} catch (e) {
		console.error('Error in pin panel rendering:', e);
		const nodeText = getNodeText(pinnedNode);
		pinnedRecipe.innerHTML = `<div style="text-align:center;padding:20px;">${nodeText}</div>`;
	} finally {
		nuiSetAutoRecipe();
	}
}

export function setInvisible() {
	const mainElement = document.getElementById('main');
	const userInput = document.querySelector('.user-input');
	const container = document.querySelector('.graph-container');
	const windowHeader = document.querySelector('.window-header');
	const pinPanelHeader = document.querySelector('.pin-panel .panel-header');
	const pinPanel = document.getElementById('pin-panel');
	const showPinPanel = document.getElementById('showPinPanel').checked;
	const recipeSettingsModal = document.getElementById('recipe-settings-modal');

	if (!recipeSettingsModal.classList.contains('hidden')) {
		saveRecipeSettings();
	}

	closeStoragesUI();
	closeTransfersUI();

	if (state.runningInGame && container.classList.contains('windowed')) {
		mainElement.classList.add('in-game-windowed');
		mainElement.classList.add('hide-settings');
		windowHeader.classList.add('hidden-title');
		pinPanelHeader.classList.add('hidden-title');
		container.classList.remove('invisible');
	} else {
		userInput.classList.add('invisible');
		container.classList.add('invisible');

		mainElement.classList.add('transparent-background');

		if (showPinPanel) {
			pinPanel.classList.remove('hidden');
			pinPanelHeader.classList.add('hidden-title');

			pinPanel.classList.add('hide-resize-handle');

			setTimeout(() => {
				updatePinPanel();
			}, 50);
		}
	}
}

export function setVisible() {
	const mainElement = document.getElementById('main');
	const userInput = document.querySelector('.user-input');
	const container = document.querySelector('.graph-container');
	const windowHeader = document.querySelector('.window-header');
	const pinPanelHeader = document.querySelector('.pin-panel .panel-header');
	const pinPanel = document.getElementById('pin-panel');

	userInput.classList.remove('invisible');
	container.classList.remove('invisible');
	mainElement.classList.remove('hide-settings');
	mainElement.classList.remove('transparent-background');
	windowHeader.classList.remove('hidden-title');
	pinPanelHeader.classList.remove('hidden-title');

	pinPanel.classList.remove('hide-resize-handle');

	if (state.runningInGame && container.classList.contains('windowed')) {
		mainElement.classList.add('in-game-windowed');
	}
}

export function isVisible() {
	const container = document.querySelector('.graph-container');
	const pinPanel = document.getElementById('pin-panel');
	const showPinPanel = document.getElementById('showPinPanel').checked;

	return !container.classList.contains('invisible') || (showPinPanel && !pinPanel.classList.contains('hidden'));
}

export function closeStoragesUI() {
	document.getElementById('storage-ui-modal').classList.add('hidden');
}

export function initializePinPanel() {
	const pinPanel = document.getElementById('pin-panel');
	const header = pinPanel.querySelector('.panel-header');
	const resizeHandle = pinPanel.querySelector('.resize-handle');

	let isDragging = false;
	let isResizing = false;
	let offsetX, offsetY;
	let startWidth, startHeight, startX, startY;

	if (localStorage.getItem('pinPanelPosition')) {
		try {
			const savedPosition = JSON.parse(localStorage.getItem('pinPanelPosition'));
			if (savedPosition.x !== null) {
				pinPanel.style.left = savedPosition.x + 'px';
				pinPanel.style.right = 'auto';
			}
			if (savedPosition.y !== null) {
				pinPanel.style.top = savedPosition.y + 'px';
				pinPanel.style.bottom = 'auto';
			}
			state.pinPanelPosition = savedPosition;
		} catch (e) {
			console.warn('Failed to parse saved pin panel position', e);
		}
	}

	pinPanel.style.width = state.pinPanelSize.width + 'px';
	pinPanel.style.height = state.pinPanelSize.height + 'px';

	if (localStorage.getItem('pinPanelSize')) {
		try {
			const savedSize = JSON.parse(localStorage.getItem('pinPanelSize'));
			if (savedSize && typeof savedSize.width === 'number' && !isNaN(savedSize.width) && savedSize.width >= 120) {
				pinPanel.style.width = savedSize.width + 'px';
				state.pinPanelSize.width = savedSize.width;
			}
			if (
				savedSize &&
				typeof savedSize.height === 'number' &&
				!isNaN(savedSize.height) &&
				savedSize.height >= 100
			) {
				pinPanel.style.height = savedSize.height + 'px';
				state.pinPanelSize.height = savedSize.height;
			}
		} catch (e) {
			console.warn('Failed to parse saved pin panel size', e);
			pinPanel.style.width = state.pinPanelSize.width + 'px';
			pinPanel.style.height = state.pinPanelSize.height + 'px';
		}
	}

	resizeHandle.innerHTML = '<div class="resize-handle-icon"></div>';

	if (state.runningInGame && !document.querySelector('.graph-container').classList.contains('windowed')) {
		pinPanel.classList.add('hide-resize-handle');
	}

	header.addEventListener('mousedown', function (e) {
		isDragging = true;
		offsetX = e.clientX - pinPanel.getBoundingClientRect().left;
		offsetY = e.clientY - pinPanel.getBoundingClientRect().top;
		pinPanel.style.transition = 'none';
		e.preventDefault();
	});

	resizeHandle.addEventListener('mousedown', function (e) {
		e.stopPropagation();
		isResizing = true;
		startWidth = pinPanel.offsetWidth;
		startHeight = pinPanel.offsetHeight;
		startX = e.clientX;
		startY = e.clientY;
		pinPanel.style.transition = 'none';
		e.preventDefault();

		pinPanel.classList.add('resizing');
	});

	document.addEventListener('mousemove', function (e) {
		if (isDragging) {
			const x = e.clientX - offsetX;
			const y = e.clientY - offsetY;
			pinPanel.style.left = x + 'px';
			pinPanel.style.top = y + 'px';
			pinPanel.style.right = 'auto';
			pinPanel.style.bottom = 'auto';
		} else if (isResizing) {
			const width = Math.max(120, startWidth + (e.clientX - startX));
			const height = Math.max(100, startHeight + (e.clientY - startY));
			pinPanel.style.width = `${width}px`;
			pinPanel.style.height = `${height}px`;

			updatePinPanel();
		}
	});

	document.addEventListener('mouseup', function () {
		if (isDragging) {
			isDragging = false;
			pinPanel.style.transition = '';

			state.pinPanelPosition = {
				x: parseInt(pinPanel.style.left) || pinPanel.getBoundingClientRect().left,
				y: parseInt(pinPanel.style.top) || pinPanel.getBoundingClientRect().top
			};
			localStorage.setItem('pinPanelPosition', JSON.stringify(state.pinPanelPosition));
		}

		if (isResizing) {
			isResizing = false;
			pinPanel.style.transition = '';
			pinPanel.classList.remove('resizing');

			state.pinPanelSize = {
				width: pinPanel.offsetWidth,
				height: pinPanel.offsetHeight
			};
			localStorage.setItem('pinPanelSize', JSON.stringify(state.pinPanelSize));
		}
	});

	updatePinPanel();
}

function toggleSettings() {
	const panel = document.querySelector('.user-input');
	const isCollapsed = panel.classList.toggle('collapsed');
	localStorage.setItem('settingsCollapsed', isCollapsed);
}

function togglePinPanel() {
	const pinPanel = document.getElementById('pin-panel');
	const isHidden = pinPanel.classList.toggle('hidden');
	document.getElementById('showPinPanel').checked = !isHidden;
	localStorage.setItem('showPinPanel', !isHidden);

	if (!isHidden) {
		updatePinPanel();
	}
}

function resetWindowPosition() {
	const container = document.querySelector('.graph-container');

	if (!container.classList.contains('windowed')) return;

	container.style.transition = 'all 0.3s ease';
	container.style.top = '10%';
	container.style.left = '10%';
	container.style.width = '80%';
	container.style.height = '80%';

	localStorage.setItem(
		'windowPosition',
		JSON.stringify({
			top: '10%',
			left: '10%',
			width: '80%',
			height: '80%'
		})
	);

	resetGraphPosition();

	setTimeout(() => {
		container.style.transition = '';
	}, 300);
}

function toggleSubmenu(header) {
	const submenu = header.parentElement;
	const content = submenu.querySelector('.submenu-content');
	const toggle = submenu.querySelector('.submenu-toggle');
	const isCollapsed = content.classList.toggle('collapsed');
	toggle.classList.toggle('collapsed', isCollapsed);

	const submenus = Array.from(document.querySelectorAll('.submenu'));
	const index = submenus.indexOf(submenu);
	localStorage.setItem(`submenu_${index}_collapsed`, isCollapsed);
}

function resetPinPanelPosition() {
	const pinPanel = document.getElementById('pin-panel');

	pinPanel.style.transition = 'all 0.3s ease';

	pinPanel.style.top = '10px';
	pinPanel.style.right = '10px';
	pinPanel.style.left = 'auto';
	pinPanel.style.bottom = 'auto';

	pinPanel.style.width = '150px';
	pinPanel.style.height = '150px';

	state.pinPanelPosition = { x: null, y: null };
	state.pinPanelSize = { width: 150, height: 150 };

	localStorage.setItem('pinPanelPosition', JSON.stringify(state.pinPanelPosition));
	localStorage.setItem('pinPanelSize', JSON.stringify(state.pinPanelSize));

	updatePinPanel();

	setTimeout(() => {
		pinPanel.style.transition = '';
	}, 300);
}

function clearAllData() {
	localStorage.clear();
	document.getElementById('error').textContent = 'All data cleared. Reloading...';
	setTimeout(() => {
		window.location.reload();
	}, 1000);
}

function getContainerRelativeCoordinates(clientX, clientY) {
	const container = document.querySelector('.graph-container');
	const rect = container.getBoundingClientRect();
	return {
		x: clientX - rect.left,
		y: clientY - rect.top
	};
}

function updateLastMousePosition(clientX, clientY) {
	const coords = getContainerRelativeCoordinates(clientX, clientY);
	state.lastMouseX = coords.x;
	state.lastMouseY = coords.y;
}

function stopPanning() {
	const container = document.querySelector('.graph-container');
	state.wasPanning = state.isPanning && state.hasMoved;
	state.isPanning = false;
	state.hasMoved = false;
	container.classList.remove('panning');

	setTimeout(() => {
		state.wasPanning = false;
	}, 50);
}

function handleWheelZoom(e) {
	e.preventDefault();
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper?.querySelector('svg');
	if (!svg) return;

	const mousePos = getContainerRelativeCoordinates(e.clientX, e.clientY);
	const zoomPoint = {
		x: (mousePos.x - state.translateX) / state.scale,
		y: (mousePos.y - state.translateY) / state.scale
	};

	const zoomFactor = e.deltaY > 0 ? 1 - state.ZOOM_SENSITIVITY : 1 + state.ZOOM_SENSITIVITY;
	state.scale *= zoomFactor;
	state.scale = Math.min(Math.max(0.1, state.scale), 10);

	state.translateX = mousePos.x - zoomPoint.x * state.scale;
	state.translateY = mousePos.y - zoomPoint.y * state.scale;

	applyTransform();
}

function handleMouseDown(e) {
	if (e.button !== 0) return;
	e.preventDefault();
	updateLastMousePosition(e.clientX, e.clientY);
	state.startPanX = state.lastMouseX;
	state.startPanY = state.lastMouseY;
	state.isPanning = true;
	state.wasPanning = false;
	state.hasMoved = false;
	const container = document.querySelector('.graph-container');
	container.classList.add('panning');
}

function handleMouseMove(e) {
	if (!state.isPanning) return;
	e.preventDefault();

	const oldLastX = state.lastMouseX;
	const oldLastY = state.lastMouseY;
	updateLastMousePosition(e.clientX, e.clientY);

	const distX = Math.abs(state.lastMouseX - state.startPanX);
	const distY = Math.abs(state.lastMouseY - state.startPanY);

	if (distX > state.PANNING_DETECTION_SENSITIVITY || distY > state.PANNING_DETECTION_SENSITIVITY) {
		state.hasMoved = true;
	}

	state.translateX += state.lastMouseX - oldLastX;
	state.translateY += state.lastMouseY - oldLastY;

	applyTransform();
}

function applyTransform() {
	saveGraphPosition();
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper?.querySelector('svg');
	if (wrapper) {
		wrapper.style.transform = `translate(${state.translateX}px, ${state.translateY}px)`;
		if (svg) {
			svg.style.transform = `scale(${state.scale})`;
		}
	}
}

function handleNodeClick(e) {
	if (state.wasPanning) return;

	const node = e.target.closest('.node');
	if (!node) return;

	const nodeId = node.getAttribute('data-id');
	if (!nodeId) return;

	if (nodeId === state.pinnedNodeId) {
		state.pinnedNodeId = null;
		localStorage.removeItem('pinnedNodeId');
	} else {
		state.pinnedNodeId = nodeId;
		localStorage.setItem('pinnedNodeId', nodeId);
	}

	applyPinnedNodeStyling();
	updatePinPanel();
}

function handleBlurActive() {
	if (document.activeElement && document.activeElement !== document.body) {
		document.activeElement.blur();
	}
}

export function applyPinnedNodeStyling() {
	document.querySelectorAll('.node').forEach((node) => {
		node.classList.remove('pinned-node');
		const rect = node.querySelector('rect');
		if (rect) {
			rect.setAttribute('stroke', '');
			rect.setAttribute('stroke-width', '');
		}
	});

	if (state.pinnedNodeId) {
		const wrapper = document.querySelector('.graph-wrapper:not([style*="opacity: 0"])');
		if (!wrapper) return;

		const pinnedNode = wrapper.querySelector(`.node[data-id="${state.pinnedNodeId}"]`);
		if (pinnedNode) {
			pinnedNode.classList.add('pinned-node');
			const rect = pinnedNode.querySelector('rect');
			if (rect) {
				rect.setAttribute('stroke', '#ff5555');
				rect.setAttribute('stroke-width', '3px');
			}
		}
	}
}

export function initializeGraph() {
	const container = document.querySelector('.graph-container');
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper.querySelector('svg');

	if (state.boundWheel) container.removeEventListener('wheel', state.boundWheel);
	if (state.boundMouseDown) container.removeEventListener('mousedown', state.boundMouseDown);
	if (state.boundMouseMove) document.removeEventListener('mousemove', state.boundMouseMove);
	if (state.boundMouseUp) document.removeEventListener('mouseup', state.boundMouseUp);
	if (state.boundClick && svg) svg.removeEventListener('click', state.boundClick);
	if (state.boundDblClick) container.removeEventListener('dblclick', state.boundDblClick);
	if (state.boundBlurActive) container.removeEventListener('click', state.boundBlurActive);

	state.boundWheel = handleWheelZoom;
	state.boundMouseDown = handleMouseDown;
	state.boundMouseMove = handleMouseMove;
	state.boundMouseUp = stopPanning;
	state.boundClick = handleNodeClick;
	state.boundDblClick = resetGraphPosition;
	state.boundBlurActive = handleBlurActive;

	window.resetGraphPosition = state.boundDblClick;

	container.addEventListener('wheel', state.boundWheel);
	container.addEventListener('mousedown', state.boundMouseDown);
	document.addEventListener('mousemove', state.boundMouseMove);
	document.addEventListener('mouseup', state.boundMouseUp);
	container.addEventListener('mousedown', state.boundBlurActive);

	if (svg) {
		svg.addEventListener('click', state.boundClick);
	}

	container.addEventListener('dblclick', state.boundDblClick);

	if (state.pinnedNodeId) {
		applyPinnedNodeStyling();
	}

	applyTransform();
}

export function getSavedGraphPosition() {
	try {
		return JSON.parse(localStorage.getItem('graphPosition'));
	} catch (e) {
		console.warn('Failed to parse saved graph position', e);
		return null;
	}
}

function resetGraphPosition() {
	const container = document.querySelector('.graph-container');
	const wrapper = document.querySelector('.graph-wrapper');
	const svg = wrapper?.querySelector('svg');

	const containerRect = container.getBoundingClientRect();
	const containerWidth = containerRect.width;
	const containerHeight = containerRect.height;

	const targetScale = state.DEFAULT_SCALE;
	let targetTranslateX, targetTranslateY;

	if (svg) {
		const svgWidth = parseFloat(svg.getAttribute('width') ?? '1000');
		const svgHeight = parseFloat(svg.getAttribute('height') ?? '700');

		targetTranslateX = (containerWidth - svgWidth * targetScale) / 2;
		targetTranslateY = (containerHeight - svgHeight * targetScale) / 2;

		if (container.classList.contains('windowed')) {
			const headerHeight = 30;
			targetTranslateY += headerHeight / 2;
		}
	} else {
		targetTranslateX = containerWidth / 2 - 200;
		targetTranslateY = containerHeight / 2 - 200;
	}

	wrapper.classList.add('position-transition');

	state.scale = targetScale;
	state.translateX = targetTranslateX;
	state.translateY = targetTranslateY;
	applyTransform();

	setTimeout(() => {
		wrapper.classList.remove('position-transition');
	}, 300);
}

export function initializeSubmenuState() {
	const submenus = document.querySelectorAll('.submenu');
	submenus.forEach((submenu, index) => {
		const isCollapsed =
			localStorage.getItem(`submenu_${index}_collapsed`) === null
				? index !== 0
				: localStorage.getItem(`submenu_${index}_collapsed`) === 'true';

		const content = submenu.querySelector('.submenu-content');
		const toggle = submenu.querySelector('.submenu-toggle');

		if (isCollapsed) {
			content.classList.add('collapsed');
			toggle.classList.add('collapsed');
		}
	});
}

document.getElementById('autoRefresh').addEventListener('change', (e) => {
	localStorage.setItem('autoRefresh', e.target.checked);
});

document.getElementById('hideGridLines').addEventListener('change', (e) => {
	localStorage.setItem('hideGridLines', e.target.checked);
	document.getElementById('main').classList.toggle('hide-grid-lines', e.target.checked);
});

document.getElementById('showPinPanel').addEventListener('change', (e) => {
	localStorage.setItem('showPinPanel', e.target.checked);
	document.getElementById('pin-panel').classList.toggle('hidden', !e.target.checked);
});

document.getElementById('windowedMode').addEventListener('change', (e) => {
	localStorage.setItem('windowedMode', e.target.checked);
	toggleWindowedMode(e.target.checked);
});

document.getElementById('nodeOpacity').addEventListener('input', (e) => {
	const value = Math.round(parseFloat(e.target.value) * 100);
	state.currentNodeOpacity = value;
	localStorage.setItem('nodeOpacity', value);
	updateOpacityClasses();
});

document.getElementById('bgOpacity').addEventListener('input', (e) => {
	const value = Math.round(parseFloat(e.target.value) * 100);
	state.currentBgOpacity = value;
	localStorage.setItem('bgOpacity', value);
	updateOpacityClasses();
});

document.getElementById('recipe-search').addEventListener('input', filterRecipes);

window.filterRecipes = filterRecipes;
window.closeStoragesUI = closeStoragesUI;
window.toggleSettings = toggleSettings;
window.togglePinPanel = togglePinPanel;
window.resetWindowPosition = resetWindowPosition;
window.toggleSubmenu = toggleSubmenu;
window.resetPinPanelPosition = resetPinPanelPosition;
window.clearAllData = clearAllData;

document.addEventListener('keydown', (e) => {
	if (
		e.code === 'Space' &&
		!(e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)
	) {
		e.preventDefault();
		scheduleRefresh();
	} else if (e.key === 'Escape') {
		// Close recipe settings modal first if it's open
		const recipeSettingsModal = document.getElementById('recipe-settings-modal');
		if (!recipeSettingsModal.classList.contains('hidden')) {
			saveRecipeSettings();
		}

		closeStoragesUI();
		closeTransfersUI();

		if (state.runningInGame) {
			setInvisible();
			window.parent.postMessage({ type: 'pin' }, '*');
		}
	}
});
