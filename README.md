# The Sofa Games

Twenty short, ridiculous events for exactly two people: pillow sumo, sofa throwing, cat curling, a duvet tug of war, word smuggling, and six you play as a team.

**Play it: https://austinjohnson7039.github.io/the-sofa-games/**

## Ways to play

- **Same sofa:** one screen. Lay a phone flat between you (player 2's side turns to face them) or share a keyboard.
- **Different sofas:** two screens. One of you opens a sofa and sends the link or the four-letter code, the other joins. Chat and emoji reactions included.
- **Medal night:** six events in a row, with a stake for the winner to collect.

## How online play connects

On GitHub Pages the two browsers link directly over WebRTC. The free [PeerJS](https://peerjs.com) service introduces them by sofa code, and public STUN servers (Google, Cloudflare) help them find each other. Game data and chat then go straight between the two browsers, encrypted, and are not saved anywhere. As with any direct connection, the two devices can see each other's IP address.

Some strict networks block direct links. The game says so when it happens. Switching one side to other Wi-Fi or mobile data usually helps, or run the server below.

## Run your own server

Needs Node.js 18 or newer and nothing else. Double-click `start.bat`, or:

    node server.js

Then open http://localhost:4173. On the same Wi-Fi, use the address the server prints. Windows may ask to allow Node.js through the firewall the first time. Any host that runs Node.js and supports WebSockets works too. It reads `PORT`.

## Files

- `public/` is the whole game. Pushing to `main` publishes it to GitHub Pages.
- `public/js/app.js` is the engine: screens, input, syncing, chat.
- `public/js/net.js` holds the ways to connect two devices.
- `public/js/games-*.js` hold the events. Each one is a `game({...})` block, so copy one to add your own.
- `server.js` is the optional server.
