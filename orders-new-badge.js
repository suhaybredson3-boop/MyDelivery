/* MY DELIVERY - "NEW" badge for the Orders button.
   The 7-day period starts the first time the Orders button is actually
   visible to the user, is stored once in localStorage and is never restarted.
   Elements: any <span data-orders-new> placed inside the Orders link. */
(function(){
 "use strict";
 var KEY="myDeliveryOrdersNewFirstShown";
 var DAYS=7;
 var DAY_MS=86400000;

 function read(){
  try{return localStorage.getItem(KEY)}catch(e){return null}
 }
 function write(value){
  try{localStorage.setItem(KEY,value);return read()===value}catch(e){return false}
 }

 /* true = badge may be shown now */
 function badgeAllowed(){
  var stored=read();
  var now=Date.now();
  if(!stored){
   /* first display: remember it. If storage is unavailable show nothing,
      otherwise the badge could stay forever. */
   return write(String(now));
  }
  var first=Number(stored);
  if(!Number.isFinite(first)||first<=0)return false;
  var age=now-first;
  /* a date in the future (clock changed) is treated as expired */
  if(age<0)return false;
  return age<DAYS*DAY_MS;
 }

 function isRendered(link){
  if(!link)return false;
  if(link.classList.contains("hidden"))return false;
  return link.getClientRects().length>0;
 }

 function update(){
  var badges=document.querySelectorAll("[data-orders-new]");
  if(!badges.length)return;
  var visibleLinks=[];
  var all=[];
  badges.forEach(function(b){
   var link=b.closest("a");
   all.push({badge:b,link:link});
   if(isRendered(link))visibleLinks.push(link);
  });
  /* start the 7 days only when a button is really on screen */
  var show=visibleLinks.length>0?badgeAllowed():(read()?badgeAllowed():false);
  all.forEach(function(item){
   item.badge.classList.toggle("hidden",!(show&&isRendered(item.link)));
  });
 }

 function start(){
  update();
  var obs=new MutationObserver(update);
  document.querySelectorAll("[data-orders-new]").forEach(function(b){
   var link=b.closest("a");
   if(link)obs.observe(link,{attributes:true,attributeFilter:["class","style"]});
  });
  window.addEventListener("resize",update);
  setTimeout(update,1500);
 }

 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);
 else start();
})();
