// Runs jobs in a few workers. Every job settles: a worker that fails or takes
// too long is replaced, because its memory may be damaged.
export function createPool({ size, timeout, spawn }) {
  const idle = [];
  const queue = [];
  let count = 0;

  function next() {
    while (queue.length && (idle.length || count < size)) {
      const job = queue.shift();
      let worker = idle.pop();
      if (!worker) {
        try {
          worker = spawn();
        } catch (e) {
          job.reject(e);
          continue;
        }
        count++;
      }
      start(worker, job);
    }
  }
  function start(worker, { schedule, resolve, reject }) {
    const fail = (message) => {
      clearTimeout(timer);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
      count--;
      reject(Error(`Simulation failed: ${message}`));
      next();
    };
    const timer = setTimeout(() => fail("it took too long"), timeout);
    worker.onmessage = ({ data }) => {
      if (data.error !== undefined) return fail(data.error);
      clearTimeout(timer);
      idle.push(worker);
      resolve(data.rows);
      next();
    };
    worker.onerror = (e) => {
      e.preventDefault?.();
      fail(e.message || "the worker did not start");
    };
    worker.onmessageerror = () => fail("unreadable answer");
    worker.postMessage({ schedule });
  }
  return (schedule) =>
    new Promise((resolve, reject) => {
      queue.push({ schedule, resolve, reject });
      next();
    });
}

// Remembers the most recent results by key and forgets failures.
export function remember(run, limit) {
  const known = new Map();
  return (value) => {
    const key = JSON.stringify(value);
    const result = known.get(key) ?? run(value);
    known.delete(key);
    known.set(key, result);
    result.catch(() => known.get(key) === result && known.delete(key));
    if (known.size > limit) known.delete(known.keys().next().value);
    return result;
  };
}
