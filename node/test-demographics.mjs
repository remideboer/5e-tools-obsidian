import assert from "node:assert/strict";
import {
	KM2_PER_SQ_MI,
	kingdomDemographics,
	settlementDemographics,
} from "../obsidian/src/demographics.js";

const areaSqMi = 88700;
const densitySqMi = 75;
const population = areaSqMi * densitySqMi;
const kingdom = kingdomDemographics({
	areaKm2: areaSqMi * KM2_PER_SQ_MI,
	densityPerKm2: densitySqMi / KM2_PER_SQ_MI,
	ageYears: 500,
});

assert.ok(Math.abs(kingdom.population - population) < 1);
assert.ok(Math.abs(kingdom.cities[0] - Math.sqrt(population) * 15) < 1);
assert.equal(kingdom.cities.length, 5);
assert.ok(Math.abs(kingdom.cities[1] - kingdom.cities[0] * 0.5) < 1);
assert.ok(Math.abs(kingdom.cities[2] - kingdom.cities[1] * 0.75) < 1);
assert.equal(kingdom.towns, 45);

const arableSqMi = population / 180;
assert.ok(Math.abs(kingdom.arableKm2 / KM2_PER_SQ_MI - arableSqMi) < 0.01);
assert.ok(Math.abs(kingdom.arableShare - arableSqMi / areaSqMi) < 0.0001);
assert.ok(Math.abs(kingdom.wildKm2 + kingdom.arableKm2 - kingdom.areaKm2) < 0.01);

assert.ok(Math.abs(kingdom.activeCastles - population / 50000) < 0.01);
assert.ok(Math.abs(kingdom.ruinedCastles - (population / 5000000) * Math.sqrt(500)) < 0.01);
assert.ok(Math.abs(kingdom.activeSettled - kingdom.activeCastles * 0.75) < 0.01);
assert.ok(Math.abs(kingdom.activeWild - kingdom.activeCastles * 0.25) < 0.01);

const city = settlementDemographics({population: 10000, perHectare: 150});
assert.ok(Math.abs(city.hectares - 10000 / 150) < 0.01);
assert.ok(Math.abs(city.trades.find(row => row.name === "Inns").count - 5) < 0.001);

const village = settlementDemographics({population: 400});
assert.ok(Math.abs(village.trades.find(row => row.name === "Inns").count - 0.2) < 0.001);
assert.ok(Math.abs(village.trades.find(row => row.name === "Taverns").count - 1) < 0.001);
assert.ok(Math.abs(village.guards - 400 / 150) < 0.001);
assert.ok(Math.abs(settlementDemographics({population: 400, slackWatch: true}).guards - 400 / 300) < 0.001);

console.log("demographics ok");
