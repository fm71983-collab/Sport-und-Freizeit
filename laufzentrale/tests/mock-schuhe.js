(function(){const st=window.__store;const pad=n=>String(n).padStart(2,"0");const d=new Date();d.setDate(d.getDate()-80);const since=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
st.shoes={s1:{name:"Pegasus blau",brand:"Nike",model:"Pegasus 41",role:"daily",since,startKm:420,price:140,status:"active"},
s2:{name:"Novablast",brand:"Asics",model:"Novablast 5",role:"daily",since,startKm:120,price:150,status:"active"},
s3:{name:"Endorphin Speed",brand:"Saucony",model:"Endorphin Speed 4",role:"tempo",since,startKm:200,price:170,status:"active"},
s4:{name:"Vaporfly",brand:"Nike",model:"Vaporfly 3",role:"race",carbon:true,raceUse:"race",since,startKm:310,price:260,status:"active"},
s5:{name:"Pegasus alt",brand:"Nike",model:"Pegasus 41",role:"daily",since:"2025-01-01",startKm:650,status:"retired",retiredAt:since,rating:4}};
st.shoeRuns={}; st.shoeDays={};})();
