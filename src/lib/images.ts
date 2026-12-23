/** Photos from Unsplash (free licence). */
const photo = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=${w}`;

export const images = {
  hero: photo("1631217868264-e5b90bb7e133", 1400),
  tablet: photo("1666886573531-48d2e3c2b684"),
  pharmacy: photo("1580281657527-47f249e8f4df", 1000),
  homeCare: photo("1773227055624-07b515ba87c5", 1000),
  hospital: photo("1586773860418-d37222d8fce3", 800),
  medicinesHero: photo("1580281657529-557a6abb6387", 2000),
  homeCareHero: photo("1765896387387-0538bc9f997e", 2000),
  hospitalsHero: photo("1631217868264-e5b90bb7e133", 2000),
  lobby: photo("1519494026892-80bbd2d6fd0d", 800),
};
