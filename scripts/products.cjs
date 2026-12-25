// 55 products: 5 types x 11 models
const PRODUCTS = [
 ["Purifiers","wall-mounted RO water purifier",8999,["AquaPure","BlueDrop","ClearWave","Crystal","PureNest","HydroSafe","Neer","FreshFlow","MineralMax","EcoSip","UltraShield"],"RO Purifier"],
 ["Dispensers","floor standing water dispenser",6499,["Cool","HotCold","Office","Compact","Tower","Tabletop","Bottom-Load","Top-Load","Family","Slim","Premium"],"Water Dispenser"],
 ["Pumps","RO booster water pump",1299,["24V 50 GPD","24V 75 GPD","24V 100 GPD","36V 100 GPD","36V 200 GPD","48V 300 GPD","Mini 12V","Silent 24V","Heavy Duty 36V","Commercial 48V","Manual Bottle"],"Pump"],
 ["Filters","cylindrical water filter cartridge",349,["Sediment 5 Micron","Sediment 1 Micron","Carbon Block","Granular Carbon","Post Carbon","RO Membrane 75","RO Membrane 100","UF","Alkaline","Mineral","Antiscalant"],"Filter"],
 ["Spares","water purifier spare part",149,["SMPS Adapter","Solenoid Valve","Float Valve","Faucet Tap","Flow Restrictor","Membrane Housing","Tubing Roll","Elbow Connector","TDS Controller","UV Lamp","Storage Tank"],"Spare"]
].flatMap(([category,look,base,names,suffix],c)=>names.map((n,i)=>{
  const name = category==="Spares" ? n : `${n} ${suffix}`;
  const price = Math.round(base*(1+i*0.08));
  return { id:`p${c}-${i}`, name, category, price, dealerPrice:Math.round(price*0.78),
    prompt:`studio product photo of a ${name}, ${look}, plain white background, soft light, no text, no logo` };
}));
if (typeof module !== "undefined") module.exports = PRODUCTS;
