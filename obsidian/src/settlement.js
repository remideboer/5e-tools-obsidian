import {settlementDemographics} from "./demographics.js";

/** Draw order is fixed: seven people, then flavor, then the problem, then factions and roles. Names stay put when only government changes. */
const CAST_SIZE = 7;
const FLAVOR = 18;

export const PROSPERITIES = ["struggling", "modest", "comfortable", "wealthy", "rich"];

export const GOVERNMENTS = ["elder", "reeve", "council", "manor", "temple", "guild", "noble", "magocracy", "tyrant"];

const PROSPERITY_LABEL = {
	struggling: "Struggling",
	modest: "Modest",
	comfortable: "Comfortable",
	wealthy: "Wealthy",
	rich: "Rich",
};

const GOVERNMENT_LABEL = {
	elder: "Elder",
	reeve: "Reeve",
	council: "Council",
	manor: "Manor",
	temple: "Temple",
	guild: "Guild",
	noble: "Noble house",
	magocracy: "Magocracy",
	tyrant: "Tyrant",
};

const GOVERNMENT_PHRASE = {
	elder: "an elder",
	reeve: "a reeve",
	council: "a council",
	manor: "a resident lord",
	temple: "a temple",
	guild: "a guild",
	noble: "a noble house",
	magocracy: "a magocracy",
	tyrant: "a tyrant",
};

const OFFICE_JOB = {
	elder: "elder",
	reeve: "reeve",
	council: "speaker",
	manor: "lord",
	temple: "high priest",
	guild: "guildmaster",
	noble: "noble",
	magocracy: "archmage",
	tyrant: "tyrant",
};

const SEAT_NAME = {
	elder: "The elder's hall",
	reeve: "The reeve's court",
	council: "The council hall",
	manor: "The manor",
	temple: "The temple",
	guild: "The guildhall",
	noble: "The noble house",
	magocracy: "The tower",
	tyrant: "The keep",
};

export const PROSPERITY_CHOICES = PROSPERITIES.map(id => [id, PROSPERITY_LABEL[id]]);
export const GOVERNMENT_CHOICES = GOVERNMENTS.map(id => [id, GOVERNMENT_LABEL[id]]);

const GOVERNMENT_WEIGHTS = {
	thorp: [["elder", 50], ["reeve", 30], ["temple", 15], ["council", 5]],
	hamlet: [["elder", 30], ["reeve", 35], ["temple", 20], ["council", 10], ["manor", 5]],
	village: [["reeve", 25], ["elder", 15], ["council", 20], ["manor", 20], ["temple", 15], ["guild", 5]],
	town: [["council", 25], ["reeve", 15], ["manor", 15], ["guild", 20], ["temple", 10], ["noble", 5], ["magocracy", 5], ["tyrant", 5]],
	city: [["council", 20], ["guild", 20], ["noble", 20], ["temple", 10], ["magocracy", 10], ["tyrant", 10], ["manor", 10]],
	metropolis: [["noble", 25], ["guild", 25], ["council", 15], ["magocracy", 15], ["temple", 10], ["tyrant", 10]],
};

const PROSPERITY_WEIGHTS = [
	["struggling", 2],
	["modest", 3],
	["comfortable", 4],
	["wealthy", 3],
	["rich", 2],
];

const CAST_ANCESTRY = [
	["Human", 70],
	["Dwarf", 8],
	["Elf", 6],
	["Halfling", 6],
	["Gnome", 3],
	["Half-orc", 3],
	["Half-elf", 2],
	["Tiefling", 2],
];

const STREET_ANCESTRY = [
	["Human", 58],
	["Dwarf", 8],
	["Elf", 6],
	["Halfling", 6],
	["Gnome", 3],
	["Half-orc", 3],
	["Half-elf", 2],
	["Tiefling", 2],
	["Dragonborn", 4],
	["Gith", 4],
	["Lizardfolk", 4],
];

const AGE_BANDS = [["young", 50], ["grown", 35], ["older", 12], ["elder", 3]];

const AGE_LABEL = {young: "Young", grown: "Grown", older: "Older", elder: "Elder"};

/** Social age band, then a year-span for that ancestry. Elves are not elders at 34. */
export const ANCESTRY_YEARS = {
	Human: {young: [16, 25], grown: [26, 40], older: [41, 60], elder: [61, 80]},
	"Half-elf": {young: [20, 30], grown: [31, 70], older: [71, 130], elder: [131, 180]},
	Elf: {young: [100, 175], grown: [176, 350], older: [351, 550], elder: [551, 750]},
	Dwarf: {young: [50, 80], grown: [81, 180], older: [181, 280], elder: [281, 400]},
	Gnome: {young: [40, 80], grown: [81, 200], older: [201, 350], elder: [351, 450]},
	Halfling: {young: [20, 30], grown: [31, 55], older: [56, 90], elder: [91, 130]},
	"Half-orc": {young: [14, 20], grown: [21, 35], older: [36, 50], elder: [51, 70]},
	Tiefling: {young: [16, 25], grown: [26, 45], older: [46, 70], elder: [71, 100]},
	Dragonborn: {young: [15, 20], grown: [21, 40], older: [41, 60], elder: [61, 80]},
	Gith: {young: [18, 30], grown: [31, 60], older: [61, 90], elder: [91, 120]},
	Lizardfolk: {young: [14, 18], grown: [19, 35], older: [36, 50], elder: [51, 65]},
};

const ALIGNMENTS = ["LG", "NG", "CG", "LN", "N", "CN", "LE", "NE", "CE"];

const ALIGNMENT_LABEL = {
	LG: "Lawful good",
	NG: "Neutral good",
	CG: "Chaotic good",
	LN: "Lawful neutral",
	N: "Neutral",
	CN: "Chaotic neutral",
	LE: "Lawful evil",
	NE: "Neutral evil",
	CE: "Chaotic evil",
};

const TRADE_JOB = {
	Shoemakers: "cobbler",
	Furriers: "furrier",
	Maidservants: "servant",
	Tailors: "tailor",
	Barbers: "barber",
	Doctors: "healer",
	Jewelers: "jeweler",
	Taverns: "tavern keeper",
	"Old-clothes": "rag seller",
	Pastrycooks: "pastrycook",
	Masons: "mason",
	Carpenters: "carpenter",
	Weavers: "weaver",
	Chandlers: "chandler",
	Mercers: "mercer",
	Coopers: "cooper",
	Bakers: "baker",
	Watercarriers: "water carrier",
	Scabbardmakers: "scabbard maker",
	"Wine-sellers": "vintner",
	Hatmakers: "hatter",
	Saddlers: "saddler",
	"Chicken butchers": "poulterer",
	Pursemakers: "purse maker",
	Butchers: "butcher",
	Fishmongers: "fishmonger",
	"Beer-sellers": "brewer",
	"Buckle makers": "buckle maker",
	Plasterers: "plasterer",
	"Spice merchants": "spice merchant",
	Blacksmiths: "blacksmith",
	Painters: "painter",
	"Licensed doctors": "physician",
	Roofers: "roofer",
	Locksmiths: "locksmith",
	Bathers: "bathhouse keeper",
	Ropemakers: "rope maker",
	Inns: "innkeeper",
	Tanners: "tanner",
	Copyists: "scribe",
	Sculptors: "sculptor",
	Rugmakers: "rug maker",
	"Harness-makers": "harness maker",
	Bleachers: "bleacher",
	"Hay merchants": "hay merchant",
	Cutlers: "cutler",
	Glovemakers: "glove maker",
	Woodsellers: "wood seller",
	Woodcarvers: "woodcarver",
	"Magic-shops": "arcanist",
	Bookbinders: "bookbinder",
	Illuminators: "illuminator",
	Booksellers: "bookseller",
};

const VISIT = [
	"Magic-shops",
	"Jewelers",
	"Blacksmiths",
	"Bakers",
	"Masons",
	"Carpenters",
	"Doctors",
	"Wine-sellers",
	"Butchers",
	"Weavers",
	"Tailors",
	"Locksmiths",
	"Copyists",
	"Tanners",
	"Saddlers",
	"Booksellers",
];

const ADJ = ["Red", "Gilded", "Crooked", "Quiet", "Ashen", "Copper", "Green", "Old", "Blue", "Iron", "White", "Broken"];
const NOUN = ["Lantern", "Hart", "Wheel", "Bell", "Oak", "Gate", "Coin", "Eel", "Crown", "Anvil", "Quill", "Cask"];

const DETAIL = {
	inn: [
		"The hearth is lit and the stew does not change.",
		"One room upstairs is kept for someone who has not come back.",
		"Travelers eat at the front; locals take the bench by the kitchen.",
	],
	tavern: [
		"The beer is local and the cups are not washed twice.",
		"A dice game in the corner never quite ends.",
		"The keeper hears everything and repeats half of it.",
	],
	square: [
		"The well is the loudest place at noon.",
		"Market stakes are still in the ground from the last fair.",
		"People stop here on the way to anywhere else.",
	],
	seat: [
		"The door is open and the bench inside is worn smooth.",
		"A clerk's book lies open where anyone could read a page.",
		"The chair faces the door.",
	],
	faith: [
		"The offering bowl is fuller than the alms box.",
		"Candles are lit for names that are not spoken aloud.",
		"The floor is swept and the yard is not.",
	],
	trade: [
		"The work is visible from the street.",
		"A queue forms when the bell rings.",
		"The shutters close early when the trouble is mentioned.",
	],
};

const SYLLABLES = ["al", "an", "br", "cor", "da", "el", "fen", "gar", "hal", "is", "jor", "ka", "len", "mor", "na", "or", "pel", "rin", "sa", "tor", "ul", "va", "wen", "ys"];

const LOCAL_WANTS = [
	"Wants to be paid before the shop closes tonight.",
	"Wants the trouble kept off this street.",
	"Wants news from the road more than news from the hall.",
	"Wants a cousin's debt settled without the hall hearing of it.",
];

const LOCAL_FEARS = [
	"Being pulled into the notable people's quarrel.",
	"Losing the week's work.",
	"The watch asking questions.",
];

const FACTION_KIND = {
	merchant: {
		names: ["The Merchant Compact", "The Weighers", "The Coin Bench"],
		goal: "Set the price of what this place cannot do without.",
		job: "merchant",
		ruler: ["allied", "tolerated", "opposed"],
		folk: ["ignored", "feared", "loved"],
	},
	faith: {
		names: ["The Parish", "The Vigil", "The Offering"],
		goal: "Keep the shrine the place people trust before the hall.",
		job: "priest",
		ruler: ["allied", "tolerated"],
		folk: ["loved", "ignored"],
	},
	underworld: {
		names: ["The Quiet Door", "The Night Levy", "The Cellar"],
		goal: "Take a cut of what moves after dark.",
		job: "smuggler",
		ruler: ["opposed"],
		folk: ["feared", "ignored"],
	},
	commons: {
		names: ["The Short Count", "The Hearth Tax", "The Unpaid"],
		goal: "Stop the next payment from landing on empty houses.",
		job: "organizer",
		ruler: ["opposed", "tolerated"],
		folk: ["loved", "ignored"],
	},
	rival: {
		names: ["The Other House", "The Second Key", "The Old Claim"],
		goal: "Take the office when the current trouble peaks.",
		job: "claimant",
		ruler: ["opposed", "tolerated"],
		folk: ["ignored", "loved"],
	},
};

const PROBLEMS = [
	{
		id: "stranger-coin",
		crime: true,
		text: "A stranger is paying in coin from a mint no one knows, and prices are climbing.",
		benefitWant: "Keep the strange coin circulating.",
		sufferWant: "Stop the strange coin before prices climb further.",
		benefitFear: "A real assay of the coin.",
		sufferFear: "Having to buy bread with coin that no longer spends.",
		benefitJob: "moneychanger",
		sufferJob: "baker",
		clues: [
			"The stranger's coin is heavier than the local mint's.",
			"Prices on the same stall changed twice since yesterday.",
			"Someone is melting the new coins down instead of spending them.",
		],
		ifIgnored: "Within a week the bakers will not take the new coin and the market splits in two.",
	},
	{
		id: "named-thing",
		crime: false,
		text: "Something under the oldest building answers when its name is spoken.",
		benefitWant: "Keep the name in use and the thing below awake.",
		sufferWant: "Stop the name being spoken and let the thing go quiet.",
		benefitFear: "The name being forgotten on purpose.",
		sufferFear: "The thing answering someone who lives here.",
		benefitJob: "arcanist",
		sufferJob: "mason",
		clues: [
			"The floor of the oldest building is warm at night.",
			"Children have been dared to say the name, and one came back quiet.",
			"A fresh crack runs from the threshold toward the well.",
		],
		ifIgnored: "Within a week someone answers back, and a family boards up their floor.",
	},
	{
		id: "two-wells",
		crime: false,
		text: "Two families will not share a well, and the place is choosing sides.",
		benefitWant: "Keep the split until the other family yields.",
		sufferWant: "Open one well to both families before someone is hurt.",
		benefitFear: "A public drawing of lots for the well.",
		sufferFear: "Being the household told to walk to the far water.",
		benefitJob: "well keeper",
		sufferJob: "water carrier",
		clues: [
			"One well rope is new and the other has been cut.",
			"People are carrying water the long way around the lane.",
			"A mark in chalk on two doors matches the two families.",
		],
		ifIgnored: "Within a week a fight at the near well draws blood and the other well is posted.",
	},
	{
		id: "cracked-ward",
		crime: true,
		text: "A road ward cracked and travelers are staying off the road.",
		benefitWant: "Leave the ward broken and keep the road empty.",
		sufferWant: "See the ward repaired so travelers come back.",
		benefitFear: "A mason and a priest on the road the same day.",
		sufferFear: "Another week with no paying guests.",
		benefitJob: "smuggler",
		sufferJob: "innkeeper",
		clues: [
			"Cart tracks leave the road a mile out and do not return.",
			"The ward stone is warm and split, not weathered.",
			"Goods are moving at night that do not pass the gate by day.",
		],
		ifIgnored: "Within a week the inn shutters for lack of guests and the night traffic gets bolder.",
	},
	{
		id: "failed-harvest",
		prosperity: ["struggling"],
		crime: false,
		text: "The harvest failed and the stores will not last the month.",
		benefitWant: "Keep the remaining stores locked for those who can pay.",
		sufferWant: "Open the stores before the month runs out.",
		benefitFear: "A public count of the sacks.",
		sufferFear: "Being the household that goes hungry first.",
		benefitJob: "granary keeper",
		sufferJob: "farmer",
		clues: [
			"The granary key has changed hands since the harvest.",
			"Seed grain is already mixed into the eating grain.",
			"Two families are eating their seed potatoes.",
		],
		ifIgnored: "Within a week the seed grain is eaten and those families cannot plant.",
	},
	{
		id: "empty-houses",
		prosperity: ["struggling"],
		crime: true,
		text: "People are leaving, and the empty houses are being stripped.",
		benefitWant: "Keep stripping the empty houses.",
		sufferWant: "Stop the stripping and hold the people who are still here.",
		benefitFear: "The doors being marked and watched.",
		sufferFear: "Coming home to a house with the hinges gone.",
		benefitJob: "landlord",
		sufferJob: "laborer",
		clues: [
			"Hinges and pots are for sale that still have a family's mark.",
			"Three houses on one lane went dark this month.",
			"A cart left before dawn, heavier than when it arrived.",
		],
		ifIgnored: "Within a week another family leaves and their house is bare by nightfall.",
	},
	{
		id: "outside-debt",
		prosperity: ["struggling"],
		crime: true,
		text: "An outside debt is being collected in tools and seed.",
		benefitWant: "Keep collecting the debt in tools and seed.",
		sufferWant: "Stop the collection before the seed is gone.",
		benefitFear: "The debt being read aloud in the square.",
		sufferFear: "Losing the plow before the next turning.",
		benefitJob: "collector",
		sufferJob: "farmer",
		clues: [
			"The collector's book lists tools, not coin.",
			"A plow is missing from a yard that still has oxen.",
			"Seed sacks have a new mark painted over the old one.",
		],
		ifIgnored: "Within a week the best tools are on a cart bound out of the settlement.",
	},
	{
		id: "bridge-fee",
		prosperity: ["modest"],
		crime: false,
		text: "A new bridge fee is being taken from people who were not asked.",
		benefitWant: "Keep the fee in place.",
		sufferWant: "Drop the fee before the next market day.",
		benefitFear: "The regulars taking the ford instead.",
		sufferFear: "Missing market because the fee ate the margin.",
		benefitJob: "toll keeper",
		sufferJob: "carter",
		clues: [
			"The fee board is newer than the bridge.",
			"Locals are using a worse ford downstream.",
			"The toll box is fuller than a week's honest traffic.",
		],
		ifIgnored: "Within a week the market is thin and the ford washes a cart off the stones.",
	},
	{
		id: "slow-mill",
		prosperity: ["modest"],
		crime: false,
		text: "The mill is slow and the bakers cannot keep up.",
		benefitWant: "Keep the mill on the slow schedule.",
		sufferWant: "Get the mill turning at the old pace.",
		benefitFear: "Someone opening the sluice in daylight.",
		sufferFear: "A day with no flour and a line at the door.",
		benefitJob: "miller",
		sufferJob: "baker",
		clues: [
			"The wheel turns half a day and sits the rest.",
			"Flour dust on the mill steps is days old.",
			"One baker is buying flour from a town upriver.",
		],
		ifIgnored: "Within a week two bakers close on baking day and the price of a loaf jumps.",
	},
	{
		id: "poor-funeral",
		prosperity: ["modest"],
		crime: false,
		text: "A funeral was poorly kept and the family will not let it stand.",
		benefitWant: "Leave the funeral as it was and move on.",
		sufferWant: "Have the funeral kept properly before the week is out.",
		benefitFear: "The body being moved back into public view.",
		sufferFear: "The name staying unsettled.",
		benefitJob: "clerk",
		sufferJob: "carpenter",
		clues: [
			"The grave is mounded and unmarked.",
			"The family is still wearing the mourning they were told to put away.",
			"A fee was paid for rites that no one saw.",
		],
		ifIgnored: "Within a week the family digs the grave open again and the lane takes sides.",
	},
	{
		id: "unsigned-charter",
		prosperity: ["comfortable"],
		crime: false,
		text: "A charter that would settle a boundary is unsigned, and work there has stopped.",
		benefitWant: "Keep the charter unsigned.",
		sufferWant: "Get the charter signed so the work can start.",
		benefitFear: "Both names on the charter the same day.",
		sufferFear: "Losing the season's work on that ground.",
		benefitJob: "clerk",
		sufferJob: "mason",
		clues: [
			"The charter sits on a desk with the ink still capped.",
			"Stakes on the boundary were pulled up and not reset.",
			"Workers are being paid to wait, not to build.",
		],
		ifIgnored: "Within a week the waited work is hired away and the boundary is taken by use.",
	},
	{
		id: "doubled-rent",
		prosperity: ["comfortable"],
		crime: false,
		text: "The fair is due and the ground rent has just doubled.",
		benefitWant: "Hold the doubled rent through the fair.",
		sufferWant: "Bring the rent back down before the stalls go up.",
		benefitFear: "The stalls going up on common ground instead.",
		sufferFear: "A fair week that costs more than it earns.",
		benefitJob: "landlord",
		sufferJob: "stall keeper",
		clues: [
			"The rent was cried yesterday and the fair is in days.",
			"Half the usual stalls have not claimed a pitch.",
			"A second field outside the gate is being paced out.",
		],
		ifIgnored: "Within a week the fair splits, half inside at the new rent and half in a field with no watch.",
	},
	{
		id: "unapproved-apprentice",
		prosperity: ["comfortable"],
		crime: false,
		text: "A maker took a hand the hall did not approve, and a fine is being talked up.",
		benefitWant: "Keep that hand at the bench.",
		sufferWant: "Settle the fine before it lands on the whole street.",
		benefitFear: "The hall inspecting the bench at opening.",
		sufferFear: "A fine that closes the shop for a month.",
		benefitJob: "master",
		sufferJob: "journeyman",
		clues: [
			"A new pair of hands is working before the shop opens.",
			"The hall's notice board has a blank where a name should be.",
			"Journeymen on the street are refusing that shop's work.",
		],
		ifIgnored: "Within a week the hall posts the fine and two neighboring shops stop taking orders.",
	},
	{
		id: "bread-price",
		prosperity: ["wealthy"],
		crime: false,
		text: "One buyer holds the mill and sets the price of bread.",
		benefitWant: "Keep the bread price where the mill sets it.",
		sufferWant: "Break the mill's hold on the bread price.",
		benefitFear: "A second miller grinding in public.",
		sufferFear: "A week of bread that costs a day's wage.",
		benefitJob: "miller",
		sufferJob: "baker",
		clues: [
			"Every baker names the same mill and the same price.",
			"A cheaper sack was turned away at the mill door.",
			"The mill's new lock is better than the door.",
		],
		ifIgnored: "Within a week the loaf price rises again and a baker stops lighting the oven.",
	},
	{
		id: "shrine-over-ward",
		prosperity: ["wealthy"],
		crime: false,
		text: "A new shrine is being paid for while the river ward rots.",
		benefitWant: "Keep the money on the shrine and off the ward.",
		sufferWant: "Turn the money to the river ward before it fails.",
		benefitFear: "The ward collapsing in front of witnesses.",
		sufferFear: "The next high water coming through the ward.",
		benefitJob: "priest",
		sufferJob: "mason",
		clues: [
			"New stone is stacked at the shrine and the ward is patched with hurdles.",
			"The offering list names the shrine and not the river.",
			"Water is already staining the foot of the ward.",
		],
		ifIgnored: "Within a week a stretch of the ward slumps and the lowest street takes the water.",
	},
	{
		id: "lit-street",
		prosperity: ["wealthy"],
		crime: false,
		text: "The best street is lit at night and the rest of the place is not.",
		benefitWant: "Keep the lamps on this street alone.",
		sufferWant: "See the other streets lit before someone is hurt in the dark.",
		benefitFear: "The lamp oil being shared by order.",
		sufferFear: "Walking home after the lamps on the good street are lit.",
		benefitJob: "chandler",
		sufferJob: "laborer",
		clues: [
			"Lamp oil deliveries stop at one corner.",
			"A watch route was redrawn to stay on the lit street.",
			"Someone was robbed on the dark side and the report names no lamp.",
		],
		ifIgnored: "Within a week another robbery on the dark side and the watch stops crossing it.",
	},
	{
		id: "private-guard",
		prosperity: ["rich"],
		crime: false,
		text: "A private guard stands at the granary and the town watch was not asked.",
		benefitWant: "Keep the private guard on the granary.",
		sufferWant: "Put the granary back under the town watch.",
		benefitFear: "The watch being ordered to the granary door.",
		sufferFear: "Being turned away from grain the watch no longer sees.",
		benefitJob: "captain",
		sufferJob: "guard",
		clues: [
			"The guards at the granary wear a house badge, not the town's.",
			"The watch roster still lists the granary and nobody is sent.",
			"A sack left the granary at night without a watch mark.",
		],
		ifIgnored: "Within a week the watch is told to stay off that street and a second door gets a private guard.",
	},
	{
		id: "arrived-coin",
		prosperity: ["rich"],
		crime: false,
		text: "Coin is plentiful and so are the people who arrived to take it.",
		benefitWant: "Keep the newcomers spending and the prices high.",
		sufferWant: "Ease the newcomers' pressure before rents jump again.",
		benefitFear: "A cap on what a bed may cost.",
		sufferFear: "A rent notice that cannot be paid from a local wage.",
		benefitJob: "landlord",
		sufferJob: "laborer",
		clues: [
			"Beds are let twice, once to a local and once to a newcomer.",
			"Prices in the inn are chalked in two columns.",
			"A local crew was dismissed and the same work went to newcomers.",
		],
		ifIgnored: "Within a week three local households are given notice and their rooms are let by the night.",
	},
	{
		id: "bought-exemption",
		prosperity: ["rich"],
		crime: false,
		text: "An old tax exemption is being bought back from the families who hold it.",
		benefitWant: "Finish buying the exemptions back.",
		sufferWant: "Keep the old exemption in the family's hands.",
		benefitFear: "The exemption being read at the well before the sale.",
		sufferFear: "Signing away a right the grandparents held.",
		benefitJob: "clerk",
		sufferJob: "farmer",
		clues: [
			"A clerk is visiting the old families with a purse, not a summons.",
			"One exemption has already been struck through in the book.",
			"The price offered is less than a single year's tax.",
		],
		ifIgnored: "Within a week two more names are struck through and the new tax is posted.",
	},
	{
		id: "tax-granary",
		prosperity: ["struggling"],
		government: ["reeve", "manor"],
		crime: true,
		text: "The lord's tax is due and the granary is short.",
		benefitWant: "Keep the granary count short until the tax wagon leaves.",
		sufferWant: "Show the true granary count before the tax is taken.",
		benefitFear: "The wagon master counting the sacks in person.",
		sufferFear: "The wagon taking the seed grain with the tax.",
		benefitJob: "clerk",
		sufferJob: "farmer",
		clues: [
			"The granary tally and the clerk's book disagree by a full wagon.",
			"A farmer is selling tools that are still needed for the planting.",
			"The clerk's new coat was paid for in grain, not coin.",
		],
		ifIgnored: "Within a week the wagon takes the seed grain and two families cannot plant.",
	},
	{
		id: "wedding-gift",
		prosperity: ["struggling"],
		government: ["noble"],
		crime: false,
		text: "The house demands a wedding gift the place cannot spare.",
		benefitWant: "Collect the wedding gift in full.",
		sufferWant: "Cut the gift back to what can be spared.",
		benefitFear: "The gift being refused in public.",
		sufferFear: "Sending food to a feast while the house pantry is thin.",
		benefitJob: "steward",
		sufferJob: "farmer",
		clues: [
			"The gift list is longer than the harvest list.",
			"A pantry that was counted last week is short two sacks.",
			"Servants are buying ribbon while the baker is buying on credit.",
		],
		ifIgnored: "Within a week the gift is taken anyway and the baker stops giving credit.",
	},
	{
		id: "hungry-tithe",
		prosperity: ["struggling"],
		government: ["temple"],
		crime: false,
		text: "The shrine asks a tithe from people who are already short of bread.",
		benefitWant: "Collect the tithe in full.",
		sufferWant: "Hold the tithe back until the bread lasts.",
		benefitFear: "A loaf being broken in the shrine and shared instead of stored.",
		sufferFear: "A week with the tithe paid and the oven cold.",
		benefitJob: "priest",
		sufferJob: "baker",
		clues: [
			"The tithe barn is fuller than the bakers' bins.",
			"Names of the short are on the shrine door.",
			"A baker sent loaves to the shrine and none came back.",
		],
		ifIgnored: "Within a week the tithe is taken in loaves and two ovens stay dark.",
	},
	{
		id: "tower-fields",
		prosperity: ["struggling"],
		government: ["magocracy"],
		crime: false,
		text: "The tower's ward holds, and the fields outside it do not.",
		benefitWant: "Keep the ward as it is.",
		sufferWant: "Have the ward extended to the fields.",
		benefitFear: "The ward line being walked in public.",
		sufferFear: "Another night of frost or worse on the open fields.",
		benefitJob: "arcanist",
		sufferJob: "farmer",
		clues: [
			"Crops inside the ward are fine and the row beyond it is black.",
			"The tower has not answered three requests to walk the line.",
			"Workers will not stay in the outer fields after dusk.",
		],
		ifIgnored: "Within a week the outer fields are abandoned and the people who worked them come to the gate.",
	},
	{
		id: "gate-tax",
		prosperity: ["struggling"],
		government: ["tyrant"],
		crime: true,
		text: "The gate tax rose again and the market is staying outside the wall.",
		benefitWant: "Keep the higher gate tax.",
		sufferWant: "Lower the gate tax before the market is lost.",
		benefitFear: "The market being licensed outside the gate.",
		sufferFear: "A market the people inside can no longer reach.",
		benefitJob: "toll keeper",
		sufferJob: "stall keeper",
		clues: [
			"Stalls are pitched outside the gate, not in the square.",
			"The tax board was repainted this week.",
			"Guards are searching people who bring market goods in.",
		],
		ifIgnored: "Within a week the inside square is empty on market day and the tax is raised again.",
	},
	{
		id: "open-dispute",
		prosperity: ["modest"],
		government: ["elder"],
		crime: false,
		text: "The elder's word used to end a dispute. This dispute is still open.",
		benefitWant: "Keep the dispute open until the other side yields.",
		sufferWant: "Have the elder end it the old way, this week.",
		benefitFear: "The elder speaking the judgment in the square.",
		sufferFear: "Another week of the dispute sitting on the doorstep.",
		benefitJob: "claimant",
		sufferJob: "farmer",
		clues: [
			"Both families attend the hall and leave without a word said.",
			"A boundary stone between them was moved an arm's length.",
			"People are asking the elder and getting no answer.",
		],
		ifIgnored: "Within a week the families stop speaking to the hall and settle it themselves.",
	},
	{
		id: "late-court",
		prosperity: ["modest"],
		government: ["manor"],
		crime: true,
		text: "The manor court is late, and two disputes are being settled in the lane.",
		benefitWant: "Keep the court late and the lane settlements standing.",
		sufferWant: "Bring both disputes into the court before the lane turns ugly.",
		benefitFear: "The lord holding court this week.",
		sufferFear: "Being named in a lane settlement that will not hold.",
		benefitJob: "enforcer",
		sufferJob: "farmer",
		clues: [
			"The court day was posted and then chalked out.",
			"Bruises and a paid purse are standing in for a judgment.",
			"People are waiting at the manor gate and being told to come back.",
		],
		ifIgnored: "Within a week a lane settlement is broken and someone is hurt in the same dispute.",
	},
	{
		id: "deadlocked-charter",
		prosperity: ["comfortable"],
		government: ["council"],
		crime: false,
		text: "Two speakers are deadlocked and a charter sits unsigned.",
		benefitWant: "Keep the charter unsigned.",
		sufferWant: "Force the charter to a signature.",
		benefitFear: "A third speaker calling the vote.",
		sufferFear: "A season lost while the charter waits.",
		benefitJob: "speaker",
		sufferJob: "mason",
		clues: [
			"The two speakers will not sit in the same room.",
			"The charter has been copied twice and signed never.",
			"Work crews are hired by the day because no one will hire them by the season.",
		],
		ifIgnored: "Within a week one speaker stops attending and the charter is locked in a chest.",
	},
	{
		id: "failed-ward",
		prosperity: ["comfortable"],
		government: ["magocracy"],
		crime: false,
		text: "A ward failed and something in the poor quarter answers to a name.",
		benefitWant: "Keep the failed ward and the name in use.",
		sufferWant: "Restore the ward and stop the name being spoken.",
		benefitFear: "The ward being walked and mended in daylight.",
		sufferFear: "The name being spoken in a house that has children.",
		benefitJob: "arcanist",
		sufferJob: "laborer",
		clues: [
			"A circle chalked in the poor quarter has been scuffed, not cleaned.",
			"People there lower their voice around one empty doorway.",
			"The tower's night lamp is out on the side that faces that quarter.",
		],
		ifIgnored: "Within a week the name is spoken in a second house and that household leaves.",
	},
	{
		id: "new-law",
		prosperity: ["comfortable"],
		government: ["tyrant"],
		crime: false,
		text: "The law changed overnight and yesterday's permits are worthless.",
		benefitWant: "Enforce the new law on the old permits.",
		sufferWant: "See yesterday's permits honored for this week.",
		benefitFear: "The old permits being upheld in front of a crowd.",
		sufferFear: "A closed stall and a fine on the same morning.",
		benefitJob: "clerk",
		sufferJob: "merchant",
		clues: [
			"The permit board was replaced before dawn.",
			"Guards are turning away people who show yesterday's seal.",
			"A clerk is selling the new seal at the gate.",
		],
		ifIgnored: "Within a week the old permits are confiscated and the new seal doubles in price.",
	},
	{
		id: "guild-mill",
		prosperity: ["wealthy"],
		government: ["guild"],
		crime: false,
		text: "One guild bought the mill and sets the price of bread.",
		benefitWant: "Keep the guild's price on the bread.",
		sufferWant: "Break the guild's price before the next baking.",
		benefitFear: "A baker grinding flour outside the guild.",
		sufferFear: "A baking day that loses money on every loaf.",
		benefitJob: "guildmaster",
		sufferJob: "baker",
		clues: [
			"The mill door bears the guild mark as of this week.",
			"Bakers were told the new price in a closed meeting.",
			"A sack of flour without the guild thread was seized.",
		],
		ifIgnored: "Within a week the price is posted on the mill door and a baker is fined for underselling.",
	},
	{
		id: "tithe-shrine",
		prosperity: ["rich"],
		government: ["temple"],
		crime: false,
		text: "The tithe built a new shrine while the river ward rots.",
		benefitWant: "Keep spending the tithe on the shrine.",
		sufferWant: "Turn the tithe to the river ward.",
		benefitFear: "The tithe book being compared to the ward.",
		sufferFear: "The river taking the street the shrine does not stand on.",
		benefitJob: "priest",
		sufferJob: "mason",
		clues: [
			"The shrine scaffolding is new and the ward's timber is soft.",
			"The tithe book has a line for the shrine and none for the river.",
			"Masons were hired for the shrine and told the ward can wait.",
		],
		ifIgnored: "Within a week the ward drops a course of stone and the lowest cellars flood.",
	},
	{
		id: "house-guard",
		prosperity: ["rich"],
		government: ["noble"],
		crime: false,
		text: "The house is hiring its own guards and the town watch was not told.",
		benefitWant: "Keep the house guard and leave the watch out.",
		sufferWant: "Bring the house guard under the watch, or send them away.",
		benefitFear: "A joint roster of house and watch.",
		sufferFear: "An order from a house guard that the watch will not back.",
		benefitJob: "captain",
		sufferJob: "guard",
		clues: [
			"New guards eat at the house and not at the watch house.",
			"The watch captain heard the number from a servant.",
			"A house badge was seen on a street the watch is supposed to walk.",
		],
		ifIgnored: "Within a week the house guard turns the watch away from a street and nobody corrects it.",
	},
];

export function rngFromSeed (seed) {
	let a = (Number(seed) || 1) >>> 0;
	return () => {
		a |= 0;
		a = a + 0x6D2B79F5 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}

export function sizeOf (population) {
	const pop = nonNeg(population);
	if (pop < 80) return "thorp";
	if (pop < 400) return "hamlet";
	if (pop < 1000) return "village";
	if (pop < 6000) return "town";
	if (pop < 25000) return "city";
	return "metropolis";
}

export function rollProsperity (rng = Math.random) {
	return weighted(PROSPERITY_WEIGHTS, rng);
}

export function rollGovernment (population, rng = Math.random) {
	return weighted(GOVERNMENT_WEIGHTS[sizeOf(population)], rng);
}

export function generateSettlement (input = {}, rng = Math.random) {
	const population = nonNeg(input.population);
	const prosperity = PROSPERITIES.includes(input.prosperity) ? input.prosperity : "comfortable";
	const government = GOVERNMENTS.includes(input.government) ? input.government : "council";
	const name = String(input.name || "");
	const cast = drawCast(rng, input.namer);
	const flavor = [];
	for (let i = 0; i < FLAVOR; i++) flavor.push(rng());
	const places = buildPlaces(population, prosperity, government, flavor);
	const picked = pickProblem(prosperity, government, rng);
	const factions = buildFactions(population, prosperity, government, places, rng);
	const npcs = assignNpcs(cast, places, picked, factions, government, rng);
	const hooks = buildHooks(population, npcs, places, factions, picked);
	const size = sizeOf(population);
	return {
		name,
		population,
		size,
		prosperity,
		government,
		situation: situationOf(name, prosperity, size, government),
		problem: {
			id: picked.id,
			text: picked.text,
			crime: picked.crime === true,
			ifIgnored: picked.ifIgnored,
			benefitWant: picked.benefitWant,
			sufferWant: picked.sufferWant,
		},
		places,
		npcs,
		factions,
		hooks,
	};
}

export function rollLocal ({population = 0, npcs = [], namer = null} = {}, rng = Math.random) {
	const ancestry = weighted(STREET_ANCESTRY, rng);
	const gender = rng() < 0.5 ? "Female" : "Male";
	const ageBand = weighted(AGE_BANDS, rng);
	const age = yearsFor(ancestry, ageBand, rng);
	const used = new Set();
	const name = callNamer(namer, ancestry, gender, used, rng);
	const profession = weighted(professionWeights(population), rng);
	const alignment = ALIGNMENTS[Math.floor(rng() * ALIGNMENTS.length)];
	const want = LOCAL_WANTS[Math.floor(rng() * LOCAL_WANTS.length)];
	const fear = LOCAL_FEARS[Math.floor(rng() * LOCAL_FEARS.length)];
	let loyalty = null;
	if (npcs.length && rng() < 0.65) {
		const npc = npcs[Math.floor(rng() * npcs.length)];
		loyalty = {kind: "npc", id: npc.id};
	}
	return {
		id: "local",
		role: "local",
		name,
		ancestry,
		gender,
		age,
		ageBand,
		ageLabel: AGE_LABEL[ageBand],
		profession,
		alignment,
		alignmentLabel: ALIGNMENT_LABEL[alignment],
		want,
		fear,
		loyalty,
		placeId: null,
		stance: null,
	};
}

function situationOf (name, prosperity, size, government) {
	const who = name.trim() || "This settlement";
	return `${who} is a ${prosperity} ${size} under ${GOVERNMENT_PHRASE[government]}.`;
}

function drawCast (rng, namer) {
	const used = new Set();
	const people = [];
	for (let i = 0; i < CAST_SIZE; i++) {
		const ancestry = weighted(CAST_ANCESTRY, rng);
		const gender = rng() < 0.5 ? "Female" : "Male";
		const ageBand = weighted(AGE_BANDS, rng);
		const age = yearsFor(ancestry, ageBand, rng);
		people.push({
			ancestry,
			gender,
			ageBand,
			ageLabel: AGE_LABEL[ageBand],
			age,
			name: callNamer(namer, ancestry, gender, used, rng),
		});
	}
	return people;
}

function yearsFor (ancestry, band, rng) {
	const life = ANCESTRY_YEARS[ancestry] || ANCESTRY_YEARS.Human;
	const span = life[band] || life.grown;
	const width = span[1] - span[0] + 1;
	return span[0] + Math.floor(rng() * width);
}

function callNamer (namer, ancestry, gender, used, rng) {
	if (typeof namer === "function") {
		let text = "";
		try {
			text = String(namer(ancestry, gender, used, rng) || "").trim();
		} catch {
			text = "";
		}
		if (text) {
			used.add(text);
			return text;
		}
	}
	return syllableName(rng, used);
}

function syllableName (rng, used) {
	let text = "";
	for (let i = 0; i < 8; i++) {
		const a = SYLLABLES[Math.floor(rng() * SYLLABLES.length)];
		const b = SYLLABLES[Math.floor(rng() * SYLLABLES.length)];
		const c = SYLLABLES[Math.floor(rng() * SYLLABLES.length)];
		text = `${a.charAt(0).toUpperCase()}${a.slice(1)}${b}${c}`;
		if (!used.has(text)) break;
	}
	used.add(text);
	return text;
}

function buildPlaces (population, prosperity, government, flavor) {
	const demo = settlementDemographics({population});
	const countOf = (tradeName) => demo.trades.find(row => row.name === tradeName)?.count || 0;
	const places = [];
	const inn = Math.round(countOf("Inns")) >= 1;
	const tavern = Math.round(countOf("Taverns")) >= 1;
	let meet;
	if (inn) {
		meet = placeRecord({
			id: "place-meet",
			name: titled(flavor, 0, 1, places),
			meeting: true,
			kind: "inn",
			trade: "Inns",
			job: "innkeeper",
			detail: fromList(DETAIL.inn, flavor[2]),
		});
	} else if (tavern) {
		meet = placeRecord({
			id: "place-meet",
			name: titled(flavor, 0, 1, places),
			meeting: true,
			kind: "tavern",
			trade: "Taverns",
			job: "tavern keeper",
			detail: fromList(DETAIL.tavern, flavor[2]),
		});
	} else {
		meet = placeRecord({
			id: "place-meet",
			name: "The square",
			meeting: true,
			kind: "square",
			trade: null,
			job: population >= 1000 ? "crier" : "farmer",
			detail: fromList(DETAIL.square, flavor[2]),
		});
	}
	places.push(meet);

	const worship = Math.round(demo.worship) >= 1;
	const clergy = Math.round(demo.clergy) >= 1;
	if (government === "temple") {
		places.push(placeRecord({
			id: "place-seat",
			name: "The temple",
			seat: true,
			faith: true,
			kind: "faith",
			job: "high priest",
			detail: fromList(DETAIL.faith, flavor[3]),
		}));
	} else {
		places.push(placeRecord({
			id: "place-seat",
			name: SEAT_NAME[government],
			seat: true,
			kind: "seat",
			job: OFFICE_JOB[government],
			detail: fromList(DETAIL.seat, flavor[3]),
		}));
		if (worship || clergy) {
			places.push(placeRecord({
				id: "place-faith",
				name: worship ? "The temple" : "The shrine",
				faith: true,
				kind: "faith",
				job: worship ? "priest" : "acolyte",
				detail: fromList(DETAIL.faith, flavor[4]),
			}));
		}
	}

	const chosen = new Set();
	if (meet.trade) chosen.add(meet.trade);
	const queue = [];
	const consider = (tradeName, luxury) => {
		if (chosen.has(tradeName) || queue.includes(tradeName)) return;
		const count = countOf(tradeName);
		const rounded = Math.round(count) >= 1;
		const luxuryOk = luxury && count > 0 && (prosperity === "wealthy" || prosperity === "rich");
		if (rounded || luxuryOk) queue.push(tradeName);
	};
	if (prosperity === "wealthy" || prosperity === "rich") {
		consider("Magic-shops", true);
		consider("Jewelers", true);
	}
	for (const tradeName of VISIT) consider(tradeName, false);
	for (const row of demo.trades) consider(row.name, false);

	let slot = 0;
	for (const tradeName of queue) {
		if (places.length >= 6) break;
		const adjAt = 5 + slot * 3;
		const nounAt = adjAt + 1;
		const detailAt = adjAt + 2;
		slot += 1;
		const job = TRADE_JOB[tradeName] || "maker";
		places.push(placeRecord({
			id: `place-${slug(tradeName)}`,
			name: titled(flavor, adjAt, nounAt, places, job),
			kind: "trade",
			trade: tradeName,
			job,
			detail: fromList(DETAIL.trade, flavor[detailAt]),
		}));
		chosen.add(tradeName);
	}
	return places;
}

function placeRecord (fields) {
	return {
		meeting: false,
		seat: false,
		faith: false,
		trade: null,
		...fields,
	};
}

function titled (flavor, adjAt, nounAt, places, job) {
	const adj = ADJ[indexOf(flavor[adjAt], ADJ.length)];
	const noun = NOUN[indexOf(flavor[nounAt], NOUN.length)];
	let name = `The ${adj} ${noun}`;
	if (places.some(place => place.name === name)) name = `The ${adj} ${job || noun}`;
	return name;
}

function pickProblem (prosperity, government, rng) {
	const exact = PROBLEMS.filter(row => row.prosperity?.includes(prosperity) && row.government?.includes(government));
	const broad = PROBLEMS.filter(row => row.prosperity?.includes(prosperity) && !row.government);
	const general = PROBLEMS.filter(row => !row.prosperity && !row.government);
	const pool = exact.length ? exact : broad.length ? broad : general;
	return pool[Math.floor(rng() * pool.length)];
}

function factionCount (population, prosperity) {
	const pop = nonNeg(population);
	let count = 0;
	if (pop >= 8000) count = 3;
	else if (pop >= 2000) count = 2;
	else if (pop >= 200) count = 1;
	if ((prosperity === "wealthy" || prosperity === "rich") && pop >= 80 && count < 3) count += 1;
	return count;
}

function factionOrder (prosperity, government) {
	const all = ["merchant", "faith", "underworld", "commons", "rival"];
	let first = "faith";
	if (prosperity === "wealthy" || prosperity === "rich") first = "merchant";
	else if (prosperity === "struggling") first = "commons";
	if (first === "merchant" && government === "guild") first = "underworld";
	if (first === "faith" && government === "temple") first = "commons";
	const skip = new Set();
	if (government === "guild") skip.add("merchant");
	if (government === "temple") skip.add("faith");
	return [first, ...all.filter(kind => kind !== first && !skip.has(kind))];
}

function buildFactions (population, prosperity, government, places, rng) {
	const count = factionCount(population, prosperity);
	const order = factionOrder(prosperity, government);
	const factions = [];
	for (let i = 0; i < count; i++) {
		const kind = order[i % order.length];
		const spec = FACTION_KIND[kind];
		const standingRuler = spec.ruler[Math.floor(rng() * spec.ruler.length)];
		const standingFolk = spec.folk[Math.floor(rng() * spec.folk.length)];
		factions.push({
			id: `faction-${i}`,
			kind,
			name: spec.names[Math.floor(rng() * spec.names.length)],
			goal: spec.goal,
			job: spec.job,
			assetPlaceId: assetPlace(kind, places),
			opponentId: i === 0 ? "npc-0" : "faction-0",
			standingRuler,
			standingFolk,
			line: standingLine(standingRuler, standingFolk),
		});
	}
	return factions;
}

function standingLine (ruler, folk) {
	const rulerText = {
		allied: "Allied with the ruler",
		tolerated: "Tolerated by the ruler",
		opposed: "Opposed to the ruler",
	}[ruler];
	const folkText = {
		loved: "loved by the folk",
		ignored: "ignored by the folk",
		feared: "feared by the folk",
	}[folk];
	return `${rulerText}, ${folkText}`;
}

function assetPlace (kind, places) {
	const meet = places.find(place => place.meeting);
	if (kind === "faith") return (places.find(place => place.faith) || meet).id;
	if (kind === "merchant") return (places.find(place => place.kind === "trade") || meet).id;
	if (kind === "rival") return (places.find(place => place.seat) || meet).id;
	return meet.id;
}

function assignNpcs (cast, places, problem, factions, government, rng) {
	const meet = places.find(place => place.meeting);
	const seat = places.find(place => place.seat);
	const trade = places.find(place => place.kind === "trade");
	const faith = places.find(place => place.faith);
	const roles = [
		{role: "office", job: OFFICE_JOB[government], placeId: seat.id, stance: "contain"},
		{role: "greeter", job: meet.job, placeId: meet.id, stance: "listen"},
		{role: "beneficiary", job: problem.benefitJob, placeId: (trade || seat).id, stance: "continue"},
		{role: "sufferer", job: problem.sufferJob, placeId: (trade || faith || meet).id, stance: "stop"},
	];
	for (const faction of factions) {
		roles.push({
			role: "faction",
			job: faction.job,
			placeId: faction.assetPlaceId,
			factionId: faction.id,
			stance: "faction",
		});
	}
	const npcs = roles.map((role, index) => {
		const person = cast[index];
		const alignment = alignmentChoices(role.role, government, problem.crime);
		const picked = alignment[Math.floor(rng() * alignment.length)];
		return {
			id: `npc-${index}`,
			name: person.name,
			ancestry: person.ancestry,
			gender: person.gender,
			age: person.age,
			ageBand: person.ageBand,
			ageLabel: person.ageLabel,
			role: role.role,
			factionId: role.factionId || null,
			placeId: role.placeId,
			profession: role.job,
			stance: role.stance,
			alignment: picked,
			alignmentLabel: ALIGNMENT_LABEL[picked],
			want: "",
			fear: "",
			loyalty: null,
		};
	});
	fillMotives(npcs, places, problem, factions);
	return npcs;
}

function alignmentChoices (role, government, crime) {
	if (role === "office" && government === "temple") return ["LG", "LN", "NG"];
	if (role === "office" && government === "tyrant") return ["LE", "NE", "LN"];
	if (role === "office" && (government === "reeve" || government === "council" || government === "manor" || government === "noble")) {
		return ["LN", "LG", "N", "LE"];
	}
	if (role === "beneficiary" && crime) return ["CN", "CE", "NE", "LE"];
	if (role === "greeter") return ["NG", "N", "CG", "LN", "CN"];
	return ALIGNMENTS;
}

function fillMotives (npcs, places, problem, factions) {
	const byRole = (role) => npcs.find(npc => npc.role === role);
	const office = byRole("office");
	const greeter = byRole("greeter");
	const beneficiary = byRole("beneficiary");
	const sufferer = byRole("sufferer");
	const seat = places.find(place => place.seat);
	office.want = "Keep hold of the office until this is quiet again.";
	office.fear = `A crowd that will not leave ${seat.name}.`;
	greeter.want = "Hear the truth and stay open.";
	greeter.fear = "Being written down as the one who talked.";
	beneficiary.want = problem.benefitWant;
	beneficiary.fear = problem.benefitFear;
	sufferer.want = problem.sufferWant;
	sufferer.fear = problem.sufferFear;
	const allied = factions.find(faction => faction.standingRuler === "allied");
	office.loyalty = allied ? {kind: "faction", id: allied.id} : {kind: "npc", id: greeter.id};
	greeter.loyalty = {kind: "npc", id: sufferer.id};
	const shady = factions.find(faction => faction.kind === "underworld")
		|| factions.find(faction => faction.standingRuler !== "opposed");
	beneficiary.loyalty = shady ? {kind: "faction", id: shady.id} : {kind: "npc", id: office.id};
	const popular = factions.find(faction => faction.standingFolk === "loved");
	sufferer.loyalty = popular ? {kind: "faction", id: popular.id} : {kind: "npc", id: greeter.id};
	for (const voice of npcs.filter(npc => npc.role === "faction")) {
		const faction = factions.find(item => item.id === voice.factionId);
		const asset = places.find(place => place.id === faction.assetPlaceId);
		voice.want = faction.goal;
		voice.fear = `Losing ${asset.name}.`;
		voice.loyalty = {kind: "faction", id: faction.id};
	}
}

function buildHooks (population, npcs, places, factions, problem) {
	const byRole = (role) => npcs.find(npc => npc.role === role);
	const greeter = byRole("greeter");
	const sufferer = byRole("sufferer");
	const office = byRole("office");
	const beneficiary = byRole("beneficiary");
	const meet = places.find(place => place.meeting);
	const seat = places.find(place => place.seat);
	const work = places.find(place => place.id === sufferer.placeId) || seat;
	const hooks = [
		{
			sentence: `${greeter.name} at ${meet.name} says ${beneficiary.name} is why this is still going on: ${problem.text}`,
			askerId: greeter.id,
			placeId: meet.id,
			factionId: null,
			pointsAt: {kind: "npc", id: beneficiary.id},
			secondClue: problem.clues[0],
			ifIgnored: problem.ifIgnored,
		},
		{
			sentence: `${sufferer.name} wants this: ${problem.sufferWant}`,
			askerId: sufferer.id,
			placeId: work.id,
			factionId: null,
			pointsAt: {kind: "npc", id: beneficiary.id},
			secondClue: problem.clues[1] || problem.clues[0],
			ifIgnored: problem.ifIgnored,
		},
		{
			sentence: `${office.name} at ${seat.name} wants ${sufferer.name}'s complaint handled before a crowd gathers.`,
			askerId: office.id,
			placeId: seat.id,
			factionId: null,
			pointsAt: {kind: "npc", id: sufferer.id},
			secondClue: problem.clues[2] || problem.clues[0],
			ifIgnored: problem.ifIgnored,
		},
	];
	if (factions.length) {
		const faction = factions[0];
		const voice = npcs.find(npc => npc.factionId === faction.id);
		const asset = places.find(place => place.id === faction.assetPlaceId) || meet;
		hooks.push({
			sentence: `${voice.name} of ${faction.name} wants a side chosen at ${asset.name}.`,
			askerId: voice.id,
			placeId: asset.id,
			factionId: faction.id,
			pointsAt: {kind: "faction", id: faction.id},
			secondClue: `${faction.name} already uses ${asset.name}. ${problem.clues[0]}`,
			ifIgnored: problem.ifIgnored,
		});
	}
	if (population >= 6000) {
		hooks.push({
			sentence: `${sufferer.name} is also telling it at ${meet.name}, where a stranger can hear it without an introduction.`,
			askerId: sufferer.id,
			placeId: meet.id,
			factionId: null,
			pointsAt: {kind: "npc", id: beneficiary.id},
			secondClue: problem.clues[1] || problem.clues[0],
			ifIgnored: problem.ifIgnored,
		});
	}
	hooks.forEach((hook, index) => {
		hook.id = `hook-${index}`;
	});
	return hooks;
}

function professionWeights (population) {
	const pop = nonNeg(population);
	const demo = settlementDemographics({population: pop});
	const weights = [];
	let named = 0;
	for (const trade of demo.trades) {
		if (Math.round(trade.count) >= 1) {
			weights.push([TRADE_JOB[trade.name] || "maker", trade.count]);
			named += trade.count;
		}
	}
	if (Math.round(demo.guards) >= 1) {
		weights.push(["guard", demo.guards]);
		named += demo.guards;
	}
	if (Math.round(demo.clergy) >= 1) {
		weights.push(["acolyte", demo.clergy]);
		named += demo.clergy;
	}
	const rest = Math.max(0, pop - named);
	const common = pop >= 1000 ? "laborer" : "farmer";
	if (rest >= 1) weights.push([common, rest]);
	else if (!weights.length) weights.push([common, 1]);
	return weights;
}

function weighted (rows, rng) {
	let total = 0;
	for (const row of rows) total += row[1];
	if (!(total > 0)) return rows[0]?.[0];
	let mark = rng() * total;
	for (const row of rows) {
		mark -= row[1];
		if (mark < 0) return row[0];
	}
	return rows[rows.length - 1][0];
}

function fromList (list, t) {
	return list[indexOf(t, list.length)];
}

function indexOf (t, length) {
	const n = Math.floor((Number(t) || 0) * length);
	if (n >= length) return length - 1;
	if (n < 0) return 0;
	return n;
}

function slug (name) {
	return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function nonNeg (value) {
	const n = Number(value);
	return Number.isFinite(n) ? Math.max(0, n) : 0;
}
