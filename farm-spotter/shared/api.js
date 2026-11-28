// Static test copy: the game's API, answered in the browser by the Python game rules (Pyodide)
// instead of by the server. Written by tools/build_farm_spotter.py; see farm-spotter/README.md.
// ?v= is this build's version (a hash of the engine and the deck): it keeps browsers from
// mixing files from two builds. Run the build script after any change to engine/ or the deck.
export * from "../engine/client.js?v=7a3248c1cf";
