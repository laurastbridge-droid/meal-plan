// Shared weekly import schema. Personal wellness fields never enter the household payload.
const iso = /^\d{4}-\d{2}-\d{2}$/;
const types = ['breakfast','lunch','dinner'];
const dateOK = d => typeof d === 'string' && iso.test(d) && Number.isFinite(Date.parse(d)) && new Date(d+'T00:00:00Z').toISOString().slice(0,10) === d;
const dayAt = (start,i) => new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);
const nonempty = s => typeof s === 'string' && s.trim().length>0;
const num = n => n === null || (typeof n === 'number' && Number.isFinite(n) && n>=0);
const requireOK = (ok,msg) => {if(!ok) throw Error(msg)};
export function householdPlan(p, expectedDays) {
 requireOK(p && dateOK(p.start) && Array.isArray(p.days) && p.days.length===7 && Number.isInteger(p.servings) && p.servings>0 && p.servings<=20,'Meal planner needs seven dated days, start and servings.');
 requireOK(Array.isArray(p.shopping),'Meal planner needs shopping categories.');
 const ids=new Set();
 const shopping=p.shopping.map(c=>{
  requireOK(nonempty(c.category)&&Array.isArray(c.items),'Invalid shopping category.');
  return {category:c.category,items:c.items.map(i=>{
   requireOK(typeof i.id==='string' && /^[a-z0-9-]+$/.test(i.id)&&!ids.has(i.id)&&nonempty(i.name),'Invalid or duplicate shopping ID.');
   ids.add(i.id);return {id:i.id,name:i.name,...(i.staple===true?{staple:true}:{})};
  })};
 });
 const days=p.days.map((d,i)=>{
  requireOK(d.date===dayAt(p.start,i)&&Array.isArray(d.meals)&&d.meals.length===3,'Shared plan must have three meals on each consecutive day.');
  requireOK(types.every(t=>d.meals.filter(m=>m.type===t).length===1),'Expected breakfast, lunch and dinner once per day.');
  const meals=types.map(type=>{
   const m=d.meals.find(x=>x.type===type);
   requireOK(nonempty(m.name),'Meal name required.');
   const x={type,name:m.name};for(const k of ['short','tag'])if(nonempty(m[k]))x[k]=m[k];
   for(const k of ['kcal','protein','carbs','fat'])if(m[k]!==undefined){requireOK(num(m[k]),'Invalid recipe nutrition.');x[k]=m[k]}
   if(m.ingredients!==undefined){
    requireOK(Array.isArray(m.ingredients)&&Array.isArray(m.steps),'Ingredients and steps must be arrays.');
    x.ingredients=m.ingredients.map(g=>{requireOK(nonempty(g.text)&&(g.item===null||ids.has(g.item)),'Unlinked recipe ingredient.');return {text:g.text,item:g.item}});
    requireOK(m.steps.every(nonempty),'Invalid recipe step.');x.steps=m.steps.slice();
   }
   if(expectedDays){
    const pm=expectedDays[i]?.meals?.find(y=>y.type===type);
    requireOK(expectedDays[i]?.date===d.date&&pm?.name===m.name,'Both plans must use the same dates and meal names.');
    for(const k of ['kcal','protein','carbs','fat']){if(m[k]!==undefined)requireOK(m[k]===pm[k],'Both plans must agree on nutrition.');if(Array.isArray(m.ingredients))x[k]=pm[k]}
   }
   return x;
  });
  // Deliberately omit note, events, activities and any additional properties.
  return {date:d.date,theme:nonempty(d.theme)?d.theme:'Weekly meals',meals};
 });
 return {start:p.start,servings:p.servings,shopping,days};
}
export function validateReset(j){
 requireOK(j&&Array.isArray(j.days)&&j.days.length===7&&dateOK(j.days[0]?.date),'Expected seven consecutive dated days.');
 const start=j.days[0].date;
 if(j.mealPlan)requireOK(new Date(start+'T00:00:00Z').getUTCDay()===0,'Combined Saturday Reset starts Sunday.');
 j.days.forEach((d,i)=>{
  requireOK(d.date===dayAt(start,i)&&nonempty(d.activity)&&Array.isArray(d.meals),'Expected consecutive days with activity and meals.');
  // Legacy movement-only templates remain valid; if a household payload exists require complete meal data.
  if(j.mealPlan) {
   requireOK(d.meals.length===3&&types.every(t=>d.meals.filter(m=>m.type===t).length===1),'Three meals per day required.');
   d.meals.forEach(m=>{requireOK(nonempty(m.name)&&['kcal','protein','carbs','fat'].every(k=>num(m[k])),'Invalid personal meal nutrition.')});
  }
 });
 return j.mealPlan?householdPlan(j.mealPlan,j.days):null;
}
export function overlayMeals(personal,shared,date,today){
 if(!personal || date<today || !shared)return personal?.meals||[];
 const d=shared.days.find(x=>x.date===date);
 if(!d)return personal.meals||[];
 return d.meals.map(m=>({type:m.type,name:m.name,kcal:m.kcal??null,protein:m.protein??null,carbs:m.carbs??null,fat:m.fat??null}));
}
