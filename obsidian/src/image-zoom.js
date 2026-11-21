const ZOOMABLE = [
	".fiveetools-view__images img",
	".fiveetools-adventure__prose img",
	".fiveetools-refmaps__image",
	".fiveetools-dmscreen__token",
].join(", ");

const TAP_MS = 300;
const TAP_PX = 12;
const SWIPE_PX = 72;

let closeOpenViewer = () => {};
let ignoreClickUntil = 0;

function num (value, fallback = 0) {
	const n = Number(value);
	return Number.isFinite(n) ? n : fallback;
}

/**
 * Zoom around a content point. `world` is that point in fitted-image pixels.
 * `focus` is where it should stay, in view pixels. Pan stops at the view edge.
 */
export function applyPinch (input) {
	const min = num(input.min, 1);
	const max = Math.max(min, num(input.max, min));
	const startZoom = num(input.startZoom, min);
	const startDist = num(input.startDist);
	const dist = num(input.dist);
	let zoom = startZoom;
	if (startDist > 0 && dist > 0) zoom = startZoom * (dist / startDist);
	zoom = Math.min(Math.max(zoom, min), max);

	const worldX = num(input.worldX);
	const worldY = num(input.worldY);
	const focusX = num(input.focusX);
	const focusY = num(input.focusY);
	let panX = focusX - worldX * zoom;
	let panY = focusY - worldY * zoom;

	const viewW = num(input.viewW);
	const viewH = num(input.viewH);
	const shownW = num(input.contentW) * zoom;
	const shownH = num(input.contentH) * zoom;
	if (viewW > 0 && shownW > 0) {
		panX = shownW <= viewW ? (viewW - shownW) / 2 : Math.min(0, Math.max(viewW - shownW, panX));
	}
	if (viewH > 0 && shownH > 0) {
		panY = shownH <= viewH ? (viewH - shownH) / 2 : Math.min(0, Math.max(viewH - shownH, panY));
	}
	return {zoom, panX, panY};
}

export function bindImageViewer (plugin) {
	plugin.registerDomEvent(document, "click", onZoomableClick, {capture: true});
	plugin.register(() => closeOpenViewer());
}

function onZoomableClick (evt) {
	if (Date.now() < ignoreClickUntil) return;
	if (evt.button !== 0 || evt.ctrlKey || evt.metaKey || evt.altKey || evt.shiftKey) return;
	const svg = evt.target?.closest?.("svg.fiveetools-dungeon__svg");
	if (svg && !svg.closest(".fiveetools-image-zoom")) {
		evt.preventDefault();
		evt.stopPropagation();
		openImageViewer(svg);
		return;
	}
	const img = evt.target?.closest?.("img");
	if (!img || !img.matches(ZOOMABLE) || img.closest(".fiveetools-image-zoom")) return;
	const src = img.currentSrc || img.src || "";
	if (!src) return;
	evt.preventDefault();
	evt.stopPropagation();
	openImageViewer(img, src);
}

function viewBoxSize (svg) {
	const box = svg.viewBox?.baseVal;
	if (box?.width > 0 && box?.height > 0) return {w: box.width, h: box.height};
	const parts = String(svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
	if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return {w: parts[2], h: parts[3]};
	return {w: svg.clientWidth || 0, h: svg.clientHeight || 0};
}

function openImageViewer (source, src) {
	ignoreClickUntil = Date.now() + 400;
	closeOpenViewer();
	const doc = source.ownerDocument || document;
	const stage = doc.createElement("div");
	stage.className = "fiveetools-image-zoom";
	stage.setAttribute("role", "dialog");
	const vector = source?.localName === "svg";
	let naturalW = 0;
	let naturalH = 0;
	let visual;
	if (vector) {
		visual = source.cloneNode(true);
		visual.classList.remove("fiveetools-dungeon__svg");
		visual.classList.add("fiveetools-image-zoom__img");
		const size = viewBoxSize(source);
		naturalW = size.w;
		naturalH = size.h;
	} else {
		visual = doc.createElement("img");
		visual.className = "fiveetools-image-zoom__img";
		visual.alt = source.alt || "";
		visual.draggable = false;
	}
	stage.setAttribute("aria-label", vector ? "Dungeon map" : (source.alt || "Image"));
	const closeBtn = doc.createElement("button");
	closeBtn.className = "fiveetools-image-zoom__close";
	closeBtn.type = "button";
	closeBtn.setAttribute("aria-label", "Close");
	closeBtn.textContent = "×";
	stage.append(visual, closeBtn);
	doc.body.append(stage);

	const ac = new AbortController();
	const signal = ac.signal;
	const pointers = new Map();
	let closed = false;
	let zoom = 1;
	let panX = 0;
	let panY = 0;
	let contentW = 0;
	let contentH = 0;
	let maxZoom = 8;
	let mode = null;
	let armed = true;
	let single = null;
	let pinch = null;
	let lastTap = null;

	const close = () => {
		if (closed) return;
		closed = true;
		ac.abort();
		stage.remove();
		if (closeOpenViewer === close) closeOpenViewer = () => {};
	};
	closeOpenViewer = close;

	const box = () => ({
		min: 1,
		max: maxZoom,
		viewW: stage.clientWidth,
		viewH: stage.clientHeight,
		contentW,
		contentH,
	});
	const paint = () => {
		visual.style.width = `${contentW}px`;
		visual.style.height = `${contentH}px`;
		visual.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
	};
	const place = (next) => {
		zoom = next.zoom;
		panX = next.panX;
		panY = next.panY;
		paint();
	};
	const refit = (reset) => {
		const viewW = stage.clientWidth;
		const viewH = stage.clientHeight;
		const nw = vector ? naturalW : visual.naturalWidth;
		const nh = vector ? naturalH : visual.naturalHeight;
		if (!nw || !nh || !viewW || !viewH) return;
		const contain = Math.min(viewW / nw, viewH / nh);
		const nextW = nw * contain;
		const nextH = nh * contain;
		maxZoom = vector ? 8 : Math.min(8, Math.max(2, nw / nextW));
		if (!reset && contentW > 0 && contentH > 0) {
			panX *= nextW / contentW;
			panY *= nextH / contentH;
		}
		contentW = nextW;
		contentH = nextH;
		place(applyPinch({
			startZoom: reset ? 1 : zoom,
			startDist: 1,
			dist: 1,
			worldX: 0,
			worldY: 0,
			focusX: reset ? 0 : panX,
			focusY: reset ? 0 : panY,
			min: 1,
			max: maxZoom,
			viewW,
			viewH,
			contentW,
			contentH,
		}));
	};
	const beginPinch = () => {
		const pts = [...pointers.values()];
		if (pts.length < 2 || !contentW) return;
		const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
		const rect = stage.getBoundingClientRect();
		const focusX = (pts[0].x + pts[1].x) / 2 - rect.left;
		const focusY = (pts[0].y + pts[1].y) / 2 - rect.top;
		pinch = {
			startZoom: zoom,
			startDist: dist,
			worldX: (focusX - panX) / zoom,
			worldY: (focusY - panY) / zoom,
		};
	};
	const zoomAt = (clientX, clientY, nextZoom) => {
		if (!contentW || !zoom) return;
		const rect = stage.getBoundingClientRect();
		const focusX = clientX - rect.left;
		const focusY = clientY - rect.top;
		const fitted = nextZoom <= 1;
		place(applyPinch({
			startZoom: zoom,
			startDist: 1,
			dist: nextZoom / zoom,
			worldX: fitted ? 0 : (focusX - panX) / zoom,
			worldY: fitted ? 0 : (focusY - panY) / zoom,
			focusX: fitted ? 0 : focusX,
			focusY: fitted ? 0 : focusY,
			...box(),
		}));
	};
	const noteTap = (x, y) => {
		const now = Date.now();
		if (lastTap && now - lastTap.t < TAP_MS && Math.hypot(x - lastTap.x, y - lastTap.y) < 28) {
			lastTap = null;
			zoomAt(x, y, zoom <= 1.05 ? 2 : 1);
			return;
		}
		lastTap = {t: now, x, y};
	};

	closeBtn.addEventListener("click", (evt) => {
		evt.preventDefault();
		evt.stopPropagation();
		close();
	}, {signal});
	stage.addEventListener("contextmenu", (evt) => evt.preventDefault(), {signal});
	stage.addEventListener("wheel", (evt) => {
		if (!contentW || !zoom) return;
		evt.preventDefault();
		const rect = stage.getBoundingClientRect();
		const focusX = evt.clientX - rect.left;
		const focusY = evt.clientY - rect.top;
		const factor = evt.deltaY < 0 ? 1.1 : 1 / 1.1;
		const nextZoom = Math.min(maxZoom, Math.max(1, zoom * factor));
		place(applyPinch({
			startZoom: zoom,
			startDist: 1,
			dist: nextZoom / zoom,
			worldX: (focusX - panX) / zoom,
			worldY: (focusY - panY) / zoom,
			focusX,
			focusY,
			...box(),
		}));
	}, {passive: false, signal});
	stage.addEventListener("touchmove", (evt) => evt.preventDefault(), {passive: false, signal});
	stage.addEventListener("gesturestart", (evt) => evt.preventDefault(), {signal});
	doc.addEventListener("keydown", (evt) => {
		if (evt.key === "Escape") {
			evt.preventDefault();
			close();
		}
	}, {signal});
	doc.defaultView?.addEventListener("resize", () => refit(false), {signal});

	stage.addEventListener("pointerdown", (evt) => {
		if (evt.target?.closest?.(".fiveetools-image-zoom__close")) return;
		pointers.set(evt.pointerId, {x: evt.clientX, y: evt.clientY});
		try { stage.setPointerCapture(evt.pointerId); } catch (_) { /* pointer already gone */ }
		if (pointers.size >= 2) {
			mode = "pinch";
			armed = false;
			single = null;
			lastTap = null;
			beginPinch();
			evt.preventDefault();
			return;
		}
		if (!armed || !contentW) return;
		const rect = stage.getBoundingClientRect();
		const focusX = evt.clientX - rect.left;
		const focusY = evt.clientY - rect.top;
		mode = zoom <= 1.001 ? "swipe" : "pan";
		single = {
			pointerId: evt.pointerId,
			x: evt.clientX,
			y: evt.clientY,
			mode,
			worldX: (focusX - panX) / zoom,
			worldY: (focusY - panY) / zoom,
			focusX,
			focusY,
		};
		evt.preventDefault();
	}, {signal});
	stage.addEventListener("pointermove", (evt) => {
		if (!pointers.has(evt.pointerId)) return;
		pointers.set(evt.pointerId, {x: evt.clientX, y: evt.clientY});
		if (mode === "pinch" && pointers.size >= 2 && pinch && contentW) {
			const pts = [...pointers.values()];
			const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || pinch.startDist;
			const rect = stage.getBoundingClientRect();
			evt.preventDefault();
			place(applyPinch({
				startZoom: pinch.startZoom,
				startDist: pinch.startDist,
				dist,
				worldX: pinch.worldX,
				worldY: pinch.worldY,
				focusX: (pts[0].x + pts[1].x) / 2 - rect.left,
				focusY: (pts[0].y + pts[1].y) / 2 - rect.top,
				...box(),
			}));
			return;
		}
		if (!armed || !single || evt.pointerId !== single.pointerId || single.mode !== "pan") return;
		const dx = evt.clientX - single.x;
		const dy = evt.clientY - single.y;
		place(applyPinch({
			startZoom: zoom,
			startDist: 1,
			dist: 1,
			worldX: single.worldX,
			worldY: single.worldY,
			focusX: single.focusX + dx,
			focusY: single.focusY + dy,
			...box(),
		}));
	}, {signal});
	const endPointer = (evt, cancelled) => {
		const wasPinch = mode === "pinch";
		pointers.delete(evt.pointerId);
		try { stage.releasePointerCapture(evt.pointerId); } catch (_) { /* already released */ }
		if (wasPinch) {
			if (pointers.size >= 2) beginPinch();
			else mode = null;
			if (pointers.size === 0) {
				armed = true;
				single = null;
				pinch = null;
			}
			return;
		}
		if (single && evt.pointerId === single.pointerId) {
			const dx = evt.clientX - single.x;
			const dy = evt.clientY - single.y;
			const tap = !cancelled && Math.hypot(dx, dy) < TAP_PX;
			const swipe = single.mode === "swipe";
			single = null;
			mode = null;
			if (swipe && dy > SWIPE_PX && dy > Math.abs(dx) * 1.25) {
				ignoreClickUntil = Date.now() + 500;
				close();
				return;
			}
			if (tap && evt.target === stage) {
				ignoreClickUntil = Date.now() + 500;
				close();
				return;
			}
			if (tap) noteTap(evt.clientX, evt.clientY);
		}
		if (pointers.size === 0) armed = true;
	};
	stage.addEventListener("pointerup", (evt) => endPointer(evt, false), {signal});
	stage.addEventListener("pointercancel", (evt) => endPointer(evt, true), {signal});

	const ready = () => {
		refit(true);
		if (!contentW) requestAnimationFrame(() => refit(true));
	};
	if (vector) {
		ready();
		return;
	}
	visual.addEventListener("load", ready, {signal});
	visual.addEventListener("error", () => close(), {signal});
	visual.src = src;
	if (visual.complete && visual.naturalWidth) ready();
}
