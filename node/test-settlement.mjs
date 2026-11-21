import assert from "node:assert/strict";
import {
	ANCESTRY_YEARS,
	GOVERNMENTS,
	PROSPERITIES,
	generateSettlement,
	rngFromSeed,
	rollGovernment,
	rollLocal,
	rollProsperity,
} from "../obsidian/src/settlement.js";

function namer (ancestry, gender, used, rng) {
	const text = `${ancestry}-${gender}-${Math.floor(rng() * 997)}`;
	used.add(text);
	return text;
}

function town (extra, seed = 1) {
	return generateSettlement({
		name: "Millhaven",
		population: 800,
		prosperity: "modest",
		government: "reeve",
		namer,
		...extra,
	}, rngFromSeed(seed));
}

function assertShape (place) {
	assert.ok(place.situation.length > 10);
	assert.ok(place.problem.text);
	assert.ok(place.places.length >= 2 && place.places.length <= 6);
	assert.ok(place.places.some(row => row.meeting));
	assert.ok(place.places.some(row => row.seat));
	assert.ok(place.npcs.length >= 4 && place.npcs.length <= 7);
	for (const role of ["office", "greeter", "beneficiary", "sufferer"]) {
		assert.equal(place.npcs.filter(npc => npc.role === role).length, 1);
	}
	assert.equal(place.npcs.filter(npc => npc.role === "faction").length, place.factions.length);
	const beneficiary = place.npcs.find(npc => npc.role === "beneficiary");
	const sufferer = place.npcs.find(npc => npc.role === "sufferer");
	assert.equal(beneficiary.stance, "continue");
	assert.equal(sufferer.stance, "stop");
	assert.notEqual(beneficiary.want, sufferer.want);
	assert.equal(beneficiary.want, place.problem.benefitWant);
	assert.equal(sufferer.want, place.problem.sufferWant);
	const meet = place.places.find(row => row.meeting);
	assert.ok(place.hooks.length >= 3 && place.hooks.length <= 5);
	assert.ok(place.hooks.some(hook => hook.placeId === meet.id));
	assert.ok(place.hooks.some(hook => hook.pointsAt.kind === "npc" && hook.pointsAt.id === beneficiary.id));
	if (place.factions.length) {
		assert.ok(place.hooks.some(hook => hook.pointsAt.kind === "faction" || hook.factionId));
	}
	for (const hook of place.hooks) {
		assert.ok(place.npcs.some(npc => npc.id === hook.askerId), hook.sentence);
		assert.ok(place.places.some(row => row.id === hook.placeId), hook.sentence);
		assert.ok(hook.secondClue.length > 8);
		assert.ok(hook.ifIgnored.length > 8);
		if (hook.pointsAt.kind === "npc") assert.ok(place.npcs.some(npc => npc.id === hook.pointsAt.id));
		if (hook.pointsAt.kind === "faction") assert.ok(place.factions.some(row => row.id === hook.pointsAt.id));
	}
	for (const npc of place.npcs) {
		const span = ANCESTRY_YEARS[npc.ancestry][npc.ageBand];
		assert.ok(npc.age >= span[0] && npc.age <= span[1], `${npc.ancestry} ${npc.ageBand} ${npc.age}`);
		assert.ok(!["Gith", "Lizardfolk", "Dragonborn"].includes(npc.ancestry));
		assert.ok(npc.loyalty);
		if (npc.loyalty.kind === "npc") {
			assert.notEqual(npc.loyalty.id, npc.id);
			assert.ok(place.npcs.some(row => row.id === npc.loyalty.id));
		} else {
			assert.ok(place.factions.some(row => row.id === npc.loyalty.id));
		}
	}
	for (const faction of place.factions) {
		const opponentNpc = place.npcs.some(npc => npc.id === faction.opponentId);
		const opponentFaction = place.factions.some(row => row.id === faction.opponentId);
		assert.ok(opponentNpc || opponentFaction);
		assert.ok(place.places.some(row => row.id === faction.assetPlaceId));
		assert.ok(["allied", "tolerated", "opposed"].includes(faction.standingRuler));
		assert.ok(["loved", "ignored", "feared"].includes(faction.standingFolk));
	}
}

let sawCrime = false;
for (const prosperity of PROSPERITIES) {
	for (const government of GOVERNMENTS) {
		const place = town({population: 1500, prosperity, government}, 4);
		assertShape(place);
		if (place.problem.crime) {
			sawCrime = true;
			const beneficiary = place.npcs.find(npc => npc.role === "beneficiary");
			assert.ok(["CN", "CE", "NE", "LE"].includes(beneficiary.alignment), place.problem.id);
		}
	}
}
assert.equal(sawCrime, true);

const sizes = [
	[40, "thorp"],
	[80, "hamlet"],
	[400, "village"],
	[1000, "town"],
	[6000, "city"],
	[25000, "metropolis"],
];
for (const [population, size] of sizes) {
	assert.equal(town({population, prosperity: "modest", government: "council"}).size, size);
}

function factions (population, prosperity) {
	return town({population, prosperity, government: "council"}).factions.length;
}
assert.equal(factions(40, "rich"), 0);
assert.equal(factions(79, "wealthy"), 0);
assert.equal(factions(80, "modest"), 0);
assert.equal(factions(80, "wealthy"), 1);
assert.equal(factions(199, "comfortable"), 0);
assert.equal(factions(200, "comfortable"), 1);
assert.equal(factions(200, "rich"), 2);
assert.equal(factions(1999, "modest"), 1);
assert.equal(factions(2000, "modest"), 2);
assert.equal(factions(2000, "wealthy"), 3);
assert.equal(factions(7999, "modest"), 2);
assert.equal(factions(8000, "modest"), 3);
assert.equal(factions(8000, "rich"), 3);

assert.equal(town({population: 40, prosperity: "modest", government: "elder"}).hooks.length, 3);
assert.equal(town({population: 500, prosperity: "modest", government: "reeve"}).hooks.length, 4);
assert.equal(town({population: 5000, prosperity: "modest", government: "council"}).hooks.length, 4);
assert.equal(town({population: 6000, prosperity: "modest", government: "council"}).hooks.length, 5);

const namesOf = (government) => town({
	population: 2500,
	prosperity: "comfortable",
	government,
}, 42).npcs.map(npc => npc.name);
assert.deepEqual(namesOf("council"), namesOf("tyrant"));
assert.deepEqual(namesOf("council"), namesOf("temple"));
assert.deepEqual(namesOf("council"), namesOf("magocracy"));

const agesOf = (government) => town({
	population: 2500,
	prosperity: "comfortable",
	government,
}, 42).npcs.map(npc => npc.age);
assert.deepEqual(agesOf("council"), agesOf("tyrant"));

const sameInput = {population: 2500, prosperity: "wealthy", government: "guild"};
assert.deepEqual(town(sameInput, 9), town(sameInput, 9));

const named = town({name: "Millhaven", population: 800, prosperity: "struggling", government: "reeve"}, 3);
assert.match(named.situation, /^Millhaven is a struggling village under a reeve\./);
const unnamed = town({name: "  ", population: 100, prosperity: "modest", government: "elder"}, 3);
assert.match(unnamed.situation, /^This settlement is a modest hamlet under an elder\./);

const wealthyVillage = town({population: 400, prosperity: "wealthy", government: "elder"}, 1);
const poorVillage = town({population: 400, prosperity: "struggling", government: "elder"}, 1);
assert.ok(wealthyVillage.places.some(place => place.trade === "Magic-shops"));
assert.equal(poorVillage.places.some(place => place.trade === "Magic-shops"), false);
const shared = Math.min(wealthyVillage.npcs.length, poorVillage.npcs.length);
assert.deepEqual(
	wealthyVillage.npcs.slice(0, shared).map(npc => npc.name),
	poorVillage.npcs.slice(0, shared).map(npc => npc.name),
);

const city = town({population: 40000, prosperity: "rich", government: "noble"}, 2);
assert.ok(city.places.length <= 6);
assert.equal(city.factions.length, 3);

assert.equal(ANCESTRY_YEARS.Elf.elder[0] >= 551, true);
assert.equal(ANCESTRY_YEARS.Human.young[0] >= 16, true);
assert.equal(ANCESTRY_YEARS["Half-orc"].elder[1] <= 75, true);

for (const seed of [1, 2, 3, 4, 5, 8, 13, 21]) {
	const temple = town({population: 1200, prosperity: "comfortable", government: "temple"}, seed);
	assert.ok(["LG", "LN", "NG"].includes(temple.npcs.find(npc => npc.role === "office").alignment));
	const tyrant = town({population: 1200, prosperity: "comfortable", government: "tyrant"}, seed);
	assert.ok(["LE", "NE", "LN"].includes(tyrant.npcs.find(npc => npc.role === "office").alignment));
}

assert.equal(rollGovernment(40, () => 0), "elder");
assert.equal(rollGovernment(40, () => 0.999), "council");
assert.equal(rollGovernment(50000, () => 0), "noble");
assert.equal(rollGovernment(50000, () => 0.999), "tyrant");
assert.equal(rollProsperity(() => 0), "struggling");
assert.ok(PROSPERITIES.includes(rollProsperity(() => 0.5)));

assert.equal(rngFromSeed(1)(), rngFromSeed(1)());
assert.notEqual(rngFromSeed(1)(), rngFromSeed(2)());

let farmers = 0;
let cobblers = 0;
for (let i = 0; i < 200; i++) {
	const local = rollLocal({population: 400, namer}, rngFromSeed(1000 + i));
	if (local.profession === "farmer") farmers += 1;
	if (local.profession === "cobbler") cobblers += 1;
	const span = ANCESTRY_YEARS[local.ancestry][local.ageBand];
	assert.ok(local.age >= span[0] && local.age <= span[1]);
	assert.ok(local.name);
}
assert.ok(farmers > cobblers);
assert.ok(farmers > 50);

let calls = 0;
const rare = rollLocal({population: 500}, () => {
	calls += 1;
	return calls === 1 ? 0.999 : 0;
});
assert.equal(rare.ancestry, "Lizardfolk");

const linked = rollLocal({population: 400, npcs: named.npcs, namer}, rngFromSeed(3));
if (linked.loyalty) assert.ok(named.npcs.some(npc => npc.id === linked.loyalty.id));

console.log("settlement ok");
