/* RGS GEO Monitor API boundary.
 * Static demo remains fully usable when no API base URL is configured.
 * Configure window.RGS_API_BASE_URL before loading this file to enable requests.
 */
(function (global) {
  "use strict";

    const baseUrl = String(global.RGS_API_BASE_URL || "").replace(/\/+$/, "");
  const API_VERSION = "/api/v1";

  async function request(path, options = {}) {
    if (!baseUrl) {
      throw new Error("RGS API is not configured. The frontend is running in demo mode.");
    }
    const response = await fetch(baseUrl + API_VERSION + path, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error("RGS API request failed (" + response.status + ")" + (detail ? ": " + detail : ""));
    }
    if (response.status === 204) return null;
    return response.json();
  }

  const json = (method, body) => ({ method, body: JSON.stringify(body) });
  const encode = value => encodeURIComponent(String(value));

  const api = {
    configured: Boolean(baseUrl),
    health: () => request("/health"),
    projects: {
      list: () => request("/projects"),
      get: id => request("/projects/" + encode(id)),
      create: payload => request("/projects", json("POST", payload)),
      update: (id, payload) => request("/projects/" + encode(id), json("PATCH", payload))
    },
    prompts: {
      list: projectId => request("/projects/" + encode(projectId) + "/prompts"),
      create: (projectId, payload) => request("/projects/" + encode(projectId) + "/prompts", json("POST", payload)),
      update: (id, payload) => request("/prompts/" + encode(id), json("PATCH", payload)),
      remove: id => request("/prompts/" + encode(id), { method: "DELETE" })
    },
    tasks: {
      list: projectId => request("/projects/" + encode(projectId) + "/tasks"),
      create: (projectId, payload) => request("/projects/" + encode(projectId) + "/tasks", json("POST", payload)),
      update: (id, payload) => request("/tasks/" + encode(id), json("PATCH", payload)),
      remove: id => request("/tasks/" + encode(id), { method: "DELETE" })
    },
    runs: {
      list: projectId => request("/projects/" + encode(projectId) + "/runs"),
      get: id => request("/runs/" + encode(id)),
      create: (projectId, payload) => request("/projects/" + encode(projectId) + "/runs", json("POST", payload))
    },
    observations: {
      list: (projectId, params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request("/projects/" + encode(projectId) + "/observations" + (query ? "?" + query : ""));
      },
      create: (projectId, payload) => request("/projects/" + encode(projectId) + "/observations", json("POST", payload)),
      get: id => request("/observations/" + encode(id))
    },
    reviews: {
      upsert: (observationId, payload) => request("/observations/" + encode(observationId) + "/review", json("PUT", payload))
    }
  };

  global.RGSApi = Object.freeze(api);
})(window);
