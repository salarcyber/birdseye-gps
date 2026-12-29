/* The normal map: roads, water, parks and buildings drawn from the open street map data that the app already loads for street names.
   It sits in the same place as the satellite photos, and the button by the map swaps the two. While one shows, the other downloads nothing.
   Roads get their true width up close and stay in calm grays, so the route is the only strong color on the map. */
const DRAWN={
 day:{land:'#e1ddd1',green:'#bdd9a8',water:'#94c5ea',build:'#cdc6b7',edge:'#b3ab99',road:'#ffffff',main:'#ffffff',fast:'#c3cedb',rim:'#857d6c',text:'#17130a',halo:'#fff',poi:'#4a3f2c',b3d:'#cfc8b8'},
 night:{land:'#171c23',green:'#1b3125',water:'#0f3350',build:'#262d37',edge:'#3a434f',road:'#4b5665',main:'#5d6a7b',fast:'#75859a',rim:'#0a0d11',text:'#fff',halo:'#000c',poi:'#ffe9b0',b3d:'#39434f'},
 nv:{land:'#04120a',green:'#0a2413',water:'#0b3a2c',build:'#0c2a17',edge:'#1d5a31',road:'#1f6a38',main:'#2c8a4a',fast:'#3fa861',rim:'#020a05',text:'#dcffe2',halo:'#000c',poi:'#dcffe2',b3d:'#164a28'}};
const drawnLayers=()=>{
 const cls=['get','class'],pick=(m,t,f,s,o)=>['match',cls,'motorway',m,'trunk',t,['primary','secondary'],f,'tertiary',s,o==null?s:o],
  small=(a,b)=>['match',cls,['service','track'],a,b],ramp=(r,x)=>['case',['==',['get','ramp'],1],r,x],
  /* from exaggerated lines far out to real widths up close, where one pixel is about 12 cm at zoom 19. add is the dark edge */
  wide=add=>['interpolate',['exponential',2],['zoom'],6,.6+add*.2,11,['+',ramp(1.4,pick(3,2.6,1.8,1.2,.7)),add*.5],14,['+',ramp(3,pick(5.5,5,4.6,3.8,small(1.4,2.8))),add*.8],19,['+',ramp(50,pick(100,88,84,76,small(36,62))),add*1.6]],
  order={'line-cap':'round','line-join':'round','line-sort-key':ramp(4,pick(6,5,4,3,small(1,2)))},
  roads=['match',cls,['motorway','trunk','primary','secondary','tertiary','minor','service','track'],true,false],bridge=['==',['get','brunnel'],'bridge'],
  see=['case',['==',['get','brunnel'],'tunnel'],.45,1],hide={visibility:'none'},v=(id,type,from,more)=>({id,type,source:'osm','source-layer':from,...more,layout:{...more.layout,...hide}}),
  road=(id,on,add)=>v(id,'line','transportation',{filter:['all',roads,on],layout:add?{...order,'line-cap':on===bridge?'butt':'round'}:order,paint:{'line-width':wide(add),'line-opacity':see}});
 return[v('dGrass','fill','landcover',{filter:['match',cls,['wood','grass','farmland','wetland'],true,false],paint:{'fill-opacity':['match',cls,'farmland',.35,.9]}}),
  v('dPark','fill','park',{paint:{'fill-opacity':.8}}),
  v('dPlay','fill','landuse',{filter:['match',cls,['cemetery','pitch','playground','stadium'],true,false],paint:{}}),
  v('dRiver','line','waterway',{filter:['!=',['get','brunnel'],'tunnel'],paint:{'line-width':['interpolate',['exponential',2],['zoom'],10,1,19,18]}}),
  v('dWater','fill','water',{filter:['!=',['get','brunnel'],'tunnel'],paint:{}}),
  v('dBuild','fill','building',{minzoom:14,paint:{}}),
  v('dRail','line','transportation',{minzoom:12,filter:['==',cls,'rail'],paint:{'line-width':['interpolate',['linear'],['zoom'],12,1,19,5],'line-dasharray':[3,2]}}),
  road('dRim',['!',bridge],3),road('dRoad',['!',bridge],0),road('dRim2',bridge,4),road('dRoad2',bridge,0)]};
/* the night look, always, unless "Match the time of day" is on. Then: is it dark outside? From the date and the place, a little after sunset until a little before sunrise */
const DARK=()=>{if(!S.dyn)return true;const t=new Date(),p=pos||[-77,39],n=(t-new Date(t.getFullYear(),0,0))/864e5,e=-.409*Math.cos((n+10)*2*Math.PI/365.25),B=(n-81)*2*Math.PI/365.25,eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),c=(Math.sin(-.087)-Math.sin(p[1]*Math.PI/180)*Math.sin(e))/(Math.cos(p[1]*Math.PI/180)*Math.cos(e));if(c>=1)return true;if(c<=-1)return false;const half=Math.acos(c)*12/Math.PI,noon=12-p[0]/15-t.getTimezoneOffset()/60-eq/60,h=t.getHours()+t.getMinutes()/60;return Math.abs((h-noon+36)%24-12)>half};
/* the realistic street view follows the real daylight. Everywhere else it is the "Dim the map at night" switch */
const DAY_LIGHT=()=>{if(S.look==='world')return!DARK();const h=new Date().getHours();return!(S.night&&(h>=19||h<6))};
/* shows the chosen map and colors everything that has to be read on top of it */
function dress(){
 if(!ready)return;const on=!!S.plain,k=S.nv?'nv':DAY_LIGHT()?'day':'night',c=DRAWN[k],P=(l,p,x)=>map.getLayer(l)&&map.setPaintProperty(l,p,x),V=(l,x)=>map.getLayer(l)&&map.setLayoutProperty(l,'visibility',x?'visible':'none');
 for(const l of['satb','sat','satx'])V(l,!on&&!(l!=='satb'&&window.STREET?.veiled));
 for(const l of['dGrass','dPark','dPlay','dRiver','dWater','dBuild','dRail','dRim','dRoad','dRim2','dRoad2'])V(l,on&&!(l==='dBuild'&&S.b3d));
 P('space','background-color',on?c.land:'#05060a');
 if(on){for(const l of['dGrass','dPark','dPlay'])P(l,'fill-color',c.green);P('dRiver','line-color',c.water);P('dWater','fill-color',c.water);P('dBuild','fill-color',c.build);P('dBuild','fill-outline-color',c.edge);P('dRail','line-color',c.edge);
  for(const l of['dRim','dRim2'])P(l,'line-color',c.rim);for(const l of['dRoad','dRoad2'])P(l,'line-color',['match',['get','class'],['motorway','trunk'],c.fast,['primary','secondary','tertiary'],c.main,c.road])}
 const t=on?c.text:S.nv?'#dcffe2':'#fff',h=on?c.halo:'#000c';
 for(const l of['num','streets','places','poi','hazText']){P(l,'text-color',l==='poi'?on?c.poi:S.nv?'#dcffe2':'#ffe9b0':l==='hazText'&&!on?'#fff':t);P(l,'text-halo-color',h)}
 P('b3d','fill-extrusion-color',on?c.b3d:'#f4efe6');
 /* on white roads the route needs a dark edge, and it no longer has to let a photo show through */
 const light=on&&k==='day',z=(a,b)=>['interpolate',['linear'],['zoom'],17,1,18.5,on?a:b];
 P('rcase','line-color',light?'#17130a':S.nv?NEON():lum(COL.r)>.75?'#17130a':'#fff');P('rcase','line-opacity',1);P('rline','line-opacity',z(1,.9));P('accL','line-color',light?'#17130a':'#fff');
 /* the turn arrow is white on photos and dark on white roads */
 P('tcase','line-color',light?'#fff':'#17130a');P('tline','line-color',light?'#17130a':'#fff');P('thead','fill-color',light?'#17130a':'#fff');P('thead','fill-outline-color',light?'#fff':'#17130a');
 const n=S.look==='world'?'sat':S.look==='sat'?'map':'world';$('swap').dataset.k=n;$('swap').setAttribute('aria-label',{world:'Show the 3D world',sat:'Show satellite photos',map:'Show the simple map'}[n]);for(const b of $('looks').children){b.classList.toggle('on',b.dataset.k===S.look);b.setAttribute('aria-pressed',b.dataset.k===S.look)}}
