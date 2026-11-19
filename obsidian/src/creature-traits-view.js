import {Notice} from "obsidian";
import {bindDiceRollers} from "./dice-roll.js";
import {bindInternalLinks} from "./entity-reader.js";
import {getRenderer} from "./fiveetools-host.js";
import {readPluginJson} from "./plugin-dir.js";
import {createSearchInput} from "./search-field.js";
import {ensureSearchIndex, findEntityDoc} from "./search-index.js";

let cachedTraits = null;
let loadPromise = null;

export function renderCreatureTraits (listEl, readerEl, {plugin, onOpenCreature} = {}) {
	listEl.empty();
	listEl.addClass("fiveetools-traits");
	readerEl.empty();

	const searchEl = createSearchInput(listEl, {
		cls: "fiveetools-map__search",
		placeholder: "Search traits",
	});
	const menuEl = listEl.createDiv({cls: "fiveetools-traits__list"});

	let traits = [];
	let shown = [];
	let highlight = 0;

	const paintList = () => {
		const scroll = menuEl.scrollTop;
		menuEl.empty();
		const terms = searchEl.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
		shown = traits.filter(trait => terms.every(term => trait.name.toLowerCase().includes(term)));
		if (!shown.length) {
			menuEl.createEl("p", {
				cls: "fiveetools-view__meta",
				text: traits.length ? "No traits match." : "No traits.",
			});
			return;
		}
		if (highlight >= shown.length) highlight = 0;
		shown.forEach((trait, index) => {
			const row = menuEl.createEl("button", {
				text: trait.name,
				cls: `fiveetools-traits__row${index === highlight ? " is-selected" : ""}`,
				attr: {type: "button"},
			});
			row.addEventListener("click", () => {
				highlight = index;
				syncSelection();
				paintTrait(trait);
			});
		});
		menuEl.scrollTop = scroll;
	};

	const syncSelection = () => {
		const rows = [...menuEl.querySelectorAll(".fiveetools-traits__row")];
		rows.forEach((row, index) => row.classList.toggle("is-selected", index === highlight));
		rows[highlight]?.scrollIntoView({block: "nearest"});
	};

	const paintTrait = (trait) => {
		readerEl.empty();
		readerEl.createEl("h2", {text: trait.name});
		for (const variant of trait.variants) {
			const block = readerEl.createDiv({cls: "fiveetools-traits__variant"});
			const body = block.createDiv({cls: "fiveetools-traits__text"});
			try {
				body.innerHTML = getRenderer().get().render({
					type: "entries",
					entries: variant.entries,
				}) || "";
			} catch (_) {
				body.setText("Could not render this wording.");
			}
			bindInternalLinks(body, plugin);
			bindDiceRollers(body, plugin);
			const creatures = block.createDiv({cls: "fiveetools-traits__creatures"});
			for (const creature of variant.creatures) {
				const button = creatures.createEl("button", {
					text: creature.source ? `${creature.name} (${creature.source})` : creature.name,
					cls: "fiveetools-traits__creature",
					attr: {type: "button", title: creature.source || ""},
				});
				button.addEventListener("click", () => {
					void openCreature(creature);
				});
			}
		}
	};

	const openCreature = async (creature) => {
		try {
			await ensureSearchIndex(plugin);
		} catch (_) { /* preview stays closed */ }
		const doc = findEntityDoc(creature.name, {categoriesExact: ["bestiary"], source: creature.source});
		if (!doc) {
			new Notice("That creature is not in the library.");
			return;
		}
		onOpenCreature?.(doc);
	};

	searchEl.addEventListener("input", () => {
		highlight = 0;
		paintList();
	});
	searchEl.addEventListener("keydown", (evt) => {
		if (evt.key === "ArrowDown" || evt.key === "ArrowUp") {
			evt.preventDefault();
			if (!shown.length) return;
			highlight = evt.key === "ArrowDown"
				? Math.min(shown.length - 1, highlight + 1)
				: Math.max(0, highlight - 1);
			syncSelection();
			return;
		}
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		const trait = shown[highlight];
		if (trait) paintTrait(trait);
	});

	menuEl.createEl("p", {cls: "fiveetools-view__meta", text: "Loading traits…"});
	void loadCreatureTraits(plugin).then((loaded) => {
		if (!menuEl.isConnected) return;
		traits = loaded;
		paintList();
	}).catch((error) => {
		if (!menuEl.isConnected) return;
		menuEl.empty();
		menuEl.createEl("p", {cls: "fiveetools-view__meta", text: error.message || "Could not read creature traits."});
	});
}

async function loadCreatureTraits (plugin) {
	if (cachedTraits) return cachedTraits;
	if (!loadPromise) {
		loadPromise = readCreatureTraits(plugin).then((traits) => {
			cachedTraits = traits;
			return traits;
		}).catch((error) => {
			loadPromise = null;
			throw error;
		});
	}
	return loadPromise;
}

async function readCreatureTraits (plugin) {
	const index = await readPluginJson(plugin, "data", "bestiary", "index.json");
	const files = [...new Set(Object.values(index || {}))]
		.map(name => String(name || ""))
		.filter(name => /^bestiary-.*\.json$/i.test(name));
	const groups = new Map();
	for (const file of files) {
		let data;
		try {
			data = await readPluginJson(plugin, "data", "bestiary", file);
		} catch (_) {
			continue;
		}
		await new Promise(resolve => setTimeout(resolve, 0));
		for (const monster of data?.monster || []) {
			if (!Array.isArray(monster?.trait)) continue;
			const creature = {
				name: String(monster.name || "").trim(),
				source: String(monster.source || "").trim(),
			};
			if (!creature.name) continue;
			for (const trait of monster.trait) {
				const name = String(trait?.name || "").trim();
				if (!name) continue;
				const key = name.toLowerCase();
				let group = groups.get(key);
				if (!group) {
					group = {name, variants: []};
					groups.set(key, group);
				}
				const entries = Array.isArray(trait.entries)
					? trait.entries
					: (trait.entries != null ? [trait.entries] : (trait.entry != null ? [trait.entry] : []));
				const wording = JSON.stringify(entries);
				let variant = group.variants.find(it => it.wording === wording);
				if (!variant) {
					variant = {wording, entries, creatures: []};
					group.variants.push(variant);
				}
				const seen = `${creature.name}\n${creature.source}`;
				if (!variant.creatures.some(it => `${it.name}\n${it.source}` === seen)) variant.creatures.push(creature);
			}
		}
	}
	const traits = [...groups.values()];
	traits.sort((a, b) => a.name.localeCompare(b.name));
	for (const trait of traits) {
		for (const variant of trait.variants) {
			variant.creatures.sort((a, b) => a.name.localeCompare(b.name) || a.source.localeCompare(b.source));
		}
	}
	return traits;
}
