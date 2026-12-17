// Các mô hình nhỏ chạy độc lập với mã xv6.
const experiments=[
 box=>{
  box.innerHTML=`<h3>Điều gì xảy ra nếu phải đọc hai lần mới đủ một số?</h3><p>Thử thay dữ liệu và kéo thanh để đổi số byte mỗi lần đọc. Với chuỗi mẫu, thử kéo thanh về 1 byte. Mỗi lần đọc chỉ được một ký tự, nhưng kết quả cuối cùng có thay đổi không?</p>
  <label>Dữ liệu <input type="text" maxlength="60" value="0012,5x,000,15"></label>
  <label>Kích thước khối <input type="range" min="1" max="12" value="3"></label><output></output>`;
  const [data,size]=box.querySelectorAll("input");
  function draw(){
   let token="",rows=[],result=[];
   function flush(){
    if(/^\d+$/.test(token)){
     let r=0;
     for(const c of token)r=(10*r+Number(c))%6;
     if(!r||/[05]$/.test(token))result.push(token.replace(/^0+(?=\d)/,""));
    }
    token="";
   }
   const n=Number(size.value);
   for(let i=0;i<data.value.length;i+=n){
    const chunk=data.value.slice(i,i+n);
    for(const c of chunk)if(" -\r\t\n./,".includes(c))flush();else token+=c;
    rows.push("«"+chunk+"» → đang xét "+(token||"∅"));
   }
   flush();
   box.querySelector("output").textContent=n+" byte / lần đọc\n"+rows.join("\n")+"\nHết dữ liệu · kết quả theo thứ tự\n"+(result.join("\n")||"Không in số nào");
  }
  box.oninput=draw;draw();
 },
 box=>{
  box.innerHTML=`<h3>Khi nào cat mở được README?</h3><p>Giả sử cat đã chạy, chỉ xét một lần gọi open. Đổi đường dẫn và ngoại lệ để tìm trường hợp hai chuỗi trông gần giống nhưng có kết quả khác nhau.</p>
  <label><input type="checkbox" checked> Bật bit 15</label>
  <label>Ngoại lệ <select><option>-</option><option>README</option></select></label>
  <label>Tệp cần mở <select><option>README</option><option>./README</option><option>x</option></select></label><output></output>`;
  function draw(){
   const masked=box.querySelector("input").checked;
   const [except,path]=box.querySelectorAll("select");
   const match=except.value===path.value;
   box.querySelector("output").textContent="mask & 32768 = "+(masked?32768:0)+"\n"+(!masked?"Bit tắt":match?"Khớp ngoại lệ":"Không có ngoại lệ phù hợp")+" → "+(masked&&!match?"trả -1 ngay":"gọi sys_open, còn phụ thuộc hệ thống tệp");
  }
  box.oninput=draw;draw();
 },
 box=>{
  box.innerHTML=`<h3>Đọc bitmap của pgaccess</h3><p>Mỗi ô tương ứng với một trang mà chương trình đã truy cập. Chọn vài trang rồi gọi pgaccess hai lần liên tiếp. Vì sao lần thứ hai lại trả về 0?</p>
  ${Array.from({length:8},(_,i)=>`<label><input type="checkbox" ${i===1||i===2?"checked":""}> ${i}</label>`).join("")}
  <p><button>Gọi pgaccess</button></p><output>Chưa lấy mẫu</output>`;
  box.querySelector("button").onclick=()=>{
   let mask=0;
   box.querySelectorAll("input").forEach((x,i)=>{if(x.checked)mask|=1<<i;x.checked=false});
   box.querySelector("output").textContent="bit 7 → 0   "+mask.toString(2).padStart(8,"0")+" = 0x"+mask.toString(16).padStart(2,"0")+"\nĐã xóa A. Chỉ các lần chạm tiếp theo mới được ghi nhận.";
  };
 },
 box=>{
  box.innerHTML=`<h3>Ai ghi trước sau fork?</h3><p>Ban đầu cả cha và con đều đọc được số 7. Bấm “Con ghi” để tăng giá trị trong bộ nhớ của con lên 8. Cha còn đọc được 7 không? Bây giờ cho cha ghi và xem kernel có phải chép trang thêm lần nữa không.</p>
  <button>Cha ghi</button><button>Con ghi</button><button>Đặt lại</button><output></output>`;
  let pages;
  function show(note){
   const shared=pages[0].frame===pages[1].frame;
   box.querySelector("output").textContent=pages.map((p,i)=>(i?"Con":"Cha")+" → "+p.frame+" ["+p.value+"]  "+(p.cow?"COW, W=0":"W=1")).join("\n")+"\n"+(shared?"ref(A)=2 · 0 bản sao":"ref(A)=1, ref(B)=1 · 1 bản sao")+"\n"+note;
  }
  function reset(){
   pages=[0,1].map(()=>({frame:"A",value:7,cow:true}));
   show("Cùng đọc khung A.");
  }
  box.querySelectorAll("button").forEach((button,i)=>button.onclick=()=>{
   if(i===2)return reset();
   const p=pages[i];
   let note="Đã có W, ghi trực tiếp.";
   if(p.frame===pages[1-i].frame){
    p.frame="B";note="Fault → sao chép sang B → thử lại.";
   }else if(p.cow)note="Fault → khung riêng, bật W → thử lại.";
   p.cow=false;p.value=(p.value+1)%256;show(note);
  });
  reset();
 }
];
