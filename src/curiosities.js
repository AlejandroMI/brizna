// Original Spanish field readings. These are reference material, never assistant turns.
export const curiosities = {
  bees: {
    title: "¿Por qué bailan las abejas?",
    text: "Cuando una abeja de la miel encuentra flores, puede dar indicaciones al volver a la colmena. En el tramo recto de su baile sacude el abdomen. El ángulo respecto a la vertical señala el rumbo con relación al sol. Cuanto más dura ese tramo, más lejos está la comida.",
    source: "NC State Extension",
    url: "https://content.ces.ncsu.edu/honey-bee-dance-language",
    match:
      /\babejas?\b.*\b(bail|danz|comunic|explicar donde hay comida|indic.*comida)|\b(bail|danz|comunic|explicar donde hay comida|indic.*comida).*\babejas?\b/,
  },
  sleep: {
    title: "¿Cómo duermen los delfines?",
    text: "Un delfín necesita subir a respirar incluso cuando duerme. Puede descansar con un hemisferio del cerebro mientras el otro sigue activo. Así mantiene el control de la respiración. Los dos lados se turnan.",
    source: "NOAA Fisheries",
    url: "https://www.fisheries.noaa.gov/feature-story/11-cool-facts-about-whales-dolphins-and-porpoises",
    match:
      /\bdelfin(es)?\b.*\b(duerm|dorm|suen|respir|descans|siesta)|\b(duerm|dorm|suen|respir|descans|siesta).*\bdelfin(es)?\b/,
  },
  amphibians: {
    title: "¿Cómo distingo una rana de un sapo?",
    text: "Mira la piel y las patas traseras sin tocar al animal. Muchas ranas tienen la piel lisa y las patas largas, preparadas para el salto. En muchos sapos verás una piel con bultitos y patas más cortas. Hay excepciones. Para afinar la especie compara también el dibujo del cuerpo y los ojos.",
    source: "Natural History Museum",
    url: "https://www.nhm.ac.uk/discover/ways-to-help-frogs-and-toads.html",
    match:
      /\branitas?\b.*\bsapos?\b|\bsapos?\b.*\branitas?\b|\branas?\b.*\bsapos?\b|\bsapos?\b.*\branas?\b/,
  },
  octopus: {
    title: "¿Para qué tiene tres corazones el pulpo?",
    text: "El trabajo se reparte. Cada una de las dos branquias tiene un corazón que empuja la sangre a través de ella para que recoja oxígeno. El tercer corazón impulsa esa sangre hacia los órganos y los ocho brazos.",
    source: "Natural History Museum",
    url: "https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html",
    match:
      /\bpulpos?\b.*\b(coraz|sangre|branquia)|\b(coraz|sangre|branquia).*\bpulpos?\b/,
  },
  cat: {
    title: "¿Qué percibe un gato con los bigotes?",
    text: "Cerca del hocico hay una zona que el gato no ve con nitidez. Si el extremo de un bigote roza algo, el movimiento llega a su base, rodeada de terminaciones nerviosas. Esa señal le ayuda a localizar obstáculos incluso con poca luz.",
    source: "Cats Protection",
    url: "https://www.cats.org.uk/cats-blog/why-do-cats-have-whiskers",
    match: /\bbigotes?\b|\bvibrisas?\b/,
  },
  fungi: {
    title: "¿Dónde está el resto de la seta?",
    text: "Lo que asoma entre las hojas es la parte reproductora de muchos hongos. Si miraras dentro del suelo o de la madera, encontrarías una red de filamentos diminutos. Es el micelio. Puede seguir ahí cuando ya no queda ninguna seta a la vista.",
    source: "Natural History Museum",
    url: "https://www.nhm.ac.uk/discover/growing-mushrooms-in-the-city.html",
    match: /\b(micelio|setas?|hongos?)\b/,
  },
  flight: {
    title: "¿Cómo se orientan las aves al migrar?",
    text: "Un ave que viaja al anochecer dispone de pistas distintas de las que tiene a mediodía. Dependiendo de la especie y del momento, puede usar la posición del sol, el movimiento aparente de las estrellas o el campo magnético terrestre para encontrar el rumbo.",
    source: "Cornell Lab of Ornithology",
    url: "https://www.allaboutbirds.org/news/the-basics-migration-navigation/",
    match:
      /\b(aves?|pajaros?|golondrinas?|ciguenas?)\b.*\b(migr|orient|volver|regres)|\b(migr|orient|volver|regres).*\b(aves?|pajaros?|golondrinas?|ciguenas?)\b/,
  },
  bats: {
    title: "¿Cómo encuentra un murciélago una polilla?",
    text: "Muchos murciélagos emiten pulsos de sonido tan agudos que no los oímos. Al rebotar en un insecto, el sonido vuelve como un eco. Cuanto más tarda en regresar, más lejos está el insecto. A esto se le llama ecolocalización.",
    source: "National Park Service",
    url: "https://www.nps.gov/subjects/bats/echolocation.htm",
    match: /\bmurcielagos?\b/,
  },
  autumn: {
    title: "¿Por qué amarillean las hojas en otoño?",
    text: "En muchas hojas ya hay pigmentos amarillos cuando aún parecen verdes. En otoño, al degradarse la clorofila, esos colores se hacen visibles. Antes de perder la hoja, el árbol recupera parte de sus nutrientes.",
    source: "National Park Service",
    url: "https://www.nps.gov/articles/why-do-leaves-change-in-the-fall.htm",
    match:
      /\botono\b|\bclorofila\b|\bhojas?\b.*\b(amarill|color)|\bamarill\w*.*\bhojas?\b/,
  },
  gecko: {
    title: "¿Cómo camina una salamanquesa por el techo?",
    text: "En los dedos de muchas salamanquesas hay diminutos filamentos que se ramifican en las puntas. Al apoyarlos con cierto ángulo, las puntas quedan tan cerca de la superficie que actúan fuerzas de atracción molecular. Al cambiar el ángulo, el pie se despega.",
    source: "UC Berkeley",
    url: "https://people.eecs.berkeley.edu/~ronf/Gecko/gecko-facts.html",
    match: /\b(salamanquesas?|gecos?|geckos?)\b/,
  },
  stripes: {
    title: "¿Qué les pasa a los tábanos ante las rayas de una cebra?",
    text: "Al filmar tábanos cerca de caballos y cebras, un equipo observó que los insectos se acercaban a ambos, pero conseguían aterrizar menos veces sobre las cebras. Las rayas parecen dificultar el último tramo del vuelo. Es una pista sobre una posible ventaja de ese dibujo.",
    source: "University of Bristol",
    url: "https://www.bristol.ac.uk/news/2019/february/zebra-stripes.html",
    match: /\bcebras?\b|\btabanos?\b/,
  },
  otter: {
    title: "¿Cómo se abriga una nutria marina?",
    text: "El frío del océano se lleva el calor del cuerpo con rapidez. La nutria marina cuenta con un pelaje extraordinariamente denso que retiene aire junto a la piel. Cuando se acicala, también está cuidando ese aislamiento.",
    source: "Monterey Bay Aquarium",
    url: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/sea-otter",
    match: /\bnutrias? marinas?\b/,
  },
};
