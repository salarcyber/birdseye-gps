# Key relay

A small free server (Cloudflare Worker) that lets testers of the GPS app use the owner's TomTom key without having it.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/salarcyber/birdseye-gps/tree/main/relay)

**Never put a key in this folder.** The owner sends keys from the app's Settings, protected by `OWNER_PASSWORD` (at least 12 characters, typed on the Cloudflare setup page).

## How it works

- The owner's app sends saved keys to `/owner`. They are stored in the relay's private storage and are never sent back.
- The tester link carries `?t=code`. With that code a phone can call `/tt/...`, which adds the key and forwards to TomTom. Only routes, search and traffic colors are allowed.
- "Make a new link" in Settings replaces the code, so the old link stops working.
- When a limit is reached the relay answers 429 and `share.js` goes back to the free route and search services.
- A Mapbox token is different: Mapbox's terms don't allow passing its photos through another server, so testers' phones do receive it. The relay only accepts a token that is locked to the app's web address in Mapbox, and hands it out with packs of 100 photo tiles that the app counts.

## Shared cop spots

"Cop here" in the app also sends the place, direction and time to `/cops`, and every phone using the app asks for spots within about 17 miles of it. No tester link is needed and nothing says who sent a spot.

- A spot lasts an hour. "Yes" to "Police still there?" starts the hour again.
- "No" from the phone that added it, or from two different networks, removes it. One other "No" leaves it 15 more minutes.
- The caps are in `COPS` in `src/index.js`. Anyone can write a program that sends fake spots, so lower them if that ever happens.

## Live traffic cameras

`/cams?t=code&box=west,south,east,north` lists Virginia's traffic cameras in that area. The list comes from the public one behind [511.vdot.virginia.gov](https://511.vdot.virginia.gov/) and is refreshed at most twice an hour. Pictures and video are not copied: phones load them from the state.

`/road` with the same address parts lists crashes, stalled cars and hazards from the same map, refreshed about once a minute.

**These are for the owner and testers only for now.** VDOT's terms for showing its video in a public app have not been reviewed yet. Do that before the app is released.

## Limits

They are in `LIMITS` in `src/index.js` and count everyone on the tester link. TomTom's free monthly allowance (December 2026) is 20,000 routes, 2,500 searches and 200,000 traffic tiles.

| | Everyone, month | Everyone, day | One network, day |
|---|---|---|---|
| Routes | 14,000 | 900 | 300 |
| Searches | 1,700 | 150 | 60 |
| Traffic tiles | 140,000 | 9,000 | 2,500 |
| Mapbox photo tiles | 15,000 | 3,000 | 1,000 |

Mapbox gives an account with no card 20,000 photo tiles a month. The owner's own phone uses the same allowance.

## Turning it on

After deploying, put the relay's address in `RELAY` at the top of `share.js`. Until then sharing is off and the app is unchanged.

## Tests

`npm install && npm test`

## Picture of the destination

`POST /house?t=<tester link>` with `{ road: [lon,lat], at: [lon,lat] | null, address: "123 Main St, ..." }` finds the Google Street View picture that faces the building and answers with its address on Google's server, or `{ none: true }`. The phone loads it from Google. At most 9,000 a month, which is under Google's free 10,000, so this never asks for a paid picture.

The key must be limited to the app's web address and to the Street View Static API; saving one that also works from elsewhere is refused. Google doesn't allow its pictures on the same screen as another company's map, so the app shows them on a screen of their own.
