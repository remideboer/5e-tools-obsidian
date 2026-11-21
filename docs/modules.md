# Module map

The plugin is mostly **ESM functions**, not a class hierarchy. Views subclass Obsidian `ItemView`. Treat this as a module dependency map.

## Views and entry

| Symbol | File | Role |
|--------|------|------|
| `FiveEToolsPlugin` | `obsidian/main.js` | Lifecycle, settings, `ensureReady`, open library. Plugin settings hold the DM screen and Table shortcuts (default Ctrl+D and Ctrl+Shift+D). |
| `FiveEToolsLibraryView` | `library-view.js` | Main UI: nav, list, tools (map, loot, …). Opens on the DM screen unless that setting is off, which restores the last section. |
| `FiveEToolsView` | `entity-view.js` | Entity preview leaf |
| `FiveEToolsMapPlayerView` | `map-view.js` | Player popout; owns `frame` canvas |
| `FiveEToolsTableView` | `table-view.js` | Table popout; image background, initiative overlay the DM screen card can hide |
| View type ids | `constants.js` | `fiveetools-library`, `fiveetools-preview`, `fiveetools-map-player`, `fiveetools-table` |

## Area map

```mermaid
flowchart TB
  subgraph host [Host]
    main[main.js]
    fth[fiveetools-host.js]
    pdir[plugin-dir.js]
    lfs[local-fs.js]
  end
  subgraph search [Search_and_entities]
    si[search-index.js]
    el[entity-loader.js]
    er[entity-reader.js]
    ir[image-resolver.js]
  end
  subgraph ui [Library_UI]
    lv[library-view.js]
    mrv[map-reference-view.js]
    mr[map-reference.js]
  end
  subgraph map [Map]
    mv[map-view.js]
    mc[map-canvas.js]
    ms[map-scene.js]
    mf[map-fog.js]
    mt[map-tokens.js]
    mtp[map-token-picker.js]
  end
  subgraph media [Media]
    cache[media-cache.js]
  end
  main --> fth
  main --> lv
  main --> mv
  lv --> mrv
  lv --> mv
  mrv --> mr
  mr --> cache
  mr --> ms
  mv --> mc
  mv --> ms
  mv --> mf
  mv --> mt
  mv --> mtp
  mt --> cache
  fth --> si
  si --> el
```

## Map stack (detail)

| File | Responsibility |
|------|----------------|
| `map-view.js` | GM UI, pointer tools, fog gestures, token drag, `paint` / `paintPlayer`, player bitmaps |
| `map-canvas.js` | Camera math, `drawWorld`, grid/token blit, `bindMapPointer` |
| `map-scene.js` | Vault scene CRUD, layer paths, `scene.json` |
| `map-fog.js` | Fog mask canvas, brush/shapes, PNG save/load |
| `map-tokens.js` | Size footprints, snap, hit-test, create token asset |
| `map-token-picker.js` | Bestiary search modal, drag payload |
| `map-reference.js` | Load `gendata-maps.json` through the vault adapter, fetch/cache map images, create desktop scenes |
| `map-reference-view.js` | References → Maps two-pane browser; a tap on a map opens the pinch viewer |
| `map-scale.js` / `map-dpi.js` | Cell inches, DPI, actual-size player scale |

## Other areas (short)

| Area | Key files |
|------|-----------|
| Campaigns | `campaign-view.js`, `campaign-store.js`, `campaign-editor.js` |
| Notes | `notes-view.js`, `quick-note-store.js` — Tools → Notes lists `{notesFolder}/notes/`; nav **+** (under Search) creates Untitled and switches into Notes with the embedded editor (`campaign-editor.js`); also reachable from library Search and DM Entry/note hits |
| Characters | `character-view.js`, `character-store.js`, `ddb-import.js`, `character-creator-*.js`, `character-spells.js`, `character-spell-modal.js`, `spell-damage-line.js` (D&D Beyond/PDF import; level-1 2024 Create wizard; Edit mode for the local name; Manage Spells sits in the Spells column and lists every casting class, one row per list, with that class's cantrip, learned, and prepared caps; cards in `{notesFolder}/_characters/{id}.md`; `local-…` ids; `snapshot.play` display name for initiative; a pin keeps that card at the top of the list; the abilities column saves Notes to `{notesFolder}/notes/{Name}-notes.md`; a damage or healing spell shows the book's dice and upcast chain on its row, cut off at this caster's highest slot and, for cantrips, character level; campaigns link with `character: id`) |
| Encounters | `encounter-view.js`, `encounter-store.js`, `encounter-difficulty.js`, `encounter-random.js` (Random encounter; roster kind groups + shared initiative / roll-all / reset order; a scaled or edited group stores that stat block on its copies; each saved encounter is `{notesFolder}/_encounters/{id}.json`, composer state `_instance.json`; a saved encounter may store `playlistId`, and loading it in the composer sets the Sounds playlist without pressing play; [ADR 0010](adr/0010-per-entity-homebrew.md), [ADR 0012](adr/0012-sound-library.md)) |
| Calculators | `demographics.js`, `demographics-view.js`, `settlement.js`, `encounter-size.js`, `encounter-size-view.js` (Calculators → Demographics and Encounter size; kingdom area and density are km² and a settlement is hectares, from the ratios in Medieval Demographics Made Easy; the settlement roll keeps that census and adds a selectable or random government and prosperity, then a short cast, places, factions when the population supports them, and quest hooks, seeded so the names stay when only the government changes; level-by-CR monster counts from the XP budget; attack actions set the classic multiplier; Players first discounts the attacks the party spends first) |
| DPR | `dpr-view.js`, `dpr-calc.js` (expected damage charts; spell and attack checkboxes) |
| Simulation | `sim-view.js`, `dpr-sim.js`, `dpr-ai.js`, `creature-sim-spells.js` (dice fight; party and encounter controls; added creatures and a saved encounter use the encounter instance roster, and saved-encounter edits are written back; class tactics, Disengage, movement, Wild Shape, and damage adjustments; creatures cast combat spells from their stat-block spellcasting, including slots, at-will, daily uses, and upcasting; Shield and Counterspell are reactions, Mage Armor and Bless are bonuses; Counterspell ignores a spell that deals no damage, and while a melee foe is within 5 feet it keeps the slot unless that spell out-damages it) |
| DM screen | `dm-screen-view.js`, `dm-screen-store.js`, `dm-screen-loadouts.js`, `dm-screen-pin.js` (pins from library / campaign note / roll-table **DM screen** actions; homebrew, campaign notes, adventure/book `corpus` panels on double-width columns with chapter TOC, encounter card with creature search, saved-encounter menu, and a stat block on hover whose dice can be rolled, quick refs, roll tables, player stat cards, day timeline, dice roller, Sound card, double-click an initiative row to mark that turn, and again before the round ends unmarks that row, an × on the row removes it, drag a name to reorder and the ruler follows on consecutive numbers, Players places that card’s characters from 20 downward, and a name entered there sits under them, DM adds Enemies at the end, a missing picture shows a shield token; drag a column by the bar at its top, collapse a column sideways or a card up to its title, a card by its header, or a card to the right to start a new column; live board `{notesFolder}/_dmscreen/board.json`, named loadouts `{notesFolder}/_dmscreen/loadouts/{id}.json`) |
| Dice | `dice-roll.js`, `dice-3d.js`, `dice-3d-lib.js`; Tools → Dice roller via `dice-roller-view.js` + `dice-icons.js` (polyhedral tap-to-roll, adv/disadv, Sound checkbox). The 3D bundle loads on desktop and mobile from `dice/dice-3d.js` when WebGL is available; optional roll SFX from `dice/rolling.mp3`, each die starting at a random time inside a short window (`diceSound` setting). The DM screen Dice card uses that same roller, smaller. Non-private rolls also play on the Table popout. |
| Sounds | `sound-store.js`, `sound-player.js`, `sound-view.js` (Tools → Sounds: clips are music, ambience, or effect, from a vault path, a chosen vault folder, or a direct audio link; playlists in `{notesFolder}/_sounds/library.json`; a YouTube link opens in the browser; the DM screen Sound card uses icon buttons, can set the playlist, and plays a library clip from search; it plays one looping bed and one-shot effects; [ADR 0012](adr/0012-sound-library.md)) |
| Table | `table-view.js`, `table-session.js`, `table-overlay.js`, `table-icons.js` (25-to-1 initiative ruler; mirrored popout image; DM-only mirror pan/zoom, including a two-finger pinch while one finger keeps the tool; the player popout stays at 1×; session-only laser, drawing, text, stamps, areas, and place markers; ordered names sized from the DM initiative Size slider; current turn; 3D dice). Not the map player window. |
| Homebrew | `homebrew-view.js`, `homebrew-store.js` (one vault JSON per entity under `{notesFolder}/_homebrew/{prop}/{slug}.json` + `_meta.json`; [ADR 0010](adr/0010-per-entity-homebrew.md)) |
| ToV bestiary | Site data `data/bestiary/bestiary-tov.json`. Art stays in the vault at `5etools/_homebrew/img/tov-*.png` (not in git); the image resolver looks it up by name. Import with `npm run import:tov-bestiary`; PDF extract via `node/extract-tov-monsters.js`. |
| Loot | `loot-view.js` (results via `roll-result-card.js`; treasure type → table ids for creature footer) |
| Random | `random-view.js`, `random-generate.js`, `name-generate.js` (donjon’s 5.5 generator list, ten local rows; the 1d10 is rolled by hand to mark a row; names come from the Xanathar’s Guide tables, plus gith and lizardfolk; NPCs have a name and a short description; creature, spell, and item links; a marked encounter can be added to the composer) |
| Dungeon | `dungeon-view.js`, `dungeon-generate.js`, `dungeon-text.js` (one-page dungeon from a seed: title, a background that runs from its old role through the event that changed it (neglect included) to its use now, numbered rooms, and margin notes; every numbered room gets a label, chosen from shared motif weights; tags for size, water (shallow, deep, murky, and ichor combine; dry clears them), order, site (temple, tomb, dwelling, mine, prison, vault), secret passages, back door, round room, treasure, and danger; a Symbols switch shows CC0 markers by Mark Gosbell; Generate keeps the tags, Random retags, Save writes `{notesFolder}/dungeons/{seed}.svg`; a tap on the map opens the pinch viewer) |
| Roll tables | `roll-tables/` (`pasted-table`, `die-ranges`, `table-note`, `table-roll`, `roll-table-store`, `bundled-screen-tables`, `roll-tables-view`), shared `roll-result-card.js`. Vault notes plus rollable DM Screen / XScreen tables from `gendata-tables.json` (die / name-generator only). Reference Screen tables pin on the DM screen as `refTable` (no Roll). |
| Library rows | `library-row.js` + `spell-meta.js` / `item-meta.js` / `bestiary-meta.js` (CR, rarity, level, type/alignment/habitat, classes; icon sort; spell/item/bestiary filters). Lists longer than a few screens paint only the visible rows. Creature, spell, and item badges come from the generated list-meta files. |
| Creature stats | `entity-reader.js` + `creature-stat-footer.js` + `creature-scale.js` (Habitat/Treasure on compact monsters; habitat → bestiary filter; treasure link/dice → Loot Generator / roll popup; CR slider scales a copy with the DMG scaler, stores it on the open encounter group, and can save it as new homebrew; on a narrow panel the slider and Save homebrew sit on the next line; a touch screen shows the hover card on press-and-hold, and a tap still opens the entry; on iPad, Print card shares a picture of the card and the share sheet is where Print lives, [ADR 0011](adr/0011-ios-print-share.md); a tap on the picture opens a pinch viewer (`image-zoom.js`), also used for adventure pictures, reference maps, and the DM screen token) |
| Notes / tags | `note-writer.js`, `fivee-tag.js`, `link-suggest.js` |
| Adventures / Books | `adventure-reader.js` + `entity-loader.js` (shared chapter TOC for `__prop` adventure/book; Insert note writes chapter files under `{notesFolder}/Adventure|Book/…`; a tap on a picture opens that pinch viewer) |
| Extra references | Deities, Vehicles (+ upgrades), Psionics, Rewards — standard list + compact via bundled JSON and search CAT allowlist in `node/build-obsidian.js`. Creature Traits (`creature-traits-view.js`) lists every trait name from the bundled bestiary, with each wording and the creatures that use it. |

## Import rules of thumb

- Bundled JSON is read with `vault.adapter` from `plugin.manifest.dir` (ADR 0006). Do not statically import Node `fs` or `path`.
- `map-reference` must not pull `fiveetools-host` in a way that runs before root configure. The catalog is `data/generated/gendata-maps.json` read with the vault adapter, including on iPad. The map tool stays desktop-only.
- Player popout cannot `drawImage` main-window `HTMLImageElement`s; use `ImageBitmap` (see ADR 0003).
- Scene tokens live on `scene.tokens` (shared across layers); layer switches must not clear them.
