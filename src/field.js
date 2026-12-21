import {groupLabels} from "./families";
import { book, names } from "./guide";

// Stable keys follow the field photo register. Keep specimen families separate from taxa.
const rows = `frog|99|Rana común|Pelophylax perezi|Patas largas, pliegues a ambos lados del lomo y manchas oscuras frecuentes. A veces tiene una raya central.|Orillas de charcas, ríos y acequias.|Insectos y otros pequeños animales.
frog|54|Ranita meridional|Hyla meridionalis|Dedos con discos adhesivos, piel lisa y una banda oscura que suele acabar en el hombro. Puede ser verde o parda.|Vegetación junto al agua, zarzas y juncos.|Pequeños insectos y arañas.
toad|16|Sapo común ibérico|Bufo spinosus|Cuerpo robusto, piel verrugosa y dos glándulas grandes oblicuas tras los ojos. Mira si el iris es cobrizo.|Bosques, huertas y jardines húmedos. Vuelve al agua para criar.|Insectos, lombrices y babosas.
toad|21|Sapo corredor|Epidalea calamita|Patas cortas, iris verdoso y a menudo una línea amarilla muy fina a lo largo de la espalda. La línea por sí sola no basta.|Terrenos abiertos y charcas temporales poco profundas.|Hormigas, escarabajos y otros invertebrados.
salamander|164|Salamandra común|Salamandra salamandra|Manchas o bandas amarillas sobre fondo negro. La distribución cambia de un ejemplar a otro.|Suelos de bosques húmedos, bajo troncos y entre hojarasca.|Babosas, lombrices e insectos.
snake|245|Culebra viperina|Natrix maura|Dibujo dorsal variable, con frecuencia en zigzag. Obsérvala a distancia y evita tocarla.|Ríos, canales y balsas.|Peces y anfibios.
gecko|379|Salamanquesa común|Tarentola mauritanica|Cuerpo ancho, grandes tubérculos en el lomo y dedos aplanados. Busca la silueta bajo los faroles.|Muros de piedra, fachadas soleadas y roquedos.|Polillas y otros insectos.
lizard|336|Lagarto ocelado|Timon lepidus|En los adultos destacan los ocelos azules en los costados. Mandíbulas fuertes y cabeza ancha.|Claros de matorral, dehesas y pedregales.|Escarabajos y otras presas pequeñas, también fruta.
lizard|333|Lagartija roquera|Podarcis muralis|Cuerpo esbelto, dibujo reticulado y flancos oscuros. Otras lagartijas se le parecen mucho.|Muros y rocas en zonas frescas del norte peninsular.|Insectos y arañas.
gecko|319|Salamanquesa rosada|Hemidactylus turcicus|Cuerpo claro y translúcido, dedos delgados con uñas. La cola puede mostrar bandas oscuras.|Grietas de muros, a menudo cerca de luces por la noche.|Insectos y arañas.
turtle|467|Galápago leproso|Mauremys leprosa|Varias líneas finas claras a lo largo del cuello, especialmente visibles en jóvenes.|Charcas y cursos de agua con zonas para tomar el sol.|Invertebrados, peces y materia vegetal.
turtle|452|Galápago europeo|Emys orbicularis|Punteado amarillo en la cabeza y las patas. El caparazón oscuro puede tener pequeños trazos radiales.|Humedales con vegetación y aguas tranquilas.|Invertebrados acuáticos, peces y otras presas.
chameleon|205|Camaleón común|Chamaeleo chamaeleon|Ojos que se mueven por separado, dedos agrupados en pinzas y cola prensil.|Matorral y pinares litorales del sur peninsular.|Insectos que captura con la lengua.
frog|110|Rana bermeja|Rana temporaria|Máscara oscura detrás del ojo, hocico redondeado y tonos pardos variables.|Prados y bosques húmedos del norte, también en montaña.|Pequeños invertebrados.
frog|105|Rana ágil|Rana dalmatina|Máscara oscura, hocico apuntado y tímpano grande cerca del ojo. Conviene observarla de perfil.|Bosques caducifolios del norte cerca de charcas.|Insectos y arañas de la hojarasca.
bird|672|Gorrión común|Passer domesticus|Pico corto y grueso. El macho tiene babero negro y coronilla gris. La hembra suele tener una ceja clara.|Plazas, jardines y espacios agrícolas próximos a casas.|Semillas y pequeños insectos, especialmente para los pollos.
magpie|545|Urraca común|Pica pica|Cola muy larga, hombros blancos y plumas negras con reflejos azules o verdes.|Parques, arboledas y campos abiertos.|Insectos, frutos, huevos y carroña.
robin|557|Petirrojo europeo|Erithacus rubecula|El adulto tiene cara y pecho anaranjados. Los jóvenes lucen un moteado pardo.|Setos, bosques y jardines con arbustos.|Insectos, lombrices y frutos.
pigeon|308,959|Paloma bravía|Columba livia|La forma silvestre es gris con dos barras oscuras en el ala. Las urbanas tienen colores muy variados.|Cortados rocosos y edificios.|Semillas, granos y brotes.
duck|820|Ánade azulón|Anas platyrhynchos|Espejo azul con bordes blancos en el ala. El macho en plumaje nupcial tiene cabeza verde.|Estanques, lagunas y ríos tranquilos.|Vegetación acuática, semillas y pequeños invertebrados.
bird|482|Mirlo común|Turdus merula|El macho adulto es negro con pico amarillo anaranjado. La hembra es parda con pecho moteado.|Jardines, setos y bosques.|Lombrices, insectos y bayas.
swallow|353|Golondrina común|Hirundo rustica|Garganta rojiza y cola muy ahorquillada con dos puntas largas en el adulto.|Pueblos y campos abiertos. Nidifica a menudo dentro de construcciones.|Insectos capturados al vuelo.
bird|781|Vencejo común|Apus apus|Alas largas en forma de hoz, plumaje muy oscuro y cola corta ahorquillada.|Sobre tejados y edificios altos, en primavera y verano.|Pequeños insectos y arañas en suspensión.
bird|888|Avión común|Delichon urbicum|Parte inferior blanca y una mancha blanca encima de la cola, bien visible en vuelo.|Colonias bajo aleros y puentes.|Insectos voladores.
hedgehog|133|Erizo europeo|Erinaceus europaeus|Púas en el dorso y hocico alargado. Para distinguirlo del erizo moruno importa ver la frente y las orejas.|Setos, lindes y jardines con refugios.|Lombrices e insectos.
kingfisher|893|Martín pescador|Alcedo atthis|Dorso azul eléctrico, vientre anaranjado y pico largo y recto.|Riberas con ramas sobre el agua.|Peces pequeños e invertebrados acuáticos.
stork|520|Cigüeña blanca|Ciconia ciconia|Alas blancas con largas plumas negras. Los adultos tienen pico y patas rojos.|Prados húmedos, campos y grandes nidos sobre edificios o árboles.|Insectos, anfibios y roedores.
bee|770|Abeja de la miel|Apis mellifera|Tórax peludo y abdomen con bandas. Algunas obreras llevan bolas de polen en las patas traseras.|Flores en parques, campos y huertos.|Néctar y polen.
ladybug|321|Mariquita de siete puntos|Coccinella septempunctata|Siete puntos negros sobre alas endurecidas rojas. Uno se reparte entre ambas cubiertas junto al tórax.|Tallos y hojas con colonias de pulgones.|Sobre todo pulgones.
bumble|20|Abejorro común|Bombus terrestris|Cuerpo muy peludo, dos bandas amarillas y extremo blanco del abdomen en muchas obreras. Hay especies casi idénticas.|Jardines y prados floridos, con nidos a menudo bajo tierra.|Polen y néctar.
butterfly|575|Almirante rojo|Vanessa atalanta|Alas oscuras cruzadas por bandas rojas y puntos blancos en los extremos delanteros.|Jardines y bordes de caminos con ortigas.|Néctar y fruta madura. Las orugas comen ortigas.
butterfly|86|Blanca de la col|Pieris brassicae|Alas blancas con una amplia punta negra que se prolonga por el borde del ala delantera.|Huertos y campos con crucíferas.|Néctar de adulta y hojas de col como oruga.
butterfly|419|Macaón|Papilio machaon|Alas amarillas con venas negras, pequeñas colas y una mancha roja en cada ala trasera.|Prados, laderas soleadas y campos con hinojo.|Néctar de adulta. Las orugas comen hinojo y otras umbelíferas.
mantis|618|Mantis religiosa|Mantis religiosa|Patas delanteras plegadas con una mancha oscura en la base interna, a veces con centro blanco.|Herbazales y matorrales soleados.|Otros insectos que atrapa al acecho.
wasp|417|Avispa germánica|Vespula germanica|Cintura estrecha, franjas negras y amarillas. Los puntos negros de la cara ayudan a distinguirla en una foto ampliada.|Jardines y campos. A menudo sitúa el nido bajo tierra.|Líquidos azucarados y presas para las larvas.
olive|219|Olivo|Olea europaea|Hojas opuestas alargadas con envés plateado. El fruto es la aceituna.|Olivares y matorral mediterráneo.
oak|1481|Encina|Quercus ilex|Hojas perennes coriáceas, con envés claro y a veces bordes espinosos. Produce bellotas.|Dehesas y bosques mediterráneos.
poppy|1290|Amapola común|Papaver rhoeas|Cuatro pétalos finos, a menudo rojos, estambres oscuros y tallo con pelos.|Bordes de caminos y campos de cereal.
lavender|2080|Cantueso|Lavandula stoechas|Espiga compacta coronada por brácteas violetas que parecen orejas.|Laderas soleadas y matorral mediterráneo.
flower|1595|Margarita común|Bellis perennis|Roseta pegada al suelo y tallo sin hojas. El centro amarillo reúne muchas flores diminutas.|Céspedes y prados frescos.
dandelion|1665|Diente de león|Taraxacum officinale|Hojas dentadas en roseta y una cabezuela amarilla por tallo hueco. Reúne formas difíciles de separar.|Prados y caminos.
clover|1717|Trébol blanco|Trifolium repens|Tallos rastreros, hojas con tres folíolos y grupos redondos de flores blancas.|Prados húmedos y céspedes.
rose|1701|Rosal silvestre|Rosa canina|Tallos con aguijones curvos, flores con cinco pétalos y frutos rojizos. Hay varios rosales muy parecidos.|Setos, lindes y claros de bosque.
seagull|188|Gaviota patiamarilla|Larus michahellis|Patas amarillas, dorso gris y mancha roja en la parte inferior del pico en el adulto.|Puertos, costas y algunos embalses.|Peces, invertebrados y restos orgánicos.
crow|940|Corneja negra|Corvus corone|Plumaje completamente negro. Pico robusto y cola más recta que la del cuervo grande.|Campos y arboledas, sobre todo del norte peninsular.|Invertebrados, frutos y carroña.
rosemary|2061|Romero|Salvia rosmarinus|Hojas estrechas con bordes curvados y envés blanquecino. Flores de dos labios, azuladas o pálidas.|Matorral seco y soleado.`;
export const families = {
  olive: "Olivo",
  oak: "Encina",
  lavender: "Cantueso",
  rosemary: "Romero",
  bumble: "Abejorro",
  toad: "Sapo",
  pigeon: "Paloma",
  hedgehog: "Erizo",
  swallow: "Golondrina",
  kingfisher: "Martín pescador",
  robin: "Petirrojo",
  wasp: "Avispa",
  crow: "Corneja",
  seagull: "Gaviota",
  poppy: "Amapola",
  dandelion: "Diente de león",
  clover: "Trébol",
  rose: "Rosa",
};
export const taxa = rows.split("\n").map((line, i) => {
  let [id, labels, name, latin, fact, where, food] = line.split("|");
  const type =
    i < 5 || i === 13 || i === 14
      ? "Anfibio"
      : i < 13
        ? "Reptil"
        : i === 24
          ? "Mamífero"
          : i < 27 || i === 43 || i === 44
            ? "Ave"
            : i < 35
              ? "Insecto"
              : "Planta";
  const expert = {
    Ave: "birds",
    Mamífero: "mammals",
    Insecto: "insects",
    Planta: "plants",
    Reptil: "herps",
    Anfibio: "herps",
  }[type];
  food ||=
    "Con la luz, el agua y el dióxido de carbono fabrico azúcares en mis hojas.";
  if (families[id] && !book[id]) {
    book[id] = {
      id,
      type,
      name: families[id],
      fact: "Ejemplo del grupo · " + name + " (" + latin + "). " + fact,
      where,
      food,
      color: "#eee",
    };
    names.push(book[id]);
  }
  return {
    id: id === "-" ? "taxon" + i : id,
    species: i,
    name,
    latin,
    type,
    expert,
    labels: labels.split(",").map(Number),
    fact,
    where,
    food,
    color: "#eee",
  };
});
names.push(...taxa);
export const anurans = [0, 1, 2, 3, 13, 14];
export function peers(o) {
  const clusters = [
    anurans,
    [6, 9, 7, 8],
    [10, 11],
    [21, 22, 23],
    [27, 29, 34],
    [30, 31, 32],
    [39, 40],
    [16, 20, 44],
  ];
  const cluster =
    clusters.find((g) => g.includes(o.species)) ||
    (!o.latin && ["frog", "toad"].includes(o.id) ? anurans : null);
  return (
    cluster ? cluster.map((i) => taxa[i]) : taxa.filter((t) => t.id === o.id)
  ).filter((t) => t.species !== o.species);
}
// Each model is closed-set. Never compare the largest raw outputs across unrelated heads.
export function amphibians(extra = {}, n = 4) {
  const scores = extra.herps || {};
  const ranks = anurans
    .slice(0, n)
    .map((i) => ({ item: taxa[i], v: scores[taxa[i].labels[0]] || 0 }))
    .sort((a, b) => b.v - a.v);
  return ranks[0].v > ranks[1].v ? ranks[0] : null;
}
// The specialist models are closed sets. A high score alone does not establish
// the subject type. Narrow within a compatible group before considering
// individual species, especially for similar-looking frogs and turtles.
const byLabel = Object.fromEntries(Object.entries(groupLabels).map(([kind,groups])=>[
  kind,new Map(Object.entries(groups).flatMap(([group,labels])=>labels.map(label=>[label,group])))
]));
function specialist(kind, values) {
  const ranks=Object.entries(values).sort((a,b)=>b[1]-a[1]);
  if(!ranks.length)return null;
  const [label,v]=ranks[0];
  const next=ranks[1]?.[1]||0;
  const exact=taxa.find(t=>t.expert===kind && t.labels.includes(+label));
  const group=book[exact?.id || byLabel[kind]?.get(+label)];
  if(!group)return null;
  return {kind,group,v,next,exact};
}

function withinGroup({group,v,next,exact}){
  if(!exact)return group;
  if(group.id==="turtle" && (v<185 || v<next*3))return group;
  if(v>=58 && v>=1.35*next)return exact;
  return group;
}

export function refine(base, extra = {}) {
  const candidate=amphibians(extra,6);
  const maxHerp=Math.max(0,...Object.values(extra.herps||{}));
  if(candidate){
    const peers=anurans.map(i=>extra.herps?.[taxa[i].labels[0]]||0).sort((a,b)=>b-a);
    const clear=candidate.v>=peers[1]*1.35;
    const compatible=base?.id==="frog" && candidate.v>=12 && candidate.v>=maxHerp*.2;
    const specific=(!base||base.type==="Reptil"||base.type==="Anfibio") && candidate.v>=80 && candidate.v===maxHerp;
    if(compatible||specific)return clear?candidate.item:book[candidate.item.id];
  }
  const options=Object.entries(extra).map(([k,v])=>specialist(k,v)).filter(Boolean);
  if(!base){
    const strong=options.filter(o=>o.v>=o.next*2.5 &&
      (o.v>=205 || (o.exact && o.v>=150 && ["plants","herps","birds"].includes(o.kind))));
    if(strong.length===1){
      const o=strong[0];
      if(o.kind==="birds"&&o.v<200)return o.group;
      return withinGroup(o);
    }
    return null;
  }
  const same=options.find(o=>o.kind==="herps"?["Reptil","Anfibio"].includes(base.type):o.group.type===base.type);
  if(same){
    const {v,next,group,exact}=same;
    if(base.id===group.id)return withinGroup(same);
    if(base.id==="frog" && group.id==="toad")return group;
    if(base.type==="Planta" && exact && v>=60 && v>next*1.35)return exact;
    const alternatives=[
      ["bee","bumble","wasp"],["beetle","ladybug","weevil"],["frog","toad"],
      ["gecko","lizard"],["crow","bird","pigeon","swallow","robin","kingfisher"],
      ["fly","bee"]
    ];
    const close=alternatives.some(list=>list.includes(base.id)&&list.includes(group.id));
    if(close && v>=48 && v>=next*1.1)return withinGroup(same);
    if(v>=58 && v>=next*1.35 && base.type==="Ave" && exact)return exact;
    if(base.type==="Mamífero"){
      if(v>=180 && v>=next*2)return withinGroup(same);
      if(group.id==="dog" && base.name==="Dingo" && v>=65 && v>=next*1.6)return group;
    }
    if(group.id==="hedgehog" && base.name==="Puercoespín" && v>=38)return withinGroup(same);
    if(v>=125 && v>=next*2 && base.type==="Ave" && ["seagull","pigeon","swallow","duck","bird"].includes(group.id))return withinGroup(same);
    if(v>=190 && v>=next*2 && exact && ["Insecto","Reptil"].includes(base.type))return exact;
  }
  // Strong plant evidence can correct the generic classifier when a flower
  // has been mistaken for a mushroom, food, or an insect in its foreground.
  const plant=options.find(o=>o.kind==="plants");
  if(plant?.exact && plant.v>=155 && plant.v>=plant.next*3 &&
     (base.id==="mushroom" || base.score<110 && !same?.exact))return plant.exact;
  return base;
}

// These are shortcuts in the manual correction sheet, not extra predictions.
// Prefer a group supported by more than one network. Never infer a species
// from this list, and leave the choice with the person reviewing the photo.
import { rankClasses } from "./guide";
export function alternatives(values,extra,first){
  if(!values)return [];
  const {ranked,peak}=rankClasses(values);
  const candidates=new Map();
  function add(group,v,source){
    if(!group || group.id===first?.id || !book[group.id])return;
    if(!candidates.has(group.id)) candidates.set(group.id,{group,base:0,expert:0});
    const o=candidates.get(group.id);
    o[source]=Math.max(o[source],v);
  }
  for(const item of ranked.slice(0,6)){
    if(item.score>=12 && item.score>peak/3)add(item,item.score,"base");
  }
  for(const [kind,head] of Object.entries(extra||{})){
    const ranks=Object.entries(head).sort((a,b)=>b[1]-a[1]);
    for(const [label,v] of ranks.slice(0,3)){
      const match=taxa.find(t=>t.expert===kind && t.labels.includes(+label));
      const group=book[match?.id || byLabel[kind]?.get(+label)];
      if(!group || v<16 || v<ranks[0][1]/4)continue;
      const compatible=group.type===first?.type || ranked.slice(0,2).some(o=>o.type===group.type&&o.score>=9);
      if(compatible||v>=(match?46:85))add(group,(compatible?3:1)+(match?1:0)+(v>95?1:0),"expert");
    }
  }
  const score=c=>(c.base>0&&c.expert?8:0)+c.expert+(c.base>=35?4:c.base>0?2:0);
  return [...candidates.values()].sort((a,b)=>score(b)-score(a)).slice(0,2).map(c=>c.group);
}

// Visual similarity is a ranking, not a probability. A species requires
// independent support from its specialist. The text bank only picks groups.
export function matchPhoto(values,extra,visual,base){
  const classic=values?refine(base,extra):null;
  const fallback=values?alternatives(values,extra,classic):[];
  if(!visual?.length)return {choice:classic,options:fallback};
  const [[key,score],[,second]] = visual;
  const group=book[key];
  const consistent=classic?.id===key;
  const reliable=score>=.109 && (score-second>=.006 || score>=.135);
  let choice=null;
  if(group && (reliable || consistent)){
    const refined=consistent?classic:refine(group,extra);
    choice=refined?.id===key ? refined:group;
  }else if(group && classic && (classic.latin || base?.score>=95) &&
      visual.slice(1).some(([k,s])=>k===classic.id && s>.105 && s>=score-.009)){
    choice=classic;
  }
  const options=[];
  const add=g=>{
    if(g && g.id!==choice?.id && !options.includes(g) && options.length<2)options.push(g);
  };
  if(group || visual[1][1]>.11 && score-visual[1][1]<.016){
    const viable=visual.filter(([k,v])=>v>=.10 && score-v<=.023);
    for(const [k] of viable)add(book[k]);
    if(classic && score<.155 && (base?.score>=50||classic.latin))add(book[classic.id]);
  }
  return {choice,options};
}
