import test from "node:test";
import assert from "node:assert/strict";
import { hydrateDocumentGroups, requiredDocumentsReady, selectedCorrectionSlots } from "../src/utils/correctionSlots.ts";

const slot = id => ({id,label:id,uri:null,filename:null});
const groups = () => [
  {id:"aadhaar",required:true,title:"Aadhaar",slots:[slot("aadhaar_front"),slot("aadhaar_back")]},
  {id:"others",required:false,title:"Others",slots:[slot("others_1"),slot("others_2"),slot("others_3")]},
];
test("existing back and numbered page do not populate the preceding slot",()=>{
  const state=hydrateDocumentGroups(groups(), ["aadhaar_back","others_2"]);
  assert.deepEqual(state.flatMap(g=>g.slots.filter(s=>s.uri==="EXISTING").map(s=>s.id)),["aadhaar_back","others_2"]);
  assert.equal(requiredDocumentsReady(state),false);
  assert.equal(groups()[0].slots[1].uri,null);
});
test("only newly selected corrections are uploaded; untouched files and selfie omitted",()=>{
  const state=hydrateDocumentGroups(groups(),["aadhaar_front","aadhaar_back","others_2"]);
  state[0].slots[0].uri="file://replacement";
  assert.deepEqual(selectedCorrectionSlots(state,"EXISTING"),["aadhaar_front"]);
  assert.deepEqual(selectedCorrectionSlots(state,"file://photo"),["selfie","aadhaar_front"]);
  assert.equal(requiredDocumentsReady(state),true);
});
test("unverified legacy pair can remain unchanged only with explicit server classification",()=>{
  const state=hydrateDocumentGroups(groups(),[]);
  assert.equal(requiredDocumentsReady(state,true,["aadhaar_front","aadhaar_back"]),true);
  assert.equal(requiredDocumentsReady(state,false,["aadhaar_front","aadhaar_back"]),false);
  assert.equal(requiredDocumentsReady(state,true,["aadhaar_front"]),false);
  assert.deepEqual(selectedCorrectionSlots(state,"EXISTING"),[]);
});
