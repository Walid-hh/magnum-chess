# Single-Threaded Stockfish WASM with Worker Pool

We run the single-threaded Stockfish WASM build (`lite-single`) inside dedicated Web Workers, using a small worker pool (2–4 workers) to evaluate positions in parallel during a Game Review. We rejected the multi-threaded `SharedArrayBuffer` build because it requires strict `COOP`/`COEP` response headers that complicate static hosting and cross-origin requests; the worker pool keeps full-game reviews fast while remaining deployable anywhere as a static site.
