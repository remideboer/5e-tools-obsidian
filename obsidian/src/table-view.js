import {ItemView, Menu, Notice, setIcon} from "obsidian";
import {VIEW_TYPE_FIVEETOOLS_TABLE, tableInitHeightPercent} from "./constants.js";
import {acOf, avatarFrom, characterId, hpOf} from "./dpr-view.js";
import {presentRoll, rollInitiative} from "./dice-roll.js";
import {ensureTableRollHistoryHud, removeTableRollHistoryHud} from "./roll-history.js";
import {rosterName, listCharacters} from "./character-store.js";
import {listCampaigns, listEntries} from "./campaign-store.js";
import {getEncounterInstance, getSavedEncounter, listSavedEncounters, loadEncountersFromVault} from "./encounter-store.js";
import {
	addCombatants,
	applyGroupInitScore,
	kindKey,
	listKindGroups,
	reorderCombatantsByGroups,
	sortGroupsByInitiative,
} from "./encounter-view.js";
import {ensureSearchIndex, searchEntities} from "./search-index.js";
import {clearSearchInput, createSearchInput} from "./search-field.js";
import {loadEntity} from "./entity-loader.js";
import {resolveTokenImage} from "./image-resolver.js";
import {ICON_ID} from "./icon.js";
import {ensureTableSession, onTableChange, refreshTable, bindTableEncounterSync} from "./table-session.js";
import {mountTableOverlay, repaintTableMarks, setTableLaser} from "./table-overlay.js";
import {TABLE_ICON_CREDIT} from "./table-icons.js";
import {applyPinch} from "./image-zoom.js";

let nextId = 1;

export class FiveEToolsTableView extends ItemView {
	constructor (leaf, plugin) {
		super(leaf);
		this.plugin = plugin;
		this._off = null;
		this._objectUrl = "";
	}

	getViewType () {
		return VIEW_TYPE_FIVEETOOLS_TABLE;
	}

	getDisplayText () {
		return "Table";
	}

	getIcon () {
		return ICON_ID;
	}

	async onOpen () {
		this.contentEl.addClass("fiveetools-table-player");
		this._off = onTableChange(() => this.paint());
		this._onTurnKey = (evt) => onInitiativeKey(this.plugin, evt);
		this.contentEl.win?.addEventListener("keydown", this._onTurnKey);
		markTableWindow(this, true);
		this.paint();
		this.contentEl.onWindowMigrated?.(() => {
			markTableWindow(this, true);
			this.paint();
		});
	}

	async onClose () {
		this._off?.();
		this._off = null;
		this.contentEl.win?.removeEventListener("keydown", this._onTurnKey);
		this._onTurnKey = null;
		this.frame?.remove();
		this.frame = null;
		this.overlay?.destroy();
		this.overlay = null;
		markTableWindow(this, false);
		this.revokeUrl();
		this.contentEl.empty();
	}

	revokeUrl () {
		if (!this._objectUrl) return;
		const url = this.contentEl?.win?.URL || URL;
		try { url.revokeObjectURL(this._objectUrl); } catch (_) { /* ignore */ }
		this._objectUrl = "";
	}

	paint () {
		const session = ensureTableSession(this.plugin);
		const frame = this.frame;
		if (!frame) return;
		this.overlay?.destroy();
		this.overlay = null;
		frame.empty?.();
		while (frame.firstChild) frame.removeChild(frame.firstChild);
		const src = imageSrc(this, session);
		if (src) {
			const img = this.contentEl.win.document.createElement("img");
			img.className = "fiveetools-table-player__image";
			img.alt = "";
			img.src = src;
			frame.appendChild(img);
			this.overlay = mountTableOverlay(frame, {
				plugin: this.plugin,
				session,
				imageEl: img,
			});
		}
		if (session.showRoster !== false && placedChips(session).length) paintPlayerRoster(frame, session, this.contentEl.win.document, this.plugin);
		ensureTableRollHistoryHud(this.contentEl.win.document);
	}
}

function markTableWindow (view, on) {
	document.body.classList.remove("fiveetools-table-window");
	const win = view?.contentEl?.win;
	const body = view?.contentEl?.doc?.body;
	if (!win || win === window || !body) return;
	body.classList.toggle("fiveetools-table-window", on);
	if (!on) {
		removeTableRollHistoryHud(view.contentEl.doc);
		return;
	}
	if (!view.frame || view.frame.ownerDocument !== win.document) mountTableFrame(view);
	ensureTableRollHistoryHud(view.contentEl.doc);
	view.contentEl.doc.title = "Table";
	win.document.documentElement.style.background = "#000";
	body.style.background = "#000";
}

function mountTableFrame (view) {
	const win = view.contentEl.win;
	if (!win || win === window) return;
	view.frame?.remove();
	const frame = win.document.createElement("div");
	frame.className = "fiveetools-table-player__frame";
	win.document.body.appendChild(frame);
	view.frame = frame;
	frame.addEventListener("contextmenu", (evt) => {
		evt.preventDefault();
		const img = evt.target?.closest?.("img");
		const src = img && !img.classList?.contains("fiveetools-table-player__image") ? (img.currentSrc || img.src || "") : "";
		const menu = new Menu();
		fillTableMenu(view.plugin, menu, src, evt);
		menu.showAtMouseEvent(evt);
	});
}

function imageSrc (view, session) {
	view.revokeUrl();
	if (session.imageBytes) {
		const urlApi = view.contentEl?.win?.URL || URL;
		const blob = new Blob([session.imageBytes], {type: session.imageType || "image/png"});
		view._objectUrl = urlApi.createObjectURL(blob);
		return view._objectUrl;
	}
	return session.image || "";
}

function paintPlayerRoster (host, session, doc, plugin, {mirror = false} = {}) {
	const panel = doc.createElement("div");
	panel.className = `fiveetools-table-player__roster${mirror ? " is-mirror" : ""}`;
	const settings = plugin?.settings || {};
	const pct = tableInitHeightPercent(settings);
	const scale = pct / 4;
	panel.style.background = settings.tableInitBackground || "#000000";
	panel.style.color = settings.tableInitText || "#ffffff";
	if (!mirror) {
		panel.style.fontSize = `${pct}vh`;
		panel.style.width = `min(${Math.round(440 * scale)}px, ${Math.min(92, 46 * scale)}vw)`;
	}
	const title = doc.createElement("h2");
	title.textContent = "Initiative";
	panel.appendChild(title);
	const current = currentTurnKey(session);
	const done = doneKeys(session);
	for (const chip of placedChips(session)) {
		const row = doc.createElement("div");
		row.className = `fiveetools-init-list__row${chip.key === current ? " is-current" : ""}${done.includes(chip.key) ? " is-done" : ""}`;
		row.addEventListener("click", () => selectTableTurn(plugin, chip.key));
		appendInitToken(row, chip);
		const name = doc.createElement("span");
		name.textContent = chip.label;
		row.appendChild(name);
		panel.appendChild(row);
	}
	host.appendChild(panel);
	fillMissingImages(plugin, session);
}

function chipImage (chip) {
	return chip.members?.find(member => member.image)?.image || "";
}

const FALLBACK_TOKEN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 5 6.2v5.3c0 4.2 2.9 7.2 7 8.8 4.1-1.6 7-4.6 7-8.8V6.2L12 3.2zm0 2.1 5 2.2v3.9c0 3-1.9 5.3-5 6.6-3.1-1.3-5-3.6-5-6.6V7.5l5-2.2z"/><circle cx="12" cy="11" r="2.1"/></svg>`;

export function appendInitToken (parent, chip) {
	const doc = parent.ownerDocument;
	const src = chipImage(chip);
	if (src) {
		const img = doc.createElement("img");
		img.className = "fiveetools-init-list__token";
		img.alt = "";
		img.src = src;
		parent.appendChild(img);
		return;
	}
	const mark = doc.createElement("span");
	mark.className = "fiveetools-init-list__token fiveetools-init-list__fallback";
	mark.innerHTML = FALLBACK_TOKEN;
	parent.appendChild(mark);
}

function fillMissingImages (plugin, session) {
	const seen = new Set();
	for (const combatant of session.combatants || []) {
		if (combatant.image || combatant._imageTried || !combatant.doc?.n) continue;
		const key = kindKey(combatant);
		if (seen.has(key)) continue;
		seen.add(key);
		for (const other of session.combatants) {
			if (kindKey(other) === key) other._imageTried = true;
		}
		rememberCreatureImage(plugin, combatant.doc).then(() => refreshTable(plugin));
	}
}

async function rememberCreatureImage (plugin, doc) {
	if (!doc?.n) return;
	const session = ensureTableSession(plugin);
	const key = kindKey({doc, label: doc.n});
	let url = "";
	try {
		const loaded = await loadEntity(doc);
		url = loaded?.ent ? (resolveTokenImage(loaded.ent, {imageBaseUrl: plugin?.settings?.imageBaseUrl})?.url || "") : "";
	} catch (_) { url = ""; }
	for (const combatant of session.combatants) {
		if (kindKey(combatant) === key) combatant.image = url;
	}
}

export function renderTableTool (listEl, readerEl, {plugin} = {}) {
	listEl.empty();
	listEl.addClass("fiveetools-table");
	readerEl?.empty();
	readerEl?.addClass("fiveetools-table-stage");
	const stage = readerEl?.createDiv({cls: "fiveetools-table-stage__grid"}) || listEl.createDiv({cls: "fiveetools-table-stage__grid"});
	const sourceEl = stage.createDiv({cls: "fiveetools-table__sources"});
	const rosterEl = stage.createDiv({cls: "fiveetools-table__board"});
	const mirrorEl = stage.createDiv({cls: "fiveetools-table__mirror"});
	plugin._tableMirrorCleanup?.();
	let mirrorCleanup = null;
	const paint = () => {
		paintSourceList(sourceEl, plugin);
		paintDmRoster(rosterEl, plugin);
		mirrorCleanup?.();
		mirrorCleanup = paintTableMirror(mirrorEl, plugin);
	};
	paint();
	plugin._tableToolUnsub?.();
	plugin._tableToolUnsub = onTableChange(() => {
		if (rosterEl.isConnected) paint();
	});
	plugin._tableMirrorCleanup = () => {
		mirrorCleanup?.();
		mirrorCleanup = null;
	};
	const box = listEl.createDiv({cls: "fiveetools-table__inserts"});
	void paintInserts(box, plugin);
}

const MIRROR_ZOOM_MIN = 1;
const MIRROR_ZOOM_MAX = 4;
const MIRROR_ZOOM_STEP = 0.25;

function paintTableMirror (host, plugin) {
	host.empty();
	const session = ensureTableSession(plugin);
	const ui = plugin._tableMarkUi || (plugin._tableMarkUi = {
		tool: "laser",
		color: "#ff3b30",
		stamp: "arrow",
		area: "circle",
		place: "A",
		zoom: 1,
		panX: 0,
		panY: 0,
	});
	if (!Number.isFinite(ui.zoom)) ui.zoom = 1;
	if (!Number.isFinite(ui.panX)) ui.panX = 0;
	if (!Number.isFinite(ui.panY)) ui.panY = 0;
	const toolbar = host.createDiv({cls: "fiveetools-table-mirror__toolbar"});
	const tools = [
		["laser", "mouse-pointer-2", "Laser"],
		["draw", "pencil", "Draw"],
		["write", "type", "Write"],
		["stamp", "stamp", "Stamp"],
		["area", "shapes", "Area"],
		["place", "map-pin", "Place"],
		["eraser", "eraser", "Eraser"],
	];
	const toolButtons = new Map();
	for (const [mode, icon, label] of tools) {
		const button = mirrorButton(toolbar, icon, label, () => activate(mode));
		toolButtons.set(mode, button);
	}
	const detail = toolbar.createDiv({cls: "fiveetools-table-mirror__detail"});
	const stampSelect = mirrorSelect(detail, "Stamp", [
		["arrow", "Arrow"],
		["circle", "Circle"],
		["x", "X"],
		["skull", "Skull"],
		["sword", "Sword"],
		["shield", "Shield"],
		["question", "Question"],
	], ui.stamp, value => { ui.stamp = value; });
	const areaSelect = mirrorSelect(detail, "Area", [
		["circle", "Circle"],
		["cone", "Cone"],
		["line", "Line"],
		["square", "Square"],
	], ui.area, value => { ui.area = value; });
	const placeSelect = mirrorSelect(detail, "Place", [
		["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"],
		["town", "Town"], ["village", "Village"], ["castle", "Castle"], ["cave", "Cave"],
		["camp", "Camp"], ["ruins", "Ruins"], ["temple", "Temple"], ["tower", "Tower"],
		["tavern", "Tavern"], ["dungeon", "Dungeon"], ["forest", "Forest"], ["mountain", "Mountain"],
		["bridge", "Bridge"], ["ship", "Ship"], ["danger", "Danger"], ["treasure", "Treasure"],
	], ui.place, value => { ui.place = value; });
	const textInput = detail.createEl("input", {
		cls: "fiveetools-table-mirror__text",
		attr: {type: "text", placeholder: "Tap the image, type, Enter"},
	});
	const color = mirrorSelect(toolbar, "Color", [
		["#ff3b30", "Red"],
		["#ffd60a", "Yellow"],
		["#ffffff", "White"],
		["#64d2ff", "Cyan"],
	], ui.color, value => { ui.color = value; });
	color.addClass("fiveetools-table-mirror__color");
	mirrorButton(toolbar, "undo-2", "Undo", () => {
		session.marks.pop();
		repaintTableMarks(plugin);
	});
	mirrorButton(toolbar, "trash-2", "Clear marks", () => {
		session.marks = [];
		repaintTableMarks(plugin);
	});
	const zoomLabel = toolbar.createSpan({cls: "fiveetools-table-mirror__zoom-label"});
	mirrorButton(toolbar, "zoom-out", "Zoom out", () => setZoom(clampMirrorZoom(ui.zoom, true) - MIRROR_ZOOM_STEP));
	mirrorButton(toolbar, "zoom-in", "Zoom in", () => setZoom(clampMirrorZoom(ui.zoom, true) + MIRROR_ZOOM_STEP));
	mirrorButton(toolbar, "locate-fixed", "Reset zoom", () => {
		ui.zoom = 1;
		ui.panX = 0;
		ui.panY = 0;
		applyView();
	});

	const surface = host.createDiv({cls: "fiveetools-table-mirror__surface"});
	const viewport = surface.createDiv({cls: "fiveetools-table-mirror__viewport"});
	const src = mirrorImageSrc(session);
	let objectUrl = "";
	let image = null;
	if (src.bytes) {
		objectUrl = URL.createObjectURL(new Blob([src.bytes], {type: src.type}));
		src.url = objectUrl;
	}
	if (src.url) {
		image = viewport.createEl("img", {cls: "fiveetools-table-player__image", attr: {src: src.url, alt: ""}});
	} else {
		surface.createDiv({cls: "fiveetools-table-mirror__empty", text: "Show an image on the Table to mark it."});
	}
	const overlay = mountTableOverlay(viewport, {
		plugin,
		session,
		imageEl: image,
		interactive: true,
	});
	if (session.showRoster !== false && placedChips(session).length) {
		paintPlayerRoster(surface, session, surface.ownerDocument, plugin, {mirror: true});
	}
	host.createEl("p", {cls: "fiveetools-view__meta fiveetools-table-mirror__credit", text: TABLE_ICON_CREDIT});

	let active = null;
	let pendingTextPoint = null;
	let pinch = null;
	let pinchBlock = false;
	const pointers = new Map();
	const syncTools = () => {
		for (const [mode, button] of toolButtons) button.classList.toggle("is-selected", ui.tool === mode);
		stampSelect.parentElement.style.display = ui.tool === "stamp" ? "" : "none";
		areaSelect.parentElement.style.display = ui.tool === "area" ? "" : "none";
		placeSelect.parentElement.style.display = ui.tool === "place" ? "" : "none";
		textInput.style.display = ui.tool === "write" ? "" : "none";
		surface.dataset.tool = ui.tool;
	};
	function activate (mode) {
		ui.tool = mode;
		pendingTextPoint = null;
		syncTools();
	}
	syncTools();

	const applyView = (snap = true) => {
		ui.zoom = clampMirrorZoom(ui.zoom, snap);
		clampMirrorPan(ui, surface);
		viewport.style.transform = `translate(${ui.panX}px, ${ui.panY}px) scale(${ui.zoom})`;
		zoomLabel.setText(`${Math.round(ui.zoom * 100)}%`);
	};
	const setZoom = (next, focus = null) => {
		const before = clampMirrorZoom(ui.zoom, false);
		const after = clampMirrorZoom(next, true);
		if (after === before && !focus) {
			applyView();
			return;
		}
		const rect = surface.getBoundingClientRect();
		const fx = focus ? (focus.clientX - rect.left) : rect.width / 2;
		const fy = focus ? (focus.clientY - rect.top) : rect.height / 2;
		const worldX = (fx - ui.panX) / before;
		const worldY = (fy - ui.panY) / before;
		ui.zoom = after;
		ui.panX = fx - worldX * after;
		ui.panY = fy - worldY * after;
		if (after === 1) {
			ui.panX = 0;
			ui.panY = 0;
		}
		applyView();
	};
	applyView();

	const commit = (mark) => {
		if (!mark) return;
		mark.id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
		session.marks.push(mark);
		overlay.setDraft(null);
		repaintTableMarks(plugin);
	};
	const endPointer = (evt) => {
		if (!active || evt.pointerId !== active.pointerId) return;
		if (active.kind === "pan") {
			active = null;
			try { surface.releasePointerCapture(evt.pointerId); } catch (_) { /* already released */ }
			return;
		}
		if (active.kind === "tap") {
			const tap = active;
			active = null;
			try { surface.releasePointerCapture(evt.pointerId); } catch (_) { /* already released */ }
			if (evt.type === "pointercancel") return;
			if (tap.tool === "eraser") {
				session.marks = session.marks.filter(mark => mark.id !== tap.id);
				repaintTableMarks(plugin);
			} else if (tap.tool === "stamp") {
				commit({kind: "stamp", icon: ui.stamp, color: ui.color, ...tap.point});
			} else if (tap.tool === "place") {
				const named = /^[A-D]$/.test(ui.place);
				commit({kind: "place", place: named ? "" : ui.place, label: named ? ui.place : titleCase(ui.place), color: ui.color, ...tap.point});
			} else if (tap.tool === "write") {
				pendingTextPoint = tap.point;
				textInput.focus();
			}
			return;
		}
		if (active.tool === "laser") setTableLaser(plugin, null);
		else if (active.mark) {
			const dx = Number(active.mark.x2 ?? active.mark.x) - active.mark.x;
			const dy = Number(active.mark.y2 ?? active.mark.y) - active.mark.y;
			if (active.mark.kind === "stroke" || Math.hypot(dx, dy) > 0.005) commit(active.mark);
			else overlay.setDraft(null);
		}
		active = null;
		try { surface.releasePointerCapture(evt.pointerId); } catch (_) { /* already released */ }
	};
	const cancelActiveGesture = () => {
		pendingTextPoint = null;
		if (!active) {
			setTableLaser(plugin, null);
			return;
		}
		if (active.tool === "laser") setTableLaser(plugin, null);
		overlay.setDraft(null);
		try { surface.releasePointerCapture(active.pointerId); } catch (_) { /* already released */ }
		active = null;
	};
	const pinchFromPointers = () => {
		const pts = [...pointers.values()];
		if (pts.length < 2) return null;
		const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
		const rect = surface.getBoundingClientRect();
		const focusX = (pts[0].x + pts[1].x) / 2 - rect.left;
		const focusY = (pts[0].y + pts[1].y) / 2 - rect.top;
		const zoom = ui.zoom || 1;
		return {
			startZoom: zoom,
			startDist: dist,
			worldX: (focusX - ui.panX) / zoom,
			worldY: (focusY - ui.panY) / zoom,
		};
	};
	const applyMirrorPinch = () => {
		if (!pinch || pointers.size < 2) return;
		const pts = [...pointers.values()];
		const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || pinch.startDist;
		const rect = surface.getBoundingClientRect();
		const next = applyPinch({
			startZoom: pinch.startZoom,
			startDist: pinch.startDist,
			dist,
			worldX: pinch.worldX,
			worldY: pinch.worldY,
			focusX: (pts[0].x + pts[1].x) / 2 - rect.left,
			focusY: (pts[0].y + pts[1].y) / 2 - rect.top,
			min: MIRROR_ZOOM_MIN,
			max: MIRROR_ZOOM_MAX,
			viewW: surface.clientWidth,
			viewH: surface.clientHeight,
			contentW: surface.clientWidth,
			contentH: surface.clientHeight,
		});
		ui.zoom = next.zoom;
		ui.panX = next.panX;
		ui.panY = next.panY;
		applyView(false);
	};
	surface.addEventListener("wheel", (evt) => {
		if (!src.url) return;
		evt.preventDefault();
		const step = evt.deltaY < 0 ? MIRROR_ZOOM_STEP : -MIRROR_ZOOM_STEP;
		setZoom(clampMirrorZoom(ui.zoom, true) + step, evt);
	}, {passive: false});
	surface.addEventListener("auxclick", (evt) => {
		if (evt.button === 1) evt.preventDefault();
	});
	surface.addEventListener("pointerdown", (evt) => {
		if (!src.url) return;
		if (evt.pointerType === "touch") pointers.set(evt.pointerId, {x: evt.clientX, y: evt.clientY});
		if (evt.pointerType === "touch" && pointers.size >= 2) {
			cancelActiveGesture();
			pinchBlock = true;
			pinch = pinchFromPointers();
			evt.preventDefault();
			return;
		}
		if (pinchBlock) {
			evt.preventDefault();
			return;
		}
		const pan = evt.button === 1 || (evt.button === 0 && evt.altKey);
		if (pan) {
			if (ui.zoom <= 1) return;
			evt.preventDefault();
			active = {
				kind: "pan",
				pointerId: evt.pointerId,
				x: evt.clientX,
				y: evt.clientY,
				panX: ui.panX,
				panY: ui.panY,
			};
			surface.setPointerCapture(evt.pointerId);
			return;
		}
		if (evt.button !== 0) return;
		const point = overlay.pointFromEvent(evt);
		if (!point) return;
		evt.preventDefault();
		if (ui.tool === "eraser" || ui.tool === "stamp" || ui.tool === "place" || ui.tool === "write") {
			const id = ui.tool === "eraser" ? overlay.markIdFromEvent(evt) : "";
			if (ui.tool === "eraser" && !id) return;
			active = {pointerId: evt.pointerId, kind: "tap", tool: ui.tool, point, id};
			surface.setPointerCapture(evt.pointerId);
			return;
		}
		active = {pointerId: evt.pointerId, tool: ui.tool, start: point, mark: null};
		if (ui.tool === "laser") setTableLaser(plugin, point);
		else if (ui.tool === "draw") {
			active.mark = {kind: "stroke", color: ui.color, points: [point]};
			overlay.setDraft(active.mark);
		} else if (ui.tool === "area") {
			active.mark = {kind: ui.area, color: ui.color, ...point, x2: point.x, y2: point.y};
			overlay.setDraft(active.mark);
		}
		surface.setPointerCapture(evt.pointerId);
	});
	surface.addEventListener("pointermove", (evt) => {
		if (pointers.has(evt.pointerId)) pointers.set(evt.pointerId, {x: evt.clientX, y: evt.clientY});
		if (pinch && pointers.size >= 2) {
			evt.preventDefault();
			applyMirrorPinch();
			return;
		}
		if (pinchBlock) return;
		if (!active || evt.pointerId !== active.pointerId) return;
		evt.preventDefault();
		if (active.kind === "pan") {
			ui.panX = active.panX + (evt.clientX - active.x);
			ui.panY = active.panY + (evt.clientY - active.y);
			applyView(false);
			return;
		}
		if (active.kind === "tap") return;
		const point = overlay.pointFromEvent(evt);
		if (!point) return;
		if (active.tool === "laser") {
			setTableLaser(plugin, point);
			return;
		}
		if (active.tool === "draw") {
			const previous = active.mark.points[active.mark.points.length - 1];
			if (Math.hypot(point.x - previous.x, point.y - previous.y) > 0.002) active.mark.points.push(point);
		} else if (active.tool === "area") {
			active.mark.x2 = point.x;
			active.mark.y2 = point.y;
		}
		overlay.setDraft(active.mark);
	});
	const finishPointer = (evt) => {
		const tracked = pointers.has(evt.pointerId);
		if (tracked) pointers.delete(evt.pointerId);
		if (tracked && pointers.size >= 2) pinch = pinchFromPointers();
		else if (tracked) pinch = null;
		const blocking = pinchBlock;
		if (pointers.size === 0) pinchBlock = false;
		if (blocking && tracked) {
			if (active?.pointerId === evt.pointerId) {
				overlay.setDraft(null);
				if (active.tool === "laser") setTableLaser(plugin, null);
				try { surface.releasePointerCapture(evt.pointerId); } catch (_) { /* already released */ }
				active = null;
			}
			return;
		}
		endPointer(evt);
	};
	surface.addEventListener("pointerup", finishPointer);
	surface.addEventListener("pointercancel", finishPointer);
	surface.addEventListener("touchmove", (evt) => {
		if (pointers.size >= 2) evt.preventDefault();
	}, {passive: false});
	textInput.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		const text = textInput.value.trim();
		if (!text || !pendingTextPoint) return;
		commit({kind: "text", text, color: ui.color, ...pendingTextPoint});
		textInput.value = "";
		pendingTextPoint = null;
		textInput.focus();
	});

	return () => {
		setTableLaser(plugin, null);
		overlay.destroy();
		if (objectUrl) URL.revokeObjectURL(objectUrl);
	};
}

function clampMirrorZoom (zoom, snap = true) {
	const n = Number(zoom);
	if (!Number.isFinite(n)) return 1;
	const clamped = Math.max(MIRROR_ZOOM_MIN, Math.min(MIRROR_ZOOM_MAX, n));
	if (!snap) return clamped;
	const stepped = Math.round(clamped / MIRROR_ZOOM_STEP) * MIRROR_ZOOM_STEP;
	return Math.max(MIRROR_ZOOM_MIN, Math.min(MIRROR_ZOOM_MAX, stepped));
}

function clampMirrorPan (ui, surface) {
	const width = surface.clientWidth || 0;
	const height = surface.clientHeight || 0;
	if (!width || !height || ui.zoom <= 1) {
		ui.panX = 0;
		ui.panY = 0;
		return;
	}
	const maxX = width * (ui.zoom - 1);
	const maxY = height * (ui.zoom - 1);
	ui.panX = Math.max(-maxX, Math.min(0, ui.panX));
	ui.panY = Math.max(-maxY, Math.min(0, ui.panY));
}

function mirrorButton (parent, icon, label, onClick) {
	const button = parent.createEl("button", {
		cls: "fiveetools-table-mirror__tool",
		attr: {type: "button", title: label, "aria-label": label},
	});
	setIcon(button, icon);
	button.addEventListener("click", onClick);
	return button;
}

function mirrorSelect (parent, label, options, current, onChange) {
	const wrap = parent.createEl("label", {cls: "fiveetools-table-mirror__select"});
	wrap.createSpan({text: label});
	const select = wrap.createEl("select");
	for (const [value, text] of options) select.createEl("option", {text, attr: {value}});
	select.value = current;
	select.addEventListener("change", () => onChange(select.value));
	return select;
}

function mirrorImageSrc (session) {
	if (session.imageBytes) return {bytes: session.imageBytes, type: session.imageType || "image/png", url: ""};
	return {bytes: null, type: "", url: session.image || ""};
}

function titleCase (text) {
	const value = String(text || "");
	return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}

async function paintInserts (box, plugin) {
	box.createEl("h3", {text: "Table"});
	box.createEl("p", {
		cls: "fiveetools-view__meta",
		text: "The Table window keeps one image as its background. This roster and public dice sit on top of it.",
	});
	const actions = box.createDiv({cls: "fiveetools-table__actions"});
	toolButton(actions, "Open table", (evt) => {
		castTableWindow(plugin, {anchorEl: evt.currentTarget, mouseEvent: evt});
	});
	toolButton(actions, "Show on table", (evt) => {
		castTableWindow(plugin, {anchorEl: evt.currentTarget, mouseEvent: evt});
	});
	toolButton(actions, "Clear table", () => clearTableImage(plugin));
	toolButton(actions, "Close table", () => closeTableWindow(plugin));
	const session = ensureTableSession(plugin);
	const priv = toolButton(actions, session.privateRolls ? "Private rolls on" : "Private rolls", () => {
		session.privateRolls = !session.privateRolls;
		priv.setText(session.privateRolls ? "Private rolls on" : "Private rolls");
		if (session.privateRolls) priv.addClass("is-selected");
		else priv.removeClass("is-selected");
	});
	if (session.privateRolls) priv.addClass("is-selected");

	box.createEl("h4", {text: "Add a creature"});
	const searchEl = createSearchInput(box, {
		cls: "fiveetools-encounter__search",
		placeholder: "Add creature…",
	});
	const hitsEl = box.createDiv({cls: "fiveetools-encounter__hits"});
	let hitDocs = [];
	let hitIndex = 0;
	const addHit = (doc) => {
		if (!doc) return;
		void addCreature(plugin, doc, 1);
		clearSearchInput(searchEl, {focus: true});
		hitDocs = [];
		hitIndex = 0;
		hitsEl.empty();
	};
	const markHit = () => {
		const rows = [...hitsEl.querySelectorAll(".fiveetools-encounter__hit")];
		rows.forEach((row, index) => {
			row.classList.toggle("is-selected", index === hitIndex);
			if (index === hitIndex) row.scrollIntoView({block: "nearest"});
		});
	};
	try { await ensureSearchIndex(plugin); } catch (_) { /* search stays empty */ }
	const paintHits = () => {
		hitsEl.empty();
		hitIndex = 0;
		const term = searchEl.value.trim();
		if (term.length < 2) {
			hitDocs = [];
			return;
		}
		hitDocs = searchEntities(term, {categoriesExact: ["bestiary"], limit: 8});
		if (!hitDocs.length) {
			hitsEl.createEl("div", {cls: "fiveetools-modal__empty", text: "No creatures."});
			return;
		}
		hitDocs.forEach((doc, index) => {
			const hit = hitsEl.createDiv({cls: `fiveetools-encounter__hit${index === 0 ? " is-selected" : ""}`});
			hit.createDiv({cls: "fiveetools-modal__name", text: doc.n});
			hit.createDiv({cls: "fiveetools-modal__sub", text: [doc.sA || doc.s, doc.cf].filter(Boolean).join(" · ")});
			hit.setAttr("draggable", "true");
			hit.addEventListener("dragstart", (evt) => {
				evt.dataTransfer.setData("text/plain", JSON.stringify({
					doc: {n: doc.n, u: doc.u || "", s: doc.s || "", c: doc.c, cf: doc.cf, sA: doc.sA},
					count: 1,
				}));
				evt.dataTransfer.effectAllowed = "copy";
			});
			hit.addEventListener("click", () => addHit(doc));
		});
	};
	searchEl.addEventListener("input", paintHits);
	searchEl.addEventListener("keydown", (evt) => {
		if (evt.key === "ArrowDown" || evt.key === "ArrowUp") {
			if (!hitDocs.length) return;
			evt.preventDefault();
			const next = evt.key === "ArrowDown" ? hitIndex + 1 : hitIndex - 1;
			hitIndex = Math.max(0, Math.min(hitDocs.length - 1, next));
			markHit();
			return;
		}
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		addHit(hitDocs[hitIndex]);
	});

	box.createEl("h4", {text: "Add an encounter"});
	const encEl = box.createEl("select", {cls: "fiveetools-table__select"});
	encEl.createEl("option", {text: "Choose…", attr: {value: ""}});
	try { await loadEncountersFromVault(plugin); } catch (_) { /* saved list may be empty */ }
	const current = liveEncounter(plugin);
	if (current) {
		const label = String(current.name || "").trim();
		encEl.createEl("option", {
			text: label ? `Current: ${label}` : "Current encounter",
			attr: {value: "__current__"},
		});
	}
	for (const encounter of listSavedEncounters()) {
		encEl.createEl("option", {text: encounter.name || "Encounter", attr: {value: encounter.id}});
	}
	const addChosenEncounter = () => {
		const id = encEl.value;
		if (!id) return;
		encEl.value = "";
		void addEncounter(plugin, id);
	};
	encEl.addEventListener("change", addChosenEncounter);
	encEl.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		addChosenEncounter();
	});

	box.createEl("h4", {text: "Campaign characters"});
	const campEl = box.createEl("select", {cls: "fiveetools-table__select"});
	campEl.createEl("option", {text: "Add players…", attr: {value: ""}});
	let campaigns = [];
	try { campaigns = await listCampaigns(plugin); } catch (_) { campaigns = []; }
	if (!campaigns.length) campEl.options[0].text = "No campaigns";
	for (const camp of campaigns) {
		campEl.createEl("option", {text: camp.name || camp.slug, attr: {value: camp.slug}});
	}
	campEl.addEventListener("change", () => {
		const slug = campEl.value;
		campEl.value = "";
		if (slug) void addCampaignCharacters(plugin, slug);
	});

	box.createEl("h4", {text: "Add a name"});
	const nameEl = box.createEl("input", {
		cls: "fiveetools-table__select",
		attr: {type: "text", placeholder: "Name, then Enter"},
	});
	nameEl.addEventListener("keydown", (evt) => {
		if (evt.key !== "Enter") return;
		evt.preventDefault();
		addName(plugin, nameEl.value);
		nameEl.value = "";
		nameEl.focus();
	});
}

function paintSourceList (host, plugin) {
	host.empty();
	const head = host.createDiv({cls: "fiveetools-table__roster-head"});
	head.createEl("h3", {text: "Creatures"});
	const actions = head.createDiv({cls: "fiveetools-table__roster-actions"});
	toolButton(actions, "Reset", () => resetRuler(plugin));
	toolButton(actions, "Clear", () => clearTableRoster(plugin));
	const session = ensureTableSession(plugin);
	const groups = listKindGroups(session.combatants).filter(group => group.initScore == null);
	if (!listKindGroups(session.combatants).length) {
		host.createEl("p", {cls: "fiveetools-view__meta", text: "Added creatures and characters appear here. Drag one onto the ruler."});
		return;
	}
	const stack = host.createDiv({cls: "fiveetools-init-stack"});
	for (const group of groups) mountChip(stack, plugin, group);
}

function resetRuler (plugin) {
	const session = ensureTableSession(plugin);
	for (const combatant of session.combatants) combatant.initScore = null;
	session.turnKey = null;
	session.doneKeys = [];
	refreshTable(plugin);
}

export function clearTableRoster (plugin) {
	const session = ensureTableSession(plugin);
	session.combatants = [];
	session.selectedId = null;
	session.turnKey = null;
	session.doneKeys = [];
	refreshTable(plugin);
}

function paintDmRoster (host, plugin) {
	host.empty();
	const session = ensureTableSession(plugin);
	const ruler = host.createDiv({cls: "fiveetools-init-ruler", attr: {tabindex: "0"}});
	ruler.addEventListener("keydown", (evt) => onInitiativeKey(plugin, evt));
	const byScore = new Map();
	for (const group of placedChips(session)) {
		const slot = rulerSlot(group.initScore);
		if (!byScore.has(slot)) byScore.set(slot, []);
		byScore.get(slot).push(group);
	}
	for (let score = 25; score >= 1; score--) {
		const line = ruler.createDiv({cls: "fiveetools-init-ruler__row"});
		line.createSpan({cls: "fiveetools-init-ruler__n", text: String(score)});
		const chips = line.createDiv({cls: "fiveetools-init-stack"});
		for (const group of byScore.get(score) || []) mountChip(chips, plugin, group);
		line.addEventListener("dragover", (evt) => {
			evt.preventDefault();
			line.addClass("is-drop");
		});
		line.addEventListener("dragleave", () => line.removeClass("is-drop"));
		line.addEventListener("drop", (evt) => {
			evt.preventDefault();
			line.removeClass("is-drop");
			void dropOnScore(plugin, score, evt);
		});
	}
}

function mountChip (parent, plugin, group) {
	const chip = parent.createEl("span", {
		cls: "fiveetools-init-chip",
		attr: {draggable: "true"},
	});
	chip.createSpan({text: group.label});
	chip.addEventListener("dragstart", (evt) => {
		evt.dataTransfer.setData("text/plain", JSON.stringify({key: group.key}));
		evt.dataTransfer.effectAllowed = "move";
	});
	const remove = chip.createEl("button", {
		text: "×",
		cls: "fiveetools-init-chip__x",
		attr: {type: "button", "aria-label": `Remove ${group.label}`},
	});
	remove.addEventListener("click", (evt) => {
		evt.stopPropagation();
		removeTableGroup(plugin, group.key);
	});
}

async function dropOnScore (plugin, score, evt) {
	let payload = null;
	try { payload = JSON.parse(evt.dataTransfer?.getData("text/plain") || ""); } catch (_) { return; }
	if (!payload) return;
	const session = ensureTableSession(plugin);
	if (payload.key) {
		placeGroup(session, payload.key, score);
		refreshTable(plugin);
		return;
	}
	if (!payload.doc?.n) return;
	await addCreature(plugin, payload.doc, payload.count || 1);
	const next = ensureTableSession(plugin);
	const key = kindKey({doc: payload.doc, label: payload.doc.n});
	if (listKindGroups(next.combatants).some(group => group.key === key)) placeGroup(next, key, score);
	refreshTable(plugin);
}

function placeGroup (session, key, score) {
	const n = Math.round(Number(score));
	if (!Number.isFinite(n)) return;
	applyGroupInitScore(session.combatants, key, n);
	const groups = listKindGroups(session.combatants);
	const moved = groups.find(group => group.key === key);
	if (!moved) return;
	const rest = groups.filter(group => group.key !== key);
	const scored = rest.filter(group => group.initScore != null)
		.sort((a, b) => Number(b.initScore) - Number(a.initScore));
	const open = rest.filter(group => group.initScore == null);
	const at = scored.findIndex(group => Number(group.initScore) < n);
	const placed = at < 0 ? [...scored, moved] : [...scored.slice(0, at), moved, ...scored.slice(at)];
	session.combatants = reorderCombatantsByGroups([...placed, ...open]);
}

/** Move one placed group before or after another, then pack the roster onto consecutive numbers from the highest score already in use. */
export function reorderPlacedRoster (plugin, fromKey, toKey, after) {
	const session = ensureTableSession(plugin);
	const chips = placedChips(session);
	if (chips.length < 2 || !fromKey || !toKey || fromKey === toKey) return false;
	const from = chips.findIndex(chip => chip.key === fromKey);
	const to = chips.findIndex(chip => chip.key === toKey);
	if (from < 0 || to < 0) return false;
	const next = chips.slice();
	const [moved] = next.splice(from, 1);
	let insert = next.findIndex(chip => chip.key === toKey);
	if (insert < 0) return false;
	if (after) insert += 1;
	next.splice(insert, 0, moved);
	if (next.every((chip, i) => chip.key === chips[i].key)) return false;
	let score = Math.max(...chips.map(chip => Number(chip.initScore)));
	for (const chip of next) {
		applyGroupInitScore(session.combatants, chip.key, Math.max(1, score));
		if (score > 1) score -= 1;
	}
	const open = listKindGroups(session.combatants).filter(group => group.initScore == null);
	session.combatants = reorderCombatantsByGroups([...next, ...open]);
	refreshTable(plugin);
	return true;
}

export function placedChips (session) {
	return listKindGroups(session?.combatants)
		.filter(group => group.initScore != null && Number.isFinite(Number(group.initScore)))
		.sort((a, b) => Number(b.initScore) - Number(a.initScore));
}

function currentTurnKey (session) {
	const chips = placedChips(session);
	if (!chips.length) return null;
	return chips.some(chip => chip.key === session.turnKey) ? session.turnKey : chips[0].key;
}

export function selectTableTurn (plugin, key) {
	const session = ensureTableSession(plugin);
	session.turnKey = key;
	refreshTable(plugin);
}

/** Mark the current turn done and move to the next, the same as Enter. `key` selects that row first. Doing this again on a row that already went, before the round is over, unmarks only that row. */
export function finishTableTurn (plugin, key) {
	const session = ensureTableSession(plugin);
	if (key) session.turnKey = key;
	const chips = placedChips(session);
	const current = currentTurnKey(session);
	const done = doneKeys(session);
	const already = current && done.includes(current);
	const roundOpen = chips.some(chip => !done.includes(chip.key));
	if (already && roundOpen) {
		session.doneKeys = done.filter(it => it !== current);
		session.turnKey = current;
		refreshTable(plugin);
		return;
	}
	markTurnDone(session);
	refreshTable(plugin);
}

function doneKeys (session) {
	if (!Array.isArray(session.doneKeys)) session.doneKeys = [];
	return session.doneKeys;
}

function markTurnDone (session) {
	const chips = placedChips(session);
	if (!chips.length) return;
	const current = currentTurnKey(session);
	const done = doneKeys(session);
	if (current && !done.includes(current)) done.push(current);
	const remaining = chips.filter(chip => !done.includes(chip.key));
	if (!remaining.length) {
		session.doneKeys = [];
		session.turnKey = chips[0].key;
		return;
	}
	const index = Math.max(0, chips.findIndex(chip => chip.key === current));
	for (let step = 1; step <= chips.length; step++) {
		const next = chips[(index + step) % chips.length];
		if (!done.includes(next.key)) {
			session.turnKey = next.key;
			return;
		}
	}
}

export function onInitiativeKey (plugin, evt) {
	const tag = evt.target?.tagName;
	if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || evt.target?.isContentEditable) return;
	if (evt.key !== "ArrowDown" && evt.key !== "ArrowUp" && evt.key !== "Enter") return;
	if (evt.fiveetoolsInit) return;
	const session = ensureTableSession(plugin);
	const chips = placedChips(session);
	if (!chips.length) return;
	evt.fiveetoolsInit = true;
	evt.preventDefault();
	evt.stopPropagation();
	if (evt.key === "Enter") {
		finishTableTurn(plugin);
		return;
	}
	const dir = evt.key === "ArrowDown" ? 1 : -1;
	let index = chips.findIndex(chip => chip.key === currentTurnKey(session));
	if (index < 0) index = 0;
	session.turnKey = chips[(index + dir + chips.length) % chips.length].key;
	refreshTable(plugin);
}

function rulerSlot (score) {
	const n = Math.round(Number(score));
	if (!Number.isFinite(n)) return null;
	return Math.max(1, Math.min(25, n));
}

export function removeTableGroup (plugin, key) {
	const session = ensureTableSession(plugin);
	session.combatants = session.combatants.filter(combatant => kindKey(combatant) !== key);
	if (Array.isArray(session.doneKeys)) session.doneKeys = session.doneKeys.filter(it => it !== key);
	if (session.turnKey === key) session.turnKey = placedChips(session)[0]?.key || null;
	refreshTable(plugin);
}

async function addCreature (plugin, doc, count) {
	const session = ensureTableSession(plugin);
	try {
		const next = await addCombatants(session, doc, count);
		session.combatants = next.combatants;
		session.selectedId = next.selectedId;
		await rememberCreatureImage(plugin, doc);
		refreshTable(plugin);
	} catch (err) {
		new Notice(err?.message || "Could not add that creature.");
	}
}

async function addEncounter (plugin, id) {
	if (!id) return;
	const roster = id === "__current__" ? liveEncounter(plugin)?.combatants : getSavedEncounter(id)?.combatants;
	if (!roster?.length) {
		new Notice("That encounter has no creatures.");
		return;
	}
	await addEncounterRoster(plugin, roster);
}

function liveEncounter (plugin) {
	const session = plugin?._encounterSession;
	if (session?.combatants?.length) return session;
	const instance = getEncounterInstance();
	return instance?.combatants?.length ? instance : null;
}

async function addEncounterRoster (plugin, roster) {
	const session = ensureTableSession(plugin);
	for (const combatant of roster) {
		if (combatant?.doc?.n) {
			try {
				const next = await addCombatants(session, combatant.doc, 1);
				session.combatants = next.combatants;
				await rememberCreatureImage(plugin, combatant.doc);
			} catch (_) { /* skip a creature that will not load */ }
		} else if (combatant?.label) {
			pushNamed(session, combatant.label, combatant);
		}
	}
	sortRoster(session);
	refreshTable(plugin);
}

async function addCampaignCharacters (plugin, slug) {
	let entries = [];
	try {
		entries = await listEntries(plugin, slug, "players");
	} catch (_) { entries = []; }
	let characters = [];
	try { characters = await listCharacters(plugin); } catch (_) { characters = []; }
	const byId = new Map(characters.map(record => [characterId(record), record]));
	let added = 0;
	for (const entry of entries) {
		const record = byId.get(String(entry.fields?.character || "").trim());
		if (!record) continue;
		const before = ensureTableSession(plugin).combatants.length;
		addCharacter(plugin, record);
		if (ensureTableSession(plugin).combatants.length > before) added += 1;
	}
	if (!added) new Notice("That campaign has no linked characters.");
}

function addCharacter (plugin, record) {
	const session = ensureTableSession(plugin);
	const id = characterId(record);
	if (id && session.combatants.some(it => it.characterId === id)) return;
	pushCharacter(session, plugin, record);
	sortRoster(session);
	refreshTable(plugin);
}

function pushCharacter (session, plugin, record) {
	const name = rosterName(record);
	const max = hpOf(record) || 1;
	const combatant = {
		id: `t${nextId++}`,
		characterId: characterId(record),
		label: name,
		hpMax: max,
		hpCurrent: max,
		ac: acOf(record) || null,
		initiative: Number(record.snapshot?.rolls?.initiative) || 0,
		dex: null,
		tempHp: 0,
		condition: "",
		initScore: null,
		image: avatarFrom(plugin, record.body),
	};
	session.combatants.push(combatant);
	return combatant;
}

/** Place records from 20 downward in name order. Someone already on a number stays there. Returns how many were placed. */
export function addPlayerRecordsFrom20 (plugin, records) {
	const session = ensureTableSession(plugin);
	const sorted = (records || [])
		.filter(record => characterId(record))
		.sort((a, b) => rosterName(a).localeCompare(rosterName(b), undefined, {sensitivity: "base"}));
	let score = 20;
	let placed = 0;
	for (const record of sorted) {
		const id = characterId(record);
		let combatant = session.combatants.find(it => it.characterId === id);
		if (onRuler(combatant)) continue;
		if (!combatant) combatant = pushCharacter(session, plugin, record);
		placeGroup(session, kindKey(combatant), Math.max(1, score));
		if (score > 1) score -= 1;
		placed += 1;
	}
	if (placed) refreshTable(plugin);
	return placed;
}

/** Update the roster label for a character already on the table. */
export function renameTableCharacter (plugin, id, label) {
	const key = String(id || "").trim();
	const name = String(label || "").trim();
	if (!key || !name) return false;
	const session = ensureTableSession(plugin);
	let changed = false;
	for (const combatant of session.combatants || []) {
		if (combatant.characterId !== key || combatant.label === name) continue;
		combatant.label = name;
		changed = true;
	}
	if (changed) refreshTable(plugin);
	return changed;
}

function onRuler (combatant) {
	return combatant?.initScore != null && Number.isFinite(Number(combatant.initScore));
}

/** Place a typed name on the last number of the roster. */
export function addNamedAtEnd (plugin, raw) {
	const name = String(raw || "").trim();
	if (!name) return false;
	const session = ensureTableSession(plugin);
	const key = name.replace(/\s+\d+$/, "").trim().toLowerCase();
	const groups = listKindGroups(session.combatants);
	const existing = groups.find(group => group.key === key);
	if (existing && onRuler(existing.members[0])) return false;
	const combatant = existing?.members[0] || pushNamed(session, name, {});
	const scores = (session.combatants || []).filter(onRuler).map(it => Number(it.initScore));
	const score = scores.length ? Math.max(1, Math.min(...scores) - 1) : 20;
	placeGroup(session, kindKey(combatant), score);
	refreshTable(plugin);
	return true;
}

/** Place a typed name on the next number under the players. Returns false when the name is empty. */
export function addNamedBelowPlayers (plugin, raw) {
	const name = String(raw || "").trim();
	if (!name) return false;
	const session = ensureTableSession(plugin);
	const combatant = pushNamed(session, name, {});
	placeGroup(session, kindKey(combatant), scoreBelowPlayers(session));
	refreshTable(plugin);
	return true;
}

function scoreBelowPlayers (session) {
	const placed = (session.combatants || []).filter(onRuler);
	const playerScores = placed.filter(combatant => combatant.characterId).map(combatant => Number(combatant.initScore));
	let anchor = playerScores.length ? Math.min(...playerScores) : null;
	if (anchor == null) {
		const scores = placed.map(combatant => Number(combatant.initScore));
		anchor = scores.length ? Math.min(...scores) : 21;
	}
	const under = placed
		.filter(combatant => !combatant.characterId && !combatant.doc && Number(combatant.initScore) < anchor)
		.map(combatant => Number(combatant.initScore));
	const lowest = under.length ? Math.min(...under) : anchor;
	return Math.max(1, lowest - 1);
}

function addName (plugin, raw) {
	const name = String(raw || "").trim();
	if (!name) return;
	const session = ensureTableSession(plugin);
	pushNamed(session, name, {});
	sortRoster(session);
	refreshTable(plugin);
}

function pushNamed (session, name, extra) {
	const combatant = {
		id: `t${nextId++}`,
		label: nextLabel(name, session.combatants),
		hpMax: Number(extra.hpMax) || 0,
		hpCurrent: Number(extra.hpCurrent ?? extra.hpMax) || 0,
		ac: extra.ac ?? null,
		initiative: Number(extra.initiative) || 0,
		dex: extra.dex ?? null,
		tempHp: 0,
		condition: "",
		initScore: extra.initScore ?? null,
	};
	session.combatants.push(combatant);
	return combatant;
}

async function rollGroup (plugin, group) {
	const result = rollInitiative(group.bonus, {}, group.label || "Initiative");
	await presentRoll(plugin, result);
	const score = Number(result?.total);
	if (!Number.isFinite(score)) return;
	const session = ensureTableSession(plugin);
	applyGroupInitScore(session.combatants, group.key, score);
	sortRoster(session);
	refreshTable(plugin);
}

function sortRoster (session) {
	session.combatants = reorderCombatantsByGroups(sortGroupsByInitiative(listKindGroups(session.combatants)));
}

function nextLabel (name, combatants) {
	const base = String(name || "Creature").trim() || "Creature";
	const used = new Set((combatants || []).map(it => it.label));
	if (!used.has(base)) return base;
	let n = 2;
	while (used.has(`${base} ${n}`)) n += 1;
	return `${base} ${n}`;
}

function toolButton (row, text, onClick) {
	const button = row.createEl("button", {text, cls: "fiveetools-btn", attr: {type: "button"}});
	button.addEventListener("click", onClick);
	return button;
}

export async function openTableWindow (plugin, {display = null} = {}) {
	const workspace = plugin.app?.workspace;
	if (typeof workspace?.openPopoutLeaf !== "function") {
		new Notice("The Table window needs the Obsidian desktop app.");
		return;
	}
	const target = display || primaryDisplay();
	const area = target?.workAreaSize || target?.size;
	try {
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_FIVEETOOLS_TABLE)[0];
		if (!leaf) {
			const size = area
				? {width: Math.max(800, area.width | 0), height: Math.max(600, area.height | 0)}
				: {width: 1280, height: 720};
			leaf = workspace.openPopoutLeaf({size});
			await leaf.setViewState({type: VIEW_TYPE_FIVEETOOLS_TABLE, active: true});
		}
		workspace.revealLeaf(leaf);
		const view = leaf.view;
		if (view?.getViewType?.() === VIEW_TYPE_FIVEETOOLS_TABLE) {
			markTableWindow(view, true);
			view.paint?.();
			const win = view.contentEl?.win;
			if (target && win && win !== window) {
				requestAnimationFrame(() => placePopoutOnDisplay(win, target));
			}
		}
	} catch (err) {
		new Notice(err?.message || "Could not open the Table window.");
	}
}

export function castTableWindow (plugin, {anchorEl, mouseEvent} = {}) {
	const displays = listDisplays();
	const primary = primaryDisplay();
	const finish = (display) => { void openTableWindow(plugin, {display}); };
	if (displays.length <= 1) {
		finish(displays[0] || primary);
		return;
	}
	const menu = new Menu();
	displays.forEach((display, index) => {
		menu.addItem((item) => {
			item.setTitle(displayLabel(display, index, primary)).onClick(() => finish(display));
		});
	});
	if (mouseEvent) menu.showAtMouseEvent(mouseEvent);
	else if (anchorEl) {
		const rect = anchorEl.getBoundingClientRect();
		menu.showAtPosition({x: rect.left, y: rect.bottom});
	} else finish(primary);
}

function electronRemote () {
	return window.electron?.remote || null;
}

function listDisplays () {
	try {
		const displays = electronRemote()?.screen?.getAllDisplays?.();
		return Array.isArray(displays) ? displays : [];
	} catch (_) {
		return [];
	}
}

function primaryDisplay () {
	try {
		return electronRemote()?.screen?.getPrimaryDisplay?.() || listDisplays()[0] || null;
	} catch (_) {
		return listDisplays()[0] || null;
	}
}

function browserWindowFor (win) {
	if (!win) return null;
	try {
		if (typeof win.electron?.remote?.getCurrentWindow === "function") return win.electron.remote.getCurrentWindow();
	} catch (_) { /* ignore */ }
	try {
		const req = win.require || window.require;
		const remote = req?.("electron")?.remote;
		if (typeof remote?.getCurrentWindow === "function") return remote.getCurrentWindow();
	} catch (_) { /* ignore */ }
	return null;
}

function placePopoutOnDisplay (win, display) {
	if (!win || !display) return;
	const bw = browserWindowFor(win);
	if (!bw) return;
	try {
		const area = display.workArea || display.bounds;
		if (area && typeof bw.setBounds === "function") {
			bw.setBounds({
				x: area.x | 0,
				y: area.y | 0,
				width: Math.max(200, area.width | 0),
				height: Math.max(200, area.height | 0),
			});
		} else if (area && typeof bw.setPosition === "function") {
			bw.setPosition(area.x | 0, area.y | 0);
		}
		if (typeof bw.maximize === "function") bw.maximize();
	} catch (_) { /* ignore */ }
}

function displayLabel (display, index, primary) {
	const size = display?.size || display?.bounds || {};
	const w = size.width || display?.workAreaSize?.width || "?";
	const h = size.height || display?.workAreaSize?.height || "?";
	const tags = [];
	if (primary && display?.id === primary.id) tags.push("primary");
	if (display?.internal) tags.push("built-in");
	const suffix = tags.length ? ` (${tags.join(", ")})` : "";
	return `Screen ${index + 1} — ${w}×${h}${suffix}`;
}

export function tableWindowOpen (plugin) {
	return (plugin?.app?.workspace?.getLeavesOfType?.(VIEW_TYPE_FIVEETOOLS_TABLE) || []).length > 0;
}

export function closeTableWindow (plugin) {
	const leaves = plugin.app?.workspace?.getLeavesOfType?.(VIEW_TYPE_FIVEETOOLS_TABLE) || [];
	for (const leaf of leaves) {
		try { leaf.detach(); } catch (_) { /* ignore */ }
	}
}

export function clearTableImage (plugin) {
	const session = ensureTableSession(plugin);
	session.image = "";
	session.imageBytes = null;
	session.imageType = "";
	session.marks = [];
	refreshTable(plugin);
}

export async function showOnTable (plugin, src) {
	const text = String(src || "").trim();
	if (!text) return;
	const session = ensureTableSession(plugin);
	session.marks = [];
	if (text.startsWith("blob:")) {
		try {
			const res = await fetch(text);
			session.imageBytes = await res.arrayBuffer();
			session.imageType = res.headers.get("content-type") || "image/png";
			session.image = "";
		} catch (_) {
			session.image = text;
			session.imageBytes = null;
		}
	} else {
		session.image = text;
		session.imageBytes = null;
	}
	refreshTable(plugin);
}

export function fillTableMenu (plugin, menu, src, mouseEvent) {
	if (src) {
		menu.addItem((item) => {
			item.setTitle("Show on table").onClick(() => {
				void showOnTable(plugin, src).then(() => {
					const open = plugin.app?.workspace?.getLeavesOfType?.(VIEW_TYPE_FIVEETOOLS_TABLE)?.length;
					if (!open) castTableWindow(plugin, {mouseEvent});
				});
			});
		});
	}
	menu.addItem((item) => {
		item.setTitle("Open table").onClick(() => castTableWindow(plugin, {mouseEvent}));
	});
	menu.addItem((item) => {
		item.setTitle("Clear table").onClick(() => clearTableImage(plugin));
	});
	menu.addItem((item) => {
		item.setTitle("Close table").onClick(() => closeTableWindow(plugin));
	});
}

export function bindTableImageMenu (el, plugin) {
	if (!el || el._fiveetoolsTableMenu) return;
	el._fiveetoolsTableMenu = true;
	el.addEventListener("contextmenu", (evt) => {
		const img = evt.target?.closest?.("img");
		if (!img || img.classList?.contains("fiveetools-table-player__image")) return;
		const src = img.currentSrc || img.src || "";
		if (!src) return;
		evt.preventDefault();
		const menu = new Menu();
		fillTableMenu(plugin, menu, src, evt);
		menu.showAtMouseEvent(evt);
	});
}

export function tableKind (combatant) {
	return kindKey(combatant);
}

async function syncRolledGroups (plugin, combatants) {
	const session = ensureTableSession(plugin);
	const groups = listKindGroups(combatants).filter(group => group.initScore != null && Number.isFinite(Number(group.initScore)));
	for (const group of groups) {
		const have = listKindGroups(session.combatants).some(it => it.key === group.key);
		const sample = group.members[0];
		if (!have && sample?.doc?.n) {
			try {
				const next = await addCombatants(session, sample.doc, group.members.length);
				session.combatants = next.combatants;
				await rememberCreatureImage(plugin, sample.doc);
			} catch (_) { continue; }
		} else if (!have && sample?.label) {
			for (const member of group.members) pushNamed(session, member.label, member);
		}
		placeGroup(session, group.key, group.initScore);
	}
	refreshTable(plugin);
}

function returnGroupsToList (plugin, combatants) {
	const session = ensureTableSession(plugin);
	const keys = new Set(listKindGroups(combatants).map(group => group.key));
	let changed = false;
	for (const combatant of session.combatants) {
		if (!keys.has(kindKey(combatant)) || combatant.initScore == null) continue;
		combatant.initScore = null;
		changed = true;
	}
	if (!changed) return;
	session.turnKey = null;
	session.doneKeys = [];
	refreshTable(plugin);
}

bindTableEncounterSync({onRoll: syncRolledGroups, onReset: returnGroupsToList});

