import { StepType, StoragePriority, StorageType, RecipeType } from './types.js';
import { LOCATIONS } from './data.js';
import { getTrunksMaxLoadDistribution } from './utils.js';
export function generateTruckingRoute(items, amounts, userInventories, userInventoriesVrpNames, userStorages = [], useHighestMultiplier = false) {
    if (items.length !== amounts.length) {
        throw new Error('Items and amounts arrays must have the same length');
    }
    const storages = userStorages
        .map((storage) => ({
        ...storage,
        items: storage.items.map((item) => ({ ...item }))
    }))
        .sort(({ storage: a }, { storage: b }) => b.priority - a.priority);
    const itemToRecipeMap = {};
    const exportRecipeMap = {};
    for (const location of LOCATIONS) {
        for (const recipe of location.recipes) {
            if (recipe.type === RecipeType.Export) {
                if (items.some((item) => recipe.exportItem.item.name === item.name)) {
                    const existingRecipe = exportRecipeMap[recipe.exportItem.item.name];
                    if (!existingRecipe || recipe.priority > existingRecipe.priority) {
                        exportRecipeMap[recipe.exportItem.item.name] = {
                            ...recipe,
                            ingredients: [...recipe.ingredients.map((ingredient) => ({ ...ingredient }))],
                            exportItem: { ...recipe.exportItem }
                        };
                        const newRecipe = exportRecipeMap[recipe.exportItem.item.name];
                        if (useHighestMultiplier) {
                            newRecipe.ingredients = newRecipe.ingredients.map((ingredient) => ({
                                ...ingredient,
                                amount: ingredient.amount * newRecipe.highestMultiplier
                            }));
                            newRecipe.exportItem = {
                                ...newRecipe.exportItem,
                                amount: newRecipe.exportItem.amount * newRecipe.highestMultiplier
                            };
                            newRecipe.cost = Math.round(newRecipe.cost * newRecipe.highestMultiplier);
                        }
                    }
                }
                continue;
            }
            for (const product of recipe.products) {
                const existingRecipe = itemToRecipeMap[product.item.name];
                if (!existingRecipe || recipe.priority > existingRecipe.priority) {
                    itemToRecipeMap[product.item.name] = {
                        ...recipe,
                        ingredients: [...recipe.ingredients.map((ingredient) => ({ ...ingredient }))],
                        products: [...recipe.products.map((product) => ({ ...product }))]
                    };
                    const newRecipe = itemToRecipeMap[product.item.name];
                    if (useHighestMultiplier) {
                        newRecipe.ingredients = newRecipe.ingredients.map((ingredient) => ({
                            ...ingredient,
                            amount: ingredient.amount * newRecipe.highestMultiplier
                        }));
                        newRecipe.products = newRecipe.products.map((product) => ({
                            ...product,
                            amount: product.amount * newRecipe.highestMultiplier
                        }));
                        newRecipe.cost = Math.round(newRecipe.cost * newRecipe.highestMultiplier);
                    }
                }
            }
        }
    }
    function findRecipe(targetItem) {
        return itemToRecipeMap[targetItem.name] ?? null;
    }
    function produceItem(targetItem, requiredAmount) {
        const subSteps = [];
        for (const storage of storages) {
            const itemInStorage = storage.items.find((i) => i.item === targetItem);
            if (itemInStorage && itemInStorage.amount > 0) {
                const used = Math.min(itemInStorage.amount, requiredAmount);
                itemInStorage.amount -= used;
                requiredAmount -= used;
                if (itemInStorage.amount === 0) {
                    storage.items = storage.items.filter((i) => i.amount > 0);
                }
                return [
                    {
                        target: {
                            item: targetItem,
                            amount: used
                        },
                        solution: {
                            storage: {
                                name: storage.storage.name,
                                type: storage.storage.type
                            },
                            type: StepType.Storage
                        },
                        subSteps: []
                    },
                    ...(requiredAmount > 0 ? produceItem(targetItem, requiredAmount) : [])
                ];
            }
        }
        const recipe = findRecipe(targetItem);
        if (!recipe) {
            console.warn(`No recipe found to produce ${targetItem.name}`);
            return [
                {
                    solution: {
                        storage: {
                            name: 'User Storage',
                            type: StorageType.Storage
                        },
                        type: StepType.Storage
                    },
                    target: {
                        item: targetItem,
                        amount: requiredAmount
                    },
                    subSteps: []
                }
            ];
        }
        const batches = Math.ceil(requiredAmount / recipe.products.find((p) => p.item.name === targetItem.name).amount);
        const productWeight = recipe.products.reduce((sum, prod) => sum + prod.item.weight * prod.amount, 0);
        const ingredientWeight = recipe.ingredients.reduce((sum, ing) => sum + ing.item.weight * ing.amount, 0);
        const weightPerCraft = Math.max(productWeight, ingredientWeight);
        const optimalProcessingRecipesPerRunPerInventory = userInventories.map((capacity) => Math.floor(capacity / weightPerCraft));
        const optimalProcessingIngredientsPerRun = recipe.ingredients.map((ingredient) => ({
            item: ingredient.item,
            amounts: optimalProcessingRecipesPerRunPerInventory.map((optimalProcessingRecipesPerRun) => ingredient.amount * optimalProcessingRecipesPerRun),
            inventories: userInventories,
            vrpNames: userInventoriesVrpNames
        }));
        for (const ingredient of recipe.ingredients) {
            subSteps.push(...produceItem(ingredient.item, ingredient.amount * batches));
        }
        for (const product of recipe.products) {
            const produced = product.amount * batches;
            const consumed = targetItem === product.item ? requiredAmount : 0;
            const excessAmount = produced - consumed;
            if (excessAmount === 0)
                continue;
            let storage = storages.find((s) => s.storage.name === recipe.name);
            if (!storage) {
                storage = {
                    storage: {
                        name: recipe.name,
                        id: recipe.name,
                        positions: [],
                        size: 0,
                        fee: 0,
                        type: StorageType.Recipe,
                        priority: StoragePriority.Recipes
                    },
                    items: []
                };
                storages.push(storage);
            }
            const existingItem = storage.items.find((i) => i.item.name === product.item.name);
            if (existingItem) {
                existingItem.amount += excessAmount;
            }
            else {
                storage.items.push({ item: product.item, amount: excessAmount });
            }
        }
        const maxLoadData = getTrunksMaxLoadDistribution(recipe, userInventories, userInventoriesVrpNames);
        return [
            {
                target: {
                    item: targetItem,
                    amount: requiredAmount
                },
                solution: {
                    recipe,
                    recipeAmount: batches,
                    optimalProcessingRecipesPerRun: optimalProcessingRecipesPerRunPerInventory.reduce((acc, cv) => acc + cv, 0),
                    optimalProcessingIngredientsPerRun: optimalProcessingIngredientsPerRun,
                    maxLoadRecipesPerRun: maxLoadData.recipeAmountPerRun,
                    maxLoadIngredientsPerRun: maxLoadData.allocations,
                    type: StepType.Recipe
                },
                subSteps: subSteps
            }
        ];
    }
    const topLevelSteps = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const amount = amounts[i];
        const exportRecipe = exportRecipeMap[item.name] ?? {
            name: 'User Storage',
            location: 'Store Item',
            ingredients: [
                {
                    item,
                    amount: 1
                }
            ],
            type: RecipeType.Export,
            exportItem: {
                item: item,
                amount: 1
            },
            cost: 0,
            priority: 1,
            path: [],
            highestMultiplier: 1,
            highestMultiplierPath: []
        };
        const batches = Math.ceil(amount / exportRecipe.exportItem.amount);
        const subSteps = [];
        for (const ingredient of exportRecipe.ingredients) {
            subSteps.push(...produceItem(ingredient.item, ingredient.amount * batches));
        }
        const productWeight = exportRecipe.exportItem.amount * exportRecipe.exportItem.item.weight;
        const ingredientWeight = exportRecipe.ingredients.reduce((sum, ing) => sum + ing.item.weight * ing.amount, 0);
        const weightPerCraft = Math.max(productWeight, ingredientWeight);
        const optimalProcessingRecipesPerRunPerInventory = userInventories.map((capacity) => Math.floor(capacity / weightPerCraft));
        const optimalProcessingIngredientsPerRun = exportRecipe.ingredients.map((ingredient) => ({
            item: ingredient.item,
            amounts: optimalProcessingRecipesPerRunPerInventory.map((optimalProcessingRecipesPerRun) => ingredient.amount * optimalProcessingRecipesPerRun),
            vrpNames: userInventoriesVrpNames
        }));
        const maxLoadData = getTrunksMaxLoadDistribution(exportRecipe, userInventories, userInventoriesVrpNames);
        topLevelSteps.push({
            target: {
                item: item,
                amount: amount
            },
            solution: {
                recipe: exportRecipe,
                recipeAmount: batches,
                optimalProcessingRecipesPerRun: optimalProcessingRecipesPerRunPerInventory.reduce((acc, cv) => acc + cv, 0),
                optimalProcessingIngredientsPerRun,
                maxLoadRecipesPerRun: maxLoadData.recipeAmountPerRun,
                maxLoadIngredientsPerRun: maxLoadData.allocations,
                type: StepType.Recipe
            },
            subSteps: subSteps
        });
    }
    return {
        route: {
            steps: topLevelSteps
        },
        resultingUserStorages: storages.filter((storage) => storage.items.length > 0)
    };
}
