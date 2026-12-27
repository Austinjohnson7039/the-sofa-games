# The Sofa Games

Thirty-five short events for exactly two people: ridiculous ones such as pillow sumo, pancake hockey, stair bobsleigh, cat curling and word smuggling, traditional ones (Carrom, Hand Cricket, Battleships, Four in a Row), and nine you play as a team.

**Play it: https://austinjohnson7039.github.io/the-sofa-games/**

## Ways to play

- **Same sofa:** one screen. Lay a phone flat between you (player 2's side turns to face them) or share a keyboard.
- **Different sofas:** two screens. One of you opens a sofa and sends the link or the four-letter code, the other joins. Voice, chat and emoji reactions included.
- **Play apart:** for days when you are not free at the same time. Each of you takes one go at the same short course, and your score travels in a link you send. There is a new challenge every day.
- **Medal night:** six events in a row, with a stake for the winner to collect.

## How Play apart works

Seven events can be played alone: Plunger Archery, Eyeball It, Stair Bobsleigh, Who Moved That?, Sofa Fling, Five Seconds Flat and Laundry Dive. One of them is the daily challenge, the same for everybody that day, and you can set any of the others too.

- Your link holds your name, your cushion, your score and the record between you, all after the `#`. Browsers do not send that part to the website, so only whoever has the link can read it. The game keeps the score out of sight until your partner has played, but it is hidden, not encrypted.
- You get one go. If you close the page half way you can start again, and your partner is told that you restarted.
- The record is kept in each browser. Every link carries it along, so a new phone catches up with the next link.
- On an iPhone, links open in Safari, not in the installed app. The challenge works there too, or copy the link and paste it in the app under Play apart.

## Put it on your phone

Open the game in your phone's browser and use **Put it on your phone** in the lobby.

- **Android** (Chrome, Edge, Samsung Internet): tap Install. In other browsers, use the menu and choose Install or Add to Home screen.
- **iPhone and iPad:** tap the Share button, then Add to Home Screen.

It then opens full screen from its own icon, and same-sofa events work without internet. Online play still needs a connection. New versions arrive by themselves the next time you open it with internet.

## How online play connects

On GitHub Pages the two browsers link directly over WebRTC. The free [PeerJS](https://peerjs.com) service introduces them by sofa code, and public STUN servers (Google, Cloudflare) help them find each other. Game data and chat then go straight between the two browsers, encrypted, and are not saved anywhere. As with any direct connection, the two devices can see each other's IP address.

Some networks (mobile data, hotels, strict routers) block direct links. If no direct link opens within a few seconds, the game switches to a backup route by itself and says so in the lobby. On that route everything passes through a free public message service ([HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/), or [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) if that is down). The two browsers agree on a fresh key and encrypt everything first, so the service sees only scrambled data. Two things to know:

- It adds a delay of roughly 0.3 to 0.5 seconds there and back, which you may notice in the fast events.
- These are free services with no promises. They use ports 8884 and 8084, so an office network that only allows normal web traffic can still block them. For something fully dependable, run the server below on a host of your own.

## Voice chat

Online, tap the microphone at the top to talk. It starts switched off, your browser asks first, and switching it off lets go of the microphone completely. Your partner hears you without turning anything on, and the chat panel has a button to silence them. When either of you talks, their cushion's mouth moves.

- **Direct link:** an ordinary encrypted browser call, straight between the two of you.
- **Backup route:** only the parts where someone speaks are sent, compressed and encrypted like the rest, usually about half a second late, and closer to a full second when the service is slow.
- Nothing is recorded. The microphone turns itself off if your partner stays away for a minute, or if someone else takes their seat.
- Browsers only allow the microphone on `https` pages and on `localhost`. If you run your own server, the `http://192...` address on your Wi-Fi can play and listen but not talk.

## Run your own server

Needs Node.js 18 or newer and nothing else. Double-click `start.bat`, or:

    node server.js

Then open http://localhost:4173. On the same Wi-Fi, use the address the server prints. Windows may ask to allow Node.js through the firewall the first time. Any host that runs Node.js and supports WebSockets works too. It reads `PORT`.

## Files

- `public/` is the whole game. Pushing to `main` publishes it to GitHub Pages.
- `public/js/app.js` is the engine: screens, input, syncing, chat.
- `public/js/net.js` holds the ways to connect two devices.
- `public/js/voice.js` is the voice chat.
- `public/js/apart.js` is Play apart: the daily challenge, the links and the record.
- `public/manifest.webmanifest`, `public/sw.js` and `public/js/install.js` make it installable and let it open without internet.
- `public/js/games-*.js` hold the events. Each one is a `game({...})` block, so copy one to add your own.
- `server.js` is the optional server.
