export const collection = [
  {id:'sarkar',slug:'sarkar',title:'Sarkar',kind:'Fragrance experience',description:'A tactile fragrance website. Turn the bottle, lift the cap, and explore the product.',model:'bottle.glb',image:'bottle.webp'},
  {id:'solstice',slug:'solstice',title:'Solstice',kind:'Architectural storytelling',description:'A cinematic journey through a residence, from poolside to the rooms within.',model:'solstice-villa.glb',image:'solstice-exterior.webp'},
  {id:'rouge',slug:'menu',title:'Maison Rostand',kind:'Interactive restaurant menu',description:'An illustrated menu with turning pages, course discovery, and a movable magnifying glass.',image:'menu-spread.webp'},
  {id:'namarupa',slug:'namarupa',title:'Namarupa',kind:'Mobile application',description:'A personal space for portraits, chanting, writing, and daily devotional practice.',image:'namarupa-icon.png'},
  {id:'labverse',slug:'lab',title:'LabVerse',kind:'Interactive laboratory',description:'An explorable laboratory with equipment inspection and spatial navigation.',model:'stereo-microscope.glb',image:'stereo-microscope.webp'},
];
export const liveProjectUrls = {
  solstice: 'https://solstice-villa-walkthrough.vercel.app/',
  rouge: 'https://luxury-restaurant-template-peach.vercel.app/',
  labverse: 'https://labverse-olive.vercel.app/',
};

export const projectPath = id => liveProjectUrls[id] ?? '/main/'+collection.find(p=>p.id===id).slug+'/';
