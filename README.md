# Prakash Auto Center

## Context for a fresh session

- This is a local website for a **motorcycle and scooter workshop only**. Do not introduce car imagery, fabricated reviews, service prices, certifications, promises of doorstep service, or links to staff login on the customer site.
- Owner-confirmed facts are the name, 9 AM to 8 PM hours, 30+ years of experience and 50,000+ customers served. The address, phone and Sunday closing day in `public/js/shop.js` are **samples**. Keep `sample: true` until the owner replaces them.
- The user wants a distinctive, animated, high-end experience. Previous feedback specifically called out lag, a generic-looking layout and a pause button on the brand strip. Keep the fast automatic marquee below the hero, with no visible controls or hover pause. Respect the device’s reduced-motion setting.
- The public service request is a preferred date, not a confirmed appointment. Staff confirm by phone. Opening `index.html` directly cannot submit requests. Keep login at `/staff` and `/dashboard`, behind a password and a verified email code.
- Work in the existing project folder. Use Node.js 26. Run `npm start` and open **http://localhost:3000/**. Run `npm test` before handoff. Do not start two servers against the live database.
- Do not reset or seed `data/torq.sqlite`, overwrite `.env`, put credentials in chat, or send customer data to a test service. Run test bookings against an isolated database with stubbed mail. The old name TORQ survives only in internal storage names (`torq.sqlite`, session cookie `torq`).

## Resume here

1. Read this section, then inspect only the files for the requested change. Do not reconstruct the project from the conversation.
2. **Runtime**. Plain HTML, CSS and JavaScript with a Node 26 HTTP server and built-in SQLite. No bundler, framework, or hosted database. The working copy is the website. The normal local address is [localhost:3000](http://localhost:3000/). Check whether it is running first. Changes to browser files need a refresh. Restart Node after changing the server, installing Three.js, changing shop settings or configuring email.
3. **Current design**. “Back in motion.” is the headline. The hero combines a motorcycle or scooter, a reactive tachometer, hold-to-rev and opt-in synthesized sound. The vehicle choice is shared with the diagram and booking form. Lower sections are the service gallery, symptom finder, scroll-controlled 3D brake, FAQs and visit details. The moving strip takes 16 seconds per loop on desktop and 14 seconds on phones. Motion and audio should stop when inactive.
4. **Preserve staff access**. No public staff link. Do not weaken authentication or put secrets into the client. The temporary address does not enable outbound calls or map links. The original 9 AM–8 PM hours are confirmed.
5. **Status**. Local build. Staff OTP delivery requires real configuration. The workshop illustrations are generated. The brand strip uses styled names, not claims of authorized dealership status. No public hosting has been configured.

## File map

| Files | Purpose |
|---|---|
| `public/index.html`, `public/css/ride.css` | Public pages, responsive styling, custom font, reduced motion and dialogs |
| `public/js/cockpit.js` | Dial drawing, instrument sweep, audio, vehicle artwork and button state |
| `public/js/app.js` | Public UI, scrolling, service choices and clickable diagram pin positions |
| `public/js/workshop.js` | Workshop viewer loading, chapters, drag, easing and resize |
| `public/js/machinery.js`, `public/js/brake.js` | 3D geometry, Three.js and WebGL 2 adapters, canvas fallback respectively |
| `public/assets/`, `public/brand/`, `public/brand.html` | Art, original PAC Rush face, Inter fonts with license, logo SVGs and brand guide |
| `public/manifest.webmanifest` | Web app manifest linked from the homepage |
| `public/js/shop.js` | Public business profile and optional SEO/GEO fields (shared by browser and server). Never put secrets here. |
| `public/js/common.js` | Shared customer and staff forms, service definitions, receipt and API helper |
| `public/staff.html`, `public/js/staff.js`, `public/css/staff.css` | Staff login, work orders, status filtering, scheduling and shared dialog styles |
| `server/server.cjs`, `server/setup.cjs` | Route allowlist, dynamic SEO/GEO (`JSON-LD`, `sitemap.xml`, `robots.txt`, `llms.txt`), persistence, OTP, account setup and sessions |
| `tests/dashboard.test.cjs`, `tests/motion.test.cjs` | Isolated API, route security, geometry, frame scheduling, reverse scroll and fallback tests |
| `data/torq.sqlite` | Live SQLite database (gitignored, created on first start) |
| `archive/` | Unused legacy files (`hero.png`, `workshop.png`, `Prakash-Brand-Kit.zip`), not served |
| `package.json`, `.gitignore` | Scripts, Node engine requirement, Three.js pin and ignore rules |

Keep service names in `public/js/common.js` and `server/server.cjs` aligned with gallery and finder indexes. Keep existing order names readable. If the diagram artwork changes, recheck the pin positions. Only approved routes and image/font extensions are served. The renderer uses GPU uniforms to animate one geometry buffer and does not require a perpetual render loop.

## Run and verify

```powershell
npm.cmd test
npm.cmd start
```

The site works with Node alone. Run `npm.cmd install` with registry access and restart to use the pinned local Three.js module. The public page otherwise attempts the same pinned version from the CDN. If unavailable, the viewer uses the same geometry through WebGL 2. If WebGL is unavailable it draws using canvas. Check `document.querySelector('#model').dataset.renderer` in the browser after scrolling to the workshop. Expected values are `three`, `webgl`, or `canvas`. The test environment blocked package downloads. The direct WebGL and canvas routes were tested, the Three.js adapter needs a test with the package installed.

To verify a visual change, use a fresh browser profile, test both a phone and desktop, and exercise the full user journey.

- Load the hero, switch to Scooter, hold the rev control and release it. Sound is opt-in. Confirm the automatic strip keeps moving on hover.
- Choose a symptom or point on the diagram. Confirm the correct ride, service and note appear in the booking form.
- Scroll through all three brake stages, reverse, drag, use the arrow controls and reset. With reduced motion, use the view buttons to change the assembly.
- On a test database, submit a booking, save the receipt, log in on the staff route, change the order, and sign out.
- For testing only, `require('./server/server.cjs')(':memory:', mockedSend, testEnvironment)` constructs an isolated server. Provide a matching `PUBLIC_ORIGIN` and simulated sender in tests. Do not alter production verification.
- Latest local tests covered these journeys in Chromium with simulated email. Physical-device GPU performance, real mail and deployment still require verification.

## Shop details

Edit `public/js/shop.js` to replace the sample phone, street address and weekly closure. Fill in the optional SEO/GEO fields (`streetAddress`, `locality`, `region`, `postalCode`, `geoRegion`, `lat`, `lng`, `areaServed`, `sameAs`), set `sample` to `false`, and restart the server once the details are correct. This activates call and map links, applies the weekly closure to booking requests, and enables full `PostalAddress`, `GeoCoordinates`, `geo.*` meta tags, and contact details in JSON-LD and `/llms.txt`. Sample details are visibly marked and withheld from structured data. Shop hours use India time.

## Enable the staff dashboard

1. Create a Resend account, verify a sending domain and create a sending API key. Keep the key private.
2. Run npm run setup in this folder. Enter the staff inbox and verified sender address. Save the generated password immediately. Setup refuses to overwrite an existing .env.
3. Paste the key after RESEND_API_KEY= in .env and save. Never put credentials in app.js or share .env.
4. Restart the Node server. Sign in with the staff email and generated password. Enter the six-digit email code within five minutes. A new code replaces the previous one. Sessions last eight hours or until server restart.
5. To rotate credentials, securely move the old .env outside the project, repeat setup and restart.

## Operations

New requests appear under Requested with the customer's preferred date and time (9 AM – 6 PM). Call the customer, confirm availability and update the order. Refresh is automatic every minute while the dashboard is visible. Estimates use INR and date checks use India time. There is one staff account. The old browser demo records are excluded.

The local database is `data/torq.sqlite`. Back it up with the server stopped and restrict file access to the server operator. Keep the database on persistent storage. Run one server process. Sessions and rate limits live in memory.

Before public deployment, use a TLS reverse proxy on the same host to forward to 127.0.0.1 port 3000. Preserve the public Host header and set PUBLIC_ORIGIN in .env to the exact HTTPS origin without a trailing slash. Only proxy the Node app. Never serve this folder as static files. Rate limits use the direct peer address, so configure per-client limits and review shared proxy limits before launch. Test live email, mobile layout, backups and customer intake. Confirm operating days, contact details, service list, pricing policy and data retention before publishing.