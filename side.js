/* Which side of the road is the destination on, for the way the car arrives? 'left', 'right' or null when it isn't clear. */
function destSide(route,pin,roads,G){if(!route||!pin||route.len<60)return null;
 let b=null;for(let d=Math.max(0,route.len-90);d<=route.len;d+=2){const q=G.at(d,route),m=G.dist(q.q,pin);if(!b||m<b.m-.01)b={d,m,...q}}
 /* a pin on the road, or far behind other lots, says nothing about the side */
 if(b.m<9||b.m>70)return null;
 /* still turning at the end: left and right would be of the wrong street */
 const h=G.at(route.len-3,route).h;for(let d=route.len-36;d<route.len;d+=6)if(Math.abs(G.adiff(G.at(d,route).h,h))>30)return null;
 const a=G.adiff(h,G.brg(b.q,pin));if(Math.abs(a)<55||Math.abs(a)>125)return null;
 /* another street between the car and the pin: it probably faces that one */
 const X=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),from=G.move(b.q,G.brg(b.q,pin),7);
 for(const r of roads){if(pin[0]<r.box[0]-.001||pin[0]>r.box[2]+.001||pin[1]<r.box[1]-.001||pin[1]>r.box[3]+.001)continue;
  for(let i=0;i<r.g.length-1;i++){const u=r.g[i],v=r.g[i+1];if(X(from,pin,u)*X(from,pin,v)<0&&X(u,v,from)*X(u,v,pin)<0){let t=Math.abs(G.adiff(h,G.brg(u,v)));t=Math.min(t,180-t);
   /* the other half of a divided road is fine */
   if(t<20&&G.segNear(b.q,u,v).d<26)continue;return null}}}
 return a>0?'right':'left'}
if(typeof module!=='undefined')module.exports=destSide;
