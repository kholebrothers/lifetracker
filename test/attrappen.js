/**
 * Antworten, wie fetch sie liefert — mit status und headers, nicht nur .json().
 * Der Client liest das ETag, also muessen die Attrappen es haben koennen.
 */
function antwort(body, opt) {
  opt = opt || {};
  const kopf = new Map(Object.entries(opt.headers || {}));
  const status = opt.status || 200;
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => (kopf.has(k.toLowerCase()) ? kopf.get(k.toLowerCase()) : null) },
    json: () =>
      body === undefined ? Promise.reject(new Error("kein JSON")) : Promise.resolve(body),
    text: () => Promise.resolve(body === undefined ? "" : JSON.stringify(body)),
  };
}

/** Ein Serverstand, wie /api/state ihn schickt. */
function stand(opt) {
  opt = opt || {};
  return {
    people: opt.people || [{ id: "p1", name: "Kim", created_at: 0 }],
    log: opt.log || {},
    settings: opt.settings || {},
  };
}

module.exports = { antwort, stand };
