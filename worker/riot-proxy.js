// riot-proxy: the Cloudflare Worker that keeps the Riot API key secret and hands the website only game data.
// Paste this into the worker's code editor in Cloudflare and Deploy. The key is NOT in here:
// it lives in the worker's settings as a secret named RIOT_KEY (League). TFT uses a second secret,
// TFT_KEY, if it's there (Riot approves TFT separately), else RIOT_KEY.
//
// /live?riotId=Name%23TAG   -> the game that player is in right now (10 players, champs, ranks)
// /match?riotId=Name%23TAG  -> their last finished game: K/D/A, vision, pings, items bought and when,
//                              team objectives, surrender. Used to settle bets and check challenges.
//                              &back=N gives the game N before that (0-30), to recover older wheel games for stats.
// /games?riotId=Name%23TAG&count=10[&type=ranked] -> their last games of any mode (ranked, normals, ARAM, Mayhem, Arena):
//                              queue, mode and everyone's K/D/A, for all-time stats. Each match is cached for a week.
// /builds?riotId=Name%23TAG&start=0&count=10 -> one player's item order per game, going back up to 1000
//                              games, for the "guess the next item" hub game.
// /tft?riotId=Name%23TAG&count=10&start=0 -> their TFT games (Double Up and the rest): placement, damage to players,
//                              level, augments, traits and units. Only fetched when someone taps 🔄 Refresh.
// /ranked?riotId=Name%23TAG -> Solo/Duo and Flex rank, plus TFT ranked and Double Up if the TFT key works.
// /ids?puuid=...&startTime=... and /m?id=... -> this season's ranked games, for the Rnkd tab's season stats.
// /wow?region=&realm=&name= and /wow?affixes=1 -> Raider.IO (World of Warcraft) for the WoW tab. No key needed.
// /wow?game=forever&region=&realm=normal|pvp|rp&name= -> the same, for WoW: Forever (forever.raiderio.com).
// /history?puuid=...&count=8 -> one player's last few games (small summary), for the live card's tags.
//                              At most 9 Riot calls (fewer when games are already cached), cached for 30 minutes.
const SITE = "https://ckjellyman.github.io"; // only our site may use this
const REGION = "https://na1.api.riotgames.com", ACCOUNTS = "https://americas.api.riotgames.com";

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": origin === SITE ? SITE : "null", "Content-Type": "application/json" };
    const out = (data, status = 200, maxAge = 0) =>
      new Response(JSON.stringify(data), { status, headers: { ...cors, "Cache-Control": "max-age=" + maxAge } });
    if (req.method === "OPTIONS") return new Response(null, { headers: { ...cors, "Access-Control-Allow-Methods": "GET" } });

    // Reuse an answer for a minute so 5 friends loading at once don't hit Riot's rate limit.
    const cache = caches.default, hit = await cache.match(req.url);
    if (hit) { const r = new Response(hit.body, hit); r.headers.set("Access-Control-Allow-Origin", cors["Access-Control-Allow-Origin"]); return r; }

    // Two keys: RIOT_KEY for League, TFT_KEY for TFT (Riot approves each game separately).
    // Without TFT_KEY, TFT uses RIOT_KEY.
    const riot = async (u, token) => {
      const r = await fetch(u, { headers: { "X-Riot-Token": token || env.RIOT_KEY } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("Riot said " + r.status);
      return r.json();
    };
    try {
      const url = new URL(req.url);
      if (url.pathname === "/history") {
        const puuid = url.searchParams.get("puuid") || "";
        if (!/^[\w-]{20,100}$/.test(puuid)) return out({ error: "Use ?puuid=..." }, 400);
        const count = Math.max(1, Math.min(8, Number(url.searchParams.get("count")) || 4));
        const ids = (await riot(`${ACCOUNTS}/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`)) || [];
        const games = [];
        for (const id of ids) {
          // A finished match never changes, so each one is kept for a week. Friends who played the same game share it.
          const key = new Request("https://riot-proxy.cache/match/" + id);
          let sum = null;
          const c = await cache.match(key);
          if (c) sum = await c.json();
          else {
            let m = null;
            try { m = await riot(`${ACCOUNTS}/lol/match/v5/matches/${id}`); } catch (e) { break; } // rate limited: send what we have
            if (!m) continue;
            sum = { queue: m.info.queueId, end: m.info.gameEndTimestamp, min: Math.round(m.info.gameDuration / 60), p: {} };
            for (const p of m.info.participants) sum.p[p.puuid] = {
              champId: p.championId, pos: p.teamPosition, win: p.win, k: p.kills, d: p.deaths, a: p.assists,
              vision: p.visionScore, wards: p.wardsPlaced,
              early: p.challenges && p.challenges.takedownsFirstXMinutes != null ? p.challenges.takedownsFirstXMinutes : null,
            };
            ctx.waitUntil(cache.put(key, new Response(JSON.stringify(sum), { headers: { "Cache-Control": "max-age=604800" } })));
          }
          const p = sum.p[puuid];
          if (p) games.push({ queue: sum.queue, end: sum.end, min: sum.min, ...p });
        }
        const res = out({ games }, 200, 1800);
        ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }
      // ⚔️ WoW tab: Raider.IO's public API (no key needed). Only two lookups are allowed through.
      // /wow?region=us&realm=area-52&name=Bob -> one character (gear, M+ score and runs, raid progress). Cached 30 minutes.
      // /wow?affixes=1&region=us                -> this week's Mythic+ affixes. Cached 6 hours.
      if (url.pathname === "/wow") {
        const region = ["us", "eu", "kr", "tw"].includes(url.searchParams.get("region")) ? url.searchParams.get("region") : "us";
        let api, age;
        const forever = url.searchParams.get("game") === "forever";
        if (forever) {
          const realm = ["normal", "pvp", "rp"].includes(url.searchParams.get("realm")) ? url.searchParams.get("realm") : "normal";
          const name = (url.searchParams.get("name") || "").slice(0, 24);
          if (!name) return out({ error: "Use ?name=..." }, 400);
          api = `https://forever.raiderio.com/api/v1/characters/profile?region=${region}&realm=${realm}&name=${encodeURIComponent(name)}&fields=gear,raid_progression,guild`;
          age = 1800;
        } else if (url.searchParams.get("affixes")) {
          api = `https://raider.io/api/v1/mythic-plus/affixes?region=${region}&locale=en`; age = 21600;
        } else {
          const realm = (url.searchParams.get("realm") || "").slice(0, 40), name = (url.searchParams.get("name") || "").slice(0, 24);
          if (!realm || !name) return out({ error: "Use ?realm=...&name=..." }, 400);
          api = `https://raider.io/api/v1/characters/profile?region=${region}&realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}` +
            "&fields=gear,mythic_plus_scores_by_season:current,raid_progression,mythic_plus_best_runs,mythic_plus_recent_runs";
          age = 1800;
        }
        const r = await fetch(api, { headers: { "User-Agent": "summoners-roulette" } });
        const body = await r.text();
        if (!r.ok) {
          let msg = "Raider.IO said " + r.status;
          try { msg = JSON.parse(body).message || msg; } catch (e) {}
          return out({ error: msg }, r.status === 400 || r.status === 404 ? 404 : 502);
        }
        const res = new Response(body, { headers: { ...cors, "Cache-Control": "max-age=" + age } });
        ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }
      // Season stats for the Rnkd tab, built up a few games at a time (the site saves them, so each game is fetched once).
      // /ids?puuid=...&startTime=<unix seconds>&start=N -> up to 100 ranked match IDs (Solo/Duo + Flex), newest first.
      // /m?id=NA1_123 -> one match, everyone's champion, win and K/D/A (same cached summary as /history).
      if (url.pathname === "/ids") {
        const puuid = url.searchParams.get("puuid") || "";
        if (!/^[\w-]{20,100}$/.test(puuid)) return out({ error: "Use ?puuid=..." }, 400);
        const startTime = Math.max(0, Math.floor(Number(url.searchParams.get("startTime")) || 0));
        const start = Math.max(0, Math.min(900, Math.floor(Number(url.searchParams.get("start")) || 0)));
        const ids = (await riot(`${ACCOUNTS}/lol/match/v5/matches/by-puuid/${puuid}/ids?type=ranked&startTime=${startTime}&start=${start}&count=100`)) || [];
        const res = out({ ids }, 200, 600);
        ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }
      if (url.pathname === "/m") {
        const id = url.searchParams.get("id") || "";
        if (!/^[A-Z0-9]{2,5}_\d{5,15}$/.test(id)) return out({ error: "Use ?id=NA1_..." }, 400);
        const key = new Request("https://riot-proxy.cache/match/" + id);
        const c = await cache.match(key);
        if (c) return out(await c.json(), 200, 604800);
        const m = await riot(`${ACCOUNTS}/lol/match/v5/matches/${id}`);
        if (!m) return out({ error: "Match not found" }, 404);
        const sum = { queue: m.info.queueId, end: m.info.gameEndTimestamp, min: Math.round(m.info.gameDuration / 60), p: {} };
        for (const p of m.info.participants) sum.p[p.puuid] = {
          champId: p.championId, pos: p.teamPosition, win: p.win, k: p.kills, d: p.deaths, a: p.assists,
          vision: p.visionScore, wards: p.wardsPlaced,
          early: p.challenges && p.challenges.takedownsFirstXMinutes != null ? p.challenges.takedownsFirstXMinutes : null,
        };
        ctx.waitUntil(cache.put(key, new Response(JSON.stringify(sum), { headers: { "Cache-Control": "max-age=604800" } })));
        return out(sum, 200, 604800);
      }
      const [name, tag] = (url.searchParams.get("riotId") || "").split("#");
      if (!name || !tag) return out({ error: "Use ?riotId=Name%23TAG" }, 400);
      const acc = await riot(`${ACCOUNTS}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
      if (!acc) return out({ error: "Riot ID not found" }, 404);
      let res;

      if (url.pathname === "/games") {
        const count = Math.max(1, Math.min(15, Number(url.searchParams.get("count")) || 10));
        const start = Math.max(0, Math.min(90, Math.floor(Number(url.searchParams.get("start")) || 0)));
        // &type=ranked keeps only ranked games (Solo/Duo and Flex), for the Rnkd tab's champion stats.
        const type = url.searchParams.get("type") === "ranked" ? "&type=ranked" : "";
        const ids = (await riot(`${ACCOUNTS}/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=${start}&count=${count}${type}`)) || [];
        const games = [];
        for (const id of ids) {
          const key = new Request("https://riot-proxy.cache/game/" + id);
          let g = null;
          const c = await cache.match(key);
          if (c) g = await c.json();
          else {
            let m = null;
            try { m = await riot(`${ACCOUNTS}/lol/match/v5/matches/${id}`); } catch (e) { break; } // rate limited: send what we have
            if (!m) continue;
            g = {
              matchId: m.metadata.matchId, end: m.info.gameEndTimestamp, seconds: m.info.gameDuration,
              queue: m.info.queueId, mode: m.info.gameMode,
              players: m.info.participants.map((p) => ({
                riotId: p.riotIdGameName + "#" + p.riotIdTagline, team: p.teamId, champion: p.championName, role: p.teamPosition,
                k: p.kills, d: p.deaths, a: p.assists, cs: p.totalMinionsKilled + p.neutralMinionsKilled,
                dmg: p.totalDamageDealtToChampions, vision: p.visionScore, win: p.win,
                place: p.placement || null,
              })),
            };
            ctx.waitUntil(cache.put(key, new Response(JSON.stringify(g), { headers: { "Cache-Control": "max-age=604800" } })));
          }
          games.push(g);
        }
        res = out({ games }, 200, 300);
        if (res.ok) ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }

      if (url.pathname === "/ranked") {
        // League ranked (Solo/Duo and Flex) with RIOT_KEY, plus TFT ranked and Double Up with TFT_KEY when it works.
        // TFT is best effort: an expired or missing TFT key just leaves those out. Cached 10 minutes.
        const pick = (list, q) => {
          const e = (list || []).find((r) => r.queueType === q);
          return e ? { tier: e.tier || e.ratedTier, div: e.rank || "", lp: e.leaguePoints ?? e.ratedRating ?? 0, wins: e.wins || 0, losses: e.losses || 0 } : null;
        };
        const lol = (await riot(`${REGION}/lol/league/v4/entries/by-puuid/${acc.puuid}`)) || [];
        let tft = null, tftErr = null;
        try {
          const tk = env.TFT_KEY || env.RIOT_KEY;
          const tacc = tk === env.RIOT_KEY ? acc : await riot(`${ACCOUNTS}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`, tk);
          if (tacc) tft = (await riot(`${REGION}/tft/league/v1/by-puuid/${tacc.puuid}`, tk)) || [];
        } catch (e) { tftErr = String(e.message || e); }
        res = out({
          puuid: acc.puuid, solo: pick(lol, "RANKED_SOLO_5x5"), flex: pick(lol, "RANKED_FLEX_SR"),
          tft: tft && pick(tft, "RANKED_TFT"), doubleUp: tft && pick(tft, "RANKED_TFT_DOUBLE_UP"),
          tftOk: !!tft, tftErr,
        }, 200, 600);
        if (res.ok) ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }

      if (url.pathname === "/tft") {
        // TFT games (Double Up, ranked, normal...): placement, damage to players, level, board, augments.
        // Only called when someone taps 🔄 Refresh on the TFT tab. Each match is cached for a month.
        const count = Math.max(1, Math.min(20, Number(url.searchParams.get("count")) || 10));
        const start = Math.max(0, Math.min(200, Math.floor(Number(url.searchParams.get("start")) || 0)));
        // Each key gets its own version of a player's ID, so look them up again with the TFT key.
        const tk = env.TFT_KEY || env.RIOT_KEY;
        const tacc = tk === env.RIOT_KEY ? acc : await riot(`${ACCOUNTS}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`, tk);
        if (!tacc) return out({ error: "Riot ID not found" }, 404);
        const ids = (await riot(`${ACCOUNTS}/tft/match/v1/matches/by-puuid/${tacc.puuid}/ids?start=${start}&count=${count}`, tk)) || [];
        const games = [];
        for (const id of ids) {
          const key = new Request("https://riot-proxy.cache/tft/" + id);
          let g = null;
          const c = await cache.match(key);
          if (c) g = await c.json();
          else {
            let m = null;
            try { m = await riot(`${ACCOUNTS}/tft/match/v1/matches/${id}`, tk); } catch (e) { break; } // rate limited: send what we have
            if (!m) continue;
            g = {
              matchId: m.metadata.match_id, end: m.info.game_datetime, seconds: Math.round(m.info.game_length || 0),
              queue: m.info.queue_id, set: m.info.tft_set_number, type: m.info.tft_game_type || "",
              players: m.info.participants.map((p) => ({
                riotId: (p.riotIdGameName || "") + "#" + (p.riotIdTagline || ""), place: p.placement, level: p.level,
                gold: p.gold_left, round: p.last_round, elim: p.players_eliminated, dmg: p.total_damage_to_players,
                partner: p.partner_group_id || null, augments: p.augments || [],
                traits: (p.traits || []).filter((t) => t.tier_current > 0).map((t) => [t.name, t.num_units, t.style]),
                units: (p.units || []).map((u) => [u.character_id, u.tier, u.itemNames || []]),
              })),
            };
            ctx.waitUntil(cache.put(key, new Response(JSON.stringify(g), { headers: { "Cache-Control": "max-age=2592000" } })));
          }
          games.push(g);
        }
        res = out({ games }, 200, 120);
        if (res.ok) ctx.waitUntil(cache.put(req.url, res.clone()));
        return res;
      }

      if (url.pathname === "/builds") {
        // One player's item order game by game, going back up to 1000 games (any mode). For the
        // "guess the next item" hub game. Each match + timeline is cached for 30 days.
        const count = Math.max(1, Math.min(10, Number(url.searchParams.get("count")) || 10));
        const start = Math.max(0, Math.min(1000, Math.floor(Number(url.searchParams.get("start")) || 0)));
        const ids = (await riot(`${ACCOUNTS}/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=${start}&count=${count}`)) || [];
        const games = [];
        for (const id of ids) {
          const key = new Request("https://riot-proxy.cache/build/" + acc.puuid + "/" + id);
          const c = await cache.match(key);
          if (c) { games.push(await c.json()); continue; }
          let m = null, tl = null;
          try {
            m = await riot(`${ACCOUNTS}/lol/match/v5/matches/${id}`);
            if (m) tl = await riot(`${ACCOUNTS}/lol/match/v5/matches/${id}/timeline`);
          } catch (e) { break; } // rate limited: send what we have
          if (!m) continue;
          const p = m.info.participants.find((x) => x.puuid === acc.puuid);
          if (!p) continue;
          const buys = [];
          for (const f of (tl && tl.info && tl.info.frames) || []) for (const e of f.events || []) {
            if (e.participantId !== p.participantId) continue;
            if (e.type === "ITEM_PURCHASED") buys.push([e.itemId, Math.round(e.timestamp / 1000)]);
            if (e.type === "ITEM_UNDO") { const i = buys.map((b) => b[0]).lastIndexOf(e.beforeId); if (i >= 0) buys.splice(i, 1); }
          }
          const g = {
            matchId: m.metadata.matchId, end: m.info.gameEndTimestamp, seconds: m.info.gameDuration,
            queue: m.info.queueId, mode: m.info.gameMode, champion: p.championName, role: p.teamPosition,
            win: p.win, k: p.kills, d: p.deaths, a: p.assists,
            items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5],
            with: m.info.participants.filter((x) => x.teamId === p.teamId && x.puuid !== acc.puuid).map((x) => x.riotIdGameName + "#" + x.riotIdTagline),
            buys,
          };
          ctx.waitUntil(cache.put(key, new Response(JSON.stringify(g), { headers: { "Cache-Control": "max-age=2592000" } })));
          games.push(g);
        }
        return out({ start, games }, 200, 3600);
      }

      if (url.pathname === "/live") {
        const g = await riot(`${REGION}/lol/spectator/v5/active-games/by-summoner/${acc.puuid}`);
        if (!g) res = out({ inGame: false }, 200, 30);
        else {
          const players = await Promise.all(g.participants.map(async (p) => {
            const ranks = (p.puuid && await riot(`${REGION}/lol/league/v4/entries/by-puuid/${p.puuid}`)) || [];
            const solo = ranks.find((r) => r.queueType === "RANKED_SOLO_5x5");
            const mastery = p.puuid && await riot(`${REGION}/lol/champion-mastery/v4/champion-masteries/by-puuid/${p.puuid}/by-champion/${p.championId}`);
            return {
              riotId: p.riotId || "Hidden", puuid: p.puuid || null, team: p.teamId, championId: p.championId,
              spells: [p.spell1Id, p.spell2Id], keystone: p.perks && p.perks.perkIds && p.perks.perkIds[0],
              rank: solo ? { tier: solo.tier, div: solo.rank, lp: solo.leaguePoints, wins: solo.wins, losses: solo.losses } : null,
              mastery: mastery ? { level: mastery.championLevel, points: mastery.championPoints } : null,
            };
          }));
          res = out({ inGame: true, gameId: g.gameId, queue: g.gameQueueConfigId, start: g.gameStartTime, players }, 200, 60);
        }
      } else if (url.pathname === "/match") {
        const back = Math.max(0, Math.min(30, Math.floor(Number(url.searchParams.get("back")) || 0)));
        const ids = await riot(`${ACCOUNTS}/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?start=${back}&count=1`);
        const m = ids && ids[0] && await riot(`${ACCOUNTS}/lol/match/v5/matches/${ids[0]}`);
        if (!m) res = out({ error: "No recent match" }, 404);
        else {
          const me = m.info.participants.find((p) => p.puuid === acc.puuid);
          const team = m.info.teams.find((t) => t.teamId === me.teamId), o = team.objectives;
          const enemy = m.info.teams.find((t) => t.teamId !== me.teamId);

          // Items bought and when (seconds into the game), from the match timeline. Undos are taken back out.
          const buys = {};
          try {
            const tl = await riot(`${ACCOUNTS}/lol/match/v5/matches/${ids[0]}/timeline`);
            for (const f of (tl && tl.info.frames) || []) for (const e of f.events || []) {
              const list = (buys[e.participantId] = buys[e.participantId] || []);
              if (e.type === "ITEM_PURCHASED") list.push([e.itemId, Math.round(e.timestamp / 1000)]);
              if (e.type === "ITEM_UNDO" && e.beforeId) {
                const i = list.map((x) => x[0]).lastIndexOf(e.beforeId);
                if (i >= 0) list.splice(i, 1);
              }
            }
          } catch (e) { /* no timeline: items just can't be checked */ }

          const pings = (p) => Object.keys(p).filter((k) => /Pings$/.test(k)).reduce((s, k) => s + (p[k] || 0), 0);
          res = out({
            matchId: m.metadata.matchId, end: m.info.gameEndTimestamp, queue: m.info.queueId, mode: m.info.gameMode,
            seconds: m.info.gameDuration, minutes: Math.round(m.info.gameDuration / 60),
            win: team.win, surrender: !!(me.gameEndedInSurrender || me.gameEndedInEarlySurrender),
            team: { kills: o.champion.kills, firstBlood: o.champion.first, dragons: o.dragon.kills, firstDragon: o.dragon.first,
                    barons: o.baron.kills, firstTower: o.tower.first, grubs: o.horde ? o.horde.kills : 0,
                    inhibsLost: enemy ? enemy.objectives.inhibitor.kills : 0 },
            players: m.info.participants.map((p) => ({
              riotId: p.riotIdGameName + "#" + p.riotIdTagline, team: p.teamId, champion: p.championName, role: p.teamPosition,
              k: p.kills, d: p.deaths, a: p.assists, cs: p.totalMinionsKilled + p.neutralMinionsKilled,
              doubles: p.doubleKills, multi: p.largestMultiKill, firstBlood: p.firstBloodKill,
              vision: p.visionScore, gold: p.goldEarned, dmg: p.totalDamageDealtToChampions,
              wards: p.wardsPlaced, controlWards: p.visionWardsBoughtInGame,
              pings: pings(p), omw: p.onMyWayPings || 0,
              spells: [p.summoner1Id, p.summoner2Id],
              items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6],
              buys: buys[p.participantId] || [],
            })),
          }, 200, 300);
        }
      } else res = out({ error: "Unknown path" }, 404);

      if (res.ok) ctx.waitUntil(cache.put(req.url, res.clone()));
      return res;
    } catch (e) { return out({ error: e.message }, 502); }
  },
};
