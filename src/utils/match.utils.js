/**
 * Skill Matching Algorithm
 * Calculates a match score between two users based on:
 * - Direct skill overlap (I offer what you want, you offer what I want)
 * - Partial skill category matches
 * - Location bonus
 */

const SKILL_CATEGORIES = {
  tech:      ['react','python','javascript','node','sql','machine learning','data science','figma','ui/ux','flutter','aws'],
  creative:  ['photography','graphic design','video editing','drawing','illustration','music production','after effects','3d modeling'],
  language:  ['french','spanish','japanese','german','mandarin','hindi','arabic','english'],
  wellness:  ['yoga','meditation','fitness','nutrition','dance','cooking'],
  business:  ['finance','seo','marketing','public speaking','excel','writing','copywriting'],
}

const getCategory = (skill) => {
  const s = skill.toLowerCase()
  for (const [cat, skills] of Object.entries(SKILL_CATEGORIES)) {
    if (skills.some(sk => s.includes(sk) || sk.includes(s))) return cat
  }
  return 'other'
}

const calculateMatchScore = (userA, userB) => {
  const aOffers = (userA.skillsOffer || []).map(s => s.toLowerCase())
  const aWants  = (userA.skillsWant  || []).map(s => s.toLowerCase())
  const bOffers = (userB.skillsOffer || []).map(s => s.toLowerCase())
  const bWants  = (userB.skillsWant  || []).map(s => s.toLowerCase())

  let score = 0

  // Direct matches: A offers what B wants
  const aOffersMatchBWants = aOffers.filter(skill =>
    bWants.some(w => w.includes(skill) || skill.includes(w))
  )
  // Direct matches: B offers what A wants
  const bOffersMatchAWants = bOffers.filter(skill =>
    aWants.some(w => w.includes(skill) || skill.includes(w))
  )

  // Score: direct matches are worth 40 points each side (max 80)
  score += Math.min(aOffersMatchBWants.length * 40, 40)
  score += Math.min(bOffersMatchAWants.length * 40, 40)

  // Category matches (partial) — worth 10 points each
  if (score < 80) {
    const aOfferCats = aOffers.map(getCategory)
    const bWantCats  = bWants.map(getCategory)
    const catMatches = aOfferCats.filter(c => bWantCats.includes(c) && c !== 'other')
    score += Math.min(catMatches.length * 10, 15)
  }

  // Location bonus — 5 points
  if (userA.location && userB.location) {
    const locA = userA.location.toLowerCase()
    const locB = userB.location.toLowerCase()
    if (locA === locB || locA.includes(locB) || locB.includes(locA)) score += 5
  }

  // Rating bonus — up to 5 points
  if (userB.rating > 4.5) score += 5
  else if (userB.rating > 4.0) score += 3

  return Math.min(Math.round(score), 99)
}

module.exports = { calculateMatchScore, getCategory }
