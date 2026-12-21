import { curiosities as es } from "./curiosities";
import { en } from "./locale";

// The source and external link are shared. Never replace the Spanish cards
// themselves, since their stable keys also identify previously saved threads.
const english = {
  bees: [
    "Why do bees dance?",
    "When a honey bee finds flowers, she can give directions back at the hive. In the straight part of her dance she waggles her abdomen. The angle from vertical tells other bees which way to fly relative to the sun. The longer that part of the dance lasts, the farther away the food is.",
    /\bbees?\b.*\b(danc|waggl|communicat|direct)|\b(danc|waggl|communicat|direct)\w*.*\bbees?\b/,
  ],
  sleep: [
    "How do dolphins sleep?",
    "Even while asleep, a dolphin needs to surface for air. One half of its brain can rest while the other stays alert enough to control breathing. The two sides take turns.",
    /\bdolphins?\b.*\b(sleep|nap|breath|rest)|\b(sleep|nap|breath|rest)\w*.*\bdolphins?\b/,
  ],
  amphibians: [
    "How can I tell a frog from a toad?",
    "Look at the skin and hind legs without touching the animal. Many frogs have smooth skin and long legs for jumping. Many toads have bumpy skin and shorter legs. There are exceptions. To narrow down the species, compare the markings and eyes too.",
    /\bfrogs?\b.*\btoads?\b|\btoads?\b.*\bfrogs?\b/,
  ],
  octopus: [
    "Why does an octopus have three hearts?",
    "Each gill has a heart that pumps blood through it to pick up oxygen. The third heart sends that oxygen-rich blood to the organs and all eight arms.",
    /\boctop\w*.*\b(heart|blood|gill)|\b(heart|blood|gill)\w*.*\boctop/,
  ],
  cat: [
    "What can a cat sense with its whiskers?",
    "Cats cannot see very clearly right next to their nose. When a whisker brushes against something, the movement travels to its base, where there are many nerve endings. This helps the cat find its way around obstacles, even in dim light.",
    /\b(whiskers?|vibrissae)\b/,
  ],
  fungi: [
    "Where is the rest of the mushroom?",
    "The part you see poking through the leaves is the fruiting body of a fungus. Inside the soil or wood, tiny threads form a network called the mycelium. It can still be there long after the mushroom has disappeared.",
    /\b(mycelium|mushrooms?|fungus|fungi)\b/,
  ],
  flight: [
    "How do migrating birds find their way?",
    "A bird traveling at dusk has different clues from one flying at noon. Depending on the species and the time of day, birds can navigate by the sun, the apparent movement of the stars or the Earth's magnetic field.",
    /\b(birds?|swallows?|storks?)\b.*\b(migrat|navigat|find|orient)|\b(migrat|navigat|orient)\w*.*\b(birds?|swallows?|storks?)\b/,
  ],
  bats: [
    "How does a bat find a moth?",
    "Many bats make sounds too high for us to hear. The sound bounces off insects and comes back as an echo. The longer the echo takes to return, the farther away the insect is. This is called echolocation.",
    /\bbats?\b/,
  ],
  autumn: [
    "Why do leaves turn yellow in autumn?",
    "Many leaves already contain yellow pigments while they still look green. In autumn, chlorophyll breaks down and those colors become visible. The tree recovers some nutrients before the leaf falls.",
    /\b(autumn|chlorophyll)\b|\b(leaves|leaf)\b.*\b(fall|yellow|colou?r)|\b(yellow|colou?r)\w*.*\b(leaves|leaf)\b/,
  ],
  gecko: [
    "How can a gecko walk on the ceiling?",
    "Many geckos have tiny hairs on their toes that branch at the tips. At just the right angle, those tips get so close to the surface that molecular forces hold them there. A change of angle lets the foot peel away.",
    /\bgeckos?\b/,
  ],
  stripes: [
    "How do zebra stripes affect horseflies?",
    "Researchers filmed horseflies near horses and zebras. The flies approached both animals but landed less often on zebras. The stripes seem to make the final part of the landing harder, which could be one benefit of the pattern.",
    /\b(zebras?|horsefl(?:y|ies))\b/,
  ],
  otter: [
    "How do sea otters stay warm?",
    "Cold seawater draws heat away from the body quickly. Sea otters have exceptionally dense fur that traps a layer of air next to the skin. Grooming helps keep this insulation working.",
    /\bsea otters?\b/,
  ],
};
export const curiosities = en
  ? Object.fromEntries(
      Object.entries(es).map(([id, entry]) => {
        const [title, text, match] = english[id];
        return [id, { ...entry, title, text, match }];
      }),
    )
  : es;
