// The rules of server.py for the browser. Change both together: rules.test.mjs
// compares them. `model` maps [[year, card], …] to one row per round, and may
// return a promise.

const ROUNDS = 5;
const RETAINED = 2;
// Projects each region ranks on its ballot.
const RANKED = 3;
// Projects on offer, and from which round there are more.
const DECK = 8;
const WIDE_DECK = 10;
const WIDE_FROM = 4;
const FIRST_YEAR = 2027;
const LAST_YEAR = 2052;
// Smallest changes worth showing on the results screen, in priority order.
const VISIBLE = {
  food: 0.5,
  power: 0.5,
  fuel: 0.5,
  temp: 0.01,
  mood: 0.1,
  emissions: 0.1,
  bio: 0.4,
  land: 0.5,
  water: 0.5,
};
const INDICATORS = Object.keys(VISIBLE);

function check(condition, message) {
  if (!condition) throw Error(message);
}
const range = (n) => Array.from({ length: n }, (_, i) => i);
const ascending = (a, b) => a - b;
const within = (ids, allowed) => ids.every((id) => allowed.includes(id));
const roundYear = (index) => FIRST_YEAR + 5 * index;

// Exact fractions of political capital, as [numerator, denominator].
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function fraction(numerator, denominator = 1n) {
  const divisor = gcd(numerator, denominator);
  return [numerator / divisor, denominator / divisor];
}
const add = ([a, b], [c, d]) => fraction(a * d + c * b, b * d);
const subtract = ([a, b], [c, d]) => fraction(a * d - c * b, b * d);
const divide = ([a, b], n) => fraction(a, b * BigInt(n));
const compare = ([a, b], [c, d]) => Number(a * d - c * b);

// Python's round: exact ties go to the even digit. A tie at one digit is an odd
// number of quarters, and at two digits an odd number of eighths.
export function round(value, digits) {
  const parts = value * 2 ** (digits + 1);
  if (!Number.isInteger(parts) || parts % 2 === 0)
    return Number(value.toFixed(digits));
  const below = Math.floor(value * 10 ** digits);
  return (below % 2 === 0 ? below : below + 1) / 10 ** digits;
}

export function allocation(mood) {
  return mood >= 30 ? 160 : mood >= 20 ? 150 : mood >= 10 ? 140 : 130;
}

/** Political capital that remains after a rejected plan. */
export function contingency(budget) {
  return Math.floor((budget * 3) / 4);
}

export function passes(tables, order, index, votes) {
  check(
    Array.isArray(votes) &&
      votes.length === tables &&
      votes.every((v) => typeof v === "boolean"),
    "Invalid votes",
  );
  const yes = votes.filter(Boolean).length;
  const first = ROUNDS - tables;
  return (
    yes * 2 > tables ||
    (yes * 2 === tables && index >= first && votes[order[index - first]])
  );
}

export function createRules(cardList, regions) {
  const cards = new Map(cardList.map((card) => [card.id, card]));
  const price = (ids) => ids.reduce((sum, id) => sum + cards.get(id).cost, 0);
  const online = ([year, id]) => year + cards.get(id).delay;

  function schedule(enacted) {
    const result = {};
    const add = (year, ...effects) => (result[year] ??= []).push(...effects);
    for (const entry of enacted) {
      const { effects, gradual } = cards.get(entry[1]);
      if (!gradual) {
        add(online(entry), ...effects);
        continue;
      }
      // One share a year, complete when the card comes online. New plants can only
      // use last year's electricity, so a sudden shift causes a one-year shortage.
      for (const { TransferMixShare: [source, target, shares] } of effects)
        for (let step = 0; step < shares; step++)
          add(online(entry) - step, { TransferMixShare: [source, target, 1] });
    }
    return result;
  }

  /** The projects on offer. `seen` holds the ones of earlier rounds. */
  function available(round, active, retained, row, seen = []) {
    if (round > ROUNDS) return [];
    const hungry = row.land > 85 || row.food < 99.9;
    // Give food, land and electricity remedies priority in a shortfall.
    const urgent = ({ id }) =>
      (hungry && [3, 7, 13, 30, 37, 32, 28, 34].includes(id)) ||
      (row.power < 99.9 && [4, 43, 49].includes(id)) ||
      (row.bio > 110 && [21, 22, 29, 28].includes(id));
    const eligible = cardList.filter(
      (c) =>
        within(c.requires, active) &&
        // Projects that leave this one little or nothing to do. See audit.py.
        !c.overlaps?.some((id) => active.includes(id) || retained.includes(id)),
    );
    const current = eligible.filter(
      (c) =>
        c.round === round ||
        // Second chances. Fish farms add food but harm biodiversity.
        (c.id === 22 && round === 3 && row.bio >= 110) ||
        (c.id === 7 && round === 3 && hungry),
    );
    const deck = [
      ...retained,
      ...current
        .sort((a, b) => urgent(b) - urgent(a) || a.rank - b.rank)
        .map((c) => c.id),
    ];
    check(deck.length >= DECK, "Insufficient eligible projects");
    if (round < WIDE_FROM) return deck.slice(0, DECK);
    // Later rounds add places for projects the group has never seen, while there
    // is time to complete them. The ones that nearly made it come first.
    const missed = eligible
      .filter(
        (c) =>
          c.round < round &&
          !seen.includes(c.id) &&
          online([roundYear(round - 1), c.id]) <= LAST_YEAR,
      )
      .sort((a, b) => urgent(b) - urgent(a) || a.rank - b.rank || b.round - a.round)
      .map((c) => c.id);
    return [...deck.slice(0, DECK), ...missed, ...deck.slice(DECK)].slice(0, WIDE_DECK);
  }

  function keepable(deck, retained, year) {
    return deck.filter(
      (id) => !retained.includes(id) && online([year + 5, id]) <= LAST_YEAR,
    );
  }

  /**
   * Fund regional priorities after a rejected plan.
   *
   * Every region holds an equal share. First choices count first, then second
   * and third choices join them. A project is funded once the regions backing it
   * can pay for it together. They split the cost equally, and the others cover a
   * region that runs short.
   */
  function allocate(pot, rankings) {
    const money = rankings.map(() =>
      fraction(BigInt(pot), BigInt(rankings.length)),
    );
    const funded = [];
    const backers = (id, depth) =>
      range(rankings.length).filter((r) =>
        rankings[r].slice(0, depth).includes(id),
      );
    const cost = (id) => fraction(BigInt(cards.get(id).cost));
    function priority(id, depth) {
      const behind = backers(id, depth);
      const places = behind.reduce((sum, r) => sum + rankings[r].indexOf(id), 0);
      return [-behind.length, places, cards.get(id).cost, id];
    }
    const byPriority = (a, b) => {
      const i = a.findIndex((value, k) => value !== b[k]);
      return i < 0 ? 0 : a[i] - b[i];
    };
    for (const depth of range(RANKED).map((i) => i + 1)) {
      while (true) {
        const choices = new Set(rankings.flatMap((r) => r.slice(0, depth)));
        const [best] = [...choices]
          .filter(
            (id) =>
              !funded.some((f) => f.id === id) &&
              compare(
                backers(id, depth).reduce((sum, r) => add(sum, money[r]), [0n, 1n]),
                cost(id),
              ) >= 0,
          )
          .map((id) => priority(id, depth))
          .sort(byPriority);
        if (!best) break;
        const id = best.at(-1);
        let due = cost(id);
        const payers = backers(id, depth).sort((a, b) =>
          compare(money[a], money[b]),
        );
        const paid = payers.filter((region, position) => {
          const share = divide(due, payers.length - position);
          const part = compare(money[region], share) < 0 ? money[region] : share;
          money[region] = subtract(money[region], part);
          due = subtract(due, part);
          return part[0] > 0n;
        });
        funded.push({ id, payers: paid.sort(ascending) });
      }
    }
    return funded;
  }

  function checkCards(ids) {
    check(
      Array.isArray(ids) &&
        ids.length <= WIDE_DECK &&
        new Set(ids).size === ids.length &&
        ids.every((id) => cards.has(id)),
      "Invalid cards",
    );
  }

  function checkRankings(rankings, tables) {
    check(
      Array.isArray(rankings) && rankings.length === tables,
      "Invalid rankings",
    );
    for (const ranking of rankings) {
      checkCards(ranking);
      check(ranking.length === RANKED, `Each region ranks ${RANKED} projects`);
    }
  }

  /** What a rejected plan would fund, before the round is confirmed. */
  function preview({ budget, rankings }) {
    check(
      Number.isInteger(budget) && 0 <= budget && budget <= 180,
      "Invalid budget",
    );
    check(
      Array.isArray(rankings) && [4, 5].includes(rankings.length),
      "Invalid rankings",
    );
    checkRankings(rankings, rankings.length);
    const pot = contingency(budget);
    const funded = allocate(pot, rankings);
    return { funded, pot, left: pot - price(funded.map((f) => f.id)) };
  }

  /** Compare world indicators with each regional mandate, at displayed precision. */
  function mandates(row, funded) {
    const shown = (key) => round(row[key], key === "temp" ? 2 : 1);
    return regions.map((region) => {
      const goals = Object.fromEntries([
        ...Object.entries(region.max).map(([k, v]) => [k, shown(k) <= v]),
        ...Object.entries(region.min).map(([k, v]) => [k, shown(k) >= v]),
      ]);
      const crossed = region.avoid.filter((id) => funded.includes(id));
      return {
        goals,
        crossed,
        met: Object.values(goals).every(Boolean) && !crossed.length,
      };
    });
  }

  const enact = (decisions) =>
    decisions.flatMap(({ funded }, i) =>
      funded.toSorted(ascending).map((id) => [roundYear(i), id]),
    );

  async function session(data, model) {
    const { tables: n, order, history } = data;
    const permutation = (list) =>
      Array.isArray(list) &&
      list.length === n &&
      list.toSorted(ascending).every((v, i) => v === i);
    check(
      [4, 5].includes(n) &&
        permutation(order) &&
        Array.isArray(history) &&
        history.length <= ROUNDS,
      "Invalid session",
    );
    const agendaOrder = "agendaOrder" in data ? data.agendaOrder : order;
    check(permutation(agendaOrder), "Invalid agenda order");
    const decisions = history.map((d, index) => {
      const passed = passes(n, order, index, d.votes);
      const ranked = !passed && "rankings" in d;
      // Rounds saved before regional rankings list their projects directly.
      const listed = passed ? d.proposal : d.fallback;
      if (ranked) checkRankings(d.rankings, n);
      else checkCards(listed);
      checkCards(d.proposal);
      checkCards(d.keep);
      return { passed, funded: ranked ? null : listed, payers: null };
    });
    let rows = [];
    let known = -1;
    let reserve = 0;
    let spent = 0;
    let retained = [];
    let row, year, active, pending, deck, budget;
    const funded = [];
    const seen = [];
    for (let index = 0; ; index++) {
      if (index > known) {
        // Rankings need this round's budget, so the world runs up to the next
        // ranked round. Later decisions never change earlier rows.
        const ranked = decisions.findIndex((d, i) => i >= index && !d.funded);
        known = ranked < 0 ? history.length : ranked;
        const world = await model(enact(decisions.slice(0, known)));
        rows = world.slice(0, history.length + 1);
      }
      row = rows[index];
      year = row.year;
      const ids = (entries) => entries.map(([, id]) => id);
      active = ids(funded.filter((entry) => online(entry) <= year));
      pending = ids(funded.filter((entry) => online(entry) > year));
      deck = available(index + 1, active, retained, row, seen);
      seen.push(...deck);
      budget = allocation(row.mood) + reserve;
      if (index === history.length) break;
      const d = history[index];
      const decision = decisions[index];
      const pot = decision.passed ? budget : contingency(budget);
      let cap = pot;
      if (!decision.funded) {
        check(within(d.rankings.flat(), deck), "Unavailable project");
        const result = allocate(pot, d.rankings);
        decision.funded = result.map((f) => f.id);
        decision.payers = result.map((f) => f.payers);
      } else if (!decision.passed)
        cap = Math.floor((budget * 3) / (4 * n * 5)) * n * 5;
      const selected = decision.funded;
      check(within([...d.proposal, ...selected], deck), "Unavailable project");
      check(price(d.proposal) <= budget, "Proposal exceeds budget");
      spent = price(selected);
      check(spent <= cap, `Budget exceeded (${cap} PC)`);
      reserve = Math.min(20, pot - spent);
      check(
        d.keep.length <= (index < ROUNDS - 1 ? RETAINED : 0) &&
          within(d.keep, keepable(deck, retained, year)) &&
          !d.keep.some((id) => selected.includes(id)),
        "Invalid retention",
      );
      retained = d.keep;
      funded.push(...selected.map((id) => [year, id]));
    }
    const index = history.length;
    const first = ROUNDS - n;
    const reference = await model([]);
    return {
      keepable: keepable(deck, retained, year),
      online: funded.filter((e) => online(e) === year).map(([, id]) => id),
      decisions,
      rows,
      year,
      active,
      pending,
      deck,
      budget,
      reserve,
      spent,
      retained,
      agenda:
        index < ROUNDS - 1
          ? [0, 1].map((j) => agendaOrder[(2 * index + j) % n])
          : [],
      president: first <= index && index < ROUNDS ? order[index - first] : -1,
      baseline: reference.at(-1),
      // The same years without any project, for the graphs.
      idle: reference.slice(0, rows.length),
      mandates: mandates(
        row,
        funded.map(([, id]) => id),
      ),
    };
  }

  // The enacted world, and the same world without each of the entries. The model
  // shares equal worlds, and its workers run the rest side by side.
  async function leaveOut(enacted, entries, model) {
    const without = entries.map((entry) => enacted.filter((e) => e !== entry));
    const [ours, ...others] = await Promise.all([enacted, ...without].map(model));
    return [ours, others];
  }

  /** Isolate a round's projects by rerunning the world without each of them. */
  async function effects(data, model) {
    const { round: index, history } = data;
    check(
      Number.isInteger(index) && 0 <= index && index < history.length,
      "Invalid round",
    );
    const { decisions } = await session(data, model);
    const start = roundYear(index);
    const year = start + 5;
    const enacted = enact(decisions.slice(0, index + 1));
    const fresh = enacted.filter(([y]) => y === start);
    const shown = [
      ...fresh,
      ...enacted.filter((e) => e[0] < start && online(e) === year),
    ];
    const [ours, others] = await leaveOut(enacted, shown, model);
    const projects = shown.map((entry, i) => {
      const gaps = ours
        .map((row, k) =>
          Object.fromEntries(
            INDICATORS.map((key) => [key, row[key] - others[i][k][key]]),
          ),
        )
        .slice(index + 1);
      const now = Object.fromEntries(
        Object.entries(gaps[0]).filter(([k, v]) => Math.abs(v) >= VISIBLE[k]),
      );
      // Direction of the next change that is not visible yet or that reverses
      // the current one. Zero without such a change.
      const coming = (k) => {
        const next = gaps
          .slice(1)
          .find(
            (gap) =>
              Math.abs(gap[k]) >= Math.max(VISIBLE[k], k === "temp" ? 0 : 0.5) &&
              (!(k in now) || gap[k] * now[k] < 0),
          );
        return next ? Math.sign(next[k]) : 0;
      };
      return {
        id: entry[1],
        online: online(entry),
        now,
        later: Object.fromEntries(
          INDICATORS.map((k) => [k, coming(k)])
            .filter(([, direction]) => direction)
            .slice(0, 3),
        ),
      };
    });
    return { projects };
  }

  /**
   * Rerun a finished game without each of its projects. The impact is the
   * difference in 2052. Projects interact, so the impacts do not add up.
   */
  async function recap(data, model) {
    check(data.history.length === ROUNDS, "Unfinished session");
    const { decisions } = await session(data, model);
    const enacted = enact(decisions);
    const [ours, others] = await leaveOut(enacted, enacted, model);
    const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k]]));
    const projects = enacted.map(([year, id], i) => {
      const gaps = INDICATORS.map((k) => [k, ours.at(-1)[k] - others[i].at(-1)[k]]);
      return {
        id,
        year,
        impact: Object.fromEntries(gaps.filter(([k, v]) => Math.abs(v) >= VISIBLE[k])),
        // The path of the world without this project, for the graphs.
        rows: others[i].map((row) => pick(row, ["year", ...INDICATORS])),
      };
    });
    return { projects };
  }

  return { schedule, available, allocate, preview, mandates, session, effects, recap };
}
