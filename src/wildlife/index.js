import { envelope } from "./envelope";
import { beaver } from "./beaver";
import { leopard } from "./leopard";
import { whiskers } from "./whiskers";
import { faces } from "./muzzles";
import { mammal } from "./mammals";
import { refine } from "./contours";
import { pigment } from "./patterns";
import { bird } from "./birds";
import { plumage } from "./plumage";
import { peacock } from "./peacock";
import { anuran } from "./anurans";
import { ectotherm } from "./ectotherms";
import { thickHide } from "./hide";
import { dermis } from "./dermis";
import { snake } from "./snake";
import { arthropod } from "./arthropods";
import { aerial } from "./aerials";
import { spider } from "./spider";
import { snail } from "./snail";
import { ocean } from "./ocean";
import { urchin } from "./urchin";
import { jelly } from "./jelly";
import { eyes } from "./eyes";
import { fibres } from "./fibres";

const rebuilt = {
  snake,
  spider,
  snail,
  wasp: aerial,
  fly: aerial,
  jelly,
  urchin,
};
function mount(source, id) {
  if (Object.hasOwn(rebuilt, id)) return rebuilt[id](source, id);
  const animal = mammal(id) || bird(id);
  if (animal) {
    if (id === "peacock") {
      peacock(source, animal);
      return animal;
    }
    refine(source, id);
    const ink = animal.bird || id === "bat" ? plumage(id, animal) : pigment(id);
    ink.own(source.material);
    const coat = source.material.customProgramCacheKey().includes("brizna-fur")
      ? source.material.onBeforeCompile
      : null;
    animal.r.bind(source, thickHide(source, id) || ink.apply);
    if (faces[id]) whiskers(source, animal, ...faces[id].whiskers);
    if (id === "leopard") leopard(source, animal);
    if (id === "beaver") beaver(source, animal);
    fibres(source, id, animal, ink, coat);
    return animal;
  }
  const skin = ectotherm(id);
  if (skin) {
    if (id === "frog" || id === "toad") anuran(source, skin, id);
    skin.r.bind(source, dermis(source, id));
    skin.extra?.(source, skin);
    return skin;
  }
  return arthropod(source, id) || ocean(source, id);
}

// Run once after GLTFLoader and the optional scanned coat. Procedural models
// (cat, chameleon, bee etc.) already have their own construction and motion.
export function enrich(model, id) {
  const source = model.getObjectByProperty("isMesh", true);
  if (
    !source?.geometry?.attributes.uv ||
    !source.geometry.index ||
    !source.material.map
  )
    return;
  const spec = mount(source, id);
  if (!spec) return;
  envelope(source, spec, id);
  const blink = eyes(source, id, spec);
  return blink
    ? (time) => {
        spec.tick(time);
        blink(time);
      }
    : spec.tick;
}
