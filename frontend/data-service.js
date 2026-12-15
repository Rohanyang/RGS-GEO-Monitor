/* RGS GEO Monitor data-service layer.
 * Demo storage remains synchronous for the existing UI.
 * Remote API methods are async and intentionally opt-in; CRUD screens are not
 * switched to remote persistence until loading/error/offline UX is implemented.
 */
(function (global) {
  "use strict";

  const local = Object.freeze({
    getItem(key) { return global.localStorage.getItem(key); },
    setItem(key, value) { return global.localStorage.setItem(key, value); },
    removeItem(key) { return global.localStorage.removeItem(key); }
  });

  const api = global.RGSApi || null;
  const remote = api ? Object.freeze({
    health: () => api.health(),
    projects: api.projects,
    prompts: api.prompts,
    tasks: api.tasks,
    runs: api.runs,
    observations: api.observations,
    reviews: api.reviews
  }) : null;

  global.RGSDataService = Object.freeze({
    local,
    remote,
    get mode() { return remote ? "api-available-demo-active" : "demo"; },
    get apiAvailable() { return Boolean(remote && api.configured); }
  });
})(window);
