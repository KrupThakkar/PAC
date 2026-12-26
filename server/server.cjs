const { createServer } = require('node:http')
const { DatabaseSync } = require('node:sqlite')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const hash = require('./setup.cjs')
const shop = require('../public/js/shop.js')

const ROOT = path.resolve(__dirname, '..')
const PUBLIC = path.join(ROOT, 'public')
const DEFAULT_DB = path.join(ROOT, 'data', 'torq.sqlite')

const serviceCatalog = [
  ['Diagnostics', 'Find the cause of warning lights and performance issues.'],
  ['Oil change', 'Engine oil and filter service for motorcycles and scooters.'],
  ['Brake repair', 'Pad, rotor and hydraulic system inspection and repair.'],
  ['Tyre service', 'Two-wheeler tyre checks, balancing and puncture repair.'],
  ['Engine repair', 'Troubleshooting for leaks, overheating and loss of power.'],
  ['Suspension', 'Front fork, rear shock and steering bearing checks.']
]
const services = serviceCatalog.map(([name]) => name)
const statuses = ['Requested', 'Scheduled', 'In progress', 'Completed', 'Cancelled']
const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SITE_DESCRIPTION = 'Motorcycle and scooter service at Prakash Auto Center. 30+ years of experience and 50,000+ customers served. Find a service or request a visit.'
const token = () => crypto.randomBytes(32).toString('hex')

function check(ok, status = 400, message = 'Check your entries and try again.') {
  if (!ok) throw Object.assign(Error(message), { status })
}

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function safeJsonLd(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c')
}

function clockLabel(time) {
  const [hour, minutes] = time.split(':')
  return (+hour % 12 || 12) + (minutes === '00' ? '' : ':' + minutes) + (+hour < 12 ? ' AM' : ' PM')
}

function getHoursLabel() {
  return clockLabel(shop.opens) + ' – ' + clockLabel(shop.closes)
}

function buildOpeningHours() {
  const closed = !shop.sample && shop.closedDay ? shop.closedDay.trim().toLowerCase() : ''
  const openDays = daysOfWeek.filter(day => day.toLowerCase() !== closed)
  if (!openDays.length) return []
  return [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: openDays,
    opens: shop.opens,
    closes: shop.closes
  }]
}

function buildFaqs() {
  const hours = getHoursLabel()
  return [
    ['Which vehicles do you service?', 'We work exclusively on motorcycles and scooters.'],
    ['What are your shop hours?', `Our hours are ${hours}. Please wait for us to confirm your preferred day before travelling.`],
    ['How do I confirm my appointment?', 'Choose a preferred date and leave your phone number. The workshop will call to agree on a time and share arrival details.'],
    ['What if I don’t know what’s wrong?', 'Choose Diagnostics and describe the symptoms, when they started and any warning lights in the notes.'],
    ['When will I get a price?', 'We’ll discuss the work and estimate with you after the inspection, before repairs begin.'],
    ['How is my information used?', 'We store your contact details, two-wheeler model and service request so workshop staff can arrange your appointment and manage repairs. Ask staff about corrections or removal during your call.']
  ]
}

function buildSeoHead(origin) {
  const url = origin + '/'
  const imageUrl = origin + '/assets/hero.webp'
  const tags = [
    `<link rel="canonical" href="${escapeAttr(url)}">`,
    `<meta property="og:url" content="${escapeAttr(url)}">`,
    `<meta property="og:image" content="${escapeAttr(imageUrl)}">`,
    `<meta property="og:image:alt" content="Prakash Auto Center motorcycle and scooter workshop">`,
    `<meta name="twitter:image" content="${escapeAttr(imageUrl)}">`
  ]

  const business = {
    '@type': 'MotorcycleRepair',
    '@id': url + '#workshop',
    name: 'Prakash Auto Center',
    description: SITE_DESCRIPTION,
    url,
    logo: origin + '/brand/logo.svg',
    image: [imageUrl, origin + '/assets/bike.webp'],
    openingHoursSpecification: buildOpeningHours(),
    knowsAbout: [
      'Motorcycle repair and maintenance',
      'Scooter repair and maintenance',
      'Honda', 'Yamaha', 'Suzuki', 'TVS', 'Bajaj', 'Hero', 'Royal Enfield'
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Motorcycle & scooter services',
      itemListElement: serviceCatalog.map(([name, description]) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name,
          description,
          serviceType: name
        }
      }))
    }
  }

  // Only emit contact, address, and geo signals once real owner-confirmed details replace sample values.
  if (!shop.sample) {
    if (shop.phone) business.telephone = shop.phone
    const street = shop.streetAddress || shop.address
    if (street) {
      const address = {
        '@type': 'PostalAddress',
        streetAddress: street,
        addressCountry: shop.country || 'IN'
      }
      if (shop.locality) address.addressLocality = shop.locality
      if (shop.region) address.addressRegion = shop.region
      if (shop.postalCode) address.postalCode = shop.postalCode
      business.address = address
      business.hasMap = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop.address)
    }
    if (shop.geoRegion) tags.push(`<meta name="geo.region" content="${escapeAttr(shop.geoRegion)}">`)
    if (shop.locality) tags.push(`<meta name="geo.placename" content="${escapeAttr(shop.locality)}">`)
    if (Number.isFinite(shop.lat) && Number.isFinite(shop.lng)) {
      tags.push(`<meta name="geo.position" content="${shop.lat};${shop.lng}">`)
      tags.push(`<meta name="ICBM" content="${shop.lat}, ${shop.lng}">`)
      business.geo = {
        '@type': 'GeoCoordinates',
        latitude: shop.lat,
        longitude: shop.lng
      }
    }
    if (shop.areaServed) business.areaServed = shop.areaServed
    if (Array.isArray(shop.sameAs) && shop.sameAs.length) {
      business.sameAs = shop.sameAs.filter(x => typeof x === 'string' && /^https?:\/\//.test(x))
    }
  }

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': url + '#website',
        name: 'Prakash Auto Center',
        url,
        inLanguage: 'en-IN'
      },
      business,
      {
        '@type': 'FAQPage',
        '@id': url + '#faq',
        mainEntity: buildFaqs().map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: answer
          }
        }))
      }
    ]
  }

  tags.push(`<script type="application/ld+json">${safeJsonLd(graph)}</script>`)
  return tags.join('\n  ')
}

function buildSitemapXml(origin) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${escapeAttr(origin + '/')}</loc>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    ''
  ].join('\n')
}

function buildRobotsTxt(origin) {
  return [
    'User-agent: *',
    'Disallow: /staff',
    'Disallow: /dashboard',
    'Disallow: /brand.html',
    'Disallow: /api/',
    `Sitemap: ${origin}/sitemap.xml`,
    ''
  ].join('\n')
}

function buildLlmsTxt(origin) {
  const lines = [
    '# Prakash Auto Center',
    '',
    '> Motorcycle and scooter service workshop only. 30+ years of experience and 50,000+ customers served.',
    '',
    '## Key Facts',
    '- Vehicles serviced: Motorcycles and scooters exclusively.',
    `- Operating hours: ${getHoursLabel()} (India Standard Time). Booking slots: ${clockLabel(shop.bookingOpens || shop.opens)} – ${clockLabel(shop.bookingCloses || shop.closes)}.`,
    '- Appointments: Requests choose a preferred date; workshop staff confirm the final date and time by phone.',
    '- Pricing: Work and estimates are discussed after inspection, before repairs begin.'
  ]
  if (!shop.sample) {
    if (shop.address) lines.push(`- Address: ${shop.address}`)
    if (shop.phone) lines.push(`- Phone: ${shop.phone}`)
    lines.push(`- Weekly closure: ${shop.closedDay ? 'Closed on ' + shop.closedDay : 'Open daily'}`)
    if (shop.areaServed) lines.push(`- Area served: ${shop.areaServed}`)
  } else {
    lines.push('- Location and phone details: Listed on the site as pending owner confirmation.')
  }
  lines.push(
    '',
    '## Services',
    ...serviceCatalog.map(([name, desc]) => `- ${name}: ${desc}`),
    '',
    '## Common Two-Wheeler Brands Serviced',
    'Honda, Yamaha, Suzuki, TVS, Bajaj, Hero, Royal Enfield (not a claim of authorized dealership status).',
    '',
    '## Frequently Asked Questions',
    ...buildFaqs().flatMap(([q, a]) => [`- **${q}** ${a}`]),
    '',
    '## Links',
    `- Website: ${origin}/`,
    `- Sitemap: ${origin}/sitemap.xml`,
    ''
  )
  return lines.join('\n')
}

const checkOriginIsLocal = origin => {
  try {
    const u = new URL(origin)
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
  } catch {
    return false
  }
}

async function deliver(code, env = process.env) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [env.STAFF_EMAIL],
      subject: 'Prakash Auto Center staff sign-in',
      text: 'Your sign-in code is ' + code + '. It expires in five minutes. Do not share it.'
    })
  })
  if (!res.ok) throw Error('Email delivery failed')
}

function workshop(file = DEFAULT_DB, send = deliver, env = process.env) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL)')

  const types = {
    html: 'text/html',
    woff: 'font/woff',
    otf: 'font/otf',
    webp: 'image/webp',
    txt: 'text/plain',
    png: 'image/png',
    svg: 'image/svg+xml',
    css: 'text/css',
    js: 'text/javascript',
    webmanifest: 'application/manifest+json',
    xml: 'application/xml'
  }

  // Strict route -> file allowlist inside public/ (plus optional local Three.js).
  const files = new Map([
    ['/', 'index.html'],
    ['/index.html', 'index.html'],
    ['/brand.html', 'brand.html'],
    ['/manifest.webmanifest', 'manifest.webmanifest'],
    ['/css/ride.css', 'css/ride.css'],
    ['/css/staff.css', 'css/staff.css'],
    ['/brand/logo.svg', 'brand/logo.svg'],
    ['/brand/logo-ink.svg', 'brand/logo-ink.svg'],
    ['/brand/mark.svg', 'brand/mark.svg'],
    ['/brand/favicon.svg', 'brand/favicon.svg']
  ].map(([route, rel]) => [route, path.join(PUBLIC, rel)]))

  for (const name of fs.readdirSync(path.join(PUBLIC, 'js'))) {
    if (/^[A-Za-z0-9_-]+\.js$/.test(name)) files.set('/js/' + name, path.join(PUBLIC, 'js', name))
  }
  for (const name of fs.readdirSync(path.join(PUBLIC, 'assets'))) {
    if (/^[A-Za-z0-9_-]+\.(?:webp|svg|woff|otf|txt)$/.test(name)) {
      files.set('/assets/' + name, path.join(PUBLIC, 'assets', name))
    }
  }
  for (const route of ['/staff', '/staff/', '/dashboard', '/dashboard/']) {
    files.set(route, path.join(PUBLIC, 'staff.html'))
  }
  const threeFile = path.join(ROOT, 'node_modules', 'three', 'build', 'three.module.js')
  if (fs.existsSync(threeFile)) files.set('/three.module.js', threeFile)

  let verifying = false
  const sessions = new Map()
  const codes = new Map()
  const limits = new Map()
  const getOrigin = () => env.PUBLIC_ORIGIN || 'http://localhost:3000'
  const secure = () => getOrigin().startsWith('https:') ? '; Secure' : ''

  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'same-origin')
    const reply = value => {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(value))
    }

    try {
      const origin = getOrigin()
      const reqPath = req.url.split('?')[0]
      const method = req.method
      const post = method === 'POST'
      check(req.headers.host === new URL(origin).host, 403, 'Open the configured site address.')

      if ((method === 'GET' || method === 'HEAD') && reqPath === '/favicon.ico') {
        res.statusCode = 204
        return res.end()
      }
      if ((method === 'GET' || method === 'HEAD') && reqPath === '/robots.txt') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        return res.end(method === 'HEAD' ? undefined : buildRobotsTxt(origin))
      }
      if ((method === 'GET' || method === 'HEAD') && reqPath === '/sitemap.xml') {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        return res.end(method === 'HEAD' ? undefined : buildSitemapXml(origin))
      }
      if ((method === 'GET' || method === 'HEAD') && reqPath === '/llms.txt') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        return res.end(method === 'HEAD' ? undefined : buildLlmsTxt(origin))
      }

      const file = files.get(reqPath)
      if (file && (method === 'GET' || method === 'HEAD')) {
        const base = path.basename(file)
        const isHome = base === 'index.html'
        const isNoIndex = base === 'staff.html' || base === 'brand.html'
        const useCDN = isHome && !files.has('/three.module.js')
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'self'; script-src 'self'" + (useCDN ? ' https://cdn.jsdelivr.net' : '') + "; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        )
        if (isNoIndex) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
        const ext = path.extname(file).slice(1).toLowerCase()
        if (['png', 'svg', 'woff', 'otf', 'webp', 'webmanifest'].includes(ext)) {
          res.setHeader('Cache-Control', 'public, max-age=3600')
        }
        res.setHeader('Content-Type', types[ext] + (['html', 'css', 'js', 'txt', 'xml', 'webmanifest'].includes(ext) ? '; charset=utf-8' : ''))
        if (method === 'HEAD') return res.end()
        if (isHome) {
          let html = await fs.promises.readFile(file, 'utf8')
          html = html.replace(/<\/head>/i, '  ' + buildSeoHead(origin) + '\n</head>')
          if (!useCDN) html = html.replace(/<body\b([^>]*)>/, '<body$1 data-three="/three.module.js">')
          return res.end(html)
        }
        const stream = fs.createReadStream(file)
        stream.on('error', () => {
          if (!res.headersSent) res.writeHead(500)
          res.end()
        })
        res.on('close', () => stream.destroy())
        return stream.pipe(res)
      }

      check(reqPath.startsWith('/api/'), 404, 'Not found')

      const now = Date.now()
      for (const map of [sessions, codes, limits]) {
        for (const [key, item] of map) if (item.until <= now) map.delete(key)
      }
      const sid = req.headers.cookie?.match(/(?:^|; *)torq=([a-f0-9]{64})/)?.[1]
      const hasAccess = () => sessions.get(sid)?.until > Date.now()

      function limit(type, max) {
        const key = type + req.socket.remoteAddress
        const rate = limits.get(key) || { count: 0, until: now + 600000 }
        limits.set(key, rate)
        check(++rate.count <= max, 429, 'Too many attempts. Try again in ten minutes.')
      }

      let b = {}
      if (post) {
        const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
        check(req.headers.origin === origin && contentType === 'application/json', 403, 'Invalid request')
        req.setEncoding('utf8')
        let raw = ''
        for await (const chunk of req) {
          raw += chunk
          check(raw.length < 8192, 413)
        }
        try { b = JSON.parse(raw) } catch { check(false) }
        check(b && typeof b === 'object')
      }

      if (reqPath === '/api/login' && post) {
        limit('login', 6)
        const devOtp = env.DEV_OTP_CONSOLE === 'true' && checkOriginIsLocal(origin) && send === deliver
        check(
          env.STAFF_EMAIL && env.PASSWORD_HASH && env.SALT && (devOtp || (env.MAIL_FROM && env.RESEND_API_KEY)),
          503,
          'Staff email delivery needs configuration.'
        )
        check(typeof b.email === 'string' && typeof b.password === 'string' && b.password.length <= 256)
        check(!verifying, 429, 'A sign-in is already being checked. Please retry in a moment.')
        let correct = false
        verifying = true
        try {
          const candidate = await hash.async(b.password, env.SALT)
          const saved = Buffer.from(env.PASSWORD_HASH, 'hex')
          correct = candidate.length === saved.length && crypto.timingSafeEqual(candidate, saved)
        } finally {
          verifying = false
        }
        const emailMatch = b.email.trim().toLowerCase() === env.STAFF_EMAIL.trim().toLowerCase()
        check(correct && emailMatch, 401, 'Invalid email or password.')
        const code = String(crypto.randomInt(100000, 1000000))
        const challenge = token()
        if (devOtp) {
          console.log(`[DEV OTP] Code for ${env.STAFF_EMAIL}: ${code} (expires in 5 min)`)
        } else {
          try {
            await send(code, env)
          } catch {
            check(false, 503, 'Code delivery failed. Check the sender configuration.')
          }
        }
        codes.clear()
        codes.set(challenge, { code, tries: 0, until: Date.now() + 300000 })
        return reply({ challenge })
      }

      if (reqPath === '/api/verify' && post) {
        limit('verify', 15)
        const entry = codes.get(b.challenge)
        if (entry && ++entry.tries >= 5) codes.delete(b.challenge)
        check(entry && entry.until > Date.now() && entry.code === b.code, 401, 'Invalid or expired code. Request a new code if needed.')
        codes.delete(b.challenge)
        const id = token()
        sessions.set(id, { until: now + 28800000 })
        res.setHeader('Set-Cookie', 'torq=' + id + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800' + secure())
        return reply({ ok: true })
      }

      if (reqPath === '/api/logout' && post) {
        sessions.delete(sid)
        res.setHeader('Set-Cookie', 'torq=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict' + secure())
        return reply({})
      }

      if ((reqPath === '/api/request' && post) || (reqPath === '/api/orders' && post)) {
        const internal = reqPath === '/api/orders'
        if (internal) check(hasAccess(), 401, 'Sign in again.')
        else limit('request', 10)
        const field = (name, max, optional = false) => {
          const v = b[name] ?? ''
          check(typeof v === 'string' && v.length <= max && (optional || v.trim()))
          return v.trim()
        }
        check(['Motorcycle', 'Scooter'].includes(b.kind), 400, 'Choose a motorcycle or scooter.')
        const order = {
          kind: b.kind,
          customer: field('customer', 60),
          phone: field('phone', 20),
          vehicle: field('vehicle', 60),
          service: field('service', 40),
          date: field('date', 10),
          notes: field('notes', 500, true),
          status: 'Requested'
        }
        check(/^[+()\d -]+$/.test(order.phone) && /^\d{7,15}$/.test(order.phone.replace(/\D/g, '')), 400, 'Enter a phone number with 7 to 15 digits.')
        check(services.includes(order.service), 400, 'Choose a workshop service.')
        const d = new Date(order.date)
        check(
          Number.isFinite(+d) &&
            d.toISOString().slice(0, 10) === order.date &&
            (internal || order.date >= new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })),
          400,
          'Check your preferred date.'
        )
        if (!internal && !shop.sample && shop.closedDay) {
          check(
            d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) !== shop.closedDay,
            400,
            'The workshop is closed on ' + shop.closedDay + '. Choose a different date.'
          )
        }
        const bookingOpens = shop.bookingOpens || shop.opens
        const bookingCloses = shop.bookingCloses || shop.closes
        order.time = field('time', 5, true)
        if (internal) {
          check(
            !order.time || (/^([01]\d|2[0-3]):[0-5]\d$/.test(order.time) && order.time >= shop.opens && order.time <= shop.closes),
            400,
            'Choose a time during workshop hours.'
          )
          check(statuses.includes(b.status))
          order.status = b.status
          order.tech = field('tech', 60, true)
          order.quote = field('quote', 12, true)
          check(!order.quote || /^\d+(\.\d{1,2})?$/.test(order.quote))
        } else {
          check(
            !order.time || (/^([01]\d|2[0-3]):[0-5]\d$/.test(order.time) && order.time >= bookingOpens && order.time <= bookingCloses),
            400,
            `Choose a preferred time between ${clockLabel(bookingOpens)} and ${clockLabel(bookingCloses)}.`
          )
        }
        const json = JSON.stringify(order)
        if (internal && b.id) {
          check(Number.isSafeInteger(b.id) && db.prepare('UPDATE orders SET data=? WHERE id=?').run(json, b.id).changes, 404, 'Order not found')
          return reply({ id: b.id })
        }
        const id = db.prepare('INSERT INTO orders(data) VALUES(?)').run(json).lastInsertRowid
        return reply({ id })
      }

      if (reqPath === '/api/orders' && method === 'GET') {
        check(hasAccess(), 401, 'Staff sign-in required.')
        return reply(db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(r => ({ ...JSON.parse(r.data), id: r.id })))
      }
      check(false, 404, 'Not found')
    } catch (e) {
      res.statusCode = e.status || 500
      reply({ error: e.status ? e.message : 'Server error. Try again later.' })
    }
  })

  server.on('close', () => db.close())
  return server
}

module.exports = workshop
if (require.main === module) {
  workshop().listen(3000, '127.0.0.1', () => console.log(process.env.PUBLIC_ORIGIN || 'http://localhost:3000'))
}
