export const VIEW_TYPE_FIVEETOOLS = "fiveetools-preview";
export const VIEW_TYPE_FIVEETOOLS_LIBRARY = "fiveetools-library";
export const VIEW_TYPE_FIVEETOOLS_MAP_PLAYER = "fiveetools-map-player";
export const VIEW_TYPE_FIVEETOOLS_TABLE = "fiveetools-table";

export const DEFAULT_SETTINGS = {
	notesFolder: "5etools",
	imageBaseUrl: "https://5e.tools",
	ddbProxyUrl: "https://ymiat-ddb-character-proxy.gitaarremi.workers.dev",
	style: "one",
	dice3d: false,
	diceSound: false,
	dicePublic: false,
	convertHeicOnPaste: true,
	focusListOnNav: true,
	dmScreenOnStart: true,
	dmScreenShortcut: {ctrl: true, shift: false, alt: false, meta: false, key: "d"},
	tableShortcut: {ctrl: true, shift: true, alt: false, meta: false, key: "d"},
	tableInitBackground: "#000000",
	tableInitText: "#ffffff",
	fulltextSearch: false,
	pinnedCharacterIds: [],
};

/** Row height on the Table window, as a percentage of that window. Default is about twice the previous text size. */
export function tableInitHeightPercent (settings) {
	const n = Number(settings?.tableInitHeight);
	if (!Number.isFinite(n)) return DEFAULT_SETTINGS.tableInitHeight;
	return Math.min(15, Math.max(1, Math.round(n)));
}

export const MAX_SEARCH_RESULTS = 40;

export const CATEGORY_CHIPS = [
	{id: "all", label: "All", aliases: []},
	{id: "bestiary", label: "Bestiary", aliases: ["bestiary", "creature", "monster", "mon"]},
	{id: "spell", label: "Spell", aliases: ["spell", "sp"]},
	{id: "item", label: "Item", aliases: ["item", "itm"]},
	{id: "class", label: "Class", aliases: ["class"]},
	{id: "feat", label: "Feat", aliases: ["feat", "ft"]},
	{id: "species", label: "Species", aliases: ["species", "race"]},
	{id: "background", label: "Background", aliases: ["background", "bg"]},
	{id: "optionalfeature", label: "Options", aliases: ["optional feature", "invocation", "metamagic", "maneuver", "fighting style", "pact boon", "infusion"]},
	{id: "condition", label: "Condition", aliases: ["condition", "con", "disease", "status"]},
	{id: "trapshazards", label: "Traps", aliases: ["trap", "hazard"]},
	{id: "objects", label: "Object", aliases: ["object", "obj"]},
	{id: "cultsboons", label: "Cults", aliases: ["cult", "boon"]},
	{id: "deities", label: "Deity", aliases: ["deity", "god"]},
	{id: "vehicles", label: "Vehicle", aliases: ["vehicle", "veh", "ship upgrade", "vehicle upgrade"]},
	{id: "psionics", label: "Psionic", aliases: ["psionic"]},
	{id: "rewards", label: "Reward", aliases: ["other reward", "reward"]},
	{id: "rule", label: "Rule", aliases: ["rule"]},
	{id: "adventure", label: "Adventure", aliases: ["adventure", "adv"]},
	{id: "book", label: "Book", aliases: ["book", "bk"]},
];

export const LIBRARY_NAV = [
	{
		group: "Tools",
		items: [
			{id: "dmscreen", label: "DM screen", tool: "dmscreen"},
			{id: "campaign", label: "Campaigns", tool: "campaign"},
			{id: "notes", label: "Notes", tool: "notes"},
			{id: "encounter", label: "Encounter Composer", tool: "encounter"},
			{id: "table", label: "Table", tool: "table"},
			{id: "map", label: "Map", tool: "map"},
			{id: "dice", label: "Dice roller", tool: "dice"},
			{id: "sounds", label: "Sounds", tool: "sounds"},
			{id: "dpr", label: "DPR", tool: "dpr"},
			{id: "homebrew", label: "Homebrew", tool: "homebrew"},
			{id: "loot", label: "Loot Generator", tool: "loot"},
			{id: "random", label: "Random", tool: "random"},
			{id: "dungeon", label: "Dungeon", tool: "dungeon"},
			{id: "rolltables", label: "Roll tables", tool: "rolltables"},
			{id: "sim", label: "Simulation", tool: "sim"},
		],
	},
	{
		group: "Calculators",
		items: [
			{id: "demographics", label: "Demographics", tool: "demographics"},
			{id: "size", label: "Encounter size", tool: "size"},
		],
	},
	{
		group: "Player",
		items: [
			{id: "characters", label: "Characters", tool: "characters"},
			{id: "class", label: "Classes", categories: ["class", "subclass"]},
			{id: "background", label: "Backgrounds", categories: ["background"]},
			{id: "feat", label: "Feats", categories: ["feat"]},
			{id: "species", label: "Species", categories: ["species"]},
			{id: "optionalfeature", label: "Options & Features", categories: ["eldritch invocation", "metamagic", "maneuver; battle master", "maneuver; cavalier", "arcane shot", "optional feature", "fighting style", "pact boon", "elemental discipline", "infusion", "onomancy resonant", "rune knight rune", "alchemical formula", "maneuver"]},
		],
	},
	{
		group: "References",
		items: [
			{id: "bestiary", label: "Bestiary", categories: ["bestiary"]},
			{id: "creaturetraits", label: "Creature Traits", tool: "creaturetraits"},
			{id: "trapshazards", label: "Traps & Hazards", categories: ["trap", "hazard"]},
			{id: "objects", label: "Objects", categories: ["object"]},
			{id: "cultsboons", label: "Cults & Boons", categories: ["cult", "boon"]},
			{id: "deities", label: "Deities", categories: ["deity"]},
			{id: "vehicles", label: "Vehicles", categories: ["vehicle", "ship upgrade", "infernal war machine upgrade", "vehicle upgrade"]},
			{id: "psionics", label: "Psionics", categories: ["psionic"]},
			{id: "rewards", label: "Rewards", categories: ["other reward"]},
			{id: "spell", label: "Spells", categories: ["spell"]},
			{id: "item", label: "Items", categories: ["item"]},
			{id: "condition", label: "Conditions", categories: ["condition", "disease", "status"]},
			{id: "rule", label: "Rules", categories: ["rule"]},
			{id: "adventure", label: "Adventures", categories: ["adventure"]},
			{id: "book", label: "Books", categories: ["book"]},
			{id: "maps", label: "Maps", tool: "maps"},
		],
	},
];

export const CORPUS_PAGES = new Set([
	"books.html",
]);
