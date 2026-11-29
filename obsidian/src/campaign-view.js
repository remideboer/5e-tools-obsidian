import {Notice} from "obsidian";
import {closeCampaignNote, openCampaignNote} from "./campaign-editor.js";
import {
	CAMPAIGN_SECTIONS,
	combatantsFromSnapshot,
	createCampaign,
	createEntry,
	deleteCampaign,
	deleteEntry,
	entryLabel,
	entryFromSavedEncounter,
	fileStem,
	listCampaigns,
	listEntries,
	parseCampaignMarkdown,
	readEntryText,
	sessionFromCampaignEncounter,
	snapshotCombatants,
	writeEntry,
} from "./campaign-store.js";
import {pinCampaignNotePath} from "./dm-screen-pin.js";
import {renderEntityPanel} from "./entity-reader.js";
import {listSavedEncounters, setEncounterInstance} from "./encounter-store.js";
import {applyTemplateToGroup, listKindGroups, paintGroupSharedStats, renderCombatantRow, withCombatantCopy} from "./encounter-view.js";
import {renderCharacterCard} from "./character-view.js";
import {listCharacters} from "./character-store.js";
import {createSearchInput} from "./search-field.js";

export function teardownCampaignManager (plugin) {
	plugin?._campaignVaultOff?.();
	if (plugin) plugin._campaignVaultOff = null;
	closeCampaignNote(plugin);
}

export function renderCampaignManager (formEl, resultEl, {
	session,
	plugin,
	app,
	onSessionChange,
	onOpenComposer,
	onOpenMap,
	onOpenSim,
} = {}) {
	formEl.empty();
	formEl.addClass("fiveetools-campaign");
	resultEl.empty();
	resultEl.addClass("fiveetools-campaign-reader");
	const chromeEl = resultEl.createDiv({cls: "fiveetools-campaign__chrome"});
	const addBtn = chromeEl.createEl("button", {
		text: "+",
		cls: "fiveetools-btn fiveetools-btn--ghost fiveetools-campaign__add",
		attr: {type: "button", title: "New note"},
	});
	const bodyEl = resultEl.createDiv({cls: "fiveetools-campaign__body"});

	let slug = session?.slug || "";
	let sectionId = session?.sectionId || "overview";
	let selectedPath = session?.selectedPath || "";
	let campaigns = [];
	let entries = [];
	let parsed = parseCampaignMarkdown("");

	const catalogEl = formEl.createDiv({cls: "fiveetools-homebrew__catalog"});
	catalogEl.createEl("h3", {text: "Campaigns"});
	catalogEl.createEl("p", {
		cls: "fiveetools-view__meta",
		text: "Each campaign is a folder of markdown notes under your 5etools notes folder.",
	});
	const campaignRow = catalogEl.createDiv({cls: "fiveetools-homebrew__row"});
	const campaignSel = campaignRow.createEl("select", {cls: "fiveetools-campaign__select"});
	const newNameEl = campaignRow.createEl("input", {
		attr: {type: "text", placeholder: "New campaign"},
	});
	const newCampaignBtn = campaignRow.createEl("button", {text: "New", cls: "fiveetools-btn"});
	const deleteCampaignBtn = campaignRow.createEl("button", {text: "Delete", cls: "fiveetools-btn fiveetools-btn--ghost"});
	const tabs = catalogEl.createDiv({cls: "fiveetools-homebrew__tabs"});
	const searchEl = createSearchInput(catalogEl, {
		cls: "fiveetools-homebrew__search",
		placeholder: "Filter…",
	});
	const actions = catalogEl.createDiv({cls: "fiveetools-homebrew__row"});
	const noteNameEl = actions.createEl("input", {
		cls: "fiveetools-campaign__select",
		attr: {type: "text", placeholder: "New note"},
	});
	const newBtn = actions.createEl("button", {text: "New", cls: "fiveetools-btn"});
	const deleteBtn = actions.createEl("button", {text: "Delete", cls: "fiveetools-btn fiveetools-btn--ghost"});
	const dmScreenBtn = actions.createEl("button", {
		text: "DM screen",
		cls: "fiveetools-btn fiveetools-btn--ghost",
		attr: {type: "button", title: "Pin this note on the DM screen"},
	});
	dmScreenBtn.addEventListener("click", () => {
		try {
			const title = entryLabel({fields: parsed.fields, path: selectedPath});
			pinCampaignNotePath(plugin, {path: selectedPath, title});
		} catch (e) {
			new Notice(e.message || "Could not pin.");
		}
	});
	const characterRow = catalogEl.createDiv({cls: "fiveetools-homebrew__row"});
	characterRow.style.display = "none";
	const characterSel = characterRow.createEl("select", {cls: "fiveetools-campaign__select"});
	const addCharacterBtn = characterRow.createEl("button", {text: "Add character", cls: "fiveetools-btn fiveetools-btn--ghost"});
	const listEl = catalogEl.createDiv({cls: "fiveetools-homebrew__list"});
	const importRow = catalogEl.createDiv({cls: "fiveetools-homebrew__row"});
	const importSel = importRow.createEl("select", {cls: "fiveetools-campaign__select"});
	const importBtn = importRow.createEl("button", {text: "Import from composer", cls: "fiveetools-btn fiveetools-btn--ghost"});
	const openComposerBtn = importRow.createEl("button", {text: "Open in composer", cls: "fiveetools-btn fiveetools-btn--ghost"});

	const emit = () => {
		onSessionChange?.({slug, sectionId, selectedPath});
	};

	const clearEncounterRoster = () => {
		formEl.removeClass("fiveetools-campaign--encounter");
		formEl.querySelector(".fiveetools-encounter__creatures")?.remove();
	};

	const syncChrome = () => {
		const show = !!slug && sectionId !== "overview";
		chromeEl.style.display = show ? "" : "none";
		addBtn.disabled = !show;
	};

	const showPlaceholder = (text) => {
		closeCampaignNote(plugin);
		clearEncounterRoster();
		bodyEl.empty();
		resultEl.addClass("fiveetools-campaign-reader");
		resultEl.removeClass("fiveetools-campaign-encounter");
		bodyEl.createEl("p", {
			cls: "fiveetools-view__meta",
			text: text || (sectionId === "encounters"
				? "Create or import an encounter."
				: sectionId === "players"
					? "Add a character, or create a note."
					: "Create a campaign, then a note."),
		});
		syncChrome();
	};

	const currentSnapshot = () => parsed.snapshot;

	const paintCampaignSelect = () => {
		campaignSel.empty();
		if (!campaigns.length) {
			campaignSel.createEl("option", {text: "No campaigns", attr: {value: ""}});
			return;
		}
		for (const it of campaigns) {
			const opt = campaignSel.createEl("option", {text: it.name, attr: {value: it.slug}});
			if (it.slug === slug) opt.selected = true;
		}
	};

	const paintTabs = () => {
		tabs.empty();
		for (const section of CAMPAIGN_SECTIONS) {
			const btn = tabs.createEl("button", {
				cls: `fiveetools-homebrew__tab${section.id === sectionId ? " is-active" : ""}`,
				text: section.label,
			});
			btn.toggleAttribute("disabled", !slug);
			btn.addEventListener("click", () => {
				void (async () => {
					sectionId = section.id;
					selectedPath = "";
					parsed = parseCampaignMarkdown("");
					if (sectionId === "overview") await loadOverview();
					else await reloadEntries();
					emit();
				})();
			});
		}
	};

	const paintImport = () => {
		const show = !!slug && sectionId === "encounters";
		importRow.style.display = show ? "" : "none";
		importSel.empty();
		const saved = listSavedEncounters();
		openComposerBtn.disabled = !show || !selectedPath;
		if (!saved.length) {
			importSel.createEl("option", {text: "No saved encounters", attr: {value: ""}});
			importBtn.disabled = true;
			void paintCharacterRow();
			return;
		}
		importBtn.disabled = false;
		for (const it of saved) {
			importSel.createEl("option", {text: it.name, attr: {value: it.id}});
		}
		void paintCharacterRow();
	};

	const paintCharacterRow = async () => {
		const show = !!slug && sectionId === "players";
		characterRow.style.display = show ? "" : "none";
		characterSel.empty();
		if (!show) return;
		const chars = await listCharacters(plugin);
		if (!chars.length) {
			characterSel.createEl("option", {text: "No characters", attr: {value: ""}});
			addCharacterBtn.disabled = true;
			return;
		}
		addCharacterBtn.disabled = false;
		for (const it of chars) {
			const id = String(it.fields?.ddb_id || "");
			const label = [it.fields?.name, it.fields?.classes].filter(Boolean).join(" · ") || id;
			characterSel.createEl("option", {text: label, attr: {value: id}});
		}
	};

	const syncListSelection = () => {
		deleteBtn.disabled = !selectedPath;
		openComposerBtn.disabled = sectionId !== "encounters" || !selectedPath;
		const canPinNote = !!selectedPath && sectionId !== "overview" && sectionId !== "encounters";
		dmScreenBtn.disabled = !canPinNote;
		dmScreenBtn.style.display = sectionId === "overview" || sectionId === "encounters" ? "none" : "";
		listEl.querySelectorAll(".fiveetools-homebrew__hit").forEach((el) => {
			el.classList.toggle("is-selected", el.dataset.path === selectedPath);
		});
	};

	const paintList = () => {
		const scrollTop = listEl.scrollTop || 0;
		listEl.empty();
		const isOverview = sectionId === "overview";
		searchEl.style.display = isOverview ? "none" : "";
		actions.style.display = isOverview ? "none" : "";
		noteNameEl.style.display = isOverview ? "none" : "";
		newBtn.style.display = isOverview ? "none" : "";
		deleteBtn.style.display = isOverview ? "none" : "";
		noteNameEl.setAttribute("placeholder", "Name (optional)");
		syncChrome();
		if (!slug) {
			listEl.createEl("div", {cls: "fiveetools-modal__empty", text: "Create a campaign to begin."});
			syncListSelection();
			return;
		}
		if (isOverview) {
			listEl.createEl("div", {cls: "fiveetools-modal__empty", text: "Campaign overview."});
			syncListSelection();
			return;
		}
		const needle = String(searchEl.value || "").trim().toLowerCase();
		const shown = entries.filter(it => {
			const name = entryLabel(it).toLowerCase();
			return !needle || name.includes(needle);
		});
		if (!shown.length) {
			listEl.createEl("div", {cls: "fiveetools-modal__empty", text: "No entries."});
			syncListSelection();
			return;
		}
		for (const it of shown) {
			const row = listEl.createEl("button", {
				cls: `fiveetools-homebrew__hit${it.path === selectedPath ? " is-selected" : ""}`,
				attr: {"data-path": it.path},
			});
			row.createEl("div", {cls: "fiveetools-modal__name", text: entryLabel(it)});
			row.addEventListener("click", () => {
				if (it.scene) {
					plugin._mapSession = {
						...(plugin._mapSession || {}),
						scenePath: it.path,
						filePath: "",
						activeLayerId: "",
					};
					onOpenMap?.();
					return;
				}
				void openPath(it.path);
			});
			if (sectionId === "encounters") {
				const send = listEl.createEl("button", {
					text: "Send to simulation",
					cls: "fiveetools-btn fiveetools-btn--ghost fiveetools-campaign__send",
					attr: {type: "button"},
				});
				send.addEventListener("click", () => { void sendEncounterToSim(it); });
			}
		}
		listEl.scrollTop = scrollTop;
		syncListSelection();
	};

	const sendEncounterToSim = async (entry) => {
		const players = await listEntries(plugin, slug, "players");
		const known = new Set((await listCharacters(plugin)).map(record => String(record.fields?.ddb_id || "").trim()).filter(Boolean));
		const partyIds = [];
		for (const player of players) {
			const id = String(player.fields?.character || "").trim();
			if (id && known.has(id) && !partyIds.includes(id)) partyIds.push(id);
		}
		const added = [];
		let skipped = 0;
		for (const combatant of entry.snapshot?.combatants || []) {
			if (!combatant?.doc?.n) {
				skipped += 1;
				continue;
			}
			added.push({
				id: String(combatant.id || `c${added.length + 1}`),
				label: String(combatant.label || combatant.doc.n),
				hpMax: combatant.hpMax ?? null,
				hpCurrent: combatant.hpCurrent ?? combatant.hp ?? combatant.hpMax ?? null,
				tempHp: combatant.tempHp ?? 0,
				condition: combatant.condition || "",
				ac: combatant.ac ?? null,
				cr: combatant.cr ?? "",
				dex: combatant.dex ?? null,
				passive: combatant.passive ?? null,
				initiative: combatant.initiative ?? null,
				initScore: combatant.initScore ?? null,
				...(combatant.ent ? {ent: JSON.parse(JSON.stringify(combatant.ent))} : {}),
				...(combatant.scaleBase ? {scaleBase: JSON.parse(JSON.stringify(combatant.scaleBase))} : {}),
				doc: {
					n: combatant.doc.n,
					u: combatant.doc.u || "",
					s: combatant.doc.s || "",
					c: combatant.doc.c,
					cf: combatant.doc.cf,
					sA: combatant.doc.sA,
				},
			});
		}
		plugin._simSession = {
			...(plugin._simSession || {}),
			partyIds,
			threat: "creatures",
			added,
			encounterId: "",
		};
		if (!partyIds.length) new Notice("That campaign has no linked characters.");
		if (skipped) new Notice(`Skipped ${skipped} ${skipped === 1 ? "creature" : "creatures"} with no stat block.`);
		onOpenSim?.();
	};

	const editorHost = () => {
		clearEncounterRoster();
		resultEl.removeClass("fiveetools-campaign-encounter");
		resultEl.addClass("fiveetools-campaign-reader");
		let wrap = bodyEl.querySelector(".fiveetools-campaign__editor");
		if (!wrap) {
			bodyEl.empty();
			resultEl.addClass("fiveetools-campaign-reader");
			wrap = bodyEl.createDiv({cls: "fiveetools-campaign__editor"});
		}
		syncChrome();
		return wrap;
	};

	const paintEncounterPane = () => {
		closeCampaignNote(plugin);
		resultEl.addClass("fiveetools-campaign-reader");
		resultEl.removeClass("fiveetools-campaign-encounter");
		bodyEl.empty();
		formEl.addClass("fiveetools-campaign--encounter");
		syncChrome();
		let creaturesEl = formEl.querySelector(".fiveetools-encounter__creatures");
		if (!creaturesEl) {
			creaturesEl = formEl.createDiv({cls: "fiveetools-encounter__creatures"});
			const head = creaturesEl.createDiv({cls: "fiveetools-campaign__enchead"});
			head.createEl("h3", {text: "Creatures"});
			const mapBtn = head.createEl("button", {text: "Map", cls: "fiveetools-btn", attr: {type: "button"}});
			mapBtn.addEventListener("click", () => onOpenMap?.());
			creaturesEl.createDiv({cls: "fiveetools-encounter__roster"});
		}
		const rosterEl = creaturesEl.querySelector(".fiveetools-encounter__roster");
		let combatants = combatantsFromSnapshot(parsed.snapshot);
		let selectedId = combatants[0]?.id || null;

		const persist = async () => {
			const snapshot = {
				sourceId: parsed.snapshot?.sourceId || "",
				party: parsed.snapshot?.party || null,
				combatants: snapshotCombatants(combatants),
			};
			parsed = {...parsed, snapshot};
			const written = await writeEntry(plugin, slug, "encounters", {
				path: selectedPath,
				fields: {
					...parsed.fields,
					name: parsed.fields?.name || fileStem(selectedPath),
				},
				body: parsed.body,
				snapshot,
			});
			if (written?.path && written.path !== selectedPath) {
				selectedPath = written.path;
				emit();
			}
		};

		const openSelected = () => {
			const hit = combatants.find(it => it.id === selectedId);
			if (!hit?.doc) {
				bodyEl.empty();
				bodyEl.createEl("p", {
					cls: "fiveetools-view__meta",
					text: combatants.length ? "Select a creature." : "No creatures yet.",
				});
				return;
			}
			void renderEntityPanel(bodyEl, plugin, hit.doc, {
				entity: hit.ent || null,
				scaleBase: hit.scaleBase || null,
				onApplyStats: (ent, base) => {
					if (!applyTemplateToGroup(combatants, hit, ent, base)) return;
					paintRoster();
					void persist().catch((e) => new Notice(e.message || "Could not save encounter."));
				},
			});
		};

		const syncRosterSelection = () => {
			rosterEl.querySelectorAll(".fiveetools-encounter__combatant").forEach((el) => {
				el.classList.toggle("is-selected", el.dataset.id === selectedId);
			});
		};

		const paintRoster = () => {
			const scrollTop = rosterEl.scrollTop || 0;
			rosterEl.empty();
			if (!combatants.length) {
				rosterEl.createEl("p", {
					cls: "fiveetools-view__meta",
					text: "No creatures yet. Open in composer to add some.",
				});
				return;
			}
			for (const group of listKindGroups(combatants)) {
				const shell = rosterEl.createDiv({cls: "fiveetools-encounter__group"});
				const selectGroup = () => {
					const pick = group.members.find(m => m.id === selectedId) || group.members[0];
					if (!pick) return;
					selectedId = pick.id;
					syncRosterSelection();
					openSelected();
				};
				const head = shell.createDiv({cls: "fiveetools-encounter__group-head"});
				const title = head.createDiv({cls: "fiveetools-encounter__group-title"});
				title.createEl("span", {
					cls: "fiveetools-encounter__group-name",
					text: group.members.length > 1 ? `${group.label} ×${group.members.length}` : group.label,
				});
				const headActions = head.createDiv({cls: "fiveetools-encounter__group-actions"});
				const addBtn = headActions.createEl("button", {
					text: "+",
					cls: "fiveetools-encounter__hpbtn",
					attr: {type: "button", title: "Add another"},
				});
				addBtn.addEventListener("click", (evt) => {
					evt.preventDefault();
					evt.stopPropagation();
					const sample = group.members[group.members.length - 1];
					const next = withCombatantCopy(combatants, sample);
					combatants = next.combatants;
					if (next.added) selectedId = next.added.id;
					paintRoster();
					openSelected();
					void persist().catch((e) => new Notice(e.message || "Could not save encounter."));
				});
				head.addEventListener("click", (evt) => {
					if (evt.target.closest(".fiveetools-encounter__group-actions")) return;
					selectGroup();
				});
				const statsEl = paintGroupSharedStats(shell, group.members[0]);
				statsEl?.addEventListener("click", () => selectGroup());
				const body = shell.createDiv({cls: "fiveetools-encounter__group-body"});
				for (const combatant of group.members) {
					renderCombatantRow(body, combatant, {
						app,
						plugin,
						selected: combatant.id === selectedId,
						onSelect: () => {
							selectedId = combatant.id;
							syncRosterSelection();
							openSelected();
						},
						onHp: (nextHp) => {
							combatant.hpCurrent = nextHp;
							paintRoster();
							void persist().catch((e) => new Notice(e.message || "Could not save HP."));
						},
						onTempHp: (nextTemp) => {
							combatant.tempHp = nextTemp;
							paintRoster();
							void persist().catch((e) => new Notice(e.message || "Could not save temp HP."));
						},
						onCondition: (nextCond) => {
							const text = String(nextCond || "").trim();
							combatant.condition = text;
							combatant.conditions = text ? [text] : [];
							paintRoster();
							void persist().catch((e) => new Notice(e.message || "Could not save condition."));
						},
						onRemove: () => {
							combatants = combatants.filter(it => it.id !== combatant.id);
							if (selectedId === combatant.id) selectedId = combatants[combatants.length - 1]?.id || null;
							paintRoster();
							openSelected();
							void persist().catch((e) => new Notice(e.message || "Could not save encounter."));
						},
					});
				}
			}
			rosterEl.scrollTop = scrollTop;
		};

		paintRoster();
		openSelected();
	};

	const paintEditor = async () => {
		if (!slug || !selectedPath) {
			showPlaceholder();
			return;
		}
		if (sectionId === "encounters") {
			paintEncounterPane();
			return;
		}
		const file = app?.vault?.getAbstractFileByPath?.(selectedPath);
		if (!file || file.children) {
			showPlaceholder("Note is missing.");
			return;
		}
		const linkedId = sectionId === "players" ? String(parsed.fields?.character || "").trim() : "";
		try {
			if (linkedId) {
				closeCampaignNote(plugin);
				bodyEl.empty();
				resultEl.addClass("fiveetools-campaign-reader");
				const card = bodyEl.createDiv();
				await renderCharacterCard(card, plugin, linkedId);
				if (!bodyEl.isConnected) return;
				syncChrome();
				return;
			}
			await openCampaignNote(plugin, editorHost(), file);
		} catch (e) {
			showPlaceholder(e.message || "Could not open note.");
		}
	};

	const refreshParsed = async (filePath) => {
		const text = filePath ? await readEntryText(plugin, filePath) : "";
		parsed = parseCampaignMarkdown(text);
		paintImport();
	};

	const openPath = async (filePath) => {
		selectedPath = filePath || "";
		syncListSelection();
		await refreshParsed(selectedPath);
		await paintEditor();
		emit();
	};

	const loadOverview = async () => {
		entries = [];
		const [overview] = await listEntries(plugin, slug, "overview");
		paintTabs();
		paintImport();
		paintList();
		await openPath(overview?.path || "");
	};

	const reloadEntries = async () => {
		entries = slug ? await listEntries(plugin, slug, sectionId) : [];
		if (selectedPath && !entries.some(it => it.path === selectedPath)) selectedPath = "";
		paintTabs();
		paintImport();
		paintList();
		if (selectedPath) await openPath(selectedPath);
		else {
			parsed = parseCampaignMarkdown("");
			showPlaceholder();
			emit();
		}
	};

	const reloadCampaigns = async () => {
		campaigns = await listCampaigns(plugin);
		if (slug && !campaigns.some(it => it.slug === slug)) slug = campaigns[0]?.slug || "";
		if (!slug && campaigns[0]) slug = campaigns[0].slug;
		paintCampaignSelect();
		if (!slug) {
			sectionId = "overview";
			selectedPath = "";
			parsed = parseCampaignMarkdown("");
			entries = [];
			paintTabs();
			paintImport();
			paintList();
			showPlaceholder();
			return;
		}
		if (sectionId === "overview") await loadOverview();
		else await reloadEntries();
	};

	const onVaultModify = (file) => {
		if (!file?.path) return;
		if (file.path === selectedPath || entries.some(it => it.path === file.path)) {
			void (async () => {
				if (sectionId === "overview") {
					campaigns = await listCampaigns(plugin);
					paintCampaignSelect();
				} else {
					entries = await listEntries(plugin, slug, sectionId);
				}
				if (file.path === selectedPath) await refreshParsed(selectedPath);
				else paintList();
			})();
		}
	};
	const onVaultRename = (file, oldPath) => {
		if (selectedPath === oldPath) {
			selectedPath = file?.path || "";
			emit();
		}
		onVaultModify(file);
	};

	plugin._campaignVaultOff?.();
	const modifyRef = app?.vault?.on?.("modify", onVaultModify);
	const renameRef = app?.vault?.on?.("rename", onVaultRename);
	plugin._campaignVaultOff = () => {
		app?.vault?.offref?.(modifyRef);
		app?.vault?.offref?.(renameRef);
	};

	paintCampaignSelect();
	paintTabs();
	paintImport();
	paintList();
	showPlaceholder();

	campaignSel.addEventListener("change", () => {
		void (async () => {
			slug = campaignSel.value;
			sectionId = "overview";
			selectedPath = "";
			parsed = parseCampaignMarkdown("");
			await reloadCampaigns();
			emit();
		})();
	});
	newCampaignBtn.addEventListener("click", async () => {
		try {
			const created = await createCampaign(plugin, newNameEl.value);
			newNameEl.value = "";
			slug = created.slug;
			sectionId = "overview";
			selectedPath = "";
			await reloadCampaigns();
			emit();
			new Notice(`Created ${created.name}.`);
		} catch (e) {
			new Notice(e.message || "Could not create campaign.");
		}
	});
	deleteCampaignBtn.addEventListener("click", async () => {
		if (!slug) return;
		const label = campaigns.find(it => it.slug === slug)?.name || slug;
		if (typeof window !== "undefined" && !window.confirm(`Delete campaign ${label}?`)) return;
		closeCampaignNote(plugin);
		await deleteCampaign(plugin, slug);
		slug = "";
		selectedPath = "";
		parsed = parseCampaignMarkdown("");
		await reloadCampaigns();
		emit();
	});
	searchEl.addEventListener("input", () => paintList());
	const createNewInSection = async () => {
		try {
			if (sectionId === "encounters") {
				if (!slug) throw new Error("Create a campaign first.");
				const name = String(noteNameEl.value || "").trim();
				noteNameEl.value = "";
				const next = {
					combatants: [],
					selectedId: null,
					name,
					savedId: null,
					pickedId: null,
					showBlank: false,
					blankDraft: null,
					saveToHomebrew: false,
				};
				setEncounterInstance(next);
				onOpenComposer?.(next, {slug, selectedPath: ""});
				return;
			}
			const created = await createEntry(plugin, slug, sectionId, noteNameEl.value);
			noteNameEl.value = "";
			entries = await listEntries(plugin, slug, sectionId);
			paintList();
			await openPath(created.path);
			new Notice(`Created ${entryLabel(created)}.`);
		} catch (e) {
			new Notice(e.message || "Could not create note.");
		}
	};
	newBtn.addEventListener("click", () => { void createNewInSection(); });
	addBtn.addEventListener("click", () => { void createNewInSection(); });
	deleteBtn.addEventListener("click", async () => {
		if (!selectedPath) return;
		const label = entryLabel({fields: parsed.fields, path: selectedPath});
		if (typeof window !== "undefined" && !window.confirm(`Delete ${label}?`)) return;
		closeCampaignNote(plugin);
		await deleteEntry(plugin, selectedPath);
		selectedPath = "";
		parsed = parseCampaignMarkdown("");
		await reloadEntries();
		emit();
	});
	importBtn.addEventListener("click", async () => {
		const saved = listSavedEncounters().find(it => it.id === importSel.value);
		if (!saved) {
			new Notice("Save an encounter in the composer first.");
			return;
		}
		try {
			const written = await writeEntry(plugin, slug, "encounters", entryFromSavedEncounter(saved));
			entries = await listEntries(plugin, slug, sectionId);
			paintList();
			await openPath(written.path);
			new Notice(`Imported ${saved.name}.`);
		} catch (e) {
			new Notice(e.message || "Could not import encounter.");
		}
	});
	addCharacterBtn.addEventListener("click", async () => {
		const id = String(characterSel.value || "").trim();
		if (!id || !slug) return;
		try {
			const existing = entries.find(it => String(it.fields?.character || "") === id);
			if (existing) {
				await openPath(existing.path);
				return;
			}
			const chars = await listCharacters(plugin);
			const hit = chars.find(it => String(it.fields?.ddb_id || "") === id);
			const name = String(hit?.fields?.name || id);
			const written = await writeEntry(plugin, slug, "players", {
				fields: {name, character: id},
				body: `# ${name}\n\n`,
			});
			entries = await listEntries(plugin, slug, sectionId);
			paintList();
			await openPath(written.path);
			new Notice(`Added ${name}.`);
		} catch (e) {
			new Notice(e.message || "Could not add that character.");
		}
	});
	openComposerBtn.addEventListener("click", async () => {
		if (!selectedPath) return;
		const text = await readEntryText(plugin, selectedPath);
		parsed = parseCampaignMarkdown(text);
		const next = sessionFromCampaignEncounter({
			fields: {name: parsed.fields?.name || fileStem(selectedPath)},
			snapshot: currentSnapshot() || {combatants: []},
		});
		setEncounterInstance(next);
		onOpenComposer?.(next, {slug, selectedPath});
	});

	void reloadCampaigns().catch((e) => {
		new Notice(e.message || "Could not load campaigns.");
		paintCampaignSelect();
		paintTabs();
		paintImport();
		paintList();
		showPlaceholder(e.message || "Could not load campaigns.");
	});
}
