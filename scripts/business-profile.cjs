// Shared business identity for structured data. Keep contact-page facts unchanged.
// The two legacy coordinate pairs conflict and have not been verified; omit geo
// until the business confirms its current map pin rather than choosing a guess.
module.exports = {
  id: 'https://broswisata.id/#localbusiness',
  legalName: 'PT BROS INTI WISATA',
  nib: '2502250049355',
  openingHoursSpecification: [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '09:00',
    closes: '18:00',
  }],
  // Provenance: visible office hours at id/bros-wisata-contact.html (Sunday closed),
  // legal entity/NIB at id/bros-wisata-about.html. On-trip support is not office hours.
};
