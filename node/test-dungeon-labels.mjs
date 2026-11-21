import assert from "node:assert/strict";
import {generateDungeon} from "../obsidian/src/dungeon-generate.js";

for (const size of ["small", "medium", "large"]) {
	const dungeon = generateDungeon(`labels-${size}`, size);
	const numbered = dungeon.rooms.filter(room => room.n);
	assert.ok(numbered.length > 5, `${size} should number more than five rooms`);
	const byRoom = new Map(dungeon.notes.map(note => [note.roomId, note]));
	for (const room of numbered) {
		const note = byRoom.get(room.id);
		assert.ok(note?.label, `${size} room ${room.n} has no label`);
	}
}

console.log("dungeon labels ok");
