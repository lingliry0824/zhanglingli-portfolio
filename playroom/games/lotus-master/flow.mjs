export function stashHarvest(basket,capacity,entry){
  if(basket.length>=capacity)return{next:'wash',added:false};
  basket.push(entry);
  return{next:basket.length>=capacity?'wash':'dig',added:true};
}
