const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 ** 2 }
const hash = (password, salt) => crypto.scryptSync(password, salt, 64, options).toString('hex')
hash.async = (password, salt) => require('node:util').promisify(crypto.scrypt)(password, salt, 64, options)
module.exports = hash

if (require.main === module) {
  const envPath = path.resolve(__dirname, '..', '.env')
  const ask = require('node:readline/promises').createInterface({ input: process.stdin, output: process.stdout })
  ;(async () => {
    const email = (await ask.question('Staff email receiving codes: ')).trim().toLowerCase()
    const from = (await ask.question('Verified Resend sender email: ')).trim()
    if (![email, from].every(x => /^[\w.+-]+@[\w.-]+\.\w+$/.test(x))) {
      throw Error('Enter valid email addresses')
    }
    const password = crypto.randomBytes(18).toString('base64url')
    const salt = crypto.randomUUID()
    fs.writeFileSync(
      envPath,
      [
        'STAFF_EMAIL=' + email,
        'MAIL_FROM=' + from,
        'SALT=' + salt,
        'PASSWORD_HASH=' + hash(password, salt),
        'RESEND_API_KEY='
      ].join('\n'),
      { flag: 'wx', mode: 0o600 }
    )
    console.log('Save this password in a password manager now:', password, '\nAdd your Resend key in .env and restart the server.')
  })()
    .catch(e => {
      console.error(e.message)
      process.exitCode = 1
    })
    .finally(() => ask.close())
}
