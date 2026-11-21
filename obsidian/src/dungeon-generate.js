import {composeDungeonText} from "./dungeon-text.js";

const TARGET = {small: 8, medium: 14, large: 22};

const TAG_GROUPS = {
	size: ["small", "medium", "large"],
	order: ["ordered", "winding"],
	site: ["temple", "tomb", "dwelling", "mine", "prison", "vault"],
};
const WATER_KINDS = ["shallow", "deep", "murky", "ichor"];
const TAG_EXTRAS = ["backdoor", "round", "treasure", "dangerous", "secret"];
const WATER_ALIAS = {wet: "shallow", flooded: "deep"};

export const DUNGEON_TAGS = [
	{id: "small", label: "small", group: "size", hint: "About eight rooms."},
	{id: "medium", label: "medium", group: "size", hint: "About fourteen rooms."},
	{id: "large", label: "large", group: "size", hint: "About twenty-two rooms."},
	{id: "dry", label: "dry", group: "water", hint: "No standing water. Clears shallow, deep, murky, and ichor."},
	{id: "shallow", label: "shallow", group: "water", hint: "A light pool in a room or two. Stays on with the other water tags."},
	{id: "deep", label: "deep", group: "water", hint: "Far rooms and the corridor between them are flooded. Stays on with the other water tags."},
	{id: "murky", label: "murky", group: "water", hint: "A green-grey flood. Stays on with the other water tags."},
	{id: "ichor", label: "ichor", group: "water", hint: "One pool of another fluid. Stays on with the other water tags."},
	{id: "ordered", label: "ordered", group: "order", hint: "Fewer side passages."},
	{id: "winding", label: "winding", group: "order", hint: "More corridors."},
	{id: "temple", label: "temple", group: "site", hint: "A shrine or monastery."},
	{id: "tomb", label: "tomb", group: "site", hint: "A burial place."},
	{id: "dwelling", label: "dwelling", group: "site", hint: "Someone once lived here."},
	{id: "mine", label: "mine", group: "site", hint: "A working under the hill. The story leans toward ore, tools, and a vein."},
	{id: "prison", label: "prison", group: "site", hint: "A gaol. The story leans toward cells, bolts, and keepers."},
	{id: "vault", label: "vault", group: "site", hint: "A locked store. The story leans toward chests, records, and a hoard."},
	{id: "backdoor", label: "backdoor", hint: "A second way in."},
	{id: "round", label: "round", hint: "One room is round."},
	{id: "treasure", label: "treasure", hint: "A note mentions a hoard."},
	{id: "dangerous", label: "dangerous", hint: "The current holders are monsters."},
	{id: "secret", label: "secret", hint: "A dotted passage between nearby rooms."},
];

const OPP = {n: "s", e: "w", s: "n", w: "e"};
const LEFT = {n: "w", e: "n", s: "e", w: "s"};
const RIGHT = {n: "e", e: "s", s: "w", w: "n"};

export function normalizeDungeonTags (tags) {
	const list = (Array.isArray(tags) ? tags : []).map(tag => WATER_ALIAS[tag] || String(tag || "")).filter(Boolean);
	const out = [];
	const sizeHits = list.filter(id => TAG_GROUPS.size.includes(id));
	out.push(sizeHits.length ? sizeHits[sizeHits.length - 1] : "medium");
	const kinds = WATER_KINDS.filter(id => list.includes(id));
	if (kinds.length) out.push(...kinds);
	else if (list.includes("dry")) out.push("dry");
	for (const name of ["order", "site"]) {
		const hits = list.filter(id => TAG_GROUPS[name].includes(id));
		if (hits.length) out.push(hits[hits.length - 1]);
	}
	for (const id of TAG_EXTRAS) if (list.includes(id)) out.push(id);
	return out;
}

export function toggleDungeonTag (tags, id) {
	const cur = normalizeDungeonTags(tags);
	if (id === "dry") {
		if (cur.includes("dry")) return normalizeDungeonTags(cur.filter(tag => tag !== "dry"));
		return normalizeDungeonTags(cur.filter(tag => !WATER_KINDS.includes(tag)).concat("dry"));
	}
	if (WATER_KINDS.includes(id)) {
		const base = cur.filter(tag => tag !== "dry" && tag !== id);
		return normalizeDungeonTags(cur.includes(id) ? base : base.concat(id));
	}
	const group = Object.entries(TAG_GROUPS).find(([, list]) => list.includes(id));
	if (!group) {
		const next = cur.includes(id) ? cur.filter(tag => tag !== id) : cur.concat(id);
		return normalizeDungeonTags(next);
	}
	const [name, list] = group;
	const rest = cur.filter(tag => !list.includes(tag));
	if (cur.includes(id)) {
		if (name === "size") return cur;
		return normalizeDungeonTags(rest);
	}
	return normalizeDungeonTags(rest.concat(id));
}

export function randomDungeonTags () {
	const tags = [pick(TAG_GROUPS.size, Math.random)];
	if (Math.random() < 0.75) {
		if (Math.random() < 0.22) tags.push("dry");
		else {
			const kinds = WATER_KINDS.filter(() => Math.random() < 0.45);
			tags.push(...(kinds.length ? kinds : [pick(WATER_KINDS, Math.random)]));
		}
	}
	if (Math.random() < 0.75) tags.push(pick(TAG_GROUPS.order, Math.random));
	if (Math.random() < 0.85) tags.push(pick(TAG_GROUPS.site, Math.random));
	for (const id of TAG_EXTRAS) if (Math.random() < 0.35) tags.push(id);
	return normalizeDungeonTags(tags);
}

export function dungeonTagKey (tags) {
	return normalizeDungeonTags(tags).join(",");
}

export function generateDungeon (seed, options = "medium") {
	const tags = normalizeDungeonTags(typeof options === "string" ? [options] : options?.tags);
	const key = String(seed ?? "");
	const size = tags.find(tag => TAG_GROUPS.size.includes(tag)) || "medium";
	const order = tags.includes("winding") ? "winding" : tags.includes("ordered") ? "ordered" : "";
	const rng = mulberry32(hashSeed(`${key}|${tags.join(",")}`));
	const textRng = mulberry32(hashSeed(`${key}|text|${tags.join(",")}`));
	const target = TARGET[size] || TARGET.medium;
	const rooms = [];
	const doors = [];

	const root = {
		id: 0,
		x: 0,
		y: 0,
		w: 4 + Math.floor(rng() * 2),
		h: 3 + Math.floor(rng() * 2),
		entrance: "s",
		children: 0,
	};
	rooms.push(root);
	doors.push({
		axis: "h",
		x: root.x + Math.floor((root.w - 1) / 2),
		y: root.y + root.h,
		len: 1,
		kind: "entrance",
		out: "s",
		a: 0,
		b: null,
	});
	const reserved = doors.map(approachCell);

	let misses = 0;
	while (properRooms(rooms) < target && misses < target * 12) {
		const parent = pickParent(rooms, rng);
		const added = grow(parent, rooms, doors, rng, order, reserved);
		if (added) misses = 0;
		else misses++;
	}

	addLoops(rooms, doors, rng, order);
	addCorridors(rooms, doors, rng, target, order, reserved);
	const stairs = farthestRoom(rooms, doors);
	if (tags.includes("backdoor")) {
		const dist = distances(rooms, doors);
		const order = rooms.slice().sort((a, b) => dist[b.id] - dist[a.id] || b.id - a.id);
		for (const room of order) {
			if (addBackdoor(room, rooms, doors)) break;
		}
	}
	const numbered = numberRooms(rooms, doors);
	if (tags.includes("round")) markRound(numbered);
	const prose = composeDungeonText(textRng, tags, numbered);
	const secrets = tags.includes("secret") ? secretPassages(textRng, rooms, doors) : [];
	const water = waterSpaces(textRng, tags, rooms, doors);
	const symbols = mapSymbols(textRng, tags, rooms, doors, stairs, secrets);

	return {
		seed: key,
		tags,
		title: prose.title,
		story: prose.story,
		built: prose.built,
		notes: prose.notes,
		secrets,
		water,
		symbols,
		rooms: rooms.map(room => ({
			id: room.id,
			x: room.x,
			y: room.y,
			w: room.w,
			h: room.h,
			n: room.n || null,
			shape: room.shape || "rect",
		})),
		doors,
		stairs,
	};
}

function properRooms (rooms) {
	return rooms.filter(room => room.w > 1 && room.h > 1).length;
}

function grow (parent, rooms, doors, rng, order, reserved) {
	const face = OPP[parent.entrance];
	const left = LEFT[face];
	const right = RIGHT[face];
	const roll = rng();
	let specs = [];
	if (order === "ordered") {
		if (roll < 0.72) specs = symPair(parent, left, right, rng, false);
		else if (roll < 0.88) specs = symPair(parent, left, right, rng, true);
		else specs = oneSide(parent, face, rng);
	} else if (order === "winding") {
		specs = oneSide(parent, roll < 0.8 ? (rng() < 0.5 ? left : right) : face, rng);
	} else if (roll < 0.34) specs = symPair(parent, left, right, rng, false);
	else if (roll < 0.52) specs = symPair(parent, left, right, rng, true);
	else if (roll < 0.7) specs = oneSide(parent, rng() < 0.5 ? left : right, rng);
	else if (roll < 0.86) specs = oneSide(parent, face, rng);
	else specs = [...oneSide(parent, face, rng), ...symPair(parent, left, right, rng, false)];

	let placed = placeSpecs(parent, rooms, specs, reserved);
	if (!placed.length) {
		const side = shuffle([left, right, face], rng)[0];
		placed = placeSpecs(parent, rooms, oneSide(parent, side, rng), reserved);
	}
	let added = 0;
	for (const rect of placed) if (addChild(parent, rect, rooms, doors, reserved)) added++;
	return added;
}

function symPair (parent, left, right, rng, different) {
	const a = rollSize(rng);
	const b = different ? rollSize(rng) : a;
	const alongA = alongOf(left, a);
	const alongB = alongOf(right, b);
	const shifts = shuffle(shiftsFor(parent, left, alongA), rng);
	for (const shift of shifts) {
		const mirror = different ? shiftsFor(parent, right, alongB)[Math.floor(rng() * Math.max(1, shiftsFor(parent, right, alongB).length))] : shift;
		if (mirror == null) continue;
		return [
			{side: left, ...a, shift},
			{side: right, ...b, shift: mirror},
		];
	}
	return [];
}

function oneSide (parent, side, rng) {
	const size = rollSize(rng);
	const along = alongOf(side, size);
	const shifts = shiftsFor(parent, side, along);
	if (!shifts.length) return [];
	return [{side, ...size, shift: shifts[Math.floor(rng() * shifts.length)]}];
}

function placeSpecs (parent, rooms, specs, reserved) {
	const placed = [];
	for (const spec of specs) {
		const rect = tryPlace(parent, rooms, spec, placed, reserved);
		if (rect) placed.push(rect);
	}
	return placed;
}

function tryPlace (parent, rooms, spec, extra, reserved) {
	const rect = rectOn(parent, spec.side, spec.w, spec.h, spec.shift);
	const gap = gapBetween(parent, rect);
	if (!gap) return null;
	for (const other of rooms.concat(extra)) {
		if (other === parent) continue;
		if (tooClose(rect, other)) return null;
	}
	if ((reserved || []).some(cell => tooClose(rect, cell) || tooClose(gap, cell))) return null;
	if (gapBlocked(gap, rooms.concat(extra), new Set([parent.id]))) return null;
	return {...rect, entrance: OPP[spec.side]};
}

function addChild (parent, rect, rooms, doors, reserved) {
	const room = {
		id: rooms.length,
		x: rect.x,
		y: rect.y,
		w: rect.w,
		h: rect.h,
		entrance: rect.entrance,
		children: 0,
	};
	const gap = gapBetween(parent, room);
	rooms.push(room);
	if (!gap || gapBlocked(gap, rooms, new Set([parent.id, room.id])) || (reserved || []).some(cell => tooClose(gap, cell))) {
		rooms.pop();
		return false;
	}
	parent.children++;
	const corridor = {
		id: rooms.length,
		x: gap.x,
		y: gap.y,
		w: gap.w,
		h: gap.h,
		entrance: gap.h === 1 ? "n" : "w",
		children: 0,
	};
	rooms.push(corridor);
	linkDoor(parent, corridor, doors);
	linkDoor(room, corridor, doors);
	return true;
}

function gapBlocked (gap, rooms, allow) {
	return rooms.some(other => {
		if (other.id != null && allow.has(other.id) && other.w > 1 && other.h > 1) return false;
		return overlaps(gap, other) || sharedSpan(gap, other);
	});
}

function linkDoor (a, b, doors) {
	const span = sharedSpan(a, b);
	if (!span) return;
	doors.push({...doorGap(span), kind: "door", a: a.id, b: b.id});
}

function addLoops (rooms, doors, rng, order) {
	const pairs = [];
	for (let i = 0; i < rooms.length; i++) {
		for (let j = i + 1; j < rooms.length; j++) {
			const span = sharedSpan(rooms[i], rooms[j]);
			if (!span || span.len < 2) continue;
			if (doorOnSpan(doors, span)) continue;
			pairs.push({span, a: rooms[i].id, b: rooms[j].id});
		}
	}
	const want = order === "ordered" ? 1 : Math.max(1, Math.round(rooms.length / 6));
	let added = 0;
	for (const pair of shuffle(pairs, rng)) {
		if (added >= want) break;
		if (rng() > 0.65) continue;
		doors.push({...doorGap(pair.span), kind: "door", a: pair.a, b: pair.b});
		added++;
	}
}

function addCorridors (rooms, doors, rng, target, order, reserved) {
	let added = 0;
	const cap = order === "winding" ? 4 : order === "ordered" ? 0 : 2;
	const chance = order === "winding" ? 0.75 : 0.45;
	const pairs = [];
	for (let i = 0; i < rooms.length; i++) {
		for (let j = i + 1; j < rooms.length; j++) {
			const gap = oneCellGap(rooms[i], rooms[j]);
			if (gap) pairs.push(gap);
		}
	}
	for (const gap of shuffle(pairs, rng)) {
		if (added >= cap || rooms.length >= target + cap) break;
		if (rng() > chance) continue;
		if (gapBlocked(gap, rooms, new Set([gap.a, gap.b]))) continue;
		if ((reserved || []).some(cell => tooClose(gap, cell))) continue;
		const room = {
			id: rooms.length,
			x: gap.x,
			y: gap.y,
			w: gap.w,
			h: gap.h,
			entrance: gap.h === 1 ? "n" : "w",
			children: 0,
		};
		rooms.push(room);
		const spanA = sharedSpan(rooms[gap.a], room);
		const spanB = sharedSpan(rooms[gap.b], room);
		if (spanA) doors.push({...doorGap(spanA), kind: "door", a: gap.a, b: room.id});
		if (spanB) doors.push({...doorGap(spanB), kind: "door", a: gap.b, b: room.id});
		added++;
	}
}

function farthestRoom (rooms, doors) {
	const adj = rooms.map(() => []);
	for (const door of doors) {
		if (door.a == null || door.b == null) continue;
		adj[door.a].push(door.b);
		adj[door.b].push(door.a);
	}
	const dist = rooms.map(() => -1);
	const queue = [0];
	dist[0] = 0;
	for (let i = 0; i < queue.length; i++) {
		const id = queue[i];
		for (const next of adj[id]) {
			if (dist[next] >= 0) continue;
			dist[next] = dist[id] + 1;
			queue.push(next);
		}
	}
	let best = 0;
	for (let i = 0; i < rooms.length; i++) {
		if (rooms[i].w * rooms[i].h < 4) continue;
		if (dist[i] > dist[best]) best = i;
	}
	return best;
}

function pickParent (rooms, rng) {
	if (rng() < 0.6) {
		const leaves = rooms.filter(room => room.children === 0);
		if (leaves.length) return leaves[Math.floor(rng() * leaves.length)];
	}
	return rooms[Math.floor(rng() * rooms.length)];
}

function rollSize (rng) {
	const big = rng() < 0.18;
	const span = big ? 3 : 2;
	return {
		w: span + Math.floor(rng() * 3),
		h: span + Math.floor(rng() * 3),
	};
}

function alongOf (side, size) {
	return side === "n" || side === "s" ? size.w : size.h;
}

function shiftsFor (parent, side, along) {
	const edge = side === "n" || side === "s" ? parent.w : parent.h;
	const out = [];
	for (let shift = 1 - along; shift <= edge - 1; shift++) out.push(shift);
	return out;
}

function rectOn (parent, side, w, h, shift) {
	if (side === "n") return {x: parent.x + shift, y: parent.y - h - 1, w, h};
	if (side === "s") return {x: parent.x + shift, y: parent.y + parent.h + 1, w, h};
	if (side === "e") return {x: parent.x + parent.w + 1, y: parent.y + shift, w, h};
	return {x: parent.x - w - 1, y: parent.y + shift, w, h};
}

function gapBetween (a, b) {
	if (a.y + a.h + 1 === b.y || b.y + b.h + 1 === a.y) {
		const y = a.y + a.h + 1 === b.y ? a.y + a.h : b.y + b.h;
		const x0 = Math.max(a.x, b.x);
		const x1 = Math.min(a.x + a.w, b.x + b.w);
		if (x1 - x0 >= 1) return {x: x0 + Math.floor((x1 - x0 - 1) / 2), y, w: 1, h: 1};
	}
	if (a.x + a.w + 1 === b.x || b.x + b.w + 1 === a.x) {
		const x = a.x + a.w + 1 === b.x ? a.x + a.w : b.x + b.w;
		const y0 = Math.max(a.y, b.y);
		const y1 = Math.min(a.y + a.h, b.y + b.h);
		if (y1 - y0 >= 1) return {x, y: y0 + Math.floor((y1 - y0 - 1) / 2), w: 1, h: 1};
	}
	return null;
}

function tooClose (a, b) {
	const sx = separated(a.x, a.x + a.w, b.x, b.x + b.w);
	const sy = separated(a.y, a.y + a.h, b.y, b.y + b.h);
	return !(sx >= 1 || sy >= 1);
}

function separated (a0, a1, b0, b1) {
	if (a1 <= b0) return b0 - a1;
	if (b1 <= a0) return a0 - b1;
	return -1;
}

function overlaps (a, b) {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function sharedSpan (a, b) {
	if (a.y + a.h === b.y || b.y + b.h === a.y) {
		const y = a.y + a.h === b.y ? a.y + a.h : b.y + b.h;
		const x0 = Math.max(a.x, b.x);
		const x1 = Math.min(a.x + a.w, b.x + b.w);
		if (x1 - x0 >= 1) return {axis: "h", x: x0, y, len: x1 - x0};
	}
	if (a.x + a.w === b.x || b.x + b.w === a.x) {
		const x = a.x + a.w === b.x ? a.x + a.w : b.x + b.w;
		const y0 = Math.max(a.y, b.y);
		const y1 = Math.min(a.y + a.h, b.y + b.h);
		if (y1 - y0 >= 1) return {axis: "v", x, y: y0, len: y1 - y0};
	}
	return null;
}

function doorGap (span) {
	const at = Math.floor((span.len - 1) / 2);
	if (span.axis === "h") return {axis: "h", x: span.x + at, y: span.y, len: 1};
	return {axis: "v", x: span.x, y: span.y + at, len: 1};
}

function doorOnSpan (doors, span) {
	return doors.some(door => {
		if (door.axis !== span.axis) return false;
		if (span.axis === "h") return door.y === span.y && door.x >= span.x && door.x < span.x + span.len;
		return door.x === span.x && door.y >= span.y && door.y < span.y + span.len;
	});
}

function oneCellGap (a, b) {
	if (a.x + a.w + 1 === b.x || b.x + b.w + 1 === a.x) {
		const left = a.x + a.w + 1 === b.x ? a : b;
		const y0 = Math.max(a.y, b.y);
		const y1 = Math.min(a.y + a.h, b.y + b.h);
		if (y1 - y0 >= 1) {
			return {x: left.x + left.w, y: y0 + Math.floor((y1 - y0 - 1) / 2), w: 1, h: 1, a: a.id, b: b.id};
		}
	}
	if (a.y + a.h + 1 === b.y || b.y + b.h + 1 === a.y) {
		const top = a.y + a.h + 1 === b.y ? a : b;
		const x0 = Math.max(a.x, b.x);
		const x1 = Math.min(a.x + a.w, b.x + b.w);
		if (x1 - x0 >= 1) {
			return {x: x0 + Math.floor((x1 - x0 - 1) / 2), y: top.y + top.h, w: 1, h: 1, a: a.id, b: b.id};
		}
	}
	return null;
}

function addBackdoor (room, rooms, doors) {
	if (!room) return false;
	for (const side of ["n", "e", "w", "s"]) {
		if (!sideIsOpen(room, side, rooms)) continue;
		const along = side === "n" || side === "s" ? room.w : room.h;
		const at = Math.floor((along - 1) / 2);
		const door = side === "n" || side === "s"
			? {axis: "h", x: room.x + at, y: side === "n" ? room.y : room.y + room.h, len: 1}
			: {axis: "v", x: side === "w" ? room.x : room.x + room.w, y: room.y + at, len: 1};
		doors.push({...door, kind: "backdoor", out: side, a: room.id, b: null});
		return true;
	}
	return false;
}

function sideIsOpen (room, side, rooms) {
	const point = outsidePoint(room, side);
	return !rooms.some(other => other !== room && contains(other, point));
}

function outsidePoint (room, side) {
	if (side === "n") return {x: room.x + room.w / 2, y: room.y - 0.2};
	if (side === "s") return {x: room.x + room.w / 2, y: room.y + room.h + 0.2};
	if (side === "w") return {x: room.x - 0.2, y: room.y + room.h / 2};
	return {x: room.x + room.w + 0.2, y: room.y + room.h / 2};
}

function contains (room, point) {
	return point.x > room.x && point.x < room.x + room.w && point.y > room.y && point.y < room.y + room.h;
}

function numberRooms (rooms, doors) {
	const dist = distances(rooms, doors);
	const numbered = rooms
		.filter(room => room.w > 1 && room.h > 1)
		.sort((a, b) => dist[a.id] - dist[b.id] || a.id - b.id);
	numbered.forEach((room, index) => { room.n = index + 1; });
	return numbered;
}

function distances (rooms, doors) {
	const adj = rooms.map(() => []);
	for (const door of doors) {
		if (door.a == null || door.b == null) continue;
		adj[door.a].push(door.b);
		adj[door.b].push(door.a);
	}
	const dist = rooms.map(() => 0);
	const queue = [0];
	const seen = new Set([0]);
	for (let i = 0; i < queue.length; i++) {
		for (const next of adj[queue[i]] || []) {
			if (seen.has(next)) continue;
			seen.add(next);
			dist[next] = dist[queue[i]] + 1;
			queue.push(next);
		}
	}
	return dist;
}

function markRound (numbered) {
	const pool = numbered.filter(room => room.id !== 0);
	const list = (pool.length ? pool : numbered).slice().sort((a, b) => (b.w * b.h) - (a.w * a.h));
	if (list[0]) list[0].shape = "round";
}

function secretPassages (rng, rooms, doors) {
	const proper = rooms.filter(room => room.w > 1 && room.h > 1);
	const linked = new Set();
	for (const door of doors) {
		if (door.a == null || door.b == null) continue;
		linked.add(`${door.a}:${door.b}`);
		linked.add(`${door.b}:${door.a}`);
	}
	const candidates = [];
	for (let i = 0; i < proper.length; i++) {
		for (let j = i + 1; j < proper.length; j++) {
			const a = proper[i];
			const b = proper[j];
			if (linked.has(`${a.id}:${b.id}`)) continue;
			const dist = Math.hypot((a.x + a.w / 2) - (b.x + b.w / 2), (a.y + a.h / 2) - (b.y + b.h / 2));
			if (dist > 14) continue;
			candidates.push({a: a.id, b: b.id, dist});
		}
	}
	candidates.sort((a, b) => a.dist - b.dist);
	const count = candidates.length ? 1 + (rng() < 0.4 && candidates.length > 1 ? 1 : 0) : 0;
	return candidates.slice(0, count).map(pair => ({a: pair.a, b: pair.b}));
}

function waterSpaces (rng, tags, rooms, doors) {
	const kinds = ["deep", "murky", "shallow", "ichor"].filter(id => tags.includes(id));
	if (!kinds.length) return [];
	const proper = rooms.filter(room => room.w > 1 && room.h > 1 && room.id !== 0);
	const dist = distances(rooms, doors);
	const byFar = proper.slice().sort((a, b) => dist[b.id] - dist[a.id] || a.id - b.id);
	if (!byFar.length) return [];
	const used = new Set();
	const spaces = [];
	const takeRooms = (count) => {
		const picked = [];
		for (const room of byFar) {
			if (picked.length >= count) break;
			if (used.has(room.id)) continue;
			used.add(room.id);
			picked.push(room);
		}
		return picked;
	};
	for (const kind of kinds) {
		if (kind === "shallow" || kind === "ichor") {
			const roomLeft = byFar.length - used.size;
			const count = kind === "ichor" ? 1 : 1 + (rng() < 0.5 && roomLeft > 1 ? 1 : 0);
			for (const room of takeRooms(count)) spaces.push({roomId: room.id, kind, fill: "pool"});
			continue;
		}
		const chosen = takeRooms(Math.min(3, byFar.length));
		const ids = new Set(chosen.map(room => room.id));
		for (const room of chosen) spaces.push({roomId: room.id, kind, fill: "room"});
		for (const door of doors) {
			if (door.a == null || door.b == null) continue;
			const a = rooms[door.a];
			const b = rooms[door.b];
			if (!a || !b) continue;
			const corridor = (a.w === 1 || a.h === 1) ? a : (b.w === 1 || b.h === 1) ? b : null;
			const other = corridor === a ? b : corridor === b ? a : null;
			if (!corridor || !other || !ids.has(other.id) || used.has(corridor.id)) continue;
			used.add(corridor.id);
			spaces.push({roomId: corridor.id, kind, fill: "room"});
		}
	}
	return spaces;
}

function mapSymbols (rng, tags, rooms, doors, stairs, secrets) {
	const symbols = [];
	const used = new Set();
	const proper = rooms.filter(room => room.w > 1 && room.h > 1);
	const stairsRoom = rooms[stairs];
	if (stairsRoom) {
		symbols.push({file: "Stairs1x1_01.png", roomId: stairsRoom.id, u: 0.5, v: 0.32});
		used.add(stairsRoom.id);
	}
	const entrance = (doors || []).find(door => door.kind === "entrance");
	if (entrance) symbols.push(symbolAtDoor(entrance, "Door1x1.png"));
	const take = (file) => {
		const room = proper.find(item => item.id !== 0 && !used.has(item.id)) || proper.find(item => !used.has(item.id));
		if (!room) return;
		used.add(room.id);
		symbols.push({
			file,
			roomId: room.id,
			u: 0.32 + rng() * 0.36,
			v: 0.32 + rng() * 0.36,
		});
	};
	if (tags.includes("temple")) take(rng() < 0.5 ? "Altar1x1.png" : "Statue1x1.png");
	if (tags.includes("tomb")) take(rng() < 0.5 ? "CoffinClosed1x1.png" : "Grave1x1.png");
	if (tags.includes("dwelling")) take(rng() < 0.34 ? "Bed1x1.png" : rng() < 0.5 ? "Fireplace1x1.png" : "TableSquare1x1.png");
	if (tags.includes("treasure")) take("Chest1x1.png");
	if (tags.includes("dangerous")) take(rng() < 0.5 ? "Trap1x1.png" : "PitSquare1x1.png");
	if (tags.some(tag => tag === "shallow" || tag === "deep" || tag === "murky" || tag === "ichor")) {
		take(rng() < 0.5 ? "Fountain1x1.png" : "WellCircle1x1.png");
	}
	for (const secret of secrets) {
		const from = rooms[secret.a];
		const to = rooms[secret.b];
		if (!from || !to) continue;
		symbols.push({file: "DoorSecret1x1.png", ...wallToward(from, to), a: secret.a, b: secret.b});
	}
	return symbols;
}

function approachCell (door) {
	if (door.axis === "h") return {x: door.x, y: door.out === "n" ? door.y - 1 : door.y, w: door.len || 1, h: 1};
	return {x: door.out === "w" ? door.x - 1 : door.x, y: door.y, w: 1, h: door.len || 1};
}

function symbolAtDoor (door, file) {
	return {
		file,
		atX: door.x + (door.axis === "h" ? door.len / 2 : 0),
		atY: door.y + (door.axis === "v" ? door.len / 2 : 0),
	};
}

function wallToward (room, other) {
	const cx = room.x + room.w / 2;
	const cy = room.y + room.h / 2;
	const dx = (other.x + other.w / 2) - cx;
	const dy = (other.y + other.h / 2) - cy;
	let t = Infinity;
	if (dx > 0) t = Math.min(t, (room.x + room.w - cx) / dx);
	else if (dx < 0) t = Math.min(t, (room.x - cx) / dx);
	if (dy > 0) t = Math.min(t, (room.y + room.h - cy) / dy);
	else if (dy < 0) t = Math.min(t, (room.y - cy) / dy);
	if (!Number.isFinite(t)) t = 1;
	return {atX: cx + dx * t, atY: cy + dy * t};
}

function pick (list, rng) {
	return list[Math.floor(rng() * list.length)];
}

function shuffle (list, rng) {
	const out = list.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		const swap = out[i];
		out[i] = out[j];
		out[j] = swap;
	}
	return out;
}

function hashSeed (text) {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function mulberry32 (seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 0x6D2B79F5 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
