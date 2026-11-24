# Local-First Client-Side Architecture

Magnum-Chess v1 runs entirely in the browser with no custom backend or authentication: user progress and saved analyses persist in browser storage behind a storage interface, and Stockfish runs client-side in Web Workers via WebAssembly. We chose this over a server-backed architecture to eliminate engine compute costs, remove login friction, and support offline training, accepting slower deep full-game reviews on low-end devices and deferring cross-device sync to a future version.
