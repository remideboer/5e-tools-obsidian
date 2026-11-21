import {
	kingdomDemographics,
	rollCityFactors,
	rollDensityPerKm2,
	settlementDemographics,
} from "./demographics.js";

const DEFAULTS = {
	name: "",
	areaKm2: 1000,
	densityPerKm2: 30,
	ageYears: 200,
	largestFactor: 15,
	secondRatio: 0.5,
	shrink: 0.25,
	townsPerCity: 9,
	settlement: 2500,
	perHectare: 150,
	slackWatch: false,
};

function num (value, fallback) {
	const n = Number(value);
	return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function formatCount (n) {
	if (!Number.isFinite(n) || n <= 0) return "0";
	return Math.round(n).toLocaleString("en");
}

function percent (share) {
	return `${Math.round((Number(share) || 0) * 100)}%`;
}

export function renderDemographics (listEl, readerEl, {session = {}, onSessionChange} = {}) {
	listEl.empty();
	listEl.addClass("fiveetools-demographics");
	readerEl?.empty();
	readerEl?.addClass("fiveetools-demographics-reader");

	const state = {
		name: String(session.name || ""),
		areaKm2: num(session.areaKm2, DEFAULTS.areaKm2),
		densityPerKm2: num(session.densityPerKm2, DEFAULTS.densityPerKm2),
		ageYears: num(session.ageYears, DEFAULTS.ageYears),
		largestFactor: num(session.largestFactor, DEFAULTS.largestFactor),
		secondRatio: num(session.secondRatio, DEFAULTS.secondRatio),
		shrink: num(session.shrink, DEFAULTS.shrink),
		townsPerCity: num(session.townsPerCity, DEFAULTS.townsPerCity),
		settlement: num(session.settlement, DEFAULTS.settlement),
		perHectare: [75, 150, 300].includes(Number(session.perHectare)) ? Number(session.perHectare) : 150,
		slackWatch: session.slackWatch === true,
	};

	const emit = () => onSessionChange?.({...state});

	listEl.createEl("h3", {text: "Kingdom"});
	const name = labeledText(listEl, "Name", state.name, "Kingdom");
	const area = labeledNumber(listEl, "Area (km²)", state.areaKm2);
	const densityWrap = listEl.createDiv({cls: "fiveetools-size__field"});
	densityWrap.createEl("label", {text: "Density (people per km²)"});
	const density = densityWrap.createEl("input", {attr: {type: "number", min: "0", step: "any"}});
	density.value = String(state.densityPerKm2);
	const rollDensity = densityWrap.createEl("button", {
		text: "Roll density",
		cls: "fiveetools-btn fiveetools-demographics__roll",
		attr: {type: "button"},
	});
	const age = labeledNumber(listEl, "Age (years)", state.ageYears);
	const rollCities = listEl.createEl("button", {
		text: "Roll settlements",
		cls: "fiveetools-btn fiveetools-demographics__roll",
		attr: {type: "button"},
	});

	listEl.createEl("h3", {text: "Settlement"});
	const settlement = labeledNumber(listEl, "Population", state.settlement);
	const crowding = labeledSelect(listEl, "Crowding", state.perHectare, [
		["75", "Sparse (75/ha)"],
		["150", "Typical (150/ha)"],
		["300", "Crowded (300/ha)"],
	]);
	const watch = labeledSelect(listEl, "Watch", state.slackWatch ? "slack" : "kept", [
		["kept", "Kept (1 per 150)"],
		["slack", "Slack (half)"],
	]);

	const host = readerEl || listEl;
	const result = host.createDiv({cls: "fiveetools-demographics__result"});

	const read = () => {
		state.name = name.value;
		state.areaKm2 = num(area.value, 0);
		state.densityPerKm2 = num(density.value, 0);
		state.ageYears = num(age.value, 0);
		state.settlement = num(settlement.value, 0);
		state.perHectare = Number(crowding.value) || 150;
		state.slackWatch = watch.value === "slack";
	};

	const paint = () => {
		read();
		emit();
		const kingdom = kingdomDemographics(state);
		const place = settlementDemographics({
			population: state.settlement,
			perHectare: state.perHectare,
			slackWatch: state.slackWatch,
		});
		result.empty();
		const title = state.name.trim() || "This land";
		result.createEl("h3", {text: title});
		result.createEl("p", {text: `${title} covers ${formatCount(kingdom.areaKm2)} km². ${percent(kingdom.arableShare)} (${formatCount(kingdom.arableKm2)} km²) is arable land, and ${percent(1 - kingdom.arableShare)} (${formatCount(kingdom.wildKm2)} km²) is wilderness.`});
		result.createEl("p", {text: `The population is ${formatCount(kingdom.population)}.`});
		if (!kingdom.cities.length) {
			result.createEl("p", {text: "No city reaches 8,000 people. The population lives in smaller settlements."});
		} else if (kingdom.cities.length === 1) {
			result.createEl("p", {text: `The largest city has ${formatCount(kingdom.cities[0])} people. There is 1 city and ${formatCount(kingdom.towns)} towns.`});
		} else {
			result.createEl("p", {text: `The largest city has ${formatCount(kingdom.cities[0])} people, the second ${formatCount(kingdom.cities[1])}. There are ${kingdom.cities.length} cities and ${formatCount(kingdom.towns)} towns.`});
			const list = result.createEl("ol", {cls: "fiveetools-demographics__cities"});
			for (const pop of kingdom.cities) list.createEl("li", {text: formatCount(pop)});
		}
		result.createEl("p", {text: `${formatCount(kingdom.activeCastles)} active castles and ${formatCount(kingdom.ruinedCastles)} ruined. ${formatCount(kingdom.activeSettled)} active and ${formatCount(kingdom.ruinedSettled)} ruined stand in settled land; ${formatCount(kingdom.activeWild)} and ${formatCount(kingdom.ruinedWild)} stand in the wilderness.`});

		result.createEl("h3", {text: "Settlement"});
		result.createEl("p", {text: `A settlement of ${formatCount(place.population)} covers about ${formatCount(place.hectares)} hectares (${place.perHectare} people per hectare).`});
		result.createEl("p", {text: `${formatCount(place.nobles)} noble houses. The watch has ${formatCount(place.guards)} guards. ${formatCount(place.advocates)} advocates. ${formatCount(place.clergy)} clergy, of whom ${formatCount(place.priests)} are priests. ${formatCount(place.worship)} places of worship.`});
		const trades = place.trades.filter(row => Math.round(row.count) >= 1);
		if (trades.length) {
			const columns = result.createDiv({cls: "fiveetools-demographics__trades"});
			for (let i = 0; i < trades.length; i += 10) {
				const table = columns.createEl("table", {cls: "fiveetools-size__table"});
				const head = table.createEl("thead").createEl("tr");
				head.createEl("th", {text: "Trade"});
				head.createEl("th", {text: "Count"});
				const body = table.createEl("tbody");
				for (const row of trades.slice(i, i + 10)) {
					const line = body.createEl("tr");
					line.createEl("td", {text: row.name});
					line.createEl("td", {text: formatCount(row.count)});
				}
			}
		}
		result.createEl("p", {
			cls: "fiveetools-view__meta",
			text: "Figures follow Medieval Demographics Made Easy by S. John Ross.",
		});
	};

	name.addEventListener("input", paint);
	area.addEventListener("input", paint);
	density.addEventListener("input", paint);
	age.addEventListener("input", paint);
	settlement.addEventListener("input", paint);
	crowding.addEventListener("change", paint);
	watch.addEventListener("change", paint);
	rollDensity.addEventListener("click", () => {
		state.densityPerKm2 = rollDensityPerKm2();
		density.value = String(Math.round(state.densityPerKm2 * 10) / 10);
		paint();
	});
	rollCities.addEventListener("click", () => {
		Object.assign(state, rollCityFactors());
		paint();
	});

	paint();
}

function labeledText (parent, label, value, placeholder) {
	const wrap = parent.createDiv({cls: "fiveetools-size__field"});
	wrap.createEl("label", {text: label});
	const input = wrap.createEl("input", {attr: {type: "text", placeholder}});
	input.value = value;
	return input;
}

function labeledNumber (parent, label, value) {
	const wrap = parent.createDiv({cls: "fiveetools-size__field"});
	wrap.createEl("label", {text: label});
	const input = wrap.createEl("input", {attr: {type: "number", min: "0", step: "any"}});
	input.value = String(value);
	return input;
}

function labeledSelect (parent, label, value, options) {
	const wrap = parent.createDiv({cls: "fiveetools-size__field"});
	wrap.createEl("label", {text: label});
	const select = wrap.createEl("select");
	for (const [id, text] of options) {
		select.createEl("option", {text, attr: {value: id}});
	}
	select.value = String(value);
	return select;
}
