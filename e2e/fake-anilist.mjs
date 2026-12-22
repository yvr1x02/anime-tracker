// Fake AniList for the e2e tests: the app server points here through ANILIST_API_URL,
// so tests never spend the real rate limit. All data is invented.
import http from "node:http";
import { coverSvg, showcase } from "./showcase.mjs";

const PORT = 3999;
const HOUR = 3600;
const startedAt = Math.floor(Date.now() / 1000);
// Unsorted on purpose, with one episode that has already aired: the app must sort and drop it.
const schedule = [
  { episode: 15, airingAt: startedAt + 14 * 24 * HOUR },
  { episode: 12, airingAt: startedAt - HOUR },
  { episode: 13, airingAt: startedAt + 2 * HOUR },
  { episode: 16, airingAt: startedAt + 21 * 24 * HOUR },
  { episode: 14, airingAt: startedAt + 7 * 24 * HOUR },
];

const anime = {
  1: {
    id: 1,
    title: { romaji: "Hoshi no Kioku", english: "Memory of the Stars", native: "星の記憶" },
    coverImage: { medium: null, large: null, extraLarge: null, color: "#e4a15d" },
    description:
      'Una storia inventata per i test &amp; nient&#39;altro.<br><br>\nSecondo paragrafo<script>alert("x")</script> con <i>corsivo</i><img src=x onerror="alert(1)">.',
    genres: ["Adventure", "Sci-Fi", "Isekai"],
    studios: { nodes: [{ id: 10, name: "Studio di Prova", isAnimationStudio: true }] },
    format: "TV",
    status: "FINISHED",
    episodes: 12,
    duration: 24,
    season: "FALL",
    seasonYear: 2026,
    airingSchedule: { nodes: schedule },
    // Dove vederlo (M11): Italian first, the info and the disabled links left out. Invented addresses.
    externalLinks: [
      { id: 101, url: "https://streaming.example/en/hoshi", site: "Crunchyroll", type: "STREAMING", language: "English", color: null, icon: null, isDisabled: false },
      { id: 102, url: "https://www.example.com/hoshi", site: "Sito ufficiale", type: "INFO", language: "Japanese", color: null, icon: null, isDisabled: false },
      { id: 103, url: "https://streaming.example/it/hoshi", site: "Crunchyroll", type: "STREAMING", language: "Italian", color: null, icon: null, isDisabled: false },
      { id: 104, url: "https://video.example/hoshi", site: "Netflix", type: "STREAMING", language: null, color: null, icon: null, isDisabled: false },
      { id: 105, url: "https://old.example/hoshi", site: "Chiuso", type: "STREAMING", language: null, color: null, icon: null, isDisabled: true },
    ],
    trailer: { id: "Tr41ler-di_Prova", site: "youtube" },
    // Stessa premessa (M11): a spoiler tag never counts; "Serie in corso" shares two main tags, "Film lungo" one.
    tags: [
      { name: "Time Travel", rank: 95, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false },
      { name: "Twist Ending", rank: 99, isMediaSpoiler: true, isGeneralSpoiler: false, isAdult: false },
      { name: "Space", rank: 85, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false },
      { name: "Amnesia", rank: 70, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false },
    ],
    // Personaggi e doppiatori (M11): a voice actor with two roles, a character with none, one with no name (left out).
    characters: {
      edges: [
        {
          role: "MAIN",
          node: { id: 501, name: { full: "Aoi Hoshino" }, image: { medium: null } },
          voiceActors: [{ id: 601, name: { full: "Rina Voce" }, image: { medium: null } }],
        },
        { role: "SUPPORTING", node: { id: 502, name: { full: "Capitano Ren" }, image: { medium: null } }, voiceActors: [] },
        { role: "BACKGROUND", node: { id: 503, name: { full: null }, image: null }, voiceActors: [] },
      ],
    },
  },
  4: {
    id: 4,
    title: { romaji: "Senza palinsesto", english: null, native: null },
    coverImage: null,
    description: null,
    genres: [],
    studios: { nodes: [] },
    format: "MOVIE",
    status: "FINISHED",
    episodes: 1,
    duration: 90,
    season: null,
    seasonYear: 2025,
    airingSchedule: { nodes: [] },
  },
  5: { id: 5, title: { romaji: "AniList al limite" } },
  6: { id: 6, title: { romaji: "Errore passeggero" } },
  // Only in a custom list of the demo profile. Not 5 or 6: cards get prefetched, which would use up their failures.
  8: { id: 8, title: { romaji: "Lista personalizzata" }, format: "OVA", status: "FINISHED", episodes: 2, duration: 30 },
  // For Cosa guardo stasera?: an anime airing (episode 6 out in three days) and a long film.
  11: {
    id: 11,
    title: { romaji: "Serie in corso" },
    format: "TV",
    status: "RELEASING",
    episodes: 24,
    duration: 24,
    nextAiringEpisode: { episode: 6, airingAt: startedAt + 3 * 24 * HOUR },
    genres: ["Action", "Sci-Fi"],
    tags: [{ name: "Space", rank: 80, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false }, { name: "Time Travel", rank: 70, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false }],
    // As the real AniList does inside a list, isMain lets a broadcaster through: Statistiche leaves it out.
    studios: {
      nodes: [
        { id: 11, name: "Studio Notte", isAnimationStudio: true },
        { id: 12, name: "Emittente di Prova", isAnimationStudio: false },
      ],
    },
  },
  // In Da vedere of the demo list: its genre and studio must not count as watched (Statistiche).
  13: {
    id: 13,
    title: { romaji: "Film lungo" },
    format: "MOVIE",
    status: "FINISHED",
    episodes: 1,
    duration: 150,
    genres: ["Romance"],
    tags: [{ name: "Amnesia", rank: 90, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false }],
    studios: { nodes: [{ id: 11, name: "Studio Notte", isAnimationStudio: true }] },
  },
  // A light-novel-length title, in romaji and English, for the Detail's line clamp. Only reachable by its address.
  14: {
    id: 14,
    title: {
      romaji:
        "Tensei Shita Shisho wa Isekai no Toshokan de Kyou mo Shizuka ni Hon wo Narabete Imasu ga, Naze ka Maou-sama ga Maiban Kashidashi Mado ni Yatte Kuru Ken ni Tsuite",
      english: "The Reincarnated Librarian Quietly Shelves Books in Another World's Library Every Day, but the Demon King Comes to the Lending Desk Every Night",
      native: "転生した司書は異世界の図書館で今日も静かに本を並べています",
    },
    coverImage: null,
    description: null,
    genres: [],
    studios: { nodes: [] },
    format: "TV",
    status: "FINISHED",
    episodes: 12,
    duration: 24,
    season: "SPRING",
    seasonYear: 2026,
    airingSchedule: { nodes: [] },
  },
  // Adult anime: the app must never show it, so queries ask for isAdult: false.
  3: { id: 3, isAdult: true, title: { romaji: "Solo per adulti" }, tags: [{ name: "Space", rank: 90, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false }, { name: "Time Travel", rank: 90, isMediaSpoiler: false, isGeneralSpoiler: false, isAdult: false }] },
};

// OAuth values come from playwright.config.ts (e2e/secrets.ts), so tests and fake agree.
const oauth = {
  clientId: process.env.E2E_CLIENT_ID,
  clientSecret: process.env.E2E_CLIENT_SECRET,
  accessToken: process.env.E2E_ACCESS_TOKEN,
  code: "e2e-code",
};
const viewer = { id: 7, name: "UtenteDiProva" };
// What the real AniList answers to a bad token (checked on 2026-11-20).
const invalidToken = { data: null, errors: [{ message: "Invalid token", status: 400 }] };

// The demo profile's public list (ANILIST_DEMO_USERNAME=UtenteDemo in playwright.config.ts). On purpose:
// an entry repeated in a custom list, one only in a custom list, and an adult anime the app must hide.
const listMedia = (id) => {
  const { title, coverImage = null, format = null, season = null, seasonYear = null, episodes = null, status = null } = anime[id];
  const { duration = null, nextAiringEpisode = null, genres = [], studios = { nodes: [] } } = anime[id];
  return {
    id,
    isAdult: Boolean(anime[id].isAdult),
    status,
    title,
    coverImage,
    format,
    season,
    seasonYear,
    episodes,
    duration,
    nextAiringEpisode,
    genres,
    studios,
  };
};
const DAY = 24 * HOUR;
const listEntry = (id, mediaId, status, progress, score, updatedAt, createdAt = updatedAt) => ({
  id,
  status,
  progress,
  score,
  notes: null,
  updatedAt,
  createdAt,
  startedAt: { year: null, month: null, day: null },
  completedAt: { year: null, month: null, day: null },
  media: listMedia(mediaId),
});
// For Cosa guardo stasera?: Hoshi no Kioku with 7 to go (finished), Serie in corso 2 behind (airing),
// and two in Da vedere added 150 and 40 days ago. Scores 8, 8,5 and 6 for the score chart.
let demoLists = [
  { entries: [listEntry(101, 1, "CURRENT", 5, 8, 300), listEntry(105, 11, "CURRENT", 3, 6, 400)] },
  // Finished on 3 November 2025, for the Wrapped; the test user's own completed entry has no end date.
  { entries: [{ ...listEntry(102, 4, "COMPLETED", 1, 8.5, 200), completedAt: { year: 2025, month: 11, day: 3 } }] },
  { entries: [listEntry(103, 3, "PLANNING", 0, 0, 500), listEntry(106, 13, "PLANNING", 0, 0, 450, startedAt - 40 * DAY)] },
  {
    isCustomList: true,
    entries: [listEntry(101, 1, "CURRENT", 5, 8, 300), listEntry(104, 8, "PLANNING", 0, 0, 100, startedAt - 150 * DAY)],
  },
];

// The logged-in test user's own list (Viewer id 7), one copy per Playwright worker: the e2e-user cookie, set
// by e2e/session.ts, picks it at login, so a worker changing its list never shows in another's. Changes go there;
// POST /__reset with {"user"} restores one. Each copy also counts its own failing saves: POST /__fail-saves with
// {"user", "count"} makes the next saves answer 500, to test going back to the previous value.
let initialMyLists = () => [
  { entries: [listEntry(201, 4, "CURRENT", 0, 0, 600)] },
  { entries: [listEntry(202, 1, "COMPLETED", 12, 9, 500)] },
];
const testUsers = new Map();
function testUser(user = "default") {
  if (!testUsers.has(user)) testUsers.set(user, { lists: initialMyLists(), failingSaves: 0 });
  return testUsers.get(user);
}
// Each login gets its own token, all starting with the fake one the tests look for in leaks, tied to its user.
// POST /__revoke with {"token"} stops one, as when a user revokes the app: other tests' logins keep working.
let tokensIssued = 0;
const tokenUsers = new Map();
const revokedTokens = new Set();
// POST /__fail-schedule with {"from", "status"}: the next calendar answer for that window fails on its third
// page (HTTP status, 500 by default, with the first two pages in the body), as when AniList breaks halfway
// through a week. One week only, so tests running alongside are not hit.
let failingSchedule = null;
let nextEntryId = 300;

// Like AniList: one entry per anime; only the variables sent change; scoreRaw is out of 100 and the list
// reads it back as POINT_10_DECIMAL.
function saveEntry(myLists, { mediaId, scoreRaw, ...changes }) {
  let entry = myLists.flatMap((list) => list.entries).find((item) => item.media.id === mediaId);
  if (!entry) {
    entry = listEntry(nextEntryId++, mediaId, "PLANNING", 0, 0, 0);
    myLists[0].entries.push(entry);
  }
  Object.assign(entry, changes, { updatedAt: Math.floor(Date.now() / 1000) });
  if (scoreRaw !== undefined) entry.score = scoreRaw / 10;
  // Like AniList (seen on 2026-11-20): watching the last episode completes the entry and fills the end date.
  if (entry.status === "CURRENT" && entry.media.episodes && entry.progress >= entry.media.episodes) {
    const today = new Date();
    entry.status = "COMPLETED";
    entry.completedAt = { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1, day: today.getUTCDate() };
  }
  return { SaveMediaListEntry: entry };
}

function deleteEntry(myLists, { id }) {
  for (const list of myLists) list.entries = list.entries.filter((entry) => entry.id !== id);
  return { DeleteMediaListEntry: { deleted: true } };
}

// The calendar's invented episodes, relative to when the fake started: Hoshi no Kioku's schedule, Serie in
// corso in three days, and an adult anime the app must hide.
const scheduleMedia = (id) => {
  const { title, coverImage = null, format = null, isAdult = false } = anime[id];
  return { id, isAdult, title, coverImage, format };
};
// Calendar episodes hang on noon in Rome of the day the fake started, not on the start itself: calendar tests
// fix the browser's clock there with page.clock, so "today", aired and upcoming never depend on when they run.
const romeDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" })
  .format(startedAt * 1000);
const utcNoon = Date.parse(`${romeDate}T12:00:00Z`) / 1000;
const romeHourAtUtcNoon = Number(
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23" }).format(utcNoon * 1000),
);
const noon = utcNoon - (romeHourAtUtcNoon - 12) * HOUR;
let calendar = [
  // Hoshi no Kioku: Ep. 12 an hour before noon (aired), Ep. 13 two hours after, Ep. 14 a week after.
  { id: 1012, episode: 12, airingAt: noon - HOUR, media: scheduleMedia(1) },
  { id: 1013, episode: 13, airingAt: noon + 2 * HOUR, media: scheduleMedia(1) },
  { id: 1014, episode: 14, airingAt: noon + 7 * 24 * HOUR, media: scheduleMedia(1) },
  { id: 1106, episode: 6, airingAt: noon + 3 * 24 * HOUR, media: scheduleMedia(11) },
  // Completed in the demo list, watched by the logged-in user: the my-list filter tells them apart.
  { id: 1401, episode: 1, airingAt: noon + 3 * HOUR, media: scheduleMedia(4) },
  { id: 1301, episode: 2, airingAt: noon + 24 * HOUR, media: scheduleMedia(3) },
];

// The Home's season: the same invented anime, most popular first.
let seasonIds = [1, 4, 8];

// FAKE_SHOWCASE=1, for the README's screenshots (npm run screenshots): richer invented data instead of the tests'.
if (process.env.FAKE_SHOWCASE) {
  const show = showcase({ base: `http://localhost:${PORT}`, noon, startedAt });
  Object.assign(anime, show.anime);
  seasonIds = show.season;
  calendar = show.calendar;
  demoLists = show.lists(listEntry);
  initialMyLists = () => show.lists(listEntry);
}

const notFound = { data: { Media: null }, errors: [{ message: "Not Found.", status: 404 }] };
// Anime 4 comes with a Date two hours old, as if served from a cache that has not been refreshed.
const staleDates = { 4: new Date((startedAt - 2 * HOUR) * 1000).toUTCString() };
// Anime 5: AniList always over the limit. Anime 6: the first request fails, the next ones work.
const failures = { 5: Infinity, 6: 1 };

http
  .createServer((request, response) => {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    // Like AniList after the user approves: straight back to the app with a code and the same state.
    if (request.method === "GET" && url.pathname === "/oauth/authorize") {
      const redirect = new URL(url.searchParams.get("redirect_uri"));
      const known = url.searchParams.get("client_id") === oauth.clientId;
      const user = request.headers.cookie?.match(/(?:^|; )e2e-user=([^;]+)/)?.[1];
      redirect.searchParams.set(known ? "code" : "error", known ? (user ? `${oauth.code}.${user}` : oauth.code) : "invalid_client");
      if (url.searchParams.has("state")) redirect.searchParams.set("state", url.searchParams.get("state"));
      response.writeHead(302, { Location: redirect.toString() });
      response.end();
      return;
    }
    // The showcase's covers, drawn from each anime's colour (e2e/showcase.mjs).
    if (request.method === "GET" && url.pathname.startsWith("/covers/")) {
      const svg = coverSvg(Number(url.pathname.match(/\/covers\/(\d+)\.svg$/)?.[1]));
      response.writeHead(svg ? 200 : 404, { "Content-Type": "image/svg+xml", "Cache-Control": "max-age=3600" });
      response.end(svg ?? "");
      return;
    }
    // When the fake started: tests work out where its invented episodes fall.
    if (request.method === "GET" && url.pathname === "/__started") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ startedAt, noon }));
      return;
    }
    if (request.method !== "POST") {
      response.end("fake AniList");
      return;
    }
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      if (url.pathname === "/__reset") {
        testUsers.delete(JSON.parse(body || "{}").user);
        response.writeHead(204);
        response.end();
        return;
      }
      if (url.pathname === "/__fail-schedule") {
        const { from, status = 500 } = JSON.parse(body);
        failingSchedule = { from, status };
        response.writeHead(204);
        response.end();
        return;
      }
      if (url.pathname === "/__fail-saves") {
        const { user, count } = JSON.parse(body);
        testUser(user).failingSaves = count;
        response.writeHead(204);
        response.end();
        return;
      }
      if (url.pathname === "/__revoke") {
        revokedTokens.add(JSON.parse(body).token);
        response.writeHead(204);
        response.end();
        return;
      }
      if (url.pathname === "/oauth/token") {
        const grant = JSON.parse(body);
        const [code, user] = String(grant.code).split(".");
        const valid =
          grant.grant_type === "authorization_code" &&
          grant.client_id === oauth.clientId &&
          grant.client_secret === oauth.clientSecret &&
          code === oauth.code;
        response.writeHead(valid ? 200 : 400, { "Content-Type": "application/json" });
        const token = `${oauth.accessToken}-${++tokensIssued}`;
        if (valid) tokenUsers.set(token, user);
        response.end(JSON.stringify(valid ? { token_type: "Bearer", access_token: token } : { error: "invalid_grant" }));
        return;
      }
      const { query, variables } = JSON.parse(body);
      const token = request.headers.authorization?.replace(/^Bearer /, "");
      const authorized = Boolean(token?.startsWith(oauth.accessToken)) && !revokedTokens.has(token);
      if (request.headers.authorization && !authorized) {
        response.writeHead(400, { "Content-Type": "application/json" });
        response.end(JSON.stringify(invalidToken));
        return;
      }
      if (query.includes("mutation SaveListEntry") || query.includes("mutation DeleteListEntry")) {
        if (!authorized) {
          response.writeHead(400, { "Content-Type": "application/json" });
          response.end(JSON.stringify(invalidToken));
          return;
        }
        const user = testUser(tokenUsers.get(token));
        if (user.failingSaves > 0) {
          user.failingSaves--;
          response.writeHead(500, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ data: null, errors: [{ message: "Internal error", status: 500 }] }));
          return;
        }
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ data: query.includes("mutation SaveListEntry") ? saveEntry(user.lists, variables) : deleteEntry(user.lists, variables) }));
        return;
      }
      if (query.includes("query UserAnimeList") && variables?.userId === viewer.id) {
        response.writeHead(authorized ? 200 : 404, { "Content-Type": "application/json" });
        response.end(JSON.stringify(authorized ? { data: { MediaListCollection: { lists: testUser(tokenUsers.get(token)).lists } } } : notFound));
        return;
      }
      if (query.includes("query UserAnimeList")) {
        const found = variables?.userName === "UtenteDemo";
        response.writeHead(found ? 200 : 404, { "Content-Type": "application/json" });
        response.end(
          JSON.stringify(
            found
              ? { data: { MediaListCollection: { lists: demoLists } } }
              : { data: { MediaListCollection: null }, errors: [{ message: "User not found", status: 404 }] },
          ),
        );
        return;
      }
      // The calendar: the invented episodes inside the asked window, all on the first page.
      if (query.includes("query WeekSchedule")) {
        const inWindow = calendar.filter(({ airingAt }) => airingAt > variables.from && airingAt < variables.to);
        const page = (episodes) => ({ pageInfo: { hasNextPage: false }, airingSchedules: episodes });
        const pages = { p1: page(inWindow), p2: page([]), p3: page([]), p4: page([]), p5: page([]), p6: page([]) };
        if (failingSchedule?.from === variables.from) {
          const { status } = failingSchedule;
          failingSchedule = null;
          response.writeHead(status, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ data: { ...pages, p3: null }, errors: [{ message: "Internal error", status: 500 }] }));
          return;
        }
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ data: pages }));
        return;
      }
      // The Home's season, whatever season is asked: the same invented anime, most popular first.
      if (query.includes("query SeasonAnime")) {
        const season = seasonIds.map(listMedia);
        const upcoming = schedule.filter((node) => node.airingAt > Date.now() / 1000).sort((a, b) => a.airingAt - b.airingAt);
        if (!process.env.FAKE_SHOWCASE) season[0].nextAiringEpisode = upcoming[0] ?? null;
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ data: { Page: { media: season } } }));
        return;
      }
      if (query.includes("query Viewer")) {
        response.writeHead(authorized ? 200 : 400, { "Content-Type": "application/json" });
        response.end(JSON.stringify(authorized ? { data: { Viewer: viewer } } : invalidToken));
        return;
      }
      // Studio e doppiatori (M11): Studio di Prova (10) and Rina Voce (601). Like AniList, a studio's and a voice
      // actor's works include manga and adult titles, which the app leaves out; an unknown id is not found.
      if (query.includes("query StudioAnime") || query.includes("query StaffAnime")) {
        const work = (id) => ({ ...listMedia(id), type: "ANIME" });
        const manga = { ...listMedia(4), id: 40, title: { romaji: "Manga di Prova" }, type: "MANGA" };
        const data = query.includes("query StudioAnime")
          ? variables?.id === 10 && {
              Studio: { id: 10, name: "Studio di Prova", isAnimationStudio: true, media: { nodes: [work(11), work(3), manga, work(1)] } },
            }
          : variables?.id === 601 && {
              Staff: {
                id: 601,
                name: { full: "Rina Voce", native: "声リナ" },
                image: { large: null },
                characterMedia: {
                  edges: [
                    { characterRole: "MAIN", characters: [{ id: 501, name: { full: "Aoi Hoshino" } }], node: work(1) },
                    { characterRole: "SUPPORTING", characters: [{ id: 504, name: { full: "Aoi bambina" } }], node: work(1) },
                    { characterRole: "MAIN", characters: [{ id: 505, name: { full: "Segreta" } }], node: work(3) },
                    { characterRole: "MAIN", characters: [{ id: 506, name: { full: "Nel manga" } }], node: manga },
                  ],
                },
              },
            };
        response.writeHead(data ? 200 : 404, { "Content-Type": "application/json" });
        response.end(JSON.stringify(data ? { data } : notFound));
        return;
      }
      // Stessa premessa (M11): like AniList, anime other than this one with any of the tags at rank 60 or more.
      if (query.includes("query SamePremise")) {
        const media = Object.values(anime)
          .filter(({ id, isAdult, tags = [] }) => id !== variables.id && !isAdult && tags.some((tag) => variables.tags.includes(tag.name) && tag.rank >= 60))
          .map(({ id, tags }) => ({ ...listMedia(id), tags }));
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ data: { Page: { media } } }));
        return;
      }
      if (failures[variables?.id] > 0) {
        failures[variables.id]--;
        response.writeHead(429, { "Retry-After": "60" });
        response.end();
        return;
      }
      const found = query.includes("query AnimeDetail") ? anime[variables?.id] : undefined;
      // Like AniList: with isAdult: false an adult anime is simply not found.
      const media = found?.isAdult && query.includes("isAdult: false") ? undefined : found;
      const date = staleDates[variables?.id];
      response.writeHead(media ? 200 : 404, { "Content-Type": "application/json", ...(date && { Date: date }) });
      response.end(JSON.stringify(media ? { data: { Media: media } } : notFound));
    });
  })
  .listen(PORT, "localhost");
