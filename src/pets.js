import {book} from "./guide";

// EfficientDet knows very few wild animal categories. Don't let it overwrite
// a confident non-pet match such as a fox or hedgehog.
export function considerPet(match,proposal,visual=[]){
  const first=match.choice;
  if(!proposal || !["cat","dog"].includes(proposal.id))return match;
  const {id,score}=proposal;
  const [detail,detailScore]=proposal.detail||[];
  const pets=["cat","dog"];
  if(detail && !pets.includes(detail) && detailScore>.125 && detail!==id)return match;
  const weakScene=!first || visual.length>0 && visual[0][1]<.125 && !first.latin;
  if(weakScene && pets.includes(detail) && detailScore>.10 && score>=.32){
    const different=detail!==id;
    const favoured=different && (!visual[0] || visual[0][0]!==id || visual[0][1]<.10) ? detail:id;
    const options=different?[book[favoured===detail?id:detail]]:match.options.filter(o=>o.id!==id);
    return {choice:book[favoured],options,focus:{...proposal,id:favoured}};
  }
  const agrees=visual[0]?.[0]===id;
  const close=visual.some(([k,v])=>k===id && v>=.095);
  const supported=(agrees && score>=.32) || (close && score>=.5);
  const plausible=!first && score>=.6 && (visual[0]?.[1]||0)<.13;
  const conflicting=first && first.id!==id;
  if(first?.id===id || (!conflicting && (supported||plausible))){
    return {choice:book[id],options:match.options.filter(o=>o.id!==id),focus:score>=.32?proposal:null};
  }
  if(score>=.5 || agrees && score>=.25){
    return {...match,options:[book[id],...match.options.filter(o=>o.id!==id)].slice(0,2)};
  }
  return match;
}
export function petFrame(proposal,{zoom=1,x=0,y=0}={}){
  if(!proposal || ![proposal.x,proposal.y,proposal.side].every(Number.isFinite) || proposal.side<=0)return null;
  const z=Math.min(5,zoom/(proposal.side*1.35));
  if(z<zoom*1.15)return null;
  const limit=.5/zoom-.5/z;
  const bounded=v=>Math.max(-limit,Math.min(limit,(v-.5)/zoom));
  return {x:x+bounded(proposal.x),y:y+bounded(proposal.y),zoom:z};
}
