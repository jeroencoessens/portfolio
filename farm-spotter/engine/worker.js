// The in-browser game server: Pyodide (Python compiled to WebAssembly) running the game's own
// server/ code against an SQLite database that is kept in IndexedDB between pages and visits.
// client.js starts one worker per page and sends it {type: "init"} and then {type: "api", ...}.
//
// Hand-written; tools/build_farm_spotter.py never touches this file.

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
importScripts(PYODIDE + "pyodide.js");

const SITE = new URL("../", self.location.href); // farm-spotter/
const STATE = "/farm-spotter-state"; // also the IndexedDB database's name, so keep it distinctive
const ENV = {
  DATA_DIR: "/app/data",
  STATE_DIR: STATE,
  DB_PATH: `${STATE}/games.sqlite`,
  DEMO: "1", // made-up players on the leaderboards, as `python3 -m server --demo`
  DEV_OPEN: "1", // developer tools on any page opened with ?dev=1, as `--dev`
  LIVE_MODEL_TEST_DELAY: "1.2",
};

let py, dispatch;

const sync = (populate) =>
  new Promise((resolve, reject) => py.FS.syncfs(populate, (err) => (err ? reject(err) : resolve())));

async function init(reset) {
  py = await loadPyodide({ indexURL: PYODIDE });
  const [manifest, bridge] = await Promise.all([
    fetch(new URL("engine/manifest.json", SITE)).then((r) => r.json()),
    fetch(new URL("engine/bridge.py", SITE)).then((r) => r.text()),
    py.loadPackage("sqlite3"),
  ]);

  // The game's code and data, at the paths server/config.py expects.
  const entries = Object.entries(manifest.files);
  const texts = await Promise.all(
    entries.map(([, url]) =>
      fetch(new URL(url, SITE)).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.text();
      }),
    ),
  );
  entries.forEach(([path, ], i) => {
    py.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
    py.FS.writeFile(path, texts[i]);
  });

  // The game state, kept in IndexedDB.
  py.FS.mkdirTree(STATE);
  py.FS.mount(py.FS.filesystems.IDBFS, {}, STATE);
  await sync(true);
  if (reset) {
    for (const name of py.FS.readdir(STATE)) {
      if (name.startsWith("games.sqlite")) py.FS.unlink(`${STATE}/${name}`);
    }
  }

  py.runPython(`import json, os; os.environ.update(json.loads(${JSON.stringify(JSON.stringify(ENV))}))`);
  py.runPython(bridge);
  dispatch = py.globals.get("dispatch");
  await sync(false);
  return JSON.parse(py.globals.get("geo")());
}

async function handle(msg) {
  try {
    if (msg.type === "init") {
      self.postMessage({ id: msg.id, ok: true, data: await init(msg.reset) });
      return;
    }
    const [status, data] = JSON.parse(dispatch(msg.method, msg.path, msg.body));
    if (msg.method === "POST") await sync(false);
    self.postMessage({ id: msg.id, ok: true, status, data });
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: String(err?.message || err) });
  }
}

// One message at a time: the rules and the database are not built for interleaving.
let queue = Promise.resolve();
self.onmessage = (e) => {
  queue = queue.then(() => handle(e.data));
};
