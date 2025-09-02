export var StorageType;
(function (StorageType) {
    StorageType["Storage"] = "storage";
    StorageType["Recipe"] = "recipe";
    StorageType["Vehicle"] = "vehicle";
    StorageType["Inventory"] = "inventory";
    StorageType["Backpack"] = "backpack";
})(StorageType || (StorageType = {}));
export var VehicleType;
(function (VehicleType) {
    VehicleType["Cab"] = "cab";
    VehicleType["Trailer"] = "trailer";
})(VehicleType || (VehicleType = {}));
export var StoragePriority;
(function (StoragePriority) {
    StoragePriority[StoragePriority["Vehicle"] = 100] = "Vehicle";
    StoragePriority[StoragePriority["Inventory"] = 100] = "Inventory";
    StoragePriority[StoragePriority["Recipes"] = 90] = "Recipes";
    StoragePriority[StoragePriority["Faction"] = 30] = "Faction";
    StoragePriority[StoragePriority["Train"] = 20] = "Train";
    StoragePriority[StoragePriority["Yellowjack"] = 10] = "Yellowjack";
    StoragePriority[StoragePriority["PaletoBay"] = 2] = "PaletoBay";
    StoragePriority[StoragePriority["UnknownStorage"] = 1] = "UnknownStorage";
    StoragePriority[StoragePriority["UnknownVehicle"] = 0] = "UnknownVehicle";
    StoragePriority[StoragePriority["Backpack"] = -1] = "Backpack";
})(StoragePriority || (StoragePriority = {}));
export var RecipeType;
(function (RecipeType) {
    RecipeType["Recipe"] = "recipe";
    RecipeType["Export"] = "export";
    RecipeType["Import"] = "import";
})(RecipeType || (RecipeType = {}));
export var StepType;
(function (StepType) {
    StepType["Storage"] = "storage";
    StepType["Recipe"] = "recipe";
})(StepType || (StepType = {}));
