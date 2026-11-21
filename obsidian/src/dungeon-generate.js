const TARGET = {small: 8, medium: 14, large: 22};

const TAG_GROUPS = {
	size: ["small", "medium", "large"],
	water: ["dry", "wet", "flooded"],
	order: ["ordered", "winding"],
	site: ["temple", "tomb", "dwelling"],
};
const TAG_EXTRAS = ["backdoor", "round", "treasure", "dangerous"];

export const DUNGEON_TAGS = [
	{id: "small", label: "small", group: "size", hint: "About eight rooms."},
	{id: "medium", label: "medium", group: "size", hint: "About fourteen rooms."},
	{id: "large", label: "large", group: "size", hint: "About twenty-two rooms."},
	{id: "dry", label: "dry", group: "water", hint: "A dry, barren setting."},
	{id: "wet", label: "wet", group: "water", hint: "Marsh, rain, or standing water."},
	{id: "flooded", label: "flooded", group: "water", hint: "The place sits under the waterline."},
	{id: "ordered", label: "ordered", group: "order", hint: "Fewer side passages."},
	{id: "winding", label: "winding", group: "order", hint: "More corridors."},
	{id: "temple", label: "temple", group: "site", hint: "A shrine or monastery."},
	{id: "tomb", label: "tomb", group: "site", hint: "A burial place."},
	{id: "dwelling", label: "dwelling", group: "site", hint: "Someone once lived here."},
	{id: "backdoor", label: "backdoor", hint: "A second way in."},
	{id: "round", label: "round", hint: "One room is round."},
	{id: "treasure", label: "treasure", hint: "A note mentions a hoard."},
	{id: "dangerous", label: "dangerous", hint: "The current holders are monsters."},
];

const PLACES = {
	temple: ["monastery", "shrine", "sanctum", "cloister"],
	tomb: ["tomb", "barrow", "ossuary", "crypt"],
	dwelling: ["manor", "lodge", "hall", "warren"],
	any: ["vault", "hold", "keep", "cellar"],
};
const TITLE_ADJ = ["Shattered", "Sunken", "Silent", "Gilded", "Hollow", "Red", "Black", "Lost", "Broken", "Pale"];
const TITLE_NAME = ["Dread Gate", "Ash Hand", "Iron Thorn", "Quiet Bell", "Wolf Stair", "Salt Crown", "Night Well", "Cinder Arch", "Grave Lantern", "Low Star"];
const WHERE = {
	dry: ["deep in the desert", "on a salt flat", "among dead dunes"],
	wet: ["in a drowning marsh", "beside a black lake", "under constant rain"],
	flooded: ["below the waterline", "in a sunken fold of the land", "where the river took the valley"],
	any: ["in a forgotten valley", "beyond the old road", "under a barren hill"],
};
const PAST_ROLES = {
	temple: [
		"a house of prayer for the valley",
		"a school for novices",
		"a stop for pilgrims",
		"a reliquary kept by sworn wardens",
	],
	tomb: [
		"the burial place of a noble line",
		"a sealed mausoleum",
		"an ossuary for a forgotten war",
		"the resting place of a local saint",
	],
	dwelling: [
		"the seat of a noble family",
		"a hunting lodge for the court",
		"a garrison for the road watch",
		"an inn on the old highway",
	],
	any: [
		"a royal storehouse",
		"a prison for quiet prisoners",
		"an archive of tax rolls",
		"a waystation for couriers",
	],
};
const EVENTS = {
	any: [
		"Years of neglect left the roof open and the doors unbarred.",
		"The watch was withdrawn, and nobody was sent to replace it.",
		"The last keeper died, and the place was simply abandoned.",
		"The road moved, and the halls were left off every map.",
		"Raiders broke the gate, and the survivors never came back.",
		"A fire in the stores drove everyone out, and no one rebuilt.",
	],
	wet: [
		"The springs rose and were never drained again.",
		"A flood broke the lower doors, and the keepers walked away.",
		"Neglect of the dykes let the water in, and no one bailed it out.",
	],
	flooded: [
		"The river took the valley, and the household did not return.",
		"The lower stairs went under and were left that way.",
	],
	dry: [
		"The wells failed, and the household left rather than haul water.",
		"Drought emptied the cisterns, and the watch was never restored.",
	],
};
const CURRENT_USES = {
	any: [
		"a camp for squatters who bar the inner doors at night",
		"a meeting place for a cult that will not give it up",
		"a bolt-hole for an exiled captain and a hungry crew",
		"a shelter used by whoever is passing and no one else",
	],
	dangerous: [
		"a den for a nest of ogres",
		"a hunting ground for beasts that do not leave",
		"a lair, the old halls used as a killing floor",
	],
	treasure: [
		"a cache where thieves hide what they cannot spend",
		"a hoard, the old chests put back to work",
	],
};
const NOTES = {
	temple: [
		"A cracked altar still holds a cold offering.",
		"Faded icons watch from a sealed niche.",
		"Prayer beads are scattered across the step.",
	],
	tomb: [
		"A stone coffin has been pried open from the side.",
		"Bone dust coats a shelf of funeral jars.",
		"A carved name has been scratched out.",
	],
	wet: [
		"Black water covers the floor to the ankle.",
		"Moss hides a drain that still gurgles.",
		"The walls sweat, and the air tastes of iron.",
	],
	treasure: [
		"A locked chest sits under a fallen beam.",
		"Coins glitter around a broken pedestal.",
		"A strongbox is chained to the flagstones.",
	],
	dangerous: [
		"Claw marks score the stone around a dark stain.",
		"A warning is scratched low on the wall.",
		"Something has been dragged toward the dark.",
	],
	plain: [
		"Empty shelves line one wall.",
		"A cold draft rises from a crack in the floor.",
		"Soot stains the ceiling above a dead hearth.",
		"A bench is worn smooth in the middle.",
		"Old sacks have split and gone to dust.",
	],
};

const OPP = {n: "s", e: "w", s: "n", w: "e"};
const LEFT = {n: "w", e: "n", s: "e", w: "s"};
const RIGHT = {n: "e", e: "s", s: "w", w: "n"};

export function normalizeDungeonTags (tags) {
	const list = (Array.isArray(tags) ? tags : []).map(tag => String(tag || "")).filter(Boolean);
	const out = [];
	for (const group of Object.values(TAG_GROUPS)) {
		const hits = list.filter(id => group.includes(id));
		if (hits.length) out.push(hits[hits.length - 1]);
	}
	if (!out.some(id => TAG_GROUPS.size.includes(id))) out.unshift("medium");
	for (const id of TAG_EXTRAS) if (list.includes(id)) out.push(id);
	return out;
}

export function toggleDungeonTag (tags, id) {
	const cur = normalizeDungeonTags(tags);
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
	if (Math.random() < 0.75) tags.push(pick(TAG_GROUPS.water, Math.random));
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

	let misses = 0;
	while (properRooms(rooms) < target && misses < target * 12) {
		const parent = pickParent(rooms, rng);
		const added = grow(parent, rooms, doors, rng, order);
		if (added) misses = 0;
		else misses++;
	}

	addLoops(rooms, doors, rng, order);
	addCorridors(rooms, doors, rng, target, order);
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
	const prose = proseFor(textRng, tags);
	const notes = roomNotes(textRng, tags, numbered);

	return {
		seed: key,
		tags,
		title: prose.title,
		story: prose.story,
		built: prose.built,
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
		notes,
	};
}

function properRooms (rooms) {
	return rooms.filter(room => room.w > 1 && room.h > 1).length;
}

function grow (parent, rooms, doors, rng, order) {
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

	let placed = placeSpecs(parent, rooms, specs);
	if (!placed.length) {
		const side = shuffle([left, right, face], rng)[0];
		placed = placeSpecs(parent, rooms, oneSide(parent, side, rng));
	}
	let added = 0;
	for (const rect of placed) if (addChild(parent, rect, rooms, doors)) added++;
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

function placeSpecs (parent, rooms, specs) {
	const placed = [];
	for (const spec of specs) {
		const rect = tryPlace(parent, rooms, spec, placed);
		if (rect) placed.push(rect);
	}
	return placed;
}

function tryPlace (parent, rooms, spec, extra) {
	const rect = rectOn(parent, spec.side, spec.w, spec.h, spec.shift);
	const gap = gapBetween(parent, rect);
	if (!gap) return null;
	for (const other of rooms.concat(extra)) {
		if (other === parent) continue;
		if (tooClose(rect, other)) return null;
	}
	if (gapBlocked(gap, rooms.concat(extra), new Set([parent.id]))) return null;
	return {...rect, entrance: OPP[spec.side]};
}

function addChild (parent, rect, rooms, doors) {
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
	if (!gap || gapBlocked(gap, rooms, new Set([parent.id, room.id]))) {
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

function addCorridors (rooms, doors, rng, target, order) {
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

function proseFor (rng, tags) {
	const site = tags.find(tag => TAG_GROUPS.site.includes(tag));
	const water = tags.find(tag => TAG_GROUPS.water.includes(tag));
	const place = pick(PLACES[site] || PLACES.any, rng);
	const where = pick(WHERE[water] || WHERE.any, rng);
	const past = pick(PAST_ROLES[site] || PAST_ROLES.any, rng);
	const event = pick([...(EVENTS[water] || []), ...EVENTS.any], rng);
	const currentPool = tags.includes("dangerous")
		? CURRENT_USES.dangerous
		: tags.includes("treasure")
			? [...CURRENT_USES.treasure, ...CURRENT_USES.any]
			: CURRENT_USES.any;
	const current = pick(currentPool, rng);
	const titlePlace = place.charAt(0).toUpperCase() + place.slice(1);
	return {
		title: `${pick(TITLE_ADJ, rng)} ${titlePlace} of ${pick(TITLE_NAME, rng)}`,
		story: `The ${place}, ${where}, was once ${past}. ${event} It is now ${current}.`,
		built: place !== "barrow" && place !== "warren",
	};
}

function roomNotes (rng, tags, numbered) {
	const pool = numbered.filter(room => room.id !== 0);
	const source = (pool.length ? pool : numbered).slice(0, 5);
	return source.map((room, index) => ({
		roomId: room.id,
		n: room.n,
		text: noteText(rng, tags, index),
	}));
}

function noteText (rng, tags, index) {
	const pools = [];
	if (tags.includes("temple")) pools.push(NOTES.temple);
	if (tags.includes("tomb")) pools.push(NOTES.tomb);
	if (tags.includes("wet") || tags.includes("flooded")) pools.push(NOTES.wet);
	if (tags.includes("treasure")) pools.push(NOTES.treasure);
	if (tags.includes("dangerous")) pools.push(NOTES.dangerous);
	pools.push(NOTES.plain);
	return pick(pools[index % pools.length], rng);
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
