const ClassPulseSheets = (() => {
  let config = {
    endpoint: "",
    fallback: () => {},
    transformer: (payload) => payload,
  };
  let memoryQueue = [];

  function configure(options = {}) {
    config = { ...config, ...options };
    memoryQueue =
      JSON.parse(localStorage.getItem("cp_sync_queue")) ||
      [];
  }

  async function queue(payload) {
    const entry = config.transformer(payload);
    memoryQueue.push(entry);
    persistQueue();
    trySend(entry);
  }

  async function flush() {
    const queueCopy = [...memoryQueue];
    for (const payload of queueCopy) {
      await send(payload);
      memoryQueue.shift();
      persistQueue();
    }
  }

  async function trySend(payload) {
    if (!navigator.onLine) return;
    try {
      await send(payload);
      memoryQueue = memoryQueue.filter((p) => p !== payload);
      persistQueue();
    } catch (error) {
      config.fallback(payload, error);
    }
  }

  async function send(payload) {
    if (!config.endpoint) throw new Error("Sheets endpoint missing");
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || "Sheets write failed");
    }
    return response.json().catch(() => ({}));
  }

  function persistQueue() {
    localStorage.setItem("cp_sync_queue", JSON.stringify(memoryQueue));
  }

  return {
    configure,
    queue,
    flush,
  };
})();

