import assert from "node:assert/strict";
import {applyPinch} from "../obsidian/src/image-zoom.js";

const anchored = applyPinch({
	startZoom: 2,
	startDist: 10,
	dist: 20,
	worldX: 100,
	worldY: 50,
	focusX: 120,
	focusY: 80,
	min: 1,
	max: 8,
	viewW: 400,
	viewH: 300,
	contentW: 400,
	contentH: 300,
});
assert.equal(anchored.zoom, 4);
assert.equal(anchored.panX, 120 - 400);
assert.equal(anchored.panY, 80 - 200);
assert.equal(anchored.panX + 100 * anchored.zoom, 120);
assert.equal(anchored.panY + 50 * anchored.zoom, 80);

const held = applyPinch({
	startZoom: 2,
	startDist: 10,
	dist: 20,
	worldX: 25,
	worldY: 25,
	focusX: 20,
	focusY: 20,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(held.zoom, 4);
assert.equal(held.panX + 25 * held.zoom, 20);
assert.equal(held.panY + 25 * held.zoom, 20);

const high = applyPinch({
	startZoom: 3,
	startDist: 10,
	dist: 100,
	worldX: 0,
	worldY: 0,
	focusX: 0,
	focusY: 0,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(high.zoom, 4);
assert.equal(high.panX, 0);
assert.equal(high.panY, 0);

const low = applyPinch({
	startZoom: 1.2,
	startDist: 10,
	dist: 1,
	worldX: 0,
	worldY: 0,
	focusX: 0,
	focusY: 0,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(low.zoom, 1);
assert.equal(low.panX, 0);
assert.equal(low.panY, 0);

const near = applyPinch({
	startZoom: 1,
	startDist: 10,
	dist: 20,
	worldX: 0,
	worldY: 0,
	focusX: 50,
	focusY: 40,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(near.zoom, 2);
assert.equal(near.panX, 0);
assert.equal(near.panY, 0);

const far = applyPinch({
	startZoom: 1,
	startDist: 10,
	dist: 20,
	worldX: 100,
	worldY: 100,
	focusX: 0,
	focusY: 0,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(far.zoom, 2);
assert.equal(far.panX, -100);
assert.equal(far.panY, -100);

const centered = applyPinch({
	startZoom: 1,
	startDist: 1,
	dist: 1,
	worldX: 0,
	worldY: 0,
	focusX: 0,
	focusY: 0,
	min: 1,
	max: 4,
	viewW: 200,
	viewH: 200,
	contentW: 100,
	contentH: 80,
});
assert.equal(centered.zoom, 1);
assert.equal(centered.panX, 50);
assert.equal(centered.panY, 60);

const unchanged = applyPinch({
	startZoom: 2,
	startDist: 0,
	dist: 10,
	worldX: 0,
	worldY: 0,
	focusX: 0,
	focusY: 0,
	min: 1,
	max: 4,
	viewW: 100,
	viewH: 100,
	contentW: 100,
	contentH: 100,
});
assert.equal(unchanged.zoom, 2);
assert.equal(unchanged.panX, 0);

console.log("image-zoom ok");
