const STORAGE_DATA_VERSION = 2;

const MAX_LOGS = 1000;
const ZOOM_SENSITIVITY = 0.1;
const PANNING_DETECTION_SENSITIVITY = 3;

const DEFAULT_SCALE = 1;
const DEFAULT_TRANSLATE_X = 100;
const DEFAULT_TRANSLATE_Y = 140;
const DEFAULT_NODE_OPACITY = 100;
const DEFAULT_BG_OPACITY = 100;
const REFRESH_IMMEDIATE_DELAY = 25;
const DEFAULT_AMOUNT = 500;
const DEFAULT_VEHICLES = ['trailerlarge'];
const DEFAULT_USE_INVENTORY = true;
const DEFAULT_USE_OPTIMAL_LOADING = true;
const DEFAULT_USE_ITEMS = true;
const DEFAULT_ITEM_TYPE = 'crafted_concrete';
const DEFAULT_CONSOLE_FILTER = 'all';
const DEFAULT_API_URL = 'https://tycoon-2epova.users.cfx.re/status/';
const ALTERNATIVE_API_URL = 'https://d.ttstats.eu/public-main/status/';
const NUI_TIMEOUT = 10;
const NUI_RETRIES = 300;
const NUI_SUBMIT_TIMEOUT = 5;
const NUI_SUBMIT_RETRIES = 200;
const NUI_EXTRA_DELAY = 10;
const NUI_AUTO_RECIPE_INTERVAL = 50;

const logs = [];
const cache = {};

let scale = DEFAULT_SCALE;
let translateX = DEFAULT_TRANSLATE_X;
let translateY = DEFAULT_TRANSLATE_Y;

let isPanning = false;
let wasPanning = false;
let hasMoved = false;
let startPanX = 0;
let startPanY = 0;
let lastMouseX = 0;
let lastMouseY = 0;

let storages = [];

let currentNodeOpacity = DEFAULT_NODE_OPACITY;
let currentBgOpacity = DEFAULT_BG_OPACITY;

let runningInGame = false;

let pendingRefresh = false;
let refreshTimeout = null;
let storagesUpdatedSinceLastRefresh = false;
let isRefreshing = false;

let pinnedNodeId = null;
let pinnedNodePosition = null;

let boundWheel = null;
let boundMouseDown = null;
let boundMouseMove = null;
let boundMouseUp = null;
let boundClick = null;
let boundDblClick = null;
let boundBlurActive = null;

let elk = new ELK();

let currentRouteData = null;
let pinPanelPosition = { x: null, y: null };
let pinPanelSize = { width: 300, height: 300 };

let defaultRecipePriorities = {};

let selectedItems = [];
let nuiSelectedItems = [];

let updatingTrunks = false;
let loggedVisit = false;
let lastPotentialTransfer = null;

let apiUrl = DEFAULT_API_URL;
let autoRecipeInterval = null;
let executingNuiActions = false;
let executingNuiAutoRecipe = false;
let keybindsEnabled = false;

export default {
	STORAGE_DATA_VERSION,
	MAX_LOGS,
	ZOOM_SENSITIVITY,
	PANNING_DETECTION_SENSITIVITY,
	DEFAULT_SCALE,
	DEFAULT_TRANSLATE_X,
	DEFAULT_TRANSLATE_Y,
	DEFAULT_NODE_OPACITY,
	DEFAULT_BG_OPACITY,
	REFRESH_IMMEDIATE_DELAY,
	DEFAULT_AMOUNT,
	DEFAULT_VEHICLES,
	DEFAULT_USE_INVENTORY,
	DEFAULT_USE_OPTIMAL_LOADING,
	DEFAULT_USE_ITEMS,
	DEFAULT_ITEM_TYPE,
	DEFAULT_CONSOLE_FILTER,
	DEFAULT_API_URL,
	ALTERNATIVE_API_URL,
	NUI_TIMEOUT,
	NUI_RETRIES,
	NUI_SUBMIT_TIMEOUT,
	NUI_SUBMIT_RETRIES,
	NUI_EXTRA_DELAY,
	NUI_AUTO_RECIPE_INTERVAL,
	logs,
	cache,
	scale,
	translateX,
	translateY,
	isPanning,
	wasPanning,
	hasMoved,
	startPanX,
	startPanY,
	lastMouseX,
	lastMouseY,
	storages,
	currentNodeOpacity,
	currentBgOpacity,
	runningInGame,
	pendingRefresh,
	refreshTimeout,
	storagesUpdatedSinceLastRefresh,
	isRefreshing,
	pinnedNodeId,
	pinnedNodePosition,
	boundWheel,
	boundMouseDown,
	boundMouseMove,
	boundMouseUp,
	boundClick,
	boundDblClick,
	boundBlurActive,
	elk,
	currentRouteData,
	pinPanelPosition,
	pinPanelSize,
	defaultRecipePriorities,
	selectedItems,
	nuiSelectedItems,
	updatingTrunks,
	loggedVisit,
	lastPotentialTransfer,
	apiUrl,
	autoRecipeInterval,
	executingNuiActions,
	executingNuiAutoRecipe,
	keybindsEnabled
};
