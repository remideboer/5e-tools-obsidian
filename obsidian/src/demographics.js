/** 1 square mile. The article's ratios stay in that unit; the screen speaks km². */
export const KM2_PER_SQ_MI = 2.589988110336;

const PEOPLE_PER_SQ_MI_FARMLAND = 180;
const CITY_FLOOR = 8000;

/** People one km² of cultivated land can feed, including roads and villages. */
export const PEOPLE_PER_KM2_FARMLAND = PEOPLE_PER_SQ_MI_FARMLAND / KM2_PER_SQ_MI;

/** Support value: people it takes to keep one of that business. */
export const TRADES = [
	["Shoemakers", 150],
	["Furriers", 250],
	["Maidservants", 250],
	["Tailors", 250],
	["Barbers", 350],
	["Doctors", 350],
	["Jewelers", 400],
	["Taverns", 400],
	["Old-clothes", 400],
	["Pastrycooks", 500],
	["Masons", 500],
	["Carpenters", 550],
	["Weavers", 600],
	["Chandlers", 700],
	["Mercers", 700],
	["Coopers", 700],
	["Bakers", 800],
	["Watercarriers", 850],
	["Scabbardmakers", 850],
	["Wine-sellers", 900],
	["Hatmakers", 950],
	["Saddlers", 1000],
	["Chicken butchers", 1000],
	["Pursemakers", 1100],
	["Butchers", 1200],
	["Fishmongers", 1200],
	["Beer-sellers", 1400],
	["Buckle makers", 1400],
	["Plasterers", 1400],
	["Spice merchants", 1400],
	["Blacksmiths", 1500],
	["Painters", 1500],
	["Licensed doctors", 1700],
	["Roofers", 1800],
	["Locksmiths", 1900],
	["Bathers", 1900],
	["Ropemakers", 1900],
	["Inns", 2000],
	["Tanners", 2000],
	["Copyists", 2000],
	["Sculptors", 2000],
	["Rugmakers", 2000],
	["Harness-makers", 2000],
	["Bleachers", 2100],
	["Hay merchants", 2300],
	["Cutlers", 2300],
	["Glovemakers", 2400],
	["Woodsellers", 2400],
	["Woodcarvers", 2400],
	["Magic-shops", 2800],
	["Bookbinders", 3000],
	["Illuminators", 3900],
	["Booksellers", 6300],
];

function nonNeg (value) {
	const n = Number(value);
	return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function die (rng, sides) {
	return 1 + Math.floor(rng() * sides);
}

function dice (rng, count, sides) {
	let sum = 0;
	for (let i = 0; i < count; i++) sum += die(rng, sides);
	return sum;
}

/** 6d4×5 people per square mile, returned as people per km². */
export function rollDensityPerKm2 (rng = Math.random) {
	return (dice(rng, 6, 4) * 5) / KM2_PER_SQ_MI;
}

/** City-size dice. Averages are 15, 50%, 25% smaller, and 9 towns per city. */
export function rollCityFactors (rng = Math.random) {
	return {
		largestFactor: dice(rng, 2, 4) + 10,
		secondRatio: dice(rng, 2, 4) * 0.1,
		shrink: dice(rng, 2, 4) * 0.05,
		townsPerCity: dice(rng, 2, 8),
	};
}

function cityPopulations (population, largestFactor, secondRatio, shrink) {
	const largest = Math.sqrt(population) * largestFactor;
	if (!(largest >= CITY_FLOOR)) return [];
	const cities = [largest];
	let prev = largest * secondRatio;
	if (!(prev >= CITY_FLOOR)) return cities;
	cities.push(prev);
	const keep = 1 - shrink;
	if (!(keep > 0 && keep < 1)) return cities;
	while (cities.length < 100) {
		const next = prev * keep;
		if (!(next >= CITY_FLOOR)) break;
		cities.push(next);
		prev = next;
	}
	return cities;
}

export function kingdomDemographics ({
	areaKm2 = 0,
	densityPerKm2 = 0,
	ageYears = 0,
	largestFactor = 15,
	secondRatio = 0.5,
	shrink = 0.25,
	townsPerCity = 9,
} = {}) {
	const area = nonNeg(areaKm2);
	const density = nonNeg(densityPerKm2);
	const age = nonNeg(ageYears);
	const population = area * density;
	const arableKm2 = Math.min(area, population / PEOPLE_PER_KM2_FARMLAND);
	const wildKm2 = Math.max(0, area - arableKm2);
	const cities = cityPopulations(population, nonNeg(largestFactor), nonNeg(secondRatio), nonNeg(shrink));
	const activeCastles = population / 50000;
	const ruinedCastles = (population / 5000000) * Math.sqrt(age);
	return {
		areaKm2: area,
		densityPerKm2: density,
		ageYears: age,
		population,
		arableKm2,
		wildKm2,
		arableShare: area ? arableKm2 / area : 0,
		cities,
		towns: cities.length * nonNeg(townsPerCity),
		activeCastles,
		ruinedCastles,
		activeSettled: activeCastles * 0.75,
		activeWild: activeCastles * 0.25,
		ruinedSettled: ruinedCastles * 0.75,
		ruinedWild: ruinedCastles * 0.25,
	};
}

export function settlementDemographics ({
	population = 0,
	perHectare = 150,
	slackWatch = false,
} = {}) {
	const pop = nonNeg(population);
	const density = nonNeg(perHectare) || 150;
	return {
		population: pop,
		perHectare: density,
		hectares: pop / density,
		nobles: pop / 200,
		guards: pop / (slackWatch ? 300 : 150),
		advocates: pop / 650,
		clergy: pop / 40,
		priests: (pop / 40) / 27.5,
		worship: pop / 400,
		trades: TRADES.map(([name, support]) => ({
			name,
			support,
			count: pop / support,
		})),
	};
}
