// Replace these three sample details, then set sample to false to enable calls, directions,
// weekly closure enforcement, and full local SEO/GEO structured data.
// Use an empty string for closedDay if the workshop opens every day.
const shop = {
  sample: true,
  address: '12 Workshop Lane, Kothrud, Pune, Maharashtra 411038',
  phone: '+91 00000 00000',
  closedDay: 'Sunday',
  opens: '09:00',
  closes: '20:00',
  bookingOpens: '09:00',
  bookingCloses: '18:00',

  // Optional SEO/GEO fields (only emitted in meta tags, JSON-LD and llms.txt when sample is false).
  streetAddress: '',
  locality: '',
  region: '',
  postalCode: '',
  country: 'IN',
  geoRegion: '', // e.g. 'IN-MH'
  lat: null,     // e.g. 18.5074
  lng: null,     // e.g. 73.8077
  areaServed: '',
  sameAs: []     // e.g. Google Business Profile or verified social URLs
}
if (typeof module !== 'undefined') module.exports = shop
