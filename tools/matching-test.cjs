const assert = require("node:assert/strict");
const path=require("node:path");
const esbuild=require("esbuild");
const fs=require("node:fs");
const result=esbuild.buildSync({
  stdin:{contents:'export {matchPhoto, taxa} from "./field"; export {book} from "./guide"; export {fieldNotes} from "./fieldNotes"',resolveDir:path.join(__dirname,"../src")},
  bundle:true,platform:"node",format:"cjs",write:false
});
const app={exports:{}};
new Function("module","exports",result.outputFiles[0].text)(app,app.exports);
const {matchPhoto,taxa,book,fieldNotes}=app.exports;
const scores=Array(1000).fill(0);
const unknown=[["-",.17],["frog",.09],["cat",.085]];
const frog=[["frog",.16],["toad",.15],["newt",.11]];
const close=[["frog",.12],["toad",.119],["newt",.11]];
const extra={herps:{54:225}};
assert.equal(matchPhoto(scores,extra,unknown,book.frog).choice,null);
assert.equal(matchPhoto(scores,extra,[],null).choice,taxa[1]);
assert.equal(matchPhoto(scores,extra,frog,book.cat).choice,taxa[1]);
assert.equal(matchPhoto(scores,{},frog,book.cat).choice,book.frog);
assert.equal(matchPhoto(scores,{},close,null).choice,null);
assert.deepEqual(matchPhoto(scores,{},close,null).options,[book.frog,book.toad]);
assert.equal(matchPhoto(null,{},null,null).choice,null);
const dir=path.join(__dirname,"../assets");
const rows=fs.readFileSync(path.join(dir,"encounters.tsv"),"utf8").trim().split("\n");
assert.equal(rows.length,209);
const groups=new Set(rows.map(s=>s.split("\t")[0]).filter(k=>k!=="-"));
assert.equal(groups.size,118);
for(const key of groups)assert.ok(book[key],key);
const bin=fs.readFileSync(path.join(dir,"encounters.bin"));
assert.equal(bin.length,rows.length*768*4);
for(let i=0;i<rows.length;i++){
  let norm=0;
  for(let j=0;j<768;j++)norm+=bin.readFloatLE((i*768+j)*4)**2;
  assert.ok(Math.abs(1-norm)<.001);
}
assert.equal(taxa.length,fieldNotes.length);
const field=fs.readFileSync(path.join(__dirname,"../android/src/Field.java"),"utf8");
for(const note of fieldNotes)assert.ok(field.includes('"'+new URL(note.url).host+'"'));
console.log("OK · visual bank, species support, no match, low margin, offline fallback, all 46 sources");
const petCode=esbuild.buildSync({entryPoints:[path.join(__dirname,"../src/pets.js")],bundle:true,platform:"node",format:"cjs",write:false});
const petApi={exports:{}};
new Function("module","exports",petCode.outputFiles[0].text)(petApi,petApi.exports);
const {considerPet,petFrame}=petApi.exports;
const smallCat={id:"cat",x:.15,y:.8,score:.75,side:.24,detail:["cat",.13]};
const suggestion={choice:null,options:[]};
assert.equal(considerPet(suggestion,smallCat,[["cat",.10],["dog",.09]]).choice.id,"cat");
assert.equal(considerPet({choice:book.hedgehog,options:[]},{...smallCat,detail:["hedgehog",.15]},[["hedgehog",.14]]).choice.id,"hedgehog");
const state=petFrame(smallCat);
assert.ok(state.zoom>3&&state.zoom<4);
assert.ok(Math.abs(state.x)+.5/state.zoom<=.500001);
assert.equal(petFrame(smallCat,{zoom:5}),null);
console.log("Pet region proposal, bounded crop and wildlife protection passed.");
