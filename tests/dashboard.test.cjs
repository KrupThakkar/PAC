const test = require('node:test')
const assert = require('node:assert/strict')
const workshop = require('../server/server.cjs')
const hash = require('../server/setup.cjs')
const shop = require('../public/js/shop.js')

test('Public booking, staff verification, order changes and logout', async t => {
  let code
  const env = {
    STAFF_EMAIL: 'staff@example.test',
    MAIL_FROM: 'shop@example.test',
    SALT: 'test',
    PASSWORD_HASH: hash('secret', 'test'),
    RESEND_API_KEY: 'mock'
  }
  const server = workshop(':memory:', async value => { code = value }, env)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  env.PUBLIC_ORIGIN = origin

  const call = async (path, status, body, cookie = '', contentType = 'application/json') => {
    const r = await fetch(origin + '/api/' + path, {
      headers: { origin, 'content-type': contentType, cookie },
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined
    })
    assert.equal(r.status, status, path)
    return { data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
  }

  const homepageRes = await fetch(origin + '/')
  const homepage = await homepageRes.text()
  assert.equal(homepageRes.status, 200)
  assert.match(homepage, /id="visit"/)
  assert.match(homepage, /src="js\/shop\.js"/)
  assert.match(homepage, /data-three="\/three\.module\.js"/)
  assert.doesNotMatch(homepageRes.headers.get('content-security-policy'), /cdn\.jsdelivr\.net/)
  assert.doesNotMatch(homepage, /id="login"|id="tracker"|data-track|href="\/(staff|dashboard)"/)

  // SEO / GEO assertions while shop.sample is true (no sample address/phone leaked)
  assert.match(homepage, new RegExp(`<link rel="canonical" href="${origin}/">`))
  assert.match(homepage, new RegExp(`<meta property="og:url" content="${origin}/">`))
  assert.match(homepage, new RegExp(`<meta property="og:image" content="${origin}/assets/hero.webp">`))
  const ldMatch = homepage.match(/<script type="application\/ld\+json">(.+?)<\/script>/)
  assert.ok(ldMatch, 'JSON-LD missing')
  const ld = JSON.parse(ldMatch[1])
  assert.equal(ld['@context'], 'https://schema.org')
  const business = ld['@graph'].find(n => n['@type'] === 'MotorcycleRepair')
  const faq = ld['@graph'].find(n => n['@type'] === 'FAQPage')
  assert.ok(business, 'MotorcycleRepair node missing')
  assert.equal(business.hasOfferCatalog.itemListElement.length, 6)
  assert.equal(business.address, undefined, 'Sample address must not leak into JSON-LD')
  assert.equal(business.telephone, undefined, 'Sample phone must not leak into JSON-LD')
  assert.equal(business.aggregateRating, undefined, 'No fabricated ratings')
  assert.ok(faq && faq.mainEntity.length === 6, 'FAQPage should contain all 6 FAQs')

  const robots = await (await fetch(origin + '/robots.txt')).text()
  assert.match(robots, new RegExp(`Sitemap: ${origin}/sitemap.xml`))
  assert.match(robots, /Disallow: \/staff/)
  assert.match(robots, /Disallow: \/brand\.html/)

  const sitemapRes = await fetch(origin + '/sitemap.xml')
  const sitemap = await sitemapRes.text()
  assert.equal(sitemapRes.status, 200)
  assert.match(sitemapRes.headers.get('content-type'), /application\/xml/)
  assert.match(sitemap, new RegExp(`<loc>${origin}/</loc>`))
  assert.doesNotMatch(sitemap, /\/staff|\/dashboard|\/brand/)

  const llmsRes = await fetch(origin + '/llms.txt')
  const llms = await llmsRes.text()
  assert.equal(llmsRes.status, 200)
  assert.match(llms, /^# Prakash Auto Center/m)
  assert.match(llms, /Diagnostics/)
  assert.doesNotMatch(llms, /Kothrud|00000|\/staff|\/dashboard/)

  const manifestRes = await fetch(origin + '/manifest.webmanifest')
  assert.equal(manifestRes.status, 200)
  const manifest = await manifestRes.json()
  assert.equal(manifest.name, 'Prakash Auto Center')

  const threeRes = await fetch(origin + '/three.module.js')
  assert.equal(threeRes.status, 200)

  const headRes = await fetch(origin + '/', { method: 'HEAD' })
  assert.equal(headRes.status, 200)
  assert.equal((await headRes.text()).length, 0)

  for (const route of ['/staff', '/staff/', '/dashboard', '/dashboard/']) {
    const res = await fetch(origin + route)
    assert.equal(res.status, 200, route)
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow', route)
    const page = await res.text()
    assert.match(page, /id="login"/)
    assert.match(page, /src="\/brand\/mark\.svg"/)
    assert.doesNotMatch(page, /id="model"/)
  }

  for (const asset of ['/css/ride.css', '/css/staff.css', '/js/shop.js', '/js/common.js', '/js/cockpit.js', '/js/app.js', '/js/workshop.js', '/js/machinery.js', '/js/brake.js', '/js/staff.js', '/brand/logo.svg', '/brand/logo-ink.svg', '/brand/mark.svg', '/brand/favicon.svg', '/assets/bike.webp']) {
    assert.equal((await fetch(origin + asset)).status, 200, asset)
  }

  const brandRes = await fetch(origin + '/brand.html')
  assert.equal(brandRes.status, 200)
  assert.equal(brandRes.headers.get('x-robots-tag'), 'noindex, nofollow')

  assert.equal((await fetch(origin + '/favicon.ico')).status, 204)

  for (const blocked of ['/.env', '/torq.sqlite', '/data/torq.sqlite', '/server/server.cjs', '/hero.png', '/workshop.png', '/archive/hero.png']) {
    assert.equal((await fetch(origin + blocked)).status, 404, blocked)
  }

  const job = { customer: 'Rao', phone: '1234567890', vehicle: 'Honda Activa', kind: 'Scooter', service: 'Diagnostics', date: '2099-01-01', time: '14:25', status: 'Completed' }
  await call('orders', 401)
  await call('orders', 401, job)
  await call('request', 400, { ...job, kind: 'Car' })
  await call('request', 400, { ...job, phone: 'invalid' })
  await call('request', 400, { ...job, time: '08:59' })
  await call('request', 400, { ...job, time: '18:01' })
  const receipt = await call('request', 200, job, '', 'application/json; charset=utf-8')
  assert.ok(Number.isSafeInteger(receipt.data.id))
  assert.equal(receipt.data.code, undefined)
  // Multiple concurrent bookings at the exact same date and time are allowed
  await call('request', 200, { ...job, customer: 'Patel' })
  await call('track', 404, { code: 'bad' })

  const auth = { email: 'STAFF@EXAMPLE.TEST', password: 'secret' }
  await call('login', 401, { ...auth, password: 'wrong' })
  const { data } = await call('login', 200, auth)
  await call('verify', 401, { ...data, code: '000000' })
  const { cookie } = await call('verify', 200, { ...data, code })
  await call('verify', 401, { ...data, code })
  assert.equal((await call('orders', 200, null, cookie)).data[1].status, 'Requested')
  assert.equal((await call('orders', 200, null, cookie)).data[1].time, '14:25')

  await call('orders', 400, { ...job, id: 1, time: '23:00' }, cookie)
  await call('orders', 200, { ...job, time: '19:30', kind: 'Motorcycle', vehicle: 'Honda CB350', id: 1 }, cookie)
  const saved = (await call('orders', 200, null, cookie)).data[1]
  assert.equal(saved.status, 'Completed')
  assert.equal(saved.time, '19:30')

  await call('logout', 200, {}, cookie)
  await call('orders', 401, null, cookie)

  // Verify OTP expires after 5 minutes
  const again = await call('login', 200, auth)
  const clock = Date.now
  try {
    Date.now = () => clock() + 301000
    await call('verify', 401, { ...again.data, code })
  } finally {
    Date.now = clock
  }

  // Verify challenge is deleted after 5 failed attempts
  const third = await call('login', 200, auth)
  for (let i = 0; i < 5; i++) await call('verify', 401, { ...third.data, code: '000000' })
  await call('verify', 401, { ...third.data, code })

  // Verify full GEO structured data and weekly closure enforcement when shop.sample is false
  const snapshot = { ...shop }
  try {
    Object.assign(shop, {
      sample: false,
      address: '99 Real Road, Sample City',
      streetAddress: '99 Real Road',
      locality: 'Sample City',
      region: 'MH',
      postalCode: '400001',
      country: 'IN',
      geoRegion: 'IN-MH',
      lat: 19.076,
      lng: 72.8777,
      phone: '+91 99999 88888',
      closedDay: 'Sunday',
      areaServed: 'Sample City'
    })
    const liveHtml = await (await fetch(origin + '/')).text()
    assert.match(liveHtml, /<meta name="geo\.region" content="IN-MH">/)
    assert.match(liveHtml, /<meta name="geo\.position" content="19\.076;72\.8777">/)
    const liveLd = JSON.parse(liveHtml.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
    const liveBiz = liveLd['@graph'].find(n => n['@type'] === 'MotorcycleRepair')
    assert.equal(liveBiz.telephone, '+91 99999 88888')
    assert.equal(liveBiz.address.addressLocality, 'Sample City')
    assert.equal(liveBiz.geo.latitude, 19.076)
    assert.ok(!liveBiz.openingHoursSpecification[0].dayOfWeek.includes('Sunday'))
    const liveLlms = await (await fetch(origin + '/llms.txt')).text()
    assert.match(liveLlms, /99 Real Road/)
    // 2099-01-04 is a Sunday
    await call('request', 400, { ...job, date: '2099-01-04' })
  } finally {
    Object.assign(shop, snapshot)
  }
})

test('DEV_OTP_CONSOLE refuses to bypass email config on non-local HTTPS origin', async t => {
  const http = require('node:http')
  const env = {
    STAFF_EMAIL: 'demo@prakash.local',
    SALT: 'test',
    PASSWORD_HASH: hash('secret', 'test'),
    DEV_OTP_CONSOLE: 'true',
    PUBLIC_ORIGIN: 'https://example.com'
  }
  const server = workshop(':memory:', undefined, env)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const status = await new Promise((resolve, reject) => {
    const body = JSON.stringify({ email: env.STAFF_EMAIL, password: 'secret' })
    const req = http.request({
      hostname: '127.0.0.1',
      port: server.address().port,
      path: '/api/login',
      method: 'POST',
      headers: {
        Host: 'example.com',
        Origin: 'https://example.com',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    }, res => { res.resume(); resolve(res.statusCode) })
    req.on('error', reject)
    req.end(body)
  })
  assert.equal(status, 503)
})
