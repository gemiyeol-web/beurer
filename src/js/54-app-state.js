
(function(){
const el=id=>document.getElementById(id), dialog=el('quoteSheet'),logo=el('quoteLogo'),msg=el('quoteMessage');
const original='',noteDefault="ㆍ본 견적은 대량 구매 시에만 적용되며, 발행일로부터 7일간 유효합니다.\nㆍ제품 상태 : 미사용 정품 새 제품\nㆍ보증 조건 : 보이러코리아 공식 A/S 보증 규정 동일 적용\nㆍ결제 조건 : 발주 금액 100% 선입금 확인 후 출고\nㆍ배송 조건 : 지정 물류센터 일괄 납품";
function read(k,f){try{return localStorage.getItem('beurer_quote_'+k)??f}catch{return f}}
function remember(k,v){try{localStorage.setItem('beurer_quote_'+k,v);msg.textContent='저장했습니다.'}catch{msg.textContent='저장 공간을 확인하세요.'}}
function items(){
 return supplyCartItems().map(p=>{
 const q=Number(poCart[p.id]),price=Number(getPoProductSupplyInfo(p,selectedPoVendor).price)||0, retail=Number(p.ecommercePrices?.consumer)||Number(p.ecommercePrices?.regular)||0;
 const net=Math.round(price/1.1),fmt=n=>n.toLocaleString('ko-KR');
 return [p.name,fmt(q),retail?fmt(retail):'—',fmt(net),fmt(price-net),fmt(price),fmt(price*q),retail>price?'할인율 '+Number(((1-price/retail)*100).toFixed(1))+'%':''];
 })
}
window.openSupplyPdf=()=>{
 const rows=items();if(!rows.length)return showToast('STEP 2에서 상품을 먼저 선택하세요.','warning');
 el('quoteDay').value=todayStr();el('quoteTo').value=selectedPoVendor||'';
 const savedNote=read('note',noteDefault);
el('quoteNote').value=savedNote==='1. 대금 결제일은 별도 협의합니다.\n2. 재고는 지정된 장소로 전체 재고 납품되며 무료배송 기준입니다.'?noteDefault:savedNote;
 el('quoteTotals').textContent=rows.length+'개 품목 · VAT 포함 '+rows.reduce((n,r)=>n+Number(r[6].replaceAll(',','')),0).toLocaleString()+'원';
 msg.textContent='수신인과 비고를 확인해 주세요.';const saved=read('company',original);if(saved)logo.src=saved;logo.hidden=!saved;el('quotePick').textContent=saved?'이미지 변경':'이미지 선택';
 dialog.showModal();dialog.querySelector('.qbody').scrollTop=0
};
el('quotePick').onclick=()=>el('quoteCompany').click();
el('quoteReset').onclick=()=>{el('quoteNote').value=noteDefault;msg.textContent='기본 문구를 불러왔습니다.'};
el('quoteRemember').onclick=()=>remember('note',el('quoteNote').value);
el('quoteCompany').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
 const img=await createImageBitmap(file), c=document.createElement('canvas');
 c.width=Math.min(1200,img.width);c.height=Math.round(c.width*img.height/img.width);
 if(c.height>c.width||c.height<c.width/4)throw Error();
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
 logo.src=c.toDataURL();logo.hidden=false;el('quotePick').textContent='이미지 변경';remember('company',logo.src)
 }catch{msg.textContent='가로형 회사 정보 표 이미지를 선택하세요.'}
};
function quotePages(rows){
 const c=document.createElement('canvas');c.width=2380;c.height=3368;
 const g=c.getContext('2d');g.scale(4,4);g.textAlign='center';g.textBaseline='middle';g.lineWidth=.62;
 const font=(s,b)=>g.font=(b?'bold ':'')+s+'px "Malgun Gothic",sans-serif';
 function line(x,y,w,h){g.beginPath();g.moveTo(x,y);g.lineTo(w,h);g.stroke()}
 function label(t,x,y,w,size=9,b=false){font(size,b);g.fillText(t,x,y,w)}
 function split(t,w,size,b){
 font(size,b);let lines=[];
 for(const p of t.split('\n')){
 let l='';for(const ch of p){if(g.measureText(l+ch).width>w){lines.push(l);l=''}l+=ch}lines.push(l)
 }return lines
 }
 const blocks=rows.map((r,i)=>{const parts=split(r[0],146,8,false);return {r,i,parts,h:Math.max(18,parts.length*11+5)}});
 const notes=split(el('quoteNote').value,480,10.5,true);
 if(notes.length>9)throw Error('비고가 9줄을 넘습니다. 내용을 줄여 주세요.');
 const pages=[];let batch=[],used=0;
 for(const block of blocks){if(block.h>218)throw Error('상품명이 너무 깁니다.');if(used+block.h>218){pages.push(batch);batch=[];used=0}batch.push(block);used+=block.h}pages.push(batch);
 const X=[34,54,188,217,268,318,364,419,481,552];
 return pages.map((page,idx)=>{
 g.fillStyle='white';g.fillRect(0,0,595,842);
 g.fillStyle='#dadada';g.fillRect(34,72,518,26);g.fillRect(34,300,518,31);g.fillStyle='black';g.strokeRect(34,72,518,26);
 label('견      적      서',293,85,200,13);
 g.drawImage(logo,266.75,119.25,286.75,132);
 const [y,m,d]=el('quoteDay').value.split('-');label(y+'년 '+m+'월 '+d+'일',121,130,130);line(54,143,188,143);
 const to=split(el('quoteTo').value.trim(),131,9,false);to.forEach((t,i)=>label(t,121,216-(to.length-i-1)*13,131));line(54,227,188,227);
 label('아래와 같이 상품에 대하여 견적 드립니다.',139,279,207,11);
 g.strokeRect(34,300,518,400);
 X.slice(1,-1).forEach((x,i)=>line(x,x===318||x===364?316:300,x,i===0?700:549));
 line(268,316,419,316);line(34,331,552,331);line(34,549,552,549);
 label('공급가',343,308,142,9,true);
 ['NO','품          명','수량','소비자가격','공급가','VAT','합계','총공급가','비    고'].forEach((v,i)=>label(v,(X[i]+X[i+1])/2,i>=4&&i<=6?323:i===7?309:316,X[i+1]-X[i]-4,8.5,true));
 label('(VAT포함)',450,322,57,8.5,true);
 let top=331;
 for(const {r,i,h,parts} of page){
 const cy=top+h/2;
 label(String(i+1),44,cy,17,8);
 parts.forEach((p,j)=>label(p,121,cy+(j-(parts.length-1)/2)*11,129,8));
 for(let j=1;j<8;j++)label((j>=3&&j<=6?'₩ ':'')+r[j],(X[j+1]+X[j+2])/2,cy,X[j+2]-X[j+1]-4,8.5);
 top+=h;if(top<544)line(34,top,552,top)
 }
 while(top+27<549){top+=18;line(34,top,552,top)}
 label('비',44,605,18);label('고',44,645,18);
 g.textAlign='left';notes.forEach((v,i)=>label(v,60,625+(i-(notes.length-1)/2)*15,480,10.5,true));g.textAlign='center';
 if(pages.length>1)label((idx+1)+' / '+pages.length,293,722,100);
 return Uint8Array.from(atob(c.toDataURL('image/jpeg',.96).split(',')[1]),ch=>ch.charCodeAt(0))
 })
}
// A4 한 면당 하나의 로컬 캔버스 이미지. 오프라인에서도 한글 글꼴과 직인을 유지한다.
function pdfBlob(images){
 const chunks=[], offsets=[0];let pos=0;
 function add(b){if(typeof b==='string')b=new TextEncoder().encode(b);chunks.push(b);pos+=b.length}
 function obj(id,body,data){offsets[id]=pos;add(id+' 0 obj\n'+body);if(data){add('\nstream\n');add(data);add('\nendstream')}add('\nendobj\n')}
 add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 images.forEach((img,i)=>{
 const n=3+3*i,op='q 595 0 0 842 0 0 cm /Im Do Q';
 obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');
 obj(n+1,'<< /Type /XObject /Subtype /Image /Width 2380 /Height 3368 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>',img);
 obj(n+2,'<< /Length '+op.length+' >>',op)
 });
 const start=pos;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');offsets.slice(1).forEach(x=>add(String(x).padStart(10,'0')+' 00000 n \n'));
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'})
}
el('quoteForm').onsubmit=async e=>{
 e.preventDefault();
 if(logo.hidden){msg.textContent='회사 정보 이미지를 먼저 등록하세요.';return}
 if(!el('quoteTo').value.trim()){msg.textContent='받는 분을 입력하세요.';return}
 try{
 await logo.decode();const rows=items();if(!rows.length)throw Error('상품을 선택하세요.');
 const blob=pdfBlob(quotePages(rows)),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='보이러_견적서_'+el('quoteTo').value.replace(/[\\/:*?"<>|]/g,'_')+'_'+el('quoteDay').value+'.pdf';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);dialog.close()
 }catch(err){msg.textContent=err.message}
};
})();
