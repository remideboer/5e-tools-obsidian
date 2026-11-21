import {Notice, TFile, normalizePath} from "obsidian";
import {pluginVaultPath} from "./plugin-dir.js";
import {
	DUNGEON_TAGS,
	dungeonTagKey,
	generateDungeon,
	normalizeDungeonTags,
	randomDungeonTags,
	toggleDungeonTag,
} from "./dungeon-generate.js";

const WATER_COLOR = {
	shallow: "#8eb8d4",
	deep: "#2f5f8a",
	murky: "#6e7d62",
	ichor: "#b6c44a",
};

const NOTE_MODES = [
	["default", "Default"],
	["legend", "Legend"],
	["numbers", "Numbers"],
	["off", "Off"],
];

export function renderDungeonTool (listEl, readerEl, {plugin, session = {}, onSessionChange} = {}) {
	listEl.empty();
	listEl.addClass("fiveetools-dungeon");
	readerEl?.empty();
	readerEl?.addClass("fiveetools-dungeon-reader");

	const state = {
		seed: String(session.seed || "").trim() || newSeed(),
		tags: normalizeDungeonTags(Array.isArray(session.tags) ? session.tags : ["medium"]),
		notes: knownNotes(session.notes) ? session.notes : "default",
		symbols: session.symbols !== false,
		dungeon: null,
	};
	state.dungeon = sameDungeon(session.dungeon, state)
		? session.dungeon
		: generateDungeon(state.seed, {tags: state.tags});

	const emit = () => onSessionChange?.({
		seed: state.seed,
		tags: state.tags.slice(),
		notes: state.notes,
		symbols: state.symbols,
		dungeon: state.dungeon,
	});

	const rebuild = () => {
		state.dungeon = generateDungeon(state.seed, {tags: state.tags});
		emit();
		paintPage();
	};

	listEl.createEl("h3", {text: "Dungeon"});
	listEl.createEl("p", {
		cls: "fiveetools-view__meta",
		text: "Same seed and tags, same page.",
	});

	const seedWrap = listEl.createDiv({cls: "fiveetools-size__field"});
	seedWrap.createEl("label", {text: "Seed"});
	const seedInput = seedWrap.createEl("input", {
		cls: "fiveetools-no-clear",
		attr: {type: "text", placeholder: "Seed"},
	});
	seedInput.value = state.seed;
	seedInput.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		const raw = seedInput.value.trim();
		state.seed = raw || newSeed();
		seedInput.value = state.seed;
		rebuild();
		seedInput.focus();
	});

	const notesWrap = listEl.createDiv({cls: "fiveetools-size__field"});
	notesWrap.createEl("label", {text: "Notes"});
	const notesSelect = notesWrap.createEl("select");
	for (const [id, label] of NOTE_MODES) {
		notesSelect.createEl("option", {text: label, attr: {value: id}});
	}
	notesSelect.value = state.notes;
	notesSelect.addEventListener("change", () => {
		state.notes = knownNotes(notesSelect.value) ? notesSelect.value : "default";
		emit();
		paintPage();
	});

	const symbolRow = listEl.createEl("label", {cls: "fiveetools-dungeon__symbols"});
	const symbolBox = symbolRow.createEl("input", {attr: {type: "checkbox"}});
	symbolBox.checked = state.symbols;
	symbolRow.createEl("span", {text: "Symbols"});
	symbolBox.addEventListener("change", () => {
		state.symbols = !!symbolBox.checked;
		emit();
		paintPage();
	});

	listEl.createEl("p", {cls: "fiveetools-view__meta", text: "Symbols by Mark Gosbell, CC0."});
	listEl.createEl("div", {cls: "fiveetools-view__meta", text: "Tags"});
	const cloud = listEl.createDiv({cls: "fiveetools-dungeon__tags"});
	for (const tag of DUNGEON_TAGS) {
		const btn = cloud.createEl("button", {
			text: tag.label,
			cls: "fiveetools-dungeon__tag",
			attr: {type: "button", title: tag.hint, "data-tag": tag.id},
		});
		btn.addEventListener("click", () => {
			state.tags = toggleDungeonTag(state.tags, tag.id);
			syncTags();
			rebuild();
		});
	}

	const actions = listEl.createDiv({cls: "fiveetools-dungeon__actions"});
	const generateBtn = actions.createEl("button", {
		text: "Generate",
		cls: "fiveetools-btn",
		attr: {type: "button"},
	});
	generateBtn.addEventListener("click", () => {
		state.seed = newSeed();
		seedInput.value = state.seed;
		rebuild();
	});
	const randomBtn = actions.createEl("button", {
		text: "Random",
		cls: "fiveetools-btn",
		attr: {type: "button"},
	});
	randomBtn.addEventListener("click", () => {
		state.seed = newSeed();
		seedInput.value = state.seed;
		state.tags = randomDungeonTags();
		syncTags();
		rebuild();
	});
	const saveBtn = actions.createEl("button", {
		text: "Save",
		cls: "fiveetools-btn",
		attr: {type: "button"},
	});
	saveBtn.addEventListener("click", () => {
		void saveDungeon(plugin, state.dungeon, state.notes);
	});

	syncTags();
	emit();
	paintPage();

	function syncTags () {
		cloud.querySelectorAll("[data-tag]").forEach(btn => {
			btn.classList.toggle("is-on", state.tags.includes(btn.getAttribute("data-tag")));
		});
	}

	function paintPage () {
		if (!readerEl) return;
		readerEl.empty();
		readerEl.addClass("fiveetools-dungeon-reader");
		const page = readerEl.createDiv({cls: "fiveetools-dungeon__page"});
		page.innerHTML = dungeonSvg(state.dungeon, {
			notes: state.notes,
			symbols: state.symbols,
			symbolUrls: symbolUrls(plugin, state.dungeon),
		});
		const pop = page.createDiv({cls: "fiveetools-dungeon__pop"});
		pop.hide();
		for (const el of page.querySelectorAll("[data-explain]")) {
			el.addEventListener("mouseenter", () => {
				pop.setText(el.getAttribute("data-explain") || "");
				const box = el.getBoundingClientRect();
				const host = page.getBoundingClientRect();
				pop.style.left = `${Math.max(0, box.left - host.left)}px`;
				pop.style.top = `${Math.max(0, box.top - host.top - 28)}px`;
				pop.show();
			});
			el.addEventListener("mouseleave", () => pop.hide());
		}
	}
}

export function dungeonSvg (dungeon, {notes = "default", symbols = false, symbolUrls = {}, standalone = false} = {}) {
	const rooms = dungeon?.rooms || [];
	if (!rooms.length) {
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"></svg>`;
	}
	const cell = 26;
	const noteW = 168;
	const showCallouts = notes === "default";
	const showLegend = notes === "legend";
	const showNumbers = notes !== "off";
	const minX = Math.min(...rooms.map(room => room.x));
	const minY = Math.min(...rooms.map(room => room.y));
	const maxX = Math.max(...rooms.map(room => room.x + room.w));
	const maxY = Math.max(...rooms.map(room => room.y + room.h));
	const mapW = (maxX - minX) * cell;
	const mapH = (maxY - minY) * cell;
	const storyLines = wrap(dungeon.story || "", Math.max(36, Math.floor((Math.max(mapW, 420) - 48) / 6.4)));
	const padTop = 58 + storyLines.length * 16;
	const callouts = showCallouts
		? placeCallouts(dungeon.notes || [], rooms, {minX, minY, cell, padTop, noteW, mapW, mapH})
		: [];
	let minPX = 0;
	let maxPX = mapW;
	let maxPY = padTop + mapH;
	for (const box of callouts) {
		minPX = Math.min(minPX, box.x);
		maxPX = Math.max(maxPX, box.x + box.w);
		maxPY = Math.max(maxPY, box.y + box.h);
	}
	const shiftX = 20 - minPX;
	const width = maxPX + shiftX + 20;
	const legendTop = Math.max(padTop + mapH, ...callouts.map(box => box.y + box.h)) + 18;
	const legend = showLegend ? legendBlock(dungeon.notes || [], shiftX + 8, legendTop, width - 48) : [];
	const height = Math.max(maxPY, ...legend.map(line => line.y + 8)) + 20;
	const gx = (x) => shiftX + (x - minX) * cell;
	const gy = (y) => padTop + (y - minY) * cell;
	const rng = inkRng(dungeon.seed || "");
	let hatchId = 0;
	const hatchDrawn = [];
	const roomPx = rooms.map(room => ({
		x: gx(room.x) + 1,
		y: gy(room.y) + 1,
		w: Math.max(0, room.w * cell - 2),
		h: Math.max(0, room.h * cell - 2),
	}));
	const parts = [];
	const attr = (cls, extra) => standalone ? extra : `class="${cls}"`;

	parts.push(`<rect width="${width}" height="${height}" ${attr("fiveetools-dungeon__sheet", `fill="#f4efe4"`)}/>`);
	parts.push(`<text x="${width / 2}" y="34" text-anchor="middle" ${attr("fiveetools-dungeon__title", `fill="#1c1915" font-size="24" font-family="Palatino, Georgia, serif"`)}>${esc(dungeon.title || "Dungeon")}</text>`);
	storyLines.forEach((line, index) => {
		parts.push(`<text x="${width / 2}" y="${54 + index * 16}" text-anchor="middle" ${attr("fiveetools-dungeon__story", `fill="#2a241c" font-size="13" font-style="italic" font-family="Palatino, Georgia, serif"`)}>${esc(line)}</text>`);
	});

	for (const room of rooms) {
		if (room.shape === "round") {
			const cx = gx(room.x + room.w / 2);
			const cy = gy(room.y + room.h / 2);
			const rx = room.w * cell / 2 - 1;
			const ry = room.h * cell / 2 - 1;
			const clip = `room-${room.id}`;
			parts.push(`<clipPath id="${clip}"><ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/></clipPath>`);
			parts.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" ${attr("fiveetools-dungeon__floor", `fill="#efe6d6"`)}/>`);
			parts.push(waterShape(room, dungeon.water, gx, gy, cell, attr, true));
			parts.push(`<g clip-path="url(#${clip})">${gridLines(room, gx, gy, attr)}</g>`);
			parts.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" ${attr("fiveetools-dungeon__wall", `fill="none" stroke="#1c1915" stroke-width="1.6"`)}/>`);
		} else {
			parts.push(`<rect x="${gx(room.x)}" y="${gy(room.y)}" width="${room.w * cell}" height="${room.h * cell}" ${attr("fiveetools-dungeon__floor", `fill="#efe6d6"`)}/>`);
			parts.push(waterShape(room, dungeon.water, gx, gy, cell, attr, false));
			parts.push(gridLines(room, gx, gy, attr));
		}
	}

	const wallParts = [];
	const hatchEdges = [];
	for (const room of rooms) {
		if (room.shape === "round") continue;
		for (const edge of roomEdges(room, dungeon.doors || [])) {
			const outside = edgeIsOutside(room, edge, rooms);
			const x1 = gx(edge.x1);
			const y1 = gy(edge.y1);
			const x2 = gx(edge.x2);
			const y2 = gy(edge.y2);
			const edgeLen = Math.hypot(x2 - x1, y2 - y1);
			if (!outside || dungeon.built) {
				if (dungeon.built && outside && edgeLen >= 8) hatchEdges.push({x1, y1, x2, y2, out: edge.out});
				wallParts.push(line(x1, y1, x2, y2, attr("fiveetools-dungeon__wall", `fill="none" stroke="#1c1915" stroke-width="1.6"`)));
				continue;
			}
			const pts = jitterEdge(x1, y1, x2, y2, edge.out, rng);
			wallParts.push(`<polyline points="${pts.map(pt => `${n(pt[0])},${n(pt[1])}`).join(" ")}" ${attr("fiveetools-dungeon__wall", `fill="none" stroke="#1c1915" stroke-width="1.6"`)}/>`);
			for (let i = 1; i < pts.length - 1; i += 1) {
				const len = 5 + rng() * 6;
				wallParts.push(line(pts[i][0], pts[i][1], pts[i][0] + edge.out[0] * len, pts[i][1] + edge.out[1] * len, attr("fiveetools-dungeon__fringe", `fill="none" stroke="#1c1915" stroke-width="0.8"`)));
			}
		}
	}
	const hatched = [];
	for (const edge of mergeHatchEdges(hatchEdges)) {
		const depth = hatchDepth(edge.x1, edge.y1, edge.x2, edge.y2, edge.out, roomPx);
		if (depth < 6) continue;
		hatched.push({...edge, depth});
	}
	const cornerExtra = cornerExtensions(hatched, roomPx);
	hatched.forEach((edge, index) => {
		const extra = cornerExtra[index];
		parts.push(hatchBand(edge.x1, edge.y1, edge.x2, edge.y2, edge.out, `dh-${hatchId++}`, attr, rng, hatchDrawn, roomPx, edge.depth, extra.start, extra.end));
	});
	parts.push(...wallParts);

	for (const door of dungeon.doors || []) {
		if (door.kind !== "entrance" && door.kind !== "backdoor") continue;
		if (!doorApproachOpen(door, rooms)) continue;
		const dir = OUT[door.out || "s"];
		const x = gx(door.axis === "h" ? door.x + 0.5 : door.x);
		const y = gy(door.axis === "h" ? door.y : door.y + 0.5);
		parts.push(line(x, y, x + dir[0] * cell * 0.7, y + dir[1] * cell * 0.7, attr("fiveetools-dungeon__wall", `fill="none" stroke="#1c1915" stroke-width="1.6"`)));
	}

	for (const secret of dungeon.secrets || []) {
		const a = rooms.find(room => room.id === secret.a);
		const b = rooms.find(room => room.id === secret.b);
		if (!a || !b) continue;
		parts.push(`<line x1="${n(gx(a.x + a.w / 2))}" y1="${n(gy(a.y + a.h / 2))}" x2="${n(gx(b.x + b.w / 2))}" y2="${n(gy(b.y + b.h / 2))}" ${attr("fiveetools-dungeon__secret", `fill="none" stroke="#1c1915" stroke-width="1.4" stroke-dasharray="4 3"`)}/>`);
	}

	const stairRoom = rooms[dungeon.stairs];
	if (stairRoom) {
		const cx = gx(stairRoom.x + stairRoom.w / 2);
		const cy = gy(stairRoom.y + stairRoom.h / 2);
		const half = Math.min(stairRoom.w, stairRoom.h) * cell * 0.22;
		for (let i = -1; i <= 1; i++) {
			parts.push(line(cx - half, cy + i * 5, cx + half, cy + i * 5, attr("fiveetools-dungeon__stairs", `fill="none" stroke="#6b6256" stroke-width="1.4"`)));
		}
	}

	if (symbols) {
		for (const mark of dungeon.symbols || []) {
			const href = symbolUrls[mark.file];
			if (!href) continue;
			let x;
			let y;
			let size = cell * 0.72;
			if (mark.atX != null && mark.atY != null) {
				x = gx(mark.atX) - size / 2;
				y = gy(mark.atY) - size / 2;
			} else if (mark.a != null) {
				const a = rooms.find(room => room.id === mark.a);
				const b = rooms.find(room => room.id === mark.b);
				if (!a || !b) continue;
				x = (gx(a.x + a.w / 2) + gx(b.x + b.w / 2)) / 2 - size / 2;
				y = (gy(a.y + a.h / 2) + gy(b.y + b.h / 2)) / 2 - size / 2;
			} else {
				const room = rooms.find(item => item.id === mark.roomId);
				if (!room) continue;
				size = Math.min(size, room.w * cell * 0.34, room.h * cell * 0.34);
				const spot = symbolCorner(mark.file);
				x = gx(room.x) + room.w * cell * spot.u - size / 2;
				y = gy(room.y) + room.h * cell * spot.v - size / 2;
			}
			const explain = esc(symbolExplain(mark.file));
			parts.push(`<g data-explain="${explain}"><title>${explain}</title><image href="${esc(href)}" x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}" pointer-events="none"/><rect x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}" fill="transparent"/></g>`);
		}
	}

	if (showNumbers) {
		const labelByRoom = new Map((dungeon.notes || []).map(note => [note.roomId, note.label || ""]));
		for (const room of rooms) {
			if (!room.n) continue;
			const cx = n(gx(room.x + room.w / 2));
			const cy = gy(room.y + room.h / 2);
			parts.push(`<text x="${cx}" y="${n(cy + 5)}" text-anchor="middle" ${attr("fiveetools-dungeon__number", `fill="#1c1915" font-size="15" font-family="Palatino, Georgia, serif" font-weight="700"`)}>${room.n}</text>`);
			const label = labelByRoom.get(room.id);
			if (!label) continue;
			parts.push(`<text x="${cx}" y="${n(cy + 18)}" text-anchor="middle" ${attr("fiveetools-dungeon__roomlabel", `fill="#1c1915" font-size="9" font-family="Palatino, Georgia, serif"`)}>${esc(label)}</text>`);
		}
	}

	for (const box of callouts) {
		const x = box.x + shiftX;
		parts.push(`<rect x="${n(x)}" y="${n(box.y)}" width="${box.w}" height="${box.h}" rx="2" ${attr("fiveetools-dungeon__note", `fill="#f7f3ea" stroke="#1c1915" stroke-width="1"`)}/>`);
		box.lines.forEach((textLine, index) => {
			parts.push(`<text x="${n(x + 8)}" y="${n(box.y + 16 + index * 13)}" ${attr("fiveetools-dungeon__note-text", `fill="#1c1915" font-size="11" font-family="Palatino, Georgia, serif"`)}>${esc(textLine)}</text>`);
		});
	}
	for (const lineItem of legend) {
		parts.push(`<text x="${lineItem.x}" y="${lineItem.y}" ${attr("fiveetools-dungeon__note-text", `fill="#1c1915" font-size="12" font-family="Palatino, Georgia, serif"`)}>${esc(lineItem.text)}</text>`);
	}

	const rootAttrs = standalone
		? `xmlns="http://www.w3.org/2000/svg"`
		: `class="fiveetools-dungeon__svg"`;
	const body = `<svg ${rootAttrs} viewBox="0 0 ${n(width)} ${n(height)}">${parts.join("")}</svg>`;
	return standalone ? `<?xml version="1.0" encoding="UTF-8"?>\n${body}` : body;
}

const OUT = {n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0]};

function roomEdges (room, doors) {
	const edges = [];
	pushEdges(edges, room, "n", room.x, room.x + room.w, room.y, true);
	pushEdges(edges, room, "s", room.x, room.x + room.w, room.y + room.h, true);
	pushEdges(edges, room, "w", room.y, room.y + room.h, room.x, false);
	pushEdges(edges, room, "e", room.y, room.y + room.h, room.x + room.w, false);
	return edges.flatMap(edge => splitEdge(edge, doors));
}

function pushEdges (edges, room, side, from, to, at, horizontal) {
	edges.push({room, side, from, to, at, horizontal, out: OUT[side]});
}

function splitEdge (edge, doors) {
	const axis = edge.horizontal ? "h" : "v";
	const gaps = [];
	for (const door of doors) {
		if (door.axis !== axis) continue;
		const pos = axis === "h" ? door.y : door.x;
		if (pos !== edge.at) continue;
		const start = axis === "h" ? door.x : door.y;
		const g0 = Math.max(edge.from, start);
		const g1 = Math.min(edge.to, start + door.len);
		if (g1 > g0) gaps.push([g0, g1]);
	}
	gaps.sort((a, b) => a[0] - b[0]);
	const pieces = [];
	let cursor = edge.from;
	for (const [g0, g1] of gaps) {
		if (g0 > cursor) pieces.push(piece(edge, cursor, g0));
		cursor = Math.max(cursor, g1);
	}
	if (cursor < edge.to) pieces.push(piece(edge, cursor, edge.to));
	return pieces;
}

function piece (edge, a, b) {
	if (edge.horizontal) return {x1: a, y1: edge.at, x2: b, y2: edge.at, out: edge.out, room: edge.room};
	return {x1: edge.at, y1: a, x2: edge.at, y2: b, out: edge.out, room: edge.room};
}

function mergeHatchEdges (edges) {
	const groups = [];
	for (const edge of edges) {
		const horizontal = Math.abs(edge.y1 - edge.y2) < 0.5;
		const at = horizontal ? (edge.y1 + edge.y2) / 2 : (edge.x1 + edge.x2) / 2;
		const a = horizontal ? Math.min(edge.x1, edge.x2) : Math.min(edge.y1, edge.y2);
		const b = horizontal ? Math.max(edge.x1, edge.x2) : Math.max(edge.y1, edge.y2);
		const hit = [];
		for (let i = 0; i < groups.length; i++) {
			const group = groups[i];
			if (group.horizontal !== horizontal) continue;
			if (group.out[0] !== edge.out[0] || group.out[1] !== edge.out[1]) continue;
			if (Math.abs(group.at - at) > 0.6) continue;
			if (b < group.a - 1.5 || a > group.b + 1.5) continue;
			hit.push(i);
		}
		if (!hit.length) {
			groups.push({horizontal, at, a, b, out: edge.out});
			continue;
		}
		const keep = groups[hit[0]];
		keep.a = Math.min(keep.a, a);
		keep.b = Math.max(keep.b, b);
		for (let i = hit.length - 1; i >= 1; i--) {
			const other = groups[hit[i]];
			keep.a = Math.min(keep.a, other.a);
			keep.b = Math.max(keep.b, other.b);
			groups.splice(hit[i], 1);
		}
	}
	return groups.map(group => group.horizontal
		? {x1: group.a, y1: group.at, x2: group.b, y2: group.at, out: group.out}
		: {x1: group.at, y1: group.a, x2: group.at, y2: group.b, out: group.out});
}

function cornerExtensions (edges, rects) {
	const extras = edges.map(() => ({start: 0, end: 0}));
	for (let i = 0; i < edges.length; i++) {
		for (let j = i + 1; j < edges.length; j++) {
			const a = edges[i];
			const b = edges[j];
			if (Math.abs(a.out[0] * b.out[0] + a.out[1] * b.out[1]) > 0.2) continue;
			const endsA = [[a.x1, a.y1, "start", a.x2, a.y2], [a.x2, a.y2, "end", a.x1, a.y1]];
			const endsB = [[b.x1, b.y1, "start", b.x2, b.y2], [b.x2, b.y2, "end", b.x1, b.y1]];
			for (const pa of endsA) {
				for (const pb of endsB) {
					if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > 1.5) continue;
					const awayA = (pa[3] - pa[0]) * b.out[0] + (pa[4] - pa[1]) * b.out[1];
					const awayB = (pb[3] - pb[0]) * a.out[0] + (pb[4] - pb[1]) * a.out[1];
					if (awayA >= -0.5 || awayB >= -0.5) continue;
					const depth = Math.min(a.depth, b.depth);
					if (depth < 6) continue;
					const cx = pa[0] + (a.out[0] + b.out[0]) * depth * 0.5;
					const cy = pa[1] + (a.out[1] + b.out[1]) * depth * 0.5;
					if (rects.some(rect => cx > rect.x && cx < rect.x + rect.w && cy > rect.y && cy < rect.y + rect.h)) continue;
					extras[i][pa[2]] = Math.max(extras[i][pa[2]], depth);
					extras[j][pb[2]] = Math.max(extras[j][pb[2]], depth);
				}
			}
		}
	}
	return extras;
}

function hatchDepth (x1, y1, x2, y2, out, rects) {
	const len = Math.hypot(x2 - x1, y2 - y1);
	let nearest = 40;
	const steps = Math.max(1, Math.ceil(len / 10));
	const start = len < 20 ? 0.5 : 0.2;
	const end = len < 20 ? 0.5 : 0.8;
	for (let i = 0; i <= steps; i++) {
		const t = start + (end - start) * (i / steps);
		const x = x1 + (x2 - x1) * t;
		const y = y1 + (y2 - y1) * t;
		for (let dist = 3; dist < nearest; dist++) {
			const px = x + out[0] * dist;
			const py = y + out[1] * dist;
			if (rects.some(rect => px > rect.x && px < rect.x + rect.w && py > rect.y && py < rect.y + rect.h)) {
				nearest = dist;
				break;
			}
		}
	}
	return Math.min(12, (nearest - 8) / 2);
}

function edgeIsOutside (room, edge, rooms) {
	const mx = (edge.x1 + edge.x2) / 2;
	const my = (edge.y1 + edge.y2) / 2;
	const point = {
		x: mx + edge.out[0] * 0.2,
		y: my + edge.out[1] * 0.2,
	};
	return !rooms.some(other => other.id !== room.id && containsRoom(other, point));
}

function containsRoom (room, point) {
	return point.x > room.x && point.x < room.x + room.w && point.y > room.y && point.y < room.y + room.h;
}

function doorApproachOpen (door, rooms) {
	const cell = door.axis === "h"
		? {x: door.x, y: door.out === "n" ? door.y - 1 : door.y, w: door.len || 1, h: 1}
		: {x: door.out === "w" ? door.x - 1 : door.x, y: door.y, w: 1, h: door.len || 1};
	return !rooms.some(room => room.x < cell.x + cell.w && room.x + room.w > cell.x && room.y < cell.y + cell.h && room.y + room.h > cell.y);
}

function waterShape (room, spaces, gx, gy, cell, attr, round) {
	const space = (spaces || []).find(item => item.roomId === room.id);
	const color = WATER_COLOR[space?.kind];
	if (!color) return "";
	if (space.fill === "pool" || round) {
		const cx = gx(room.x + room.w / 2);
		const cy = gy(room.y + room.h / 2);
		const rx = room.w * cell * 0.28;
		const ry = room.h * cell * 0.28;
		return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${color}" ${attr("fiveetools-dungeon__water", "")}/>`;
	}
	const inset = 3;
	return `<rect x="${n(gx(room.x) + inset)}" y="${n(gy(room.y) + inset)}" width="${n(room.w * cell - inset * 2)}" height="${n(room.h * cell - inset * 2)}" fill="${color}" ${attr("fiveetools-dungeon__water", "")}/>`;
}

function gridLines (room, gx, gy, attr) {
	const parts = [];
	for (let x = room.x + 1; x < room.x + room.w; x++) {
		parts.push(line(gx(x), gy(room.y) + 2, gx(x), gy(room.y + room.h) - 2, attr("fiveetools-dungeon__grid", `fill="none" stroke="#d5cbb8" stroke-width="0.6"`)));
	}
	for (let y = room.y + 1; y < room.y + room.h; y++) {
		parts.push(line(gx(room.x) + 2, gy(y), gx(room.x + room.w) - 2, gy(y), attr("fiveetools-dungeon__grid", `fill="none" stroke="#d5cbb8" stroke-width="0.6"`)));
	}
	return parts.join("");
}

function hatchBand (x1, y1, x2, y2, out, id, attr, rng, drawn, roomRects, depth, extendStart = 0, extendEnd = 0) {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy);
	if (len < 2) return "";
	const ux = dx / len;
	const uy = dy / len;
	const uMin = -extendStart;
	const uMax = len + extendEnd;
	const corner = (u, v) => [x1 + ux * u + out[0] * v, y1 + uy * u + out[1] * v];
	const quad = [corner(uMin, 0), corner(uMax, 0), corner(uMax, depth), corner(uMin, depth)];
	const points = quad.map(pt => `${n(pt[0])},${n(pt[1])}`).join(" ");
	const stripes = [`<polygon points="${points}" ${attr("fiveetools-dungeon__hatch", `fill="#d9d6d1"`)}/>`];
	let tilt = rng() < 0.5 ? 30 : 45;
	if (rng() < 0.5) tilt = -tilt;
	let u = uMin;
	let guard = 0;
	while (u < uMax && guard++ < 80) {
		const rad = tilt * Math.PI / 180;
		const slant = Math.sin(rad);
		let restart = false;
		for (let i = 0; i < 3; i++) {
			const u0 = u + i * 2.6;
			const clipped = clipUV(u0, 0.8, u0 + slant * (depth - 1.2), depth - 0.6, uMin, uMax, depth);
			if (!clipped) { restart = true; break; }
			let seg = {
				x1: corner(clipped.u1, clipped.v1)[0],
				y1: corner(clipped.u1, clipped.v1)[1],
				x2: corner(clipped.u2, clipped.v2)[0],
				y2: corner(clipped.u2, clipped.v2)[1],
			};
			seg = clipOutsideRooms(seg, roomRects);
			if (!seg || segLen(seg) < 2.4) { restart = true; break; }
			const inCorner = (clipped.u1 + clipped.u2) / 2 < 0 || (clipped.u1 + clipped.u2) / 2 > len;
			const cut = inCorner ? {seg, crossed: false} : clipAgainstDrawn(seg, drawn);
			if (!cut || segLen(cut.seg) < 2.4) { restart = true; break; }
			const gray = i === 1;
			const cls = gray
				? "fiveetools-dungeon__hatch-line fiveetools-dungeon__hatch-line--gray"
				: "fiveetools-dungeon__hatch-line";
			const stroke = gray ? "#3a3a3a" : "#1c1915";
			stripes.push(line(cut.seg.x1, cut.seg.y1, cut.seg.x2, cut.seg.y2, attr(cls, `fill="none" stroke="${stroke}" stroke-width="1.15"`)));
			if (!inCorner) drawn.push(cut.seg);
			if (cut.crossed) { restart = true; break; }
		}
		u += restart ? 3.4 : 8.2 + Math.abs(slant) * 3.5;
		tilt = turnTilt(tilt, rng() < 0.5 ? 30 : 45, rng() < 0.5 ? -1 : 1);
	}
	return `<g id="${id}">${stripes.join("")}</g>`;
}

function turnTilt (tilt, step, sign) {
	let next = tilt + sign * step;
	while (next > 60) next -= step;
	while (next < -60) next += step;
	if (next === tilt || Math.abs(next) < 20) next = tilt > 0 ? -30 : 30;
	return next;
}

function clipUV (u1, v1, u2, v2, uMin, uMax, depth) {
	let t0 = 0;
	let t1 = 1;
	const du = u2 - u1;
	const dv = v2 - v1;
	const clip = (p, q) => {
		if (Math.abs(p) < 1e-8) return q >= 0;
		const t = q / p;
		if (p < 0) {
			if (t > t1) return false;
			if (t > t0) t0 = t;
		} else {
			if (t < t0) return false;
			if (t < t1) t1 = t;
		}
		return true;
	};
	if (!clip(-du, u1 - uMin)) return null;
	if (!clip(du, uMax - u1)) return null;
	if (!clip(-dv, v1)) return null;
	if (!clip(dv, depth - v1)) return null;
	if (t1 - t0 < 0.12) return null;
	return {u1: u1 + du * t0, v1: v1 + dv * t0, u2: u1 + du * t1, v2: v1 + dv * t1};
}

function clipOutsideRooms (seg, rects) {
	const inside = (t) => {
		const x = seg.x1 + (seg.x2 - seg.x1) * t;
		const y = seg.y1 + (seg.y2 - seg.y1) * t;
		return rects.some(rect => x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h);
	};
	if (inside(0) && inside(1)) return null;
	let t0 = 0;
	let t1 = 1;
	if (inside(0)) t0 = findEdge(inside, 0, 1, true);
	if (inside(t1)) t1 = findEdge(inside, t0, t1, false);
	for (let step = 0; step < 8; step++) {
		const mid = (t0 + t1) / 2;
		if (inside(mid)) t1 = mid;
	}
	if (t1 - t0 < 0.12) return null;
	return {
		x1: seg.x1 + (seg.x2 - seg.x1) * t0,
		y1: seg.y1 + (seg.y2 - seg.y1) * t0,
		x2: seg.x1 + (seg.x2 - seg.x1) * t1,
		y2: seg.y1 + (seg.y2 - seg.y1) * t1,
	};
}

function findEdge (inside, lo, hi, leaving) {
	for (let i = 0; i < 10; i++) {
		const mid = (lo + hi) / 2;
		if (inside(mid) === leaving) lo = mid;
		else hi = mid;
	}
	return leaving ? hi : lo;
}

function clipAgainstDrawn (seg, drawn) {
	let tEnd = 1;
	let crossed = false;
	for (const other of drawn) {
		if (parallelOverlap(seg, other)) return null;
		const t = segmentHit(seg, other);
		if (t != null && t < tEnd) {
			tEnd = t * 0.94;
			crossed = true;
		}
	}
	if (tEnd < 0.18) return null;
	return {
		crossed,
		seg: {
			x1: seg.x1,
			y1: seg.y1,
			x2: seg.x1 + (seg.x2 - seg.x1) * tEnd,
			y2: seg.y1 + (seg.y2 - seg.y1) * tEnd,
		},
	};
}

function segmentHit (a, b) {
	const rx = a.x2 - a.x1;
	const ry = a.y2 - a.y1;
	const sx = b.x2 - b.x1;
	const sy = b.y2 - b.y1;
	const den = rx * sy - ry * sx;
	if (Math.abs(den) < 1e-6) return null;
	const qpx = b.x1 - a.x1;
	const qpy = b.y1 - a.y1;
	const t = (qpx * sy - qpy * sx) / den;
	const u = (qpx * ry - qpy * rx) / den;
	if (t > 0.06 && t < 0.98 && u > 0.06 && u < 0.98) return t;
	return null;
}

function parallelOverlap (a, b) {
	const ax = a.x2 - a.x1;
	const ay = a.y2 - a.y1;
	const bx = b.x2 - b.x1;
	const by = b.y2 - b.y1;
	const la = Math.hypot(ax, ay);
	const lb = Math.hypot(bx, by);
	if (la < 1 || lb < 1) return false;
	if (Math.abs((ax * bx + ay * by) / (la * lb)) < 0.94) return false;
	const mx = (b.x1 + b.x2) / 2 - a.x1;
	const my = (b.y1 + b.y2) / 2 - a.y1;
	const dist = Math.abs(mx * ay - my * ax) / la;
	if (dist > 1.4) return false;
	const t = (mx * ax + my * ay) / (la * la);
	return t > 0 && t < 1;
}

function segLen (seg) {
	return Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
}

function jitterEdge (x1, y1, x2, y2, out, rng) {
	const len = Math.hypot(x2 - x1, y2 - y1);
	const steps = Math.max(1, Math.round(len / 14));
	const pts = [[x1, y1]];
	for (let i = 1; i < steps; i++) {
		const t = i / steps;
		const j = (rng() - 0.5) * 5;
		pts.push([x1 + (x2 - x1) * t + out[0] * j, y1 + (y2 - y1) * t + out[1] * j]);
	}
	pts.push([x2, y2]);
	return pts;
}

function placeCallouts (notes, rooms, {minX, minY, cell, padTop, noteW, mapW, mapH}) {
	const blocked = rooms.map(room => ({
		x: (room.x - minX) * cell - 8,
		y: padTop + (room.y - minY) * cell - 8,
		w: room.w * cell + 16,
		h: room.h * cell + 16,
	}));
	const placed = [];
	for (const note of notes) {
		const room = rooms.find(item => item.id === note.roomId);
		if (!room) continue;
		const lines = wrap(`${note.n}. ${note.text}`, 28);
		const box = {
			w: noteW,
			h: 12 + lines.length * 13,
			lines,
			room,
			cx: (room.x - minX + room.w / 2) * cell,
			cy: padTop + (room.y - minY + room.h / 2) * cell,
		};
		const spot = clearSpot(box, blocked, placed, padTop, mapW, mapH);
		placed.push({...box, x: spot.x, y: spot.y});
	}
	return placed;
}

function clearSpot (box, blocked, placed, minY, mapW, mapH) {
	const left = box.cx - box.room.w * 13;
	const right = box.cx + box.room.w * 13;
	const top = box.cy - box.room.h * 13;
	const bottom = box.cy + box.room.h * 13;
	const gap = 14;
	const mapCX = mapW / 2;
	const mapCY = minY + mapH / 2;
	const candidates = [
		{x: right + gap, y: box.cy - box.h / 2, dx: 18, dy: 0},
		{x: left - gap - box.w, y: box.cy - box.h / 2, dx: -18, dy: 0},
		{x: box.cx - box.w / 2, y: bottom + gap, dx: 0, dy: 18},
		{x: box.cx - box.w / 2, y: top - gap - box.h, dx: 0, dy: -18},
	].sort((a, b) => {
		const da = Math.hypot(a.x + box.w / 2 - mapCX, a.y + box.h / 2 - mapCY);
		const db = Math.hypot(b.x + box.w / 2 - mapCX, b.y + box.h / 2 - mapCY);
		return db - da;
	});
	let best = null;
	for (const start of candidates) {
		let x = start.x;
		let y = start.y;
		for (let step = 0; step < 28; step++) {
			if (y < minY) y = minY;
			const rect = {x, y, w: box.w, h: box.h};
			const hit = blocked.some(item => overlaps(rect, item)) || placed.some(item => overlaps(rect, item));
			if (!hit) {
				const dist = Math.hypot(x + box.w / 2 - box.cx, y + box.h / 2 - box.cy);
				if (!best || dist < best.dist) best = {x, y, dist};
				break;
			}
			x += start.dx;
			y += start.dy;
		}
	}
	return best || {x: right + gap, y: Math.max(minY, box.cy - box.h / 2)};
}

function overlaps (a, b) {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function legendBlock (notes, x, top, width) {
	const chars = Math.max(28, Math.floor(width / 6.6));
	let y = top;
	const lines = [];
	for (const note of notes) {
		for (const text of wrap(`${note.n}. ${note.text}`, chars)) {
			lines.push({x, y, text});
			y += 15;
		}
		y += 4;
	}
	return lines;
}

function line (x1, y1, x2, y2, attrs) {
	return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${attrs}/>`;
}

function wrap (text, width) {
	const words = String(text || "").split(/\s+/).filter(Boolean);
	const lines = [];
	let current = "";
	for (const word of words) {
		const next = current ? `${current} ${word}` : word;
		if (next.length > width && current) {
			lines.push(current);
			current = word;
		} else current = next;
	}
	if (current) lines.push(current);
	return lines.length ? lines : [""];
}

function n (value) {
	return Math.round(value * 10) / 10;
}

function esc (text) {
	return String(text).replace(/[&<>"]/g, (ch) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		"\"": "&quot;",
	}[ch]));
}

function inkRng (seed) {
	let a = hashInk(String(seed || "") + "|ink");
	return () => {
		a |= 0;
		a = a + 0x6D2B79F5 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}

function hashInk (text) {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function knownNotes (notes) {
	return notes === "default" || notes === "legend" || notes === "numbers" || notes === "off";
}

function sameDungeon (dungeon, state) {
	return !!(dungeon
		&& dungeon.seed === state.seed
		&& dungeonTagKey(dungeon.tags) === dungeonTagKey(state.tags)
		&& dungeon.rooms?.length
		&& dungeon.story
		&& typeof dungeon.built === "boolean"
		&& Array.isArray(dungeon.secrets)
		&& Array.isArray(dungeon.water)
		&& Array.isArray(dungeon.symbols)
		&& dungeon.symbols.every(mark => !String(mark.file || "").startsWith("Door") || mark.atX != null));
}

function symbolCorner (file) {
	if (String(file).startsWith("Stairs")) return {u: 0.2, v: 0.2};
	return {u: 0.8, v: 0.2};
}

function symbolExplain (file) {
	const text = {
		"Stairs1x1_01.png": "Stairs to another level.",
		"Door1x1.png": "A door.",
		"DoorSecret1x1.png": "A secret door. The dotted line is the hidden way through.",
		"Altar1x1.png": "An altar.",
		"Statue1x1.png": "A statue.",
		"CoffinClosed1x1.png": "A closed coffin.",
		"Grave1x1.png": "A grave.",
		"Bed1x1.png": "A bed.",
		"Fireplace1x1.png": "A fireplace.",
		"TableSquare1x1.png": "A table.",
		"Chest1x1.png": "A chest.",
		"Trap1x1.png": "A trap.",
		"PitSquare1x1.png": "An open pit.",
		"Fountain1x1.png": "A fountain.",
		"WellCircle1x1.png": "A well.",
	};
	return text[file] || "A map symbol.";
}

function symbolUrls (plugin, dungeon) {
	const urls = {};
	for (const mark of dungeon?.symbols || []) {
		if (!mark?.file || urls[mark.file]) continue;
		try {
			urls[mark.file] = plugin?.app?.vault?.adapter?.getResourcePath?.(
				pluginVaultPath(plugin, "img", "classic_dungeon_map_symbols", mark.file),
			) || "";
		} catch (_) {
			urls[mark.file] = "";
		}
	}
	return urls;
}

function newSeed () {
	const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
	let out = "";
	for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
	return out;
}

function notesRoot (plugin) {
	return String(plugin?.settings?.notesFolder || "5etools").replace(/\\/g, "/").replace(/\/+$/, "");
}

function fileSlug (seed) {
	const clean = String(seed || "")
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")
		.slice(0, 60);
	return clean || "dungeon";
}

async function ensureFolder (app, folderPath) {
	const parts = String(folderPath || "").split("/").filter(Boolean);
	let acc = "";
	for (const part of parts) {
		acc = acc ? `${acc}/${part}` : part;
		if (!app.vault.getAbstractFileByPath(acc)) await app.vault.createFolder(acc);
	}
}

async function saveDungeon (plugin, dungeon, notes) {
	try {
		const folder = `${notesRoot(plugin)}/dungeons`;
		await ensureFolder(plugin.app, folder);
		const path = normalizePath(`${folder}/${fileSlug(dungeon.seed)}.svg`);
		const svg = dungeonSvg(dungeon, {notes, standalone: true});
		const existing = plugin.app.vault.getAbstractFileByPath(path);
		if (existing instanceof TFile) await plugin.app.vault.modify(existing, svg);
		else await plugin.app.vault.create(path, svg);
		new Notice(`Saved ${path}`);
	} catch (e) {
		new Notice(e?.message || "Could not save that dungeon.");
	}
}
