const MOTIFS = ["faith", "burial", "household", "war", "vault", "mine", "prison", "wild"];

const TAG_WEIGHTS = {
	temple: {faith: 5, burial: 2},
	tomb: {burial: 5, faith: 2},
	dwelling: {household: 5},
	mine: {mine: 5},
	prison: {prison: 5},
	vault: {vault: 5},
	treasure: {vault: 4},
	dangerous: {wild: 5, war: 2},
	secret: {prison: 1, vault: 1, burial: 1},
	ichor: {mine: 3},
	backdoor: {war: 1},
};

const WATER = ["shallow", "deep", "murky", "ichor"];
const LINES = [];

function add (slot, id, text, w, extra = {}) {
	LINES.push({
		id: `${slot}.${id}`,
		slot,
		text,
		w: w || {},
		needs: extra.needs || null,
		forbids: extra.forbids || null,
		any: extra.any || null,
		links: extra.links || null,
		built: extra.built,
		label: extra.label || null,
	});
	return `${slot}.${id}`;
}

function motif (name) {
	return {[name]: 4};
}

function broad (n) {
	const w = {};
	for (const name of MOTIFS) w[name] = n;
	return w;
}

const faith = motif("faith");
const burial = motif("burial");
const household = motif("household");
const war = motif("war");
const vault = motif("vault");
const mine = motif("mine");
const prison = motif("prison");
const wild = motif("wild");

add("place", "faith.monastery", "monastery", faith);
add("place", "faith.shrine", "shrine", faith);
add("place", "faith.sanctum", "sanctum", faith);
add("place", "faith.cloister", "cloister", faith);
add("place", "burial.tomb", "tomb", burial);
add("place", "burial.barrow", "barrow", burial, {built: false});
add("place", "burial.ossuary", "ossuary", burial);
add("place", "burial.crypt", "crypt", burial);
add("place", "household.manor", "manor", household);
add("place", "household.lodge", "lodge", household);
add("place", "household.hall", "hall", household);
add("place", "household.warren", "warren", household, {built: false});
add("place", "war.keep", "keep", war);
add("place", "war.garrison", "garrison", war);
add("place", "war.redoubt", "redoubt", war);
add("place", "war.fort", "fort", war);
add("place", "vault.vault", "vault", vault);
add("place", "vault.storehouse", "storehouse", vault);
add("place", "vault.treasury", "treasury", vault);
add("place", "vault.cellar", "cellar", vault);
add("place", "mine.mine", "mine", mine);
add("place", "mine.stope", "stope", mine);
add("place", "mine.pit", "pit", mine);
add("place", "mine.orehall", "ore hall", mine);
add("place", "prison.prison", "prison", prison);
add("place", "prison.gaol", "gaol", prison);
add("place", "prison.lockup", "lockup", prison);
add("place", "prison.oubliette", "oubliette", prison);
add("place", "wild.den", "den", wild, {built: false});
add("place", "wild.burrow", "burrow", wild, {built: false});
add("place", "wild.lair", "lair", wild);
add("place", "wild.nest", "nest", wild);

add("past", "faith.prayer", "a house of prayer for the valley", faith, {
	links: {"label.faith.chapel": 6, "event.faith.neglect": 3},
});
add("past", "faith.novices", "a school for novices", faith, {
	links: {"label.faith.cell": 6},
});
add("past", "faith.pilgrims", "a stop for pilgrims", faith, {
	links: {"label.faith.nave": 6},
});
add("past", "faith.reliquary", "a reliquary kept by sworn wardens", faith, {
	links: {"event.faith.keeper": 8, "label.faith.reliquary": 8},
});
add("past", "burial.line", "the burial place of a noble line", burial, {
	links: {"label.burial.crypt": 6, "event.burial.robbers": 4},
});
add("past", "burial.mausoleum", "a sealed mausoleum", burial, {
	links: {"label.burial.sepulchre": 6},
});
add("past", "burial.war", "a store of bones from a forgotten war", burial, {
	links: {"label.burial.ossuary": 8},
});
add("past", "burial.saint", "the resting place of a local saint", burial, {
	links: {"event.burial.scratched": 8, "label.burial.name": 8},
});
add("past", "household.seat", "the seat of a noble family", household, {
	links: {"label.household.hall": 6, "event.household.died": 4},
});
add("past", "household.hunt", "a hunting seat for the court", household, {
	links: {"label.household.solar": 5},
});
add("past", "household.inn", "an inn on the old highway", household, {
	links: {"event.household.road": 8, "label.household.hall": 4},
});
add("past", "household.kitchen", "a kitchen and solar for a large household", household, {
	links: {"label.household.kitchen": 8, "event.household.fire": 5},
});
add("past", "war.watch", "a post for the road watch", war, {
	links: {"event.war.withdrawn": 8, "label.war.watch": 6},
});
add("past", "war.levy", "a muster place for the valley levy", war, {
	links: {"label.war.barracks": 6},
});
add("past", "war.gate", "a gate that watched the pass", war, {
	links: {"label.war.gate": 8, "event.war.raiders": 4},
});
add("past", "war.company", "quarters for a company that never returned", war, {
	links: {"label.war.barracks": 6, "event.war.mutiny": 5},
});
add("past", "vault.royal", "a royal store for goods under seal", vault, {
	links: {"label.vault.strongroom": 6},
});
add("past", "vault.tax", "an archive of tax rolls", vault, {
	links: {"event.vault.abolished": 8, "label.vault.archive": 8},
});
add("past", "vault.merchant", "a counting house for a merchant line", vault, {
	links: {"label.vault.counting": 8},
});
add("past", "vault.gifts", "a hoard-room for gifts no one was allowed to spend", vault, {
	links: {"label.vault.gift": 6, "event.vault.thieves": 4},
});
add("past", "mine.vein", "a claim that followed a silver vein", mine, {
	links: {"event.mine.pinched": 8, "label.mine.lode": 8},
});
add("past", "mine.quarry", "a quarry camp under the hill", mine, {
	links: {"label.mine.crib": 5},
});
add("past", "mine.forge", "a forge where the ore was broken", mine, {
	links: {"label.mine.forge": 8},
});
add("past", "mine.family", "a shift-house for a family of delvers", mine, {
	links: {"label.mine.foreman": 6, "event.mine.collapse": 4},
});
add("past", "prison.quiet", "a holding for quiet prisoners", prison, {
	links: {"event.prison.gaoler": 8, "label.prison.cell": 8},
});
add("past", "prison.debt", "a house for the town's debtors", prison, {
	links: {"label.prison.hall": 6},
});
add("past", "prison.oath", "a place where oath-breakers were forgotten", prison, {
	links: {"label.prison.oubliette": 6, "event.prison.neglect": 4},
});
add("past", "prison.road", "a pen for captives taken on the road", prison, {
	links: {"label.prison.yard": 5, "event.prison.lifted": 4},
});
add("past", "wild.hollow", "a hollow cut into the hill by something large", wild, {
	links: {"label.wild.den": 8, "event.wild.hunters": 4},
});
add("past", "wild.tunnels", "a thicket of tunnels the hunters would not enter", wild, {
	links: {"label.wild.run": 6},
});
add("past", "wild.larder", "a larder for a beast that dragged its kills inside", wild, {
	links: {"label.wild.larder": 8},
});
add("past", "wild.scrape", "a scrape that was never a human hall", wild, {
	links: {"label.wild.nest": 6, "event.wild.winter": 4},
});

add("event", "faith.neglect", "Years of neglect left the roof open over the altar.", faith);
add("event", "faith.keeper", "The last keeper died, and no one was sent to take the keys.", faith);
add("event", "faith.raiders", "Raiders broke the doors on a feast day, and the order never returned.", faith);
add("event", "faith.fire", "A fire in the vestry drove the wardens out, and no one rebuilt.", faith);
add("event", "burial.scratched", "The last name was scratched out, and the family stopped coming.", burial);
add("event", "burial.watch", "The grave watch was withdrawn, and the hill was left off the road.", burial);
add("event", "burial.robbers", "Robbers broke the seals, and the heirs would not pay to close them.", burial);
add("event", "burial.neglect", "Neglect left the coffins unattended, and the lamps went out.", burial);
add("event", "household.died", "The family died out, and the servants walked away with the keys.", household);
add("event", "household.fire", "A fire in the kitchen drove the household into the night.", household);
add("event", "household.road", "The road moved, and the inn was left with an empty yard.", household);
add("event", "household.neglect", "Years of neglect opened the roof, and the hall was abandoned.", household);
add("event", "war.withdrawn", "The watch was withdrawn, and nobody was sent to replace it.", war);
add("event", "war.raiders", "Raiders broke the gate, and the survivors never came back.", war);
add("event", "war.mutiny", "The company mutinied and left the stores burning.", war);
add("event", "war.siege", "A siege outlasted the stores, and the garrison left the hill.", war);
add("event", "vault.fled", "The clerks fled with the books, and the doors were never barred again.", vault);
add("event", "vault.thieves", "Thieves took what they could carry, and the rest was left in the dark.", vault);
add("event", "vault.abolished", "The tax was abolished, and the archive was simply locked.", vault);
add("event", "vault.neglect", "Neglect rusted the locks, and the count stopped.", vault);
add("event", "mine.pinched", "The vein pinched out, and the delvers left their tools.", mine);
add("event", "mine.collapse", "A collapse on the lower stair buried the last shift.", mine);
add("event", "mine.air", "Bad air drove the miners out, and the claim was abandoned.", mine);
add("event", "mine.neglect", "The timbers were left unreplaced, and the workings were condemned.", mine);
add("event", "prison.gaoler", "The last gaoler died, and the cells were left unlocked.", prison);
add("event", "prison.fire", "A fire in the stores drove the keepers out, and the prisoners with them.", prison);
add("event", "prison.lifted", "The sentences were lifted, and no one stayed to lock the door.", prison);
add("event", "prison.neglect", "Neglect ate the bolts, and the record of who was held here was lost.", prison);
add("event", "wild.hunters", "The hunters stopped coming, and the hollow was left to the dark.", wild);
add("event", "wild.winter", "A harder winter killed the pack, and nothing of their size returned.", wild);
add("event", "wild.slain", "The beast was slain at the mouth, and the hill was shunned.", wild);
add("event", "wild.neglect", "Years of neglect let the roof fall, and only animals use the path.", wild);

add("event", "water.dyke", "Neglect of the dykes let the water in, and no one bailed it out.", broad(2), {
	any: ["shallow", "murky", "deep"],
});
add("event", "water.springs", "The springs rose and were never drained again.", broad(2), {
	any: ["shallow", "murky"],
});
add("event", "water.river", "The river took the lower stairs, and they were left that way.", broad(2), {
	needs: ["deep"],
});
add("event", "water.under", "The lower halls went under and were left that way.", broad(2), {
	needs: ["deep"],
});
add("event", "water.wells", "The wells failed, and the household left rather than haul water.", broad(2), {
	needs: ["dry"],
	forbids: WATER,
});
add("event", "water.drought", "Drought emptied the cisterns, and the watch was never restored.", broad(2), {
	needs: ["dry"],
	forbids: WATER,
});
add("event", "water.ichor", "A vein of ichor broke through the floor and was never sealed.", {mine: 4, faith: 2, burial: 2, wild: 2}, {
	needs: ["ichor"],
});
add("event", "water.fluid", "The pool of yellow fluid was left when the miners fled.", {mine: 4, wild: 2, vault: 2}, {
	needs: ["ichor"],
});

add("present", "faith.shrine", "a shrine that a few stubborn souls still tend", faith);
add("present", "faith.cult", "a meeting place for a cult that will not give it up", faith);
add("present", "faith.pilgrims", "a shelter for pilgrims who no longer trust the road", faith);
add("present", "faith.offerings", "a quiet place where offerings are left and no one is seen", faith);
add("present", "burial.tended", "a tomb that is still tended once a year and avoided the rest", burial);
add("present", "burial.robbers", "a nest of grave-robbers who work by lamp", burial);
add("present", "burial.walk", "a place the dead are said to walk, and the living do not stay", burial);
add("present", "burial.bone", "a bone-house used by whoever needs a locked door", burial);
add("present", "household.squatters", "a camp for squatters who bar the inner doors at night", household);
add("present", "household.passing", "a shelter used by whoever is passing and no one else", household);
add("present", "household.captain", "a bolt-hole for an exiled captain and a hungry crew", household);
add("present", "household.beds", "a ruined lodging where a few still take a bed and ask no names", household);
add("present", "war.deserters", "a camp for deserters who keep a watch of their own", war);
add("present", "war.killing", "a lair, the old halls used as a killing floor", war);
add("present", "war.bandits", "a muster point for bandits who like a wall at their back", war);
add("present", "war.last", "a post abandoned by the crown and held by whoever arrived last", war);
add("present", "vault.cache", "a cache where thieves hide what they cannot spend", vault);
add("present", "vault.hoard", "a hoard, the old chests put back to work", vault);
add("present", "vault.picked", "a store still picked over by people who know the side door", vault);
add("present", "vault.locked", "a locked room everyone agrees not to open", vault);
add("present", "mine.secret", "a claim worked at night by people who sell the ore before dawn", mine);
add("present", "mine.den", "a den for things that like the dark the delvers left", mine);
add("present", "mine.shelter", "a shelter for delvers who ran out of road", mine);
add("present", "mine.empty", "a set of empty workings, visited only when someone is desperate", mine);
add("present", "prison.lockup", "a lockup still used by people who do not ask the town", prison);
add("present", "prison.ransom", "a den where captives are kept for ransom", prison);
add("present", "prison.shelter", "a shelter for those the road will not have", prison);
add("present", "prison.empty", "empty cells, the bolts drawn and the names forgotten", prison);
add("present", "wild.beasts", "a den for beasts that do not leave", wild);
add("present", "wild.hunt", "a hunting ground for things that drag their food inside", wild);
add("present", "wild.floor", "a lair, the old rooms used as a killing floor", wild);
add("present", "wild.nest", "a nest, and the path to it is no longer walked by day", wild);

add("where", "any.valley", "in a forgotten valley", {});
add("where", "any.road", "beyond the old road", {});
add("where", "any.hill", "under a barren hill", {});
add("where", "any.path", "at the end of a path no one mends", {});
add("where", "dry.desert", "deep in the desert", {}, {needs: ["dry"], forbids: WATER});
add("where", "dry.salt", "on a salt flat", {}, {needs: ["dry"], forbids: WATER});
add("where", "dry.dunes", "among dead dunes", {}, {needs: ["dry"], forbids: WATER});
add("where", "dry.wells", "where the wells gave out", {}, {needs: ["dry"], forbids: WATER});
add("where", "shallow.marsh", "in a drowning marsh", {}, {needs: ["shallow"]});
add("where", "shallow.lake", "beside a black lake", {}, {needs: ["shallow"]});
add("where", "shallow.rain", "under constant rain", {}, {needs: ["shallow"]});
add("where", "shallow.ground", "where the ground never dries", {}, {needs: ["shallow"]});
add("where", "deep.line", "below the waterline", {}, {needs: ["deep"]});
add("where", "deep.fold", "in a sunken fold of the land", {}, {needs: ["deep"]});
add("where", "deep.river", "where the river took the valley", {}, {needs: ["deep"]});
add("where", "deep.halls", "in halls the flood did not leave", {}, {needs: ["deep"]});
add("where", "murky.marsh", "in a green-grey marsh", {}, {needs: ["murky"]});
add("where", "murky.thick", "where the water is too thick to see the bottom", {}, {needs: ["murky"]});
add("where", "murky.pool", "beside a pool that does not reflect the sky", {}, {needs: ["murky"]});
add("where", "murky.mist", "under a mist that smells of rot", {}, {needs: ["murky"]});
add("where", "ichor.cleft", "in a cleft that smells of metal", {}, {needs: ["ichor"]});
add("where", "ichor.vein", "beneath a vein of yellow stone", {}, {needs: ["ichor"]});
add("where", "ichor.sweat", "where the rock sweats a fluid that is not water", {}, {needs: ["ichor"]});
add("where", "ichor.seep", "over a seep the delvers would not name", {}, {needs: ["ichor"]});

add("titleAdj", "faith.silent", "Silent", faith);
add("titleAdj", "faith.pale", "Pale", faith);
add("titleAdj", "burial.silent", "Silent", burial);
add("titleAdj", "burial.black", "Black", burial);
add("titleAdj", "household.broken", "Broken", household);
add("titleAdj", "household.hollow", "Hollow", household);
add("titleAdj", "war.shattered", "Shattered", war);
add("titleAdj", "war.red", "Red", war);
add("titleAdj", "vault.gilded", "Gilded", vault);
add("titleAdj", "vault.locked", "Locked", vault);
add("titleAdj", "mine.raw", "Raw", mine);
add("titleAdj", "mine.dark", "Dark", mine);
add("titleAdj", "prison.grim", "Grim", prison);
add("titleAdj", "prison.quiet", "Quiet", prison);
add("titleAdj", "wild.hollow", "Hollow", wild);
add("titleAdj", "wild.black", "Black", wild);
add("titleAdj", "water.sunken", "Sunken", {}, {any: ["shallow", "deep", "murky"]});

add("titleName", "faith.bell", "Quiet Bell", faith);
add("titleName", "faith.star", "Low Star", faith);
add("titleName", "burial.lantern", "Grave Lantern", burial);
add("titleName", "burial.psalm", "Bone Psalm", burial);
add("titleName", "household.hearth", "Open Hearth", household);
add("titleName", "household.ash", "Ash Hand", household);
add("titleName", "war.gate", "Dread Gate", war);
add("titleName", "war.arch", "Cinder Arch", war);
add("titleName", "vault.crown", "Salt Crown", vault);
add("titleName", "vault.measure", "Locked Measure", vault);
add("titleName", "mine.thorn", "Iron Thorn", mine);
add("titleName", "mine.cart", "Deep Cart", mine);
add("titleName", "prison.bolt", "Cold Bolt", prison);
add("titleName", "prison.key", "Last Key", prison);
add("titleName", "wild.stair", "Wolf Stair", wild);
add("titleName", "wild.den", "Black Den", wild);

function room (motifName, slug, text) {
	const id = add("label", `${motifName}.${slug}`, text, motif(motifName));
	return id;
}

function note (labelId, slug, text, extra) {
	add("note", slug, text, {}, {label: labelId, ...(extra || {})});
}

const chapel = room("faith", "chapel", "Chapel");
note(chapel, "faith.chapel.icons", "Faded icons watch from a sealed niche.");
note(chapel, "faith.chapel.altar", "A cracked altar still holds a cold offering.");
const reliquary = room("faith", "reliquary", "Reliquary");
note(reliquary, "faith.reliquary.case", "The case is empty, and the velvet is cut.");
note(reliquary, "faith.reliquary.seal", "A warden's seal is pressed into the lead.");
const vestry = room("faith", "vestry", "Vestry");
note(vestry, "faith.vestry.robes", "Robes have gone to mould on their pegs.");
note(vestry, "faith.vestry.basin", "A basin holds dust where the water stood.");
const cell = room("faith", "cell", "Prayer cell");
note(cell, "faith.cell.bed", "A narrow bed, and a mark on the wall for each day.");
note(cell, "faith.cell.beads", "Prayer beads are spilled across the step.");
const nave = room("faith", "nave", "Nave");
note(nave, "faith.nave.benches", "The benches face a wall where a figure was pried away.");
note(nave, "faith.nave.candles", "Candle stumps line a groove in the floor.");
const wellCourt = room("faith", "well", "Well court");
note(wellCourt, "faith.well.lid", "The shaft is covered with a warped lid.");
note(wellCourt, "faith.well.buckets", "Buckets stand in a row, and every one is empty.");

const crypt = room("burial", "crypt", "Crypt");
note(crypt, "burial.crypt.open", "A stone coffin has been pried open from the side.");
note(crypt, "burial.crypt.lid", "The lid is intact and far too clean.");
const ossuary = room("burial", "ossuary", "Ossuary");
note(ossuary, "burial.ossuary.dust", "Bone dust coats a shelf of funeral jars.");
note(ossuary, "burial.ossuary.skulls", "Skulls are stacked with the faces turned in.");
const bier = room("burial", "bier", "Bier room");
note(bier, "burial.bier.stand", "The stand is empty, and the cloth is folded square.");
note(bier, "burial.bier.wax", "Wax has pooled under a lamp that will not light.");
const nameHall = room("burial", "name", "Name hall");
note(nameHall, "burial.name.scratched", "A carved name has been scratched out.");
note(nameHall, "burial.name.paint", "The later names are only painted, and they flake.");
const niche = room("burial", "niche", "Offering niche");
note(niche, "burial.niche.salt", "Bowls of salt have hardened to the stone.");
note(niche, "burial.niche.coin", "A coin sits in a dish, green and stuck fast.");
const sepulchre = room("burial", "sepulchre", "Sepulchre");
note(sepulchre, "burial.sepulchre.bar", "The inner door is barred from this side.");
note(sepulchre, "burial.sepulchre.stems", "What was left here is only stems.");

const hall = room("household", "hall", "Hall");
note(hall, "household.hall.table", "The high table is set for people who did not eat.");
note(hall, "household.hall.soot", "Soot stains the ceiling above a dead hearth.");
const kitchen = room("household", "kitchen", "Kitchen");
note(kitchen, "household.kitchen.spit", "The spit is down, and the pans are nested.");
note(kitchen, "household.kitchen.ash", "The ash is still sweet, as if the fire were recent.");
const solar = room("household", "solar", "Solar");
note(solar, "household.solar.shutter", "A shutter hangs on one hinge over a bare bed.");
note(solar, "household.solar.needle", "Thread and a broken needle sit on the sill.");
const pantry = room("household", "pantry", "Pantry");
note(pantry, "household.pantry.sacks", "Old sacks have split and gone to dust.");
note(pantry, "household.pantry.jars", "Jars are labeled in a hand that stopped mid-word.");
const bed = room("household", "bed", "Bedchamber");
note(bed, "household.bed.mattress", "The mattress is cut open and the stuffing pulled out.");
note(bed, "household.bed.shoe", "One small shoe is under the frame.");
const stable = room("household", "stable", "Stable cellar");
note(stable, "household.stable.tack", "Tack moulds on a peg, and the straw is black.");
note(stable, "household.stable.wire", "A harness is mended with wire.");

const barracks = room("war", "barracks", "Barracks");
note(barracks, "war.barracks.bunks", "The bunks are stripped, and one spear is left in the rack.");
note(barracks, "war.barracks.names", "Names are cut into the post beside the door.");
const armory = room("war", "armory", "Armory");
note(armory, "war.armory.shield", "The racks are empty except for a cracked shield.");
note(armory, "war.armory.oil", "Oil has dried in the bottom of a barrel.");
const gate = room("war", "gate", "Gate room");
note(gate, "war.gate.bar", "The bar is down on the inside, and the wood is splintered.");
note(gate, "war.gate.horn", "A horn hangs where the watch could reach it.");
const watch = room("war", "watch", "Watch post");
note(watch, "war.watch.slit", "The slit looks over a road that has since moved.");
note(watch, "war.watch.tally", "A tally of days is scratched into the sill, and then it stops.");
const mess = room("war", "mess", "Mess");
note(mess, "war.mess.trenchers", "Trenchers are stacked as if the meal were still coming.");
note(mess, "war.mess.die", "A die sits in a spill of old wax.");
const mapRoom = room("war", "map", "Map room");
note(mapRoom, "war.map.nailed", "A map is nailed up, and the ink has run at the edges.");
note(mapRoom, "war.map.pins", "Pins mark a pass that is no longer used.");

const strongroom = room("vault", "strongroom", "Strongroom");
note(strongroom, "vault.strongroom.lock", "The lock is smashed, and the shelves are bare.");
note(strongroom, "vault.strongroom.chest", "One chest is chained to the floor and still shut.");
const counting = room("vault", "counting", "Counting room");
note(counting, "vault.counting.slate", "Tallies cover a slate that was wiped in a hurry.");
note(counting, "vault.counting.crack", "A few coins glitter in the crack under the bench.");
const archive = room("vault", "archive", "Archive");
note(archive, "vault.archive.pegs", "The books are gone, and the pegs are still labeled.");
note(archive, "vault.archive.scroll", "A scroll case is crushed under a fallen board.");
const grain = room("vault", "grain", "Grain vault");
note(grain, "vault.grain.bins", "The bins are empty, and the mice have been and gone.");
note(grain, "vault.grain.measure", "A measure hangs on a nail beside the chute.");
const chests = room("vault", "chests", "Chest hall");
note(chests, "vault.chests.row", "Chests stand in a row, and only the last is locked.");
note(chests, "vault.chests.wax", "Broken seals are swept into a corner.");
const gift = room("vault", "gift", "Gift vault");
note(gift, "vault.gift.tags", "Tags with names are tied on, and then crossed out.");
note(gift, "vault.gift.bundle", "A wrapped bundle has been opened and tied again.");

const lode = room("mine", "lode", "Lode");
note(lode, "mine.lode.stripe", "The vein is a dark stripe, and the tools are still in it.");
note(lode, "mine.lode.chisel", "Chisel marks stop halfway across the face.");
const winze = room("mine", "winze", "Winze");
note(winze, "mine.winze.ladder", "A ladder drops into a hole that smells of dust.");
note(winze, "mine.winze.rung", "The rung third from the top is newer than the rest.");
const crib = room("mine", "crib", "Crib room");
note(crib, "mine.crib.bunks", "Bunks are cut into the rock, and the blankets are still folded.");
note(crib, "mine.crib.lamp", "A lamp hangs on a peg, and the oil is gone.");
const ore = room("mine", "ore", "Ore store");
note(ore, "mine.ore.sacks", "Sacks of broken rock are stacked and then forgotten.");
note(ore, "mine.ore.scale", "A scale sits level, with nothing in either pan.");
const forge = room("mine", "forge", "Forge");
note(forge, "mine.forge.hearth", "The hearth is cold, and the bellows are split.");
note(forge, "mine.forge.tongs", "A half-drawn bar is still in the tongs.");
const foreman = room("mine", "foreman", "Foreman's room");
note(foreman, "mine.foreman.board", "The tally board ends on a day with no total.");
note(foreman, "mine.foreman.key", "The key to the lift hangs on a nail.");

const gaolCell = room("prison", "cell", "Cell");
note(gaolCell, "prison.cell.bolt", "The bolt is shot, and the pallet is still dented.");
note(gaolCell, "prison.cell.marks", "Marks for days run out of wall before the corner.");
const gaolHall = room("prison", "hall", "Gaol hall");
note(gaolHall, "prison.hall.bench", "A bench faces the doors, worn smooth in the middle.");
note(gaolHall, "prison.hall.keys", "The keys are gone from the hook by the lamp.");
const boltRoom = room("prison", "bolt", "Bolt room");
note(boltRoom, "prison.bolt.bars", "Spare bars and locks are hung in sizes.");
note(boltRoom, "prison.bolt.sawn", "One bolt is sawn through, and the cut is still bright.");
const yard = room("prison", "yard", "Yard");
note(yard, "prison.yard.grate", "The sky is a grate, and the gravel is packed hard.");
note(yard, "prison.yard.ring", "A ring in the wall has rope worn smooth against it.");
const keeper = room("prison", "keeper", "Keeper's room");
note(keeper, "prison.keeper.list", "A cot, a desk, and a list of names with lines through them.");
note(keeper, "prison.keeper.ink", "The ink has dried in the pot.");
const oubliette = room("prison", "oubliette", "Oubliette");
note(oubliette, "prison.oubliette.lid", "The lid in the floor is barred, and something has scratched underneath.");
note(oubliette, "prison.oubliette.basket", "A basket and a rope are the only way down.");

const den = room("wild", "den", "Den");
note(den, "wild.den.earth", "The floor is packed earth and scattered bone.");
note(den, "wild.den.claw", "Claw marks score the stone around a dark stain.");
const larder = room("wild", "larder", "Larder");
note(larder, "wild.larder.dragged", "Something was dragged here and only partly eaten.");
note(larder, "wild.larder.smell", "The smell is old and still sweet.");
const nest = room("wild", "nest", "Nest");
note(nest, "wild.nest.bedding", "Bedding is piled from cloth, straw, and hair.");
note(nest, "wild.nest.shell", "Shell is crushed in the middle of the pile.");
const scratch = room("wild", "scratch", "Scratching hall");
note(scratch, "wild.scratch.raked", "The walls are raked at the height of a large shoulder.");
note(scratch, "wild.scratch.warning", "A warning is scratched low, by a smaller hand.");
const bones = room("wild", "bones", "Bone pile");
note(bones, "wild.bones.sorted", "The bones are sorted, the long ones to one side.");
note(bones, "wild.bones.skull", "A skull that is not a person's sits on top.");
const run = room("wild", "run", "Dark run");
note(run, "wild.run.smooth", "The passage is rubbed smooth at elbow height.");
note(run, "wild.run.tracks", "Tracks come in and do not go out.");

const cistern = add("label", "water.cistern", "Cistern", {}, {any: ["shallow", "deep", "murky"]});
note(cistern, "water.cistern.ankle", "Black water stands over the floor to the ankle.");
note(cistern, "water.cistern.iron", "The stones sweat, and the air tastes of iron.");
const drain = add("label", "water.drain", "Drain", {}, {any: ["shallow", "deep", "murky"]});
note(drain, "water.drain.moss", "Moss hides a drain that still gurgles.");
note(drain, "water.drain.wrong", "The channel was cut to lead water out, and it runs the wrong way.");
const pool = add("label", "water.pool", "Pool", {}, {any: ["shallow", "deep", "murky"]});
note(pool, "water.pool.low", "Water has no edge but the low place in the floor.");
note(pool, "water.pool.step", "It is clear enough to show the step beneath.");
const seep = add("label", "water.seep", "Seep", {}, {needs: ["ichor"]});
note(seep, "water.seep.pool", "A yellow-green pool eats at the flagstones.");
note(seep, "water.seep.still", "The fluid smells of metal and does not ripple.");

function motifScores (tags) {
	const scores = {};
	for (const tag of tags) {
		const weights = TAG_WEIGHTS[tag];
		if (!weights) continue;
		for (const [name, n] of Object.entries(weights)) {
			scores[name] = (scores[name] || 0) + n;
		}
	}
	return scores;
}

function motifPeak (scores) {
	let peak = 0;
	for (const n of Object.values(scores)) if (n > peak) peak = n;
	return peak;
}

function weightOf (line, scores, linkBonus, tags) {
	if (line.needs && line.needs.some(tag => !tags.includes(tag))) return 0;
	if (line.any && !line.any.some(tag => tags.includes(tag))) return 0;
	if (line.forbids && line.forbids.some(tag => tags.includes(tag))) return 0;
	const motifs = Object.keys(line.w);
	let dot = 0;
	for (const name of motifs) dot += line.w[name] * (scores[name] || 0);
	if (motifs.length && motifPeak(scores) >= 2) {
		const open = motifs.some(name => (scores[name] || 0) >= 2 && line.w[name] > 0);
		if (!open) return 0;
	}
	let weight = 1 + dot + (linkBonus.get(line.id) || 0);
	if ((line.needs && line.needs.length) || (line.any && line.any.length)) weight += 4;
	return weight > 0 ? weight : 0;
}

function pickWeighted (lines, rng, scores, linkBonus, tags) {
	if (!lines.length) return null;
	const weights = lines.map(line => weightOf(line, scores, linkBonus, tags));
	const total = weights.reduce((sum, n) => sum + n, 0);
	const roll = rng();
	if (total <= 0) return lines[Math.floor(roll * lines.length)];
	let cursor = roll * total;
	for (let i = 0; i < lines.length; i++) {
		cursor -= weights[i];
		if (cursor < 0) return lines[i];
	}
	return lines[lines.length - 1];
}

function carry (line, scores, linkBonus) {
	if (!line) return;
	for (const [name, n] of Object.entries(line.w)) {
		scores[name] = (scores[name] || 0) + n / 2;
	}
	if (!line.links) return;
	for (const [id, bonus] of Object.entries(line.links)) {
		linkBonus.set(id, (linkBonus.get(id) || 0) + bonus);
	}
}

function take (slot, rng, tags, scores, linkBonus) {
	const line = pickWeighted(LINES.filter(item => item.slot === slot), rng, scores, linkBonus, tags);
	carry(line, scores, linkBonus);
	return line;
}

function composeNotes (rng, tags, rooms, scores, linkBonus) {
	const source = (rooms || [])
		.filter(room => room.n)
		.sort((a, b) => (b.w * b.h) - (a.w * a.h) || a.n - b.n);
	const used = new Set();
	const notes = [];
	for (const room of source) {
		const labels = LINES.filter(line => line.slot === "label" && !used.has(line.id));
		if (!labels.length) break;
		const label = pickWeighted(labels, rng, scores, linkBonus, tags);
		if (!label) break;
		used.add(label.id);
		carry(label, scores, linkBonus);
		const bound = LINES.filter(line => line.slot === "note" && line.label === label.id);
		const noteLine = bound.length ? pickWeighted(bound, rng, scores, linkBonus, tags) : null;
		notes.push({
			roomId: room.id,
			n: room.n,
			label: label.text,
			text: noteLine ? `${label.text}. ${noteLine.text}` : label.text,
		});
	}
	notes.sort((a, b) => (a.n || 0) - (b.n || 0));
	return notes;
}

export function composeDungeonText (rng, tags, rooms) {
	const scores = motifScores(tags);
	const linkBonus = new Map();
	const place = take("place", rng, tags, scores, linkBonus);
	const past = take("past", rng, tags, scores, linkBonus);
	const event = take("event", rng, tags, scores, linkBonus);
	const current = take("present", rng, tags, scores, linkBonus);
	const where = take("where", rng, tags, scores, linkBonus);
	const adj = take("titleAdj", rng, tags, scores, linkBonus);
	const name = take("titleName", rng, tags, scores, linkBonus);
	const titlePlace = place.text.replace(/(^|\s)\w/g, letter => letter.toUpperCase());
	return {
		title: `${adj.text} ${titlePlace} of ${name.text}`,
		story: `The ${place.text}, ${where.text}, was once ${past.text}. ${event.text} It is now ${current.text}.`,
		built: place.built !== false,
		notes: composeNotes(rng, tags, rooms, scores, linkBonus),
	};
}
