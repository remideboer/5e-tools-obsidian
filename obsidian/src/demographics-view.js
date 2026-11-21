import {
	kingdomDemographics,
	rollCityFactors,
	rollDensityPerKm2,
	settlementDemographics,
} from "./demographics.js";
import {loadNameGroups, nameForSpecies, namesReady} from "./name-generate.js";
import {
	GOVERNMENT_CHOICES,
	GOVERNMENTS,
	PROSPERITIES,
	PROSPERITY_CHOICES,
	generateSettlement,
	rngFromSeed,
	rollGovernment,
	rollLocal,
	rollProsperity,
} from "./settlement.js";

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
	placeName: "",
	prosperity: "comfortable",
	government: "",
	seed: 0,
	locals: [],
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

function showJob (job) {
	const text = String(job || "");
	if (!text) return "";
	return text.charAt(0).toUpperCase() + text.slice(1);
}

function freshSeed () {
	return 1 + Math.floor(Math.random() * 0x7fffffff);
}

export function renderDemographics (listEl, readerEl, {session = {}, onSessionChange, plugin} = {}) {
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
		placeName: String(session.placeName || ""),
		prosperity: PROSPERITIES.includes(session.prosperity) ? session.prosperity : DEFAULTS.prosperity,
		government: GOVERNMENTS.includes(session.government) ? session.government : "",
		seed: num(session.seed, 0),
		locals: localList(session),
	};
	if (!state.seed) state.seed = freshSeed();
	if (!state.government) state.government = rollGovernment(state.settlement, rngFromSeed(state.seed));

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
	const placeName = labeledText(listEl, "Place", state.placeName, "Place");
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
	const prosperityField = selectWithRoll(listEl, "Prosperity", state.prosperity, PROSPERITY_CHOICES, "Roll prosperity");
	const governmentField = selectWithRoll(listEl, "Government", state.government, GOVERNMENT_CHOICES, "Roll government");
	const rollTown = listEl.createEl("button", {
		text: "Roll town",
		cls: "fiveetools-btn fiveetools-demographics__roll",
		attr: {type: "button"},
	});

	const host = readerEl || listEl;
	const result = host.createDiv({cls: "fiveetools-demographics__result"});
	let namer = null;
	let popEl = null;
	let pinnedEl = null;
	const useNames = () => {
		namer = (ancestry, gender, used, rng) => nameForSpecies(ancestry, gender, used, rng);
	};
	if (namesReady()) useNames();

	result.addEventListener("click", (evt) => {
		const target = evt.target;
		if (target?.closest?.(".fiveetools-demographics__tip")) return;
		pinnedEl = null;
		popEl?.hide();
	});

	const read = () => {
		state.name = name.value;
		state.areaKm2 = num(area.value, 0);
		state.densityPerKm2 = num(density.value, 0);
		state.ageYears = num(age.value, 0);
		state.settlement = num(settlement.value, 0);
		state.perHectare = Number(crowding.value) || 150;
		state.slackWatch = watch.value === "slack";
		state.placeName = placeName.value;
		state.prosperity = prosperityField.select.value;
		state.government = governmentField.select.value;
	};

	function paint () {
		read();
		emit();
		const scroller = readerEl || listEl;
		const scroll = scroller.scrollTop;
		const kingdom = kingdomDemographics(state);
		const place = settlementDemographics({
			population: state.settlement,
			perHectare: state.perHectare,
			slackWatch: state.slackWatch,
		});
		const town = generateSettlement({
			name: state.placeName,
			population: state.settlement,
			prosperity: state.prosperity,
			government: state.government,
			namer,
		}, rngFromSeed(state.seed));
		result.empty();
		pinnedEl = null;
		popEl = result.createDiv({cls: "fiveetools-demographics__pop"});
		popEl.addEventListener("click", (evt) => evt.stopPropagation());
		popEl.hide();
		const title = state.name.trim() || "This land";
		result.createEl("h3", {text: title});
		result.createEl("p", {text: `${title} covers ${formatCount(kingdom.areaKm2)} km². ${percent(kingdom.arableShare)} (${formatCount(kingdom.arableKm2)} km²) is arable land, and ${percent(1 - kingdom.arableShare)} (${formatCount(kingdom.wildKm2)} km²) is wilderness.`});
		result.createEl("p", {text: `The population is ${formatCount(kingdom.population)}.`});
		if (!kingdom.cities.length) {
			result.createEl("p", {text: "No city reaches 8,000 people. The population lives in smaller settlements."});
		} else if (kingdom.cities.length === 1) {
			const line = result.createEl("p");
			line.appendText("The largest city has ");
			cityButton(line, kingdom.cities[0]);
			line.appendText(` people. There is 1 city and ${formatCount(kingdom.towns)} towns.`);
		} else {
			result.createEl("p", {text: `The largest city has ${formatCount(kingdom.cities[0])} people, the second ${formatCount(kingdom.cities[1])}. There are ${kingdom.cities.length} cities and ${formatCount(kingdom.towns)} towns.`});
			const list = result.createEl("ol", {cls: "fiveetools-demographics__cities"});
			for (const pop of kingdom.cities) {
				const item = list.createEl("li");
				cityButton(item, pop);
			}
		}
		result.createEl("p", {text: `${formatCount(kingdom.activeCastles)} active castles and ${formatCount(kingdom.ruinedCastles)} ruined. ${formatCount(kingdom.activeSettled)} active and ${formatCount(kingdom.ruinedSettled)} ruined stand in settled land; ${formatCount(kingdom.activeWild)} and ${formatCount(kingdom.ruinedWild)} stand in the wilderness.`});

		paintTown(town);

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
			text: "Figures follow Medieval Demographics Made Easy by S. John Ross. The town above is a situation for play: a few faces, not every inhabitant.",
		});
		scroller.scrollTop = scroll;
	}

	function paintTown (town) {
		const sheet = result.createDiv({cls: "fiveetools-demographics__sheet"});
		sheet.createEl("h3", {text: town.name.trim() || "This settlement"});
		sheet.createEl("p", {text: town.situation});
		tip(sheet, town.problem.text, problemLines(town), true);

		const cast = sheet.createEl("table", {cls: "fiveetools-demographics__cast"});
		const head = cast.createEl("thead").createEl("tr");
		head.createEl("th", {text: "Places"});
		const peopleHead = head.createEl("th");
		const peopleLabel = peopleHead.createDiv({cls: "fiveetools-demographics__peoplehead"});
		peopleLabel.createEl("span", {text: "People"});
		const addLocal = peopleLabel.createEl("button", {
			text: "Add local",
			cls: "fiveetools-btn fiveetools-demographics__add",
			attr: {type: "button"},
		});
		addLocal.addEventListener("click", (evt) => {
			evt.preventDefault();
			evt.stopPropagation();
			const person = rollLocal({
				population: state.settlement,
				npcs: town.npcs,
				namer,
			});
			person.id = `local-${state.locals.length}`;
			state.locals.push(person);
			paint();
		});
		head.createEl("th", {text: "Factions"});
		const body = cast.createEl("tbody");
		const people = town.npcs.concat(state.locals);
		const rows = Math.max(town.places.length, people.length, town.factions.length);
		for (let i = 0; i < rows; i++) {
			const line = body.createEl("tr");
			const placeCell = line.createEl("td");
			const personCell = line.createEl("td");
			const factionCell = line.createEl("td");
			const place = town.places[i];
			if (place) tip(placeCell, place.name, placeLines(place, town));
			const person = people[i];
			if (person) tip(personCell, `${person.name}, ${showJob(person.profession)}`, personLines(person, town));
			const faction = town.factions[i];
			if (faction) tip(factionCell, `${faction.name} — ${faction.line}`, factionLines(faction, town));
		}

		sheet.createEl("h4", {text: "Hooks"});
		const hooks = sheet.createEl("ul", {cls: "fiveetools-demographics__list"});
		for (const hook of town.hooks) {
			tip(hooks.createEl("li"), hook.sentence, hookLines(hook, town));
		}

	}

	function cityButton (parent, pop) {
		const btn = parent.createEl("button", {
			text: formatCount(pop),
			cls: "fiveetools-demographics__city",
			attr: {type: "button"},
		});
		btn.addEventListener("click", (evt) => {
			evt.preventDefault();
			state.settlement = Math.max(0, Math.round(pop));
			settlement.value = String(state.settlement);
			state.seed = freshSeed();
			state.locals = [];
			paint();
		});
	}

	function tip (parent, text, lines, block) {
		const el = parent.createEl("button", {
			text,
			cls: block ? "fiveetools-demographics__tip fiveetools-demographics__row" : "fiveetools-demographics__tip",
			attr: {type: "button"},
		});
		el.addEventListener("mouseenter", () => {
			if (pinnedEl && pinnedEl !== el) return;
			openPop(el, lines);
		});
		el.addEventListener("mouseleave", () => {
			if (pinnedEl) return;
			popEl?.hide();
		});
		el.addEventListener("click", (evt) => {
			evt.preventDefault();
			evt.stopPropagation();
			if (pinnedEl === el) {
				pinnedEl = null;
				popEl?.hide();
				return;
			}
			pinnedEl = el;
			openPop(el, lines);
		});
	}

	function openPop (anchor, lines) {
		if (!popEl) return;
		popEl.empty();
		for (const line of lines) {
			if (!line) continue;
			popEl.createEl("p", {text: line});
		}
		popEl.style.pointerEvents = pinnedEl === anchor ? "auto" : "none";
		popEl.show();
		const host = result.getBoundingClientRect();
		const box = anchor.getBoundingClientRect();
		const width = Math.min(320, Math.max(160, host.width - 8));
		popEl.style.width = `${width}px`;
		let left = box.left - host.left;
		if (left + width > host.width) left = Math.max(0, host.width - width);
		popEl.style.left = `${left}px`;
		popEl.style.top = `${box.bottom - host.top + 6}px`;
		const popBox = popEl.getBoundingClientRect();
		const frame = (readerEl || result).getBoundingClientRect();
		if (popBox.bottom > frame.bottom - 8 && box.top - host.top > popBox.height + 8) {
			popEl.style.top = `${Math.max(0, box.top - host.top - popBox.height - 6)}px`;
		}
	}

	name.addEventListener("input", paint);
	area.addEventListener("input", paint);
	density.addEventListener("input", paint);
	age.addEventListener("input", paint);
	placeName.addEventListener("input", paint);
	settlement.addEventListener("input", paint);
	crowding.addEventListener("change", paint);
	watch.addEventListener("change", paint);
	prosperityField.select.addEventListener("change", paint);
	governmentField.select.addEventListener("change", paint);
	rollDensity.addEventListener("click", () => {
		state.densityPerKm2 = rollDensityPerKm2();
		density.value = String(Math.round(state.densityPerKm2 * 10) / 10);
		paint();
	});
	rollCities.addEventListener("click", () => {
		Object.assign(state, rollCityFactors());
		paint();
	});
	prosperityField.roll.addEventListener("click", () => {
		state.prosperity = rollProsperity();
		prosperityField.select.value = state.prosperity;
		paint();
	});
	governmentField.roll.addEventListener("click", () => {
		read();
		state.government = rollGovernment(state.settlement);
		governmentField.select.value = state.government;
		paint();
	});
	rollTown.addEventListener("click", () => {
		read();
		state.seed = freshSeed();
		state.locals = [];
		state.prosperity = rollProsperity();
		state.government = rollGovernment(state.settlement);
		prosperityField.select.value = state.prosperity;
		governmentField.select.value = state.government;
		paint();
	});

	paint();

	if (plugin && !namer) {
		void loadNameGroups(plugin).then((groups) => {
			if (!groups?.length || !host.contains(result)) return;
			useNames();
			paint();
		}).catch(() => {});
	}
}

function localList (session) {
	const rows = Array.isArray(session.locals) ? session.locals : session.local ? [session.local] : [];
	return rows.filter(row => row && typeof row === "object" && row.name);
}

function personLines (person, town) {
	return [
		`${person.ageLabel}, ${person.age}. ${person.ancestry}.`,
		person.alignmentLabel,
		`Wants: ${person.want}`,
		`Fears: ${person.fear}`,
		tieText(person, town),
	];
}

function tieText (person, town) {
	const loyalty = person.loyalty;
	if (!loyalty) return "No tie to the notables.";
	if (loyalty.kind === "faction") {
		const faction = town.factions.find(row => row.id === loyalty.id);
		return faction ? `Loyal to ${faction.name}.` : "No tie to the notables.";
	}
	const npc = town.npcs.find(row => row.id === loyalty.id);
	if (!npc) return "No tie to the notables.";
	return person.role === "local" ? `Tied to ${npc.name}.` : `Loyal to ${npc.name}.`;
}

function placeLines (row, town) {
	const who = town.npcs.filter(npc => npc.placeId === row.id).map(npc => `${npc.name}, ${showJob(npc.profession)}`);
	const hooks = town.hooks.filter(hook => hook.placeId === row.id).map(hook => hook.sentence);
	return [
		showJob(row.job),
		row.detail,
		who.length ? `Here: ${who.join("; ")}.` : "",
		...hooks,
	];
}

function problemLines (town) {
	const beneficiary = town.npcs.find(npc => npc.role === "beneficiary");
	const sufferer = town.npcs.find(npc => npc.role === "sufferer");
	return [
		`Benefits: ${beneficiary.name}, ${showJob(beneficiary.profession)}. ${beneficiary.want}`,
		`Pays: ${sufferer.name}, ${showJob(sufferer.profession)}. ${sufferer.want}`,
		town.problem.ifIgnored,
	];
}

function factionLines (faction, town) {
	const asset = town.places.find(row => row.id === faction.assetPlaceId);
	const opponent = String(faction.opponentId || "").startsWith("faction-")
		? town.factions.find(row => row.id === faction.opponentId)?.name
		: town.npcs.find(npc => npc.id === faction.opponentId)?.name;
	return [
		faction.goal,
		asset ? `Holds ${asset.name}.` : "",
		opponent ? `Against ${opponent}.` : "",
	];
}

function hookLines (hook, town) {
	const asker = town.npcs.find(npc => npc.id === hook.askerId);
	const where = town.places.find(row => row.id === hook.placeId);
	let target = "";
	if (hook.pointsAt?.kind === "faction") target = town.factions.find(row => row.id === hook.pointsAt.id)?.name || "";
	else if (hook.pointsAt?.kind === "npc") target = town.npcs.find(npc => npc.id === hook.pointsAt.id)?.name || "";
	else if (hook.pointsAt?.id) target = town.places.find(row => row.id === hook.pointsAt.id)?.name || "";
	return [
		asker ? `Asked by ${asker.name}.` : "",
		where ? `At ${where.name}.` : "",
		target ? `Points at ${target}.` : "",
		hook.secondClue,
		hook.ifIgnored,
	];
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

function selectWithRoll (parent, label, value, options, rollText) {
	const wrap = parent.createDiv({cls: "fiveetools-size__field"});
	wrap.createEl("label", {text: label});
	const select = wrap.createEl("select");
	for (const [id, text] of options) {
		select.createEl("option", {text, attr: {value: id}});
	}
	select.value = String(value);
	const roll = wrap.createEl("button", {
		text: rollText,
		cls: "fiveetools-btn fiveetools-demographics__roll",
		attr: {type: "button"},
	});
	return {select, roll};
}
