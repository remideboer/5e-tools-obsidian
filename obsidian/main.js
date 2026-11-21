import {Notice, Platform, Plugin} from "obsidian";
import {DEFAULT_SETTINGS, VIEW_TYPE_FIVEETOOLS, VIEW_TYPE_FIVEETOOLS_LIBRARY, VIEW_TYPE_FIVEETOOLS_MAP_PLAYER, VIEW_TYPE_FIVEETOOLS_TABLE} from "./src/constants.js";
import {FiveEToolsView} from "./src/entity-view.js";
import {configureFiveEToolsRoot, setStyleHint} from "./src/fiveetools-host.js";
import {ICON_ID, registerFiveEToolsIcon} from "./src/icon.js";
import {FiveEToolsLibraryView, libraryStateFromDoc} from "./src/library-view.js";
import {validatePluginData} from "./src/local-fs.js";
import {pluginVaultDir} from "./src/plugin-dir.js";
import {ensureSearchIndex, indexHomebrewDocs} from "./src/search-index.js";
import {cacheBrewInDataLoader, loadHomebrewFromVault} from "./src/homebrew-store.js";
import {flushEncounterSave, getEncounterInstance, loadEncountersFromVault, setEncounterInstance} from "./src/encounter-store.js";
import {flushDmScreenSave, getDmScreenBoard, loadDmScreenFromVault} from "./src/dm-screen-store.js";
import {FiveEToolsSettingTab} from "./src/settings.js";
import {registerLinkSuggest} from "./src/link-suggest.js";
import {registerFiveETagPostProcessor} from "./src/fivee-tag.js";
import {FiveEToolsMapPlayerView, teardownMapView, toggleMapPlayerZoomFreeze} from "./src/map-view.js";
import {FiveEToolsTableView} from "./src/table-view.js";
import {registerHeicImport} from "./src/heic-import.js";
import {bindImageViewer} from "./src/image-zoom.js";
import {installInputClears} from "./src/search-field.js";
import {sameShortcut, shortcutFromEvent} from "./src/shortcuts.js";

export default class FiveEToolsPlugin extends Plugin {
	async onload () {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
		if (this.settings.fiveEToolsPath != null) {
			delete this.settings.fiveEToolsPath;
			await this.saveSettings();
		}
		if (this.settings.convertHeicOnPaste == null) this.settings.convertHeicOnPaste = true;
		if (!this.settings.tableInitBackground) this.settings.tableInitBackground = DEFAULT_SETTINGS.tableInitBackground;
		if (!this.settings.tableInitText) this.settings.tableInitText = DEFAULT_SETTINGS.tableInitText;
		setStyleHint(this.settings.style);
		registerFiveEToolsIcon();
		registerHeicImport(this);
		bindImageViewer(this);
		this.register(installInputClears());

		this.registerView(
			VIEW_TYPE_FIVEETOOLS,
			(leaf) => new FiveEToolsView(leaf, this),
		);
		this.registerView(
			VIEW_TYPE_FIVEETOOLS_LIBRARY,
			(leaf) => new FiveEToolsLibraryView(leaf, this),
		);
		this.registerView(
			VIEW_TYPE_FIVEETOOLS_MAP_PLAYER,
			(leaf) => new FiveEToolsMapPlayerView(leaf, this),
		);
		this.registerView(
			VIEW_TYPE_FIVEETOOLS_TABLE,
			(leaf) => new FiveEToolsTableView(leaf, this),
		);

		this.addCommand({
			id: "open-library",
			name: "Open library",
			callback: () => this.openLibrary(),
		});
		this.addCommand({
			id: "open-dm-screen",
			name: "Open DM screen",
			callback: () => this.openLibrarySection("dmscreen"),
		});
		this.addCommand({
			id: "open-table",
			name: "Open Table",
			callback: () => this.openLibrarySection("table"),
		});
		this.registerDomEvent(window, "keydown", (evt) => this.onAppShortcut(evt), {capture: true});
		this.addCommand({
			id: "search",
			name: "Search",
			callback: () => this.openSearch(),
		});
		this.addCommand({
			id: "toggle-map-player-zoom-freeze",
			name: "Toggle freeze player zoom",
			callback: () => toggleMapPlayerZoomFreeze(this),
		});
		this.addCommand({
			id: "toggle-public-dice-rolls",
			name: "Toggle public dice rolls",
			callback: async () => {
				this.settings.dicePublic = !this.settings.dicePublic;
				await this.saveSettings();
				this._syncPublicRollsBtn?.();
				new Notice(this.settings.dicePublic ? "Public dice rolls on" : "Public dice rolls off");
			},
		});

		this.addRibbonIcon(ICON_ID, "Open 5etools library", () => this.openLibrary());
		this.addSettingTab(new FiveEToolsSettingTab(this.app, this));
		registerLinkSuggest(this);
		registerFiveETagPostProcessor(this);
	}

	async saveSettings () {
		await this.saveData(this.settings);
	}

	getDataRoot () {
		return pluginVaultDir(this);
	}

	async ensureReady () {
		const check = await validatePluginData(this);
		if (!check.ok) {
			new Notice(check.error);
			return false;
		}
		configureFiveEToolsRoot(this, {imageBaseUrl: this.settings.imageBaseUrl});
		setStyleHint(this.settings.style);
		await ensureSearchIndex(this);
		await loadHomebrewFromVault(this);
		cacheBrewInDataLoader();
		indexHomebrewDocs();
		await loadEncountersFromVault(this);
		if (!this._encounterSession) this._encounterSession = getEncounterInstance();
		await loadDmScreenFromVault(this);
		if (!this._dmScreenBoard) this._dmScreenBoard = getDmScreenBoard();
		return true;
	}

	onunload () {
		if (this._encounterSession) setEncounterInstance(this._encounterSession);
		void flushEncounterSave(this);
		void flushDmScreenSave(this);
		teardownMapView(this, {closePlayer: true});
	}

	async openSearch () {
		await this.openLibrary();
		const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_FIVEETOOLS_LIBRARY)[0];
		const view = leaf?.view;
		if (view instanceof FiveEToolsLibraryView) view.focusGlobalSearch();
	}

	onAppShortcut (evt) {
		if (evt.repeat) return;
		const pressed = shortcutFromEvent(evt);
		if (!pressed) return;
		if (this._capturingShortcut) {
			evt.preventDefault();
			evt.stopImmediatePropagation();
			const take = this._capturingShortcut;
			this._capturingShortcut = null;
			void take(pressed);
			return;
		}
		const table = this.settings.tableShortcut;
		const dm = this.settings.dmScreenShortcut;
		if (sameShortcut(pressed, table)) {
			evt.preventDefault();
			evt.stopImmediatePropagation();
			void this.openLibrarySection("table");
			return;
		}
		if (sameShortcut(pressed, dm)) {
			evt.preventDefault();
			evt.stopImmediatePropagation();
			void this.openLibrarySection("dmscreen");
		}
	}

	async openLibrarySection (navId) {
		const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_FIVEETOOLS_LIBRARY)[0];
		const view = leaf?.view;
		if (view instanceof FiveEToolsLibraryView && view.navId === navId) {
			this.app.workspace.revealLeaf(leaf);
			return;
		}
		await this.openLibrary({navId});
	}

	async openLibrary (opts = {}) {
		if (!await this.ensureReady()) return;
		const {workspace} = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_FIVEETOOLS_LIBRARY)[0];
		if (!leaf) {
			leaf = workspace.getLeaf(false) || workspace.getLeaf(true);
			const state = opts.doc
				? libraryStateFromDoc(opts.doc)
				: (opts.navId ? {navId: opts.navId} : {});
			if (opts.bestiaryFilters) this._pendingBestiaryFilters = opts.bestiaryFilters;
			if (opts.lootSession) this._lootSession = opts.lootSession;
			await leaf.setViewState({
				type: VIEW_TYPE_FIVEETOOLS_LIBRARY,
				active: true,
				state,
			});
			return;
		}
		workspace.revealLeaf(leaf);
		const view = leaf.view;
		if (view instanceof FiveEToolsLibraryView) {
			if (opts.bestiaryFilters) view.applyBestiaryFilters(opts.bestiaryFilters);
			if (opts.lootSession) this._lootSession = opts.lootSession;
			if (opts.doc) await view.navigateToDoc(opts.doc);
			else if (opts.navId) view.selectNav(opts.navId);
		}
	}

	async openPreview (doc) {
		if (!doc) return;
		if (!await this.ensureReady()) return;
		const {workspace} = this.app;
		try {
			let leaf = workspace.getLeavesOfType(VIEW_TYPE_FIVEETOOLS)[0];
			if (!leaf) {
				if (!Platform.isMobile && typeof workspace.openPopoutLeaf === "function") {
					leaf = workspace.openPopoutLeaf({size: {width: 560, height: 760}});
				} else {
					leaf = workspace.getLeaf("split") || workspace.getLeaf(true);
				}
				await leaf.setViewState({
					type: VIEW_TYPE_FIVEETOOLS,
					active: true,
				});
			}
			workspace.revealLeaf(leaf);
			const view = leaf.view;
			if (view instanceof FiveEToolsView) {
				await view.showDoc(doc);
				return;
			}
			await leaf.setViewState({
				type: VIEW_TYPE_FIVEETOOLS,
				active: true,
			});
			if (leaf.view instanceof FiveEToolsView) await leaf.view.showDoc(doc);
		} catch (e) {
			new Notice(e.message || "Could not open preview.");
		}
	}
}
