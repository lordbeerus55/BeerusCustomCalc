import { LOCATIONS } from './data.js';
import state from './state.js';
import { scheduleRefresh } from './index.js';

function resetPriorities() {
	LOCATIONS.forEach((location) => {
		location.recipes.forEach((recipe) => {
			const recipeId = `${location.name}:${recipe.name}`;
			const defaultValue = state.defaultRecipePriorities[recipeId];

			if (defaultValue !== undefined) {
				recipe.priority = defaultValue;

				const inputElement = document.getElementById(`priority-${recipeId}`);
				if (inputElement) {
					inputElement.value = defaultValue;
				}
			}
		});
	});

	localStorage.setItem('recipePriorities', JSON.stringify({}));
}

function resetRecipePriority(recipeId) {
	const defaultValue = state.defaultRecipePriorities[recipeId];
	const inputElement = document.getElementById(`priority-${recipeId}`);

	if (inputElement) {
		inputElement.value = defaultValue;
	}

	// Find and reset the recipe directly
	for (const location of LOCATIONS) {
		for (const recipe of location.recipes) {
			const currentRecipeId = `${location.name}:${recipe.name}`;
			if (currentRecipeId === recipeId) {
				recipe.priority = defaultValue;
				return;
			}
		}
	}
}

function updatePriority(recipeId, value) {
	const newPriority = parseInt(value);
	if (!isNaN(newPriority)) {
		// Find the recipe directly using the ID
		for (const location of LOCATIONS) {
			for (const recipe of location.recipes) {
				const currentRecipeId = `${location.name}:${recipe.name}`;
				if (currentRecipeId === recipeId) {
					recipe.priority = newPriority;
					return;
				}
			}
		}
	}
}

function changePriority(recipeId, delta) {
	const inputElement = document.getElementById(`priority-${recipeId}`);
	const currentValue = parseInt(inputElement.value) || 0;
	const newValue = currentValue + delta;

	inputElement.value = newValue;
	updatePriority(recipeId, newValue);
}

export function loadRecipePriorities() {
	if (Object.keys(state.defaultRecipePriorities).length === 0) {
		LOCATIONS.forEach((location) => {
			location.recipes.forEach((recipe) => {
				const id = `${location.name}:${recipe.name}`;
				state.defaultRecipePriorities[id] = recipe.priority;
			});
		});
	}

	try {
		const savedPriorities = JSON.parse(localStorage.getItem('recipePriorities') || '{}');

		// Apply saved priorities directly to matching recipes
		LOCATIONS.forEach((location) => {
			location.recipes.forEach((recipe) => {
				const recipeId = `${location.name}:${recipe.name}`;
				if (savedPriorities[recipeId] !== undefined) {
					recipe.priority = savedPriorities[recipeId];
				}
			});
		});
	} catch (e) {
		console.error('Failed to load recipe priorities:', e);
	}
}

function openRecipeSettings() {
	const modal = document.getElementById('recipe-settings-modal');
	modal.classList.remove('hidden');

	loadRecipePriorities();

	document.getElementById('recipe-search').value = '';

	generateRecipeList();
}

function generateRecipeList() {
	const recipeList = document.getElementById('recipe-list');
	recipeList.innerHTML = '';

	const recipesList = [];

	LOCATIONS.forEach((location) => {
		const locationId = location.name;
		const recipes = location.recipes.map((recipe) => {
			const recipeId = `${locationId}:${recipe.name}`;
			return {
				id: recipeId,
				name: recipe.name,
				locationName: location.name,
				locationColor: location.color,
				type: recipe.type,
				currentPriority: recipe.priority,
				defaultPriority: state.defaultRecipePriorities[recipeId],
				recipe: recipe
			};
		});

		if (recipes.length > 0) {
			recipesList.push({
				location: location.name,
				color: location.color,
				recipes: recipes
			});
		}
	});

	recipesList.sort((a, b) => a.location.localeCompare(b.location));

	recipesList.forEach((locationGroup) => {
		const locationColor = locationGroup.color || '#808080';
		const locationDiv = document.createElement('div');
		locationDiv.className = 'location-group';

		const locationHeader = document.createElement('div');
		locationHeader.className = 'location-header';
		locationHeader.innerHTML = `
			<span style="color: ${locationColor}">${locationGroup.location}</span>
			<span class="location-toggle">▼</span>
		`;
		locationHeader.addEventListener('click', () => {
			const recipesDiv = locationDiv.querySelector('.location-recipes');
			const toggle = locationHeader.querySelector('.location-toggle');
			recipesDiv.classList.toggle('collapsed');
			toggle.classList.toggle('collapsed');
		});

		const recipesDiv = document.createElement('div');
		recipesDiv.className = 'location-recipes';

		locationGroup.recipes.sort((a, b) => a.name.localeCompare(b.name));

		locationGroup.recipes.forEach((recipe) => {
			const recipeItem = document.createElement('div');
			recipeItem.className = 'recipe-item';
			recipeItem.dataset.id = recipe.id;
			recipeItem.dataset.name = recipe.name.toLowerCase();
			recipeItem.dataset.location = recipe.locationName.toLowerCase();

			// Create the recipe node visualization
			const recipeNode = createRecipeNode(recipe);

			// Create the priority controls
			const priorityControls = document.createElement('div');
			priorityControls.className = 'recipe-priority-section';
			priorityControls.innerHTML = `
				<div class="priority-label">Priority:</div>
				<div class="priority-controls">
					<button onclick="changePriority('${recipe.id}', -1)">-</button>
					<input type="number" value="${recipe.currentPriority}" 
						onchange="updatePriority('${recipe.id}', this.value)" 
						id="priority-${recipe.id}" />
					<button onclick="changePriority('${recipe.id}', 1)">+</button>
				</div>
				<button class="reset-recipe" title="Reset to default priority" onclick="resetRecipePriority('${recipe.id}')">
					Reset (${recipe.defaultPriority})
				</button>
			`;

			recipeItem.appendChild(recipeNode);
			recipeItem.appendChild(priorityControls);

			recipesDiv.appendChild(recipeItem);
		});

		locationDiv.appendChild(locationHeader);
		locationDiv.appendChild(recipesDiv);
		recipeList.appendChild(locationDiv);
	});
}

function createRecipeNode(recipeData) {
	const originalRecipe = recipeData.recipe;
	const container = document.createElement('div');
	container.className = 'recipe-node';

	// Recipe header with name and type
	const recipeHeader = document.createElement('div');
	recipeHeader.className = 'recipe-node-header';

	const typeBadge = document.createElement('span');
	typeBadge.className = 'recipe-type-badge';
	typeBadge.textContent = recipeData.type === 'export' ? 'Export' : 'Recipe';
	typeBadge.classList.add(recipeData.type === 'export' ? 'export-badge' : 'recipe-badge');

	const recipeName = document.createElement('h3');
	recipeName.className = 'recipe-node-name';
	recipeName.textContent = recipeData.name;

	recipeHeader.appendChild(recipeName);
	recipeHeader.appendChild(typeBadge);

	// Recipe cost
	const recipeCost = document.createElement('div');
	recipeCost.className = 'recipe-cost';

	const costValue = originalRecipe.cost;
	recipeCost.innerHTML =
		costValue < 0
			? `Revenue: <span class="profit">$${Math.abs(costValue).toLocaleString()}</span>`
			: `Cost: <span class="expense">$${costValue.toLocaleString()}</span>`;

	// Create recipe details container - side by side for ingredients and products
	const recipeDetailsContainer = document.createElement('div');
	recipeDetailsContainer.className = 'recipe-details-container';

	// Create ingredients section
	const hasIngredients = originalRecipe.ingredients.length > 0;

	// Create products section
	let products = null;
	if (originalRecipe.type === 'recipe' && originalRecipe.products.length > 0) {
		products = document.createElement('div');
		products.className = 'recipe-products';

		const productsTitle = document.createElement('h4');
		productsTitle.textContent = 'Products:';
		products.appendChild(productsTitle);

		const productsList = document.createElement('ul');
		originalRecipe.products.forEach((prod) => {
			const item = document.createElement('li');
			item.innerHTML = `<span class="item-amount">${prod.amount}×</span> <span class="item-name">${prod.item.name}</span>`;
			productsList.appendChild(item);
		});
		products.appendChild(productsList);
	}

	// For recipes with no ingredients, products should be on the left side
	if (!hasIngredients && products) {
		recipeDetailsContainer.appendChild(products);
	}

	// Add ingredients section if there are any
	if (hasIngredients) {
		const ingredients = document.createElement('div');
		ingredients.className = 'recipe-ingredients';

		const ingredientsTitle = document.createElement('h4');
		ingredientsTitle.textContent = 'Ingredients:';
		ingredients.appendChild(ingredientsTitle);

		const ingredientsList = document.createElement('ul');
		originalRecipe.ingredients.forEach((ing) => {
			const item = document.createElement('li');
			item.innerHTML = `<span class="item-amount">${ing.amount}×</span> <span class="item-name">${ing.item.name}</span>`;
			ingredientsList.appendChild(item);
		});
		ingredients.appendChild(ingredientsList);

		recipeDetailsContainer.appendChild(ingredients);

		// For recipes with ingredients, products should be on the right side
		if (products) {
			recipeDetailsContainer.appendChild(products);
		}
	}

	// Assemble the recipe node
	container.appendChild(recipeHeader);
	container.appendChild(recipeCost);
	container.appendChild(recipeDetailsContainer);

	return container;
}

export function saveRecipeSettings() {
	const modifiedPriorities = {};

	LOCATIONS.forEach((location) => {
		location.recipes.forEach((recipe) => {
			const recipeId = `${location.name}:${recipe.name}`;
			const defaultPriority = state.defaultRecipePriorities[recipeId];

			if (recipe.priority !== defaultPriority) {
				modifiedPriorities[recipeId] = recipe.priority;
			}
		});
	});

	localStorage.setItem('recipePriorities', JSON.stringify(modifiedPriorities));
	closeRecipeSettings();
	scheduleRefresh();
}

function closeRecipeSettings() {
	document.getElementById('recipe-settings-modal').classList.add('hidden');
}

window.resetPriorities = resetPriorities;
window.resetRecipePriority = resetRecipePriority;
window.changePriority = changePriority;
window.updatePriority = updatePriority;
window.openRecipeSettings = openRecipeSettings;
window.saveRecipeSettings = saveRecipeSettings;
window.closeRecipeSettings = closeRecipeSettings;
