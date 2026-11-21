import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import {fileURLToPath} from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "build", "obsidian");

fs.mkdirSync(outDir, {recursive: true});

const elasticlunrPlugin = {
	name: "elasticlunr-cjs",
	setup (build) {
		build.onLoad({filter: /lib[\\/]elasticlunr\.js$/}, async (args) => {
			const source = await fs.promises.readFile(args.path, "utf8");
			return {
				contents: `
let elasticlunr;
(function () {
	const module = {exports: {}};
	const exports = module.exports;
	const define = undefined;
	${source}
	elasticlunr = module.exports.elasticlunr || module.exports;
}).call(globalThis);
globalThis.elasticlunr = elasticlunr;
export default elasticlunr;
`,
				loader: "js",
			};
		});
	},
};

const stubAcePlugin = {
	name: "stub-ace",
	setup (build) {
		build.onResolve({filter: /lib[\\/]ace\.js$/}, () => ({
			path: "ace-stub",
			namespace: "ace-stub",
		}));
		build.onLoad({filter: /.*/, namespace: "ace-stub"}, () => ({
			contents: "export default {};",
			loader: "js",
		}));
	},
};

await esbuild.build({
	absWorkingDir: root,
	entryPoints: [path.join(root, "obsidian", "main.js")],
	bundle: true,
	outfile: path.join(outDir, "main.js"),
	format: "cjs",
	platform: "node",
	target: "es2020",
	external: ["obsidian", "electron", "fs", "path", "os", "crypto", "@codemirror/view", "@codemirror/state"],
	minify: true,
	logLevel: "info",
	plugins: [elasticlunrPlugin, stubAcePlugin],
});

const diceDir = path.join(outDir, "dice");
fs.mkdirSync(diceDir, {recursive: true});
await esbuild.build({
	absWorkingDir: root,
	entryPoints: [path.join(root, "obsidian", "src", "dice-3d-lib.js")],
	bundle: true,
	outfile: path.join(diceDir, "dice-3d.js"),
	format: "iife",
	globalName: "FiveEToolsDice",
	platform: "browser",
	target: "es2020",
	minify: true,
	logLevel: "info",
});
const notices = path.join(root, "node_modules", "open-dice-dnd", "THIRD_PARTY_NOTICES.txt");
if (fs.existsSync(notices)) fs.copyFileSync(notices, path.join(diceDir, "THIRD_PARTY_NOTICES.txt"));
const diceRollSound = path.join(root, "obsidian", "dice", "rolling.mp3");
if (!fs.existsSync(diceRollSound)) throw new Error("obsidian/dice/rolling.mp3 is missing");
fs.copyFileSync(diceRollSound, path.join(diceDir, "rolling.mp3"));

const heicDir = path.join(outDir, "heic");
fs.mkdirSync(heicDir, {recursive: true});
const heicSrc = path.join(root, "node_modules", "heic2any", "dist", "heic2any.min.js");
if (!fs.existsSync(heicSrc)) throw new Error("heic2any is missing; run npm install");
fs.copyFileSync(heicSrc, path.join(heicDir, "heic2any.js"));

fs.copyFileSync(path.join(root, "obsidian", "manifest.json"), path.join(outDir, "manifest.json"));
fs.copyFileSync(path.join(root, "obsidian", "styles.css"), path.join(outDir, "styles.css"));
fs.writeFileSync(path.join(outDir, "package.json"), `${JSON.stringify({
	name: "5etools-obsidian",
	private: true,
	type: "commonjs",
	main: "main.js",
}, null, "\t")}\n`);

copyBundledData();
writeFilteredSearchIndex();
writeLibraryMeta();
copyDungeonSymbols();
installToDevVaults();

console.log(`Wrote ${outDir}`);

function copyDungeonSymbols () {
	const src = path.join(root, "obsidian", "img", "classic_dungeon_map_symbols");
	if (!fs.existsSync(src)) return;
	const dest = path.join(outDir, "img", "classic_dungeon_map_symbols");
	fs.cpSync(src, dest, {recursive: true});
}

function copyBundledData () {
	const dirs = ["data/class", "data/bestiary", "data/spells", "data/adventure", "data/book"];
	const files = [
		"data/races.json",
		"data/fluff-races.json",
		"data/feats.json",
		"data/fluff-feats.json",
		"data/backgrounds.json",
		"data/fluff-backgrounds.json",
		"data/optionalfeatures.json",
		"data/fluff-optionalfeatures.json",
		"data/items.json",
		"data/items-base.json",
		"data/magicvariants.json",
		"data/fluff-items.json",
		"data/conditionsdiseases.json",
		"data/fluff-conditionsdiseases.json",
		"data/loot.json",
		"data/skills.json",
		"data/senses.json",
		"data/actions.json",
		"data/adventures.json",
		"data/books.json",
		"data/variantrules.json",
		"data/objects.json",
		"data/fluff-objects.json",
		"data/trapshazards.json",
		"data/fluff-trapshazards.json",
		"data/cultsboons.json",
		"data/deities.json",
		"data/vehicles.json",
		"data/fluff-vehicles.json",
		"data/psionics.json",
		"data/rewards.json",
		"data/fluff-rewards.json",
		"data/names.json",
		"data/generated/gendata-spell-source-lookup.json",
		"data/generated/gendata-subclass-lookup.json",
		"data/generated/gendata-tag-redirects.json",
		"data/generated/gendata-variantrules.json",
		"data/generated/gendata-maps.json",
		"data/generated/gendata-tables.json",
	];

	for (const dir of dirs) {
		const src = path.join(root, dir);
		if (!fs.existsSync(src)) continue;
		fs.cpSync(src, path.join(outDir, dir), {recursive: true});
	}

	for (const file of files) {
		const src = path.join(root, file);
		if (!fs.existsSync(src)) continue;
		const dest = path.join(outDir, file);
		fs.mkdirSync(path.dirname(dest), {recursive: true});
		fs.copyFileSync(src, dest);
	}
}

function writeFilteredSearchIndex () {
	const src = path.join(root, "search", "index.json");
	if (!fs.existsSync(src)) {
		console.warn("No search/index.json; skipping filtered index.");
		return;
	}

	const categoryIds = new Set([
		1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 44, 49, 50, 51, 56,
	]);
	const docs = decompressIndex(JSON.parse(fs.readFileSync(src, "utf8")))
		.filter(doc => doc && categoryIds.has(doc.c));
	docs.push(...tovSearchDocs());

	const dest = path.join(outDir, "search", "index.json");
	fs.mkdirSync(path.dirname(dest), {recursive: true});
	fs.writeFileSync(dest, JSON.stringify({x: docs, m: {}}));
}

function tovSearchDocs () {
	const file = path.join(root, "data", "bestiary", "bestiary-tov.json");
	if (!fs.existsSync(file)) return [];
	const monsters = JSON.parse(fs.readFileSync(file, "utf8")).monster || [];
	return monsters
		.filter(monster => monster?.name)
		.map((monster, i) => {
			const nameHash = encodeURIComponent(String(monster.name).trim().toLowerCase()).replace(/'/g, "%27");
			return {
				id: `tov:${i}:${nameHash}`,
				c: 1,
				n: monster.name,
				s: "ToV",
				sA: "ToV",
				cf: "Bestiary",
				u: `${nameHash}_tov`,
				h: 1,
			};
		});
}

function decompressIndex (indexGroup) {
	const {x: index, m: metadata} = indexGroup;
	const props = new Set();
	const lookup = {};
	Object.keys(metadata || {}).forEach(k => {
		props.add(k);
		Object.entries(metadata[k]).forEach(([kk, vv]) => {
			(lookup[k] = lookup[k] || {})[vv] = kk;
		});
	});
	(index || []).forEach(it => {
		Object.keys(it)
			.filter(k => props.has(k))
			.forEach(k => {
				it[k] = lookup[k][it[k]] ?? it[k];
			});
	});
	return index || [];
}

function writeLibraryMeta () {
	const dir = path.join(outDir, "data", "generated");
	fs.mkdirSync(dir, {recursive: true});
	const creatures = buildBestiaryMeta();
	const spells = buildSpellMeta();
	const items = buildItemMeta();
	fs.writeFileSync(path.join(dir, "gendata-bestiary-meta.json"), JSON.stringify(creatures));
	fs.writeFileSync(path.join(dir, "gendata-spell-meta.json"), JSON.stringify(spells));
	fs.writeFileSync(path.join(dir, "gendata-item-meta.json"), JSON.stringify(items));
	console.log(`Library meta: ${Object.keys(creatures).length} creatures, ${Object.keys(spells).length} spells, ${Object.keys(items).length} items`);
}

function buildBestiaryMeta () {
	const files = new Set();
	const indexPath = path.join(root, "data", "bestiary", "index.json");
	if (fs.existsSync(indexPath)) {
		for (const file of Object.values(readJson(indexPath) || {})) {
			if (typeof file === "string" && file && !file.includes("..")) files.add(file);
		}
	}
	files.add("bestiary-tov.json");
	const map = new Map();
	for (const file of files) {
		const full = path.join(root, "data", "bestiary", file);
		if (!fs.existsSync(full)) continue;
		const json = readJson(full);
		for (const ent of json?.monster || []) {
			if (!ent?.name) continue;
			map.set(metaKey(ent.name, ent.source || ""), monsterMetaFromEnt(ent));
		}
	}
	for (const meta of map.values()) inheritMonsterMeta(meta, map);
	const out = {};
	for (const [key, meta] of map) {
		out[key] = {
			cr: meta.cr || "0",
			types: meta.types || [],
			sizes: meta.sizes || [],
			alignments: meta.alignments || [],
			environments: meta.environments || [],
			hp: meta.hp ?? null,
			ac: meta.ac ?? null,
		};
	}
	return out;
}

function buildSpellMeta () {
	const indexPath = path.join(root, "data", "spells", "index.json");
	if (!fs.existsSync(indexPath)) return {};
	const sourcesPath = path.join(root, "data", "spells", "sources.json");
	const sources = fs.existsSync(sourcesPath) ? readJson(sourcesPath) || {} : {};
	const out = {};
	for (const file of Object.values(readJson(indexPath) || {})) {
		if (typeof file !== "string" || !file || file.includes("..")) continue;
		const full = path.join(root, "data", "spells", file);
		if (!fs.existsSync(full)) continue;
		const json = readJson(full);
		for (const ent of json?.spell || []) {
			if (!ent?.name) continue;
			const source = ent.source || "";
			const fromList = classesFromSources(sources, source, ent.name);
			const fromEnt = (ent.classes?.fromClassList || []).map(it => it?.name).filter(Boolean);
			out[metaKey(ent.name, source)] = {
				level: ent.level == null ? null : Number(ent.level),
				classes: uniqueNames([...fromList, ...fromEnt]),
			};
		}
	}
	return out;
}

function buildItemMeta () {
	const out = {};
	const add = (ent) => {
		if (!ent?.name) return;
		out[metaKey(ent.name, ent.source || "")] = {
			rarity: String(ent.rarity || ent.inherits?.rarity || "").trim(),
			types: itemTypeKeys(ent),
		};
	};
	for (const file of ["items.json", "items-base.json"]) {
		const full = path.join(root, "data", file);
		if (!fs.existsSync(full)) continue;
		const json = readJson(full) || {};
		for (const ent of [...(json.item || []), ...(json.baseitem || []), ...(json.itemGroup || [])]) add(ent);
	}
	const variantsPath = path.join(root, "data", "magicvariants.json");
	if (fs.existsSync(variantsPath)) {
		const variants = readJson(variantsPath);
		for (const ent of variants?.magicvariant || []) {
			if (!ent?.name) continue;
			add({
				...ent,
				rarity: ent.inherits?.rarity || ent.rarity || "",
				type: ent.inherits?.type || ent.type,
				wondrous: ent.inherits?.wondrous ?? ent.wondrous,
			});
		}
	}
	return out;
}

function readJson (file) {
	try {
		return JSON.parse(fs.readFileSync(file, "utf8"));
	} catch (_) {
		return null;
	}
}

function metaKey (id, source) {
	return `${String(id || "").toLowerCase()}|${String(source || "").toLowerCase()}`;
}

function monsterMetaFromEnt (ent) {
	return {
		cr: String(ent?.cr?.cr ?? ent?.cr ?? ""),
		types: monsterTypeKeys(ent),
		sizes: sizeKeys(ent),
		alignments: alignmentKeys(ent),
		environments: environmentKeys(ent),
		hp: hpAverage(ent),
		ac: acPrimary(ent),
		copy: ent?._copy?.name
			? {name: ent._copy.name, source: ent._copy.source || ent.source}
			: null,
	};
}

function inheritMonsterMeta (meta, map, depth = 0) {
	if (!meta || depth > 6) return meta;
	if (
		meta.cr && meta.types.length && meta.sizes.length && meta.alignments.length
		&& (meta.environments || []).length
		&& meta.hp != null && meta.ac != null
	) return meta;
	if (!meta.copy) {
		if (!meta.cr) meta.cr = "0";
		if (!meta.environments) meta.environments = [];
		return meta;
	}
	const parent = map.get(metaKey(meta.copy.name, meta.copy.source));
	if (!parent || parent === meta) {
		if (!meta.cr) meta.cr = "0";
		if (!meta.environments) meta.environments = [];
		return meta;
	}
	inheritMonsterMeta(parent, map, depth + 1);
	if (!meta.cr) meta.cr = parent.cr;
	if (!meta.types.length) meta.types = [...parent.types];
	if (!meta.sizes.length) meta.sizes = [...parent.sizes];
	if (!meta.alignments.length) meta.alignments = [...parent.alignments];
	if (!(meta.environments || []).length) meta.environments = [...(parent.environments || [])];
	if (meta.hp == null) meta.hp = parent.hp;
	if (meta.ac == null) meta.ac = parent.ac;
	if (!meta.cr) meta.cr = "0";
	return meta;
}

function environmentKeys (ent) {
	if (!Array.isArray(ent?.environment)) return [];
	return ent.environment.map(it => String(it || "").trim()).filter(Boolean);
}

function hpAverage (ent) {
	const hp = ent?.hp;
	if (hp == null) return null;
	if (typeof hp === "number" && Number.isFinite(hp)) return hp;
	const avg = Number(hp.average);
	return Number.isFinite(avg) ? avg : null;
}

function acPrimary (ent) {
	const ac = ent?.ac;
	if (ac == null) return null;
	if (typeof ac === "number" && Number.isFinite(ac)) return ac;
	if (!Array.isArray(ac) || !ac.length) return null;
	const first = ac[0];
	if (typeof first === "number" && Number.isFinite(first)) return first;
	const n = Number(first?.ac);
	return Number.isFinite(n) ? n : null;
}

function monsterTypeKeys (ent) {
	const t = ent?.type;
	if (!t) return [];
	if (typeof t === "string") return [t.toLowerCase()];
	if (typeof t.type === "string") return [t.type.toLowerCase()];
	return [];
}

function sizeKeys (ent) {
	if (Array.isArray(ent?.size)) return ent.size.map(it => String(it));
	if (ent?.size) return [String(ent.size)];
	return [];
}

function alignmentKeys (ent) {
	const raw = ent?.alignment;
	if (!raw) return ["U"];
	if (!Array.isArray(raw)) return ["U"];
	if (raw.some(it => it && typeof it === "object")) return ["A"];
	const letters = raw.filter(it => typeof it === "string").join("");
	return [letters || "U"];
}

function classesFromSources (sources, source, name) {
	const bySource = sources?.[source] || sources?.[String(source || "").toUpperCase()];
	const entry = bySource?.[name];
	if (!entry?.class?.length) return [];
	return entry.class.map(it => it?.name).filter(Boolean);
}

function uniqueNames (names) {
	const seen = new Set();
	const out = [];
	for (const name of names) {
		const key = String(name).toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(name);
	}
	return out;
}

function itemTypeKeys (ent) {
	const out = [];
	const raw = ent?.type || ent?.inherits?.type;
	if (raw) {
		const abv = String(raw).split("|")[0].trim();
		if (abv) out.push(abv);
	}
	if (ent?.wondrous || ent?.inherits?.wondrous) out.push("W");
	return out;
}

function installToDevVaults () {
	const vaults = String(process.env.FIVEETOOLS_DEV_VAULTS || "")
		.split(path.delimiter)
		.map(it => it.trim())
		.filter(Boolean);
	if (!vaults.length) return;

	for (const vaultRoot of vaults) {
		const obsidianDir = path.join(vaultRoot, ".obsidian");
		if (!fs.existsSync(obsidianDir)) {
			console.warn(`Skipping vault (no .obsidian): ${vaultRoot}`);
			continue;
		}

		const dest = path.join(obsidianDir, "plugins", "5etools");
		fs.mkdirSync(dest, {recursive: true});
		for (const name of ["main.js", "manifest.json", "styles.css"]) {
			fs.copyFileSync(path.join(outDir, name), path.join(dest, name));
		}
		for (const dir of ["data", "search", "dice", "heic", "img"]) {
			const src = path.join(outDir, dir);
			if (fs.existsSync(src)) fs.cpSync(src, path.join(dest, dir), {recursive: true});
		}

		const hotreload = path.join(dest, ".hotreload");
		if (!fs.existsSync(hotreload)) fs.writeFileSync(hotreload, "");
		console.log(`Installed to ${dest}`);
	}
}
