const fs=require('fs');
let W=JSON.parse(fs.readFileSync('words.json','utf8'));
const rep=(seq,out)=>{ // replace consecutive tokens seq by out tokens, timing split by chars
  for(let i=0;i+seq.length<=W.length;i++){
    if(seq.every((s,k)=>W[i+k].w===s)){
      const s0=W[i].s,e0=W[i+seq.length-1].e,tot=out.reduce((n,o)=>n+[...o].length,0);let t=s0;const ins=[];
      for(const o of out){const d=(e0-s0)*[...o].length/tot;ins.push({w:o,s:+t.toFixed(3),e:+(t+d).toFixed(3)});t+=d;}
      W.splice(i,seq.length,...ins);i+=ins.length-1;
    }
  }
};
rep(['ชี','วิ','ตก','ลุ่ม'],['ชีวิต','กลุ่ม']);
rep(['เนี่','ยมัน'],['เนี่ย','มัน']);rep(['ไอซ์เนี่','ยก','รอง'],['ไอซ์','เนี่ย','ลอง']);
rep(['เช็','กนั้','นมี'],['เซ็กส์','นั้น','มี']);rep(['ใจณ'],['ใจ']);
rep(['การเต','รี','ยม'],['การเตรียม']);rep(['เฉ','พาะ'],['เฉพาะ']);rep(['ระ','มัด'],['ระมัด']);rep(['ดัง','นั้น'],['ดังนั้น']);
rep(['อี','ชีวี'],['เอชไอวี']);rep(['มิ','ก'],['อีก']);rep(['ตาม','อักเสบ'],['ตับ','อักเสบ']);rep(['ขีด'],['ฉีด']);
rep(['เช็ค'],['เซ็กส์']);rep(['เช็ก'],['เซ็กส์']);
// merge 'ส์' into previous word
for(let i=1;i<W.length;i++) if(W[i].w==='ส์'){W[i-1].w+='ส์';W[i-1].e=W[i].e;W.splice(i,1);i--;}
// drop fillers
const drop=new Set(['เอ่อ','อ่า','ณ','ซี','รีส์','อ่า']);W=W.filter(w=>!drop.has(w.w));
fs.writeFileSync('words.json',JSON.stringify(W));
console.log('words',W.length);
const q=['เซ็กส์','ฉีด','เบรค','วิเคราะห์','ยับยั้ง','ระมัดระวัง','ขาด','คอน','เข็ม','ปาร์ตี้','ปนเป','จำเป็น','นาน','ตั้งใจ','นิสัย','รับ','ข้าราชการ','ออฟฟิศ','สุขภาพ','หยุด','ประสบ','รางวัล','เต็ม','ลองใน','เก้า','สอง','เดือน','สัปดาห์','สแตนด์','กระตุ้น','ทำลาย','อักเสบ','รักษา','ยา','จิตวิทยา','บำบัด','เลิก','ใหม่','พอดี','ปรึกษา','ทัก','เสี่ยง','ติด','ไอซ์'];
for(const a of q) console.log(a,W.filter(w=>w.w===a).map(w=>w.s.toFixed(1)).join(' '));
