import assert from 'node:assert/strict';
import {petIsolatedResults as report} from '../web/public/pet-isolated-results.mjs';
import {validIsolatedPetReport} from '../web/public/guide-experience.mjs';

const catalog={schemaVersion:1,build:String(report.build),systems:{pets:report.rows.map(row=>({id:String(row.petId),name:`Current pet ${row.petId}`,fields:{},related:[]}))}};
assert.equal(validIsolatedPetReport(report,catalog),true,'numeric report and string catalog identify the same capture');
assert.equal(validIsolatedPetReport(report,null),true,'source preview retains historical evidence');
for(const change of [
 r=>{r.rows.pop();},
 r=>{r.rows[1].petId=r.rows[0].petId;},
 r=>{r.rows[0].status='FAIL';},
 r=>{delete r.rows[0][r.roles[0].metric];},
 r=>{r.rows[0][r.roles[0].metric]=NaN;},
]){
 const altered=structuredClone(report);change(altered);
 assert.equal(validIsolatedPetReport(altered,catalog),false,'invalid benchmark must not render rankings');
 assert.equal(validIsolatedPetReport(altered,null),false,'historical mode must also reject invalid benchmarks');
}

// Exercise the actual asynchronous guide route, including its cached imports.
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.value='';this.classList={add(){}};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 setAttribute(){}
 addEventListener(){}
}
globalThis.document={createElement:tag=>new Element(tag)};
const text=e=>typeof e==='string'?e:`${e.textContent} ${e.children.map(text).join(' ')}`;
async function render(catalog,caseName){
 globalThis.fetch=async path=>({ok:path==='/data/guide-catalog.json'&&catalog!==null,json:async()=>catalog});
 const {renderGuide}=await import(`../web/public/guide-experience.mjs?case=${caseName}`);
 const parent=new Element('main');await renderGuide(parent,'pets');
 return text(parent.children.find(e=>e.id==='guide-rankings'));
}
const current=await render(catalog,'matching');
assert.ok(current.includes('75 pets tested')&&current.includes('Current pet'),'matching captures may join current details');
assert.ok(current.includes(`capture ${report.build}`),'benchmark capture is visible');
const historical=await render(null,'source-preview');
assert.ok(historical.includes('Historical isolated measurements (no current catalog installed)'));
assert.ok(historical.includes('75 pets tested'));
const newPet={id:'4999999',name:'Untested addition',fields:{},related:[]};
const mismatches=[
 {...catalog,build:'99999'},
 {...catalog,systems:{pets:[...catalog.systems.pets,newPet]}},
 {...catalog,systems:{pets:catalog.systems.pets.slice(1)}},
 {...catalog,systems:{pets:[catalog.systems.pets[0],...catalog.systems.pets.slice(0,-1)]}},
 {...catalog,systems:{pets:[...catalog.systems.pets.slice(1),newPet]}},
 {...catalog,systems:{}},
];
for(const [i,mismatch] of mismatches.entries()){
 const rendered=await render(mismatch,`mismatch-${i}`);
 assert.ok(rendered.includes('Pet rankings withheld'));
 assert.ok(!rendered.includes('75 pets tested')&&!rendered.includes('Current pet')&&!rendered.includes('Untested addition'),'mismatched capture must never render or join ranking cards');
}
console.log('Pet guide route: capture identity, complete passing coverage, historical labels and current-data joins passed.');
