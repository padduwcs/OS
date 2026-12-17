const main = document.querySelector("main");
const keys = ["start","lab1","lab2","lab3","lab4","review"];
const topics = labs.flatMap((l,i)=>l.topics.map((t,j)=>({t,i,j,id:"os-lab-"+i+"-"+j})));
const done = new Set();
try { for (const {id} of topics) if(localStorage.getItem(id)==="yes") done.add(id); } catch {}
function progress(){
  document.querySelector("#score").textContent = done.size+" / "+topics.length+" mục đã ôn";
}
const escapeCode = s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const pre = s=>"<pre>"+escapeCode(s)+"</pre>";
const flow = (items,k)=>'<div class="flow">'+items.map((s,i)=>'<span class="cell '+(i===k?"active":"")+'">'+s+'</span>').join(' → ')+'</div>';
const go = (i,s)=>'<a class="go" href="#'+keys[i]+'">'+s+' →</a>';
const question = ([,,,,q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>';
function home(){
  return `<small>Phòng thực hành / 04 lab</small><h1>Một lệnh, bốn góc nhìn</h1>
  <p class="lead">Hãy bắt đầu với một thư mục có hai tệp cùng tên. Bạn muốn tìm cả hai và chỉ in những dòng chứa hello. Một lệnh ngắn sẽ đưa ta từ cách shell chạy chương trình đến cách CPU bảo vệ bộ nhớ.</p>
  ${pre("find . b -exec grep hello")}
  ${flow(["find duyệt cây","grep gọi open","dịch địa chỉ","fork chia sẻ trang"])}
  <p>Đây là bốn góc nhìn. Theo thời gian, find phải fork trước khi con chạy grep. Ta để cơ chế bộ nhớ của fork đến cuối vì cần hiểu bảng trang trước.</p>
  <h2>Chuẩn bị lần đầu</h2>
  <div class="box"><b>Phân biệt hai cửa sổ lệnh</b>
  <p>Trên Windows, dùng Linux hoặc WSL có Git, Make, trình biên dịch RISC-V và QEMU. Mở thư mục có Makefile của đúng lab. Ví dụ với Lab 2 trên WSL, chạy từng dòng sau.</p>
  ${pre("cd /mnt/d/HK1_2627/OS/Lab2/OS-Project-XV6\ngit branch --show-current\nmake qemu")}
  <p>Khi thấy <code>init: starting sh</code> và dấu $, bạn đang ở shell xv6. Thử <code>ls</code>. Gõ lệnh trong mục Chạy thử tại đây. Để thoát QEMU, nhấn Ctrl+A rồi X. Quay về Linux để chạy <code>make grade</code> nếu có mục tiêu này.</p>
  <p>Trang web mô phỏng bằng dữ liệu mẫu. Chạy mã thật trong QEMU để đối chiếu. Đường dẫn bên dưới tính từ thư mục OS. Các đoạn trích ngắn và mô hình minh họa đi kèm tên hàm để bạn mở cả ngữ cảnh.</p></div>
  <h2>Ôn trong sáu buổi</h2><p>Mỗi buổi đầu dành 10 phút dự đoán, 20 phút lần theo mã, 15 phút chạy một ca đúng và một ca biên, 5 phút giải thích khi đã đóng tài liệu. Nếu mới học C, chia mỗi buổi thành hai lượt, bắt đầu bằng việc vẽ lại con trỏ và mảng.</p>
  ${labs.map((l,i)=>`<article><small>Buổi 0${i+1} · ${l.topics.length} mục</small><h3><a href="#lab${i+1}">${l.title}</a></h3><p>${l.intro}</p></article>`).join("")}
  <p><b>Buổi 5</b> · Vẽ lại toàn bộ đường đi của lệnh đầu trang từ trí nhớ. Chọn hai hàm khó nhất, tự viết giả mã rồi mở bản cũ kiểm tra từng nhánh lỗi.</p>
  <p><b>Buổi 6</b> · Sau 48 giờ, bốc câu hỏi và nói trong 60–90 giây. Một tuần sau thử lại các câu từng bí. Chỉ đánh dấu khi tự nêu được cơ chế, vị trí mã và một phép thử.</p>${go(1,"Vào Lab 1")}`;
}
function hostCommands(i){
 const root="/mnt/d/HK1_2627/OS/Lab"+(i+1);
 const targets=[["util"],["syscall"],["pgtbl"],["traps","cow"]][i];
 return `<details><summary>Tạo bản chạy riêng trong Ubuntu / WSL</summary>
 <p>Chạy trong terminal Linux có Python 3, Git, Make, bộ công cụ RISC-V và QEMU. Mỗi khối tạo thư mục tạm mới. Lab 1 dùng tệp nộp, các lab sau dùng phiên bản đã commit của nhánh được ghi bên dưới. Thay đổi chưa commit sẽ không có trong bản sao.</p>
 ${targets.map(branch=>{
   const source=i===0
    ? 'python3 -m zipfile -e '+root+'/24120093_24120500/24120093_24120500/lab.zip "$work"'
    : 'git -C '+root+'/OS-Project-XV6 archive '+branch+' | tar -xf - -C "$work"';
   return '<b>'+branch+'</b>'+pre('work=$(mktemp -d)\n'+source+'\ncd "$work" && make qemu');
 }).join("")}
 <p>Đợi dòng <code>init: starting sh</code> rồi gõ các lệnh xv6 bên dưới. Nhấn Ctrl+A, thả ra rồi nhấn X để quay về Linux. Nếu cần xem mã đã biên dịch, chạy <code>pwd</code> tại đây để biết đường dẫn bản sao.</p></details>`;
}
function lesson(i){
 const l=labs[i],g=guides[i];
 const jump=(id,text)=>`<a href="#lab${i+1}/${id}">${text}</a>`;
 return `<small>Thực hành / Lab 0${i+1}</small><h1>${l.title}</h1><p class="lead">${l.intro}</p>
 <div class="toc" id="contents"><b>Ôn theo mục</b>
 ${jump("intro","Nền tảng")}${jump("steps","Mô phỏng")}${jump("experiment","Thử dữ liệu")}
 ${l.topics.map(([title],j)=>jump("part"+j,title.split(" · ")[0]==="Tự làm"?title.split(" · ")[1]:title.split(" · ")[0])).join("")}
 ${jump("run","Chạy QEMU")}${jump("cases","Tự kiểm")}</div>
 <h2 id="intro">Trước khi đọc mã</h2><p>${g.start}</p><p>${g.terms}</p>
 <dl>${g.diagram.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
 <h2>Mở mã từ đâu?</h2><code class="path">${l.root}</code>${flow(l.map.split(" → "))}<p>${l.guide}</p>
 <p><b>Tự lần theo mã</b> · ${g.task}</p>
 <section class="box sim" id="steps"><small>Mô phỏng từng bước</small><h3>${l.trace[0]}</h3><div id="scene" aria-live="polite"></div>
 <button id="prev">← Trước</button> <button id="next">Bước tiếp →</button></section>
 <section class="box" id="experiment"></section>
 <h2>Đọc mã và tự kiểm</h2>
 ${topics.filter(x=>x.i===i).map(({t,j,id})=>`<article id="part${j}"><small>0${i+1} / 0${j+1}</small>　${jump("contents","↑ Mục lục")}<h3>${t[0]}</h3><code class="path">${t[1]}</code><p>${t[2]}</p>${pre(t[3])}<p><b>Thử ngay</b> · ${t[4]}</p>${question(t)}
 <label><input type="checkbox" value="${id}" ${done.has(id)?"checked":""}> Tôi giải thích được và biết cách kiểm tra</label></article>`).join("")}
 <h2 id="run">Chạy thử trong xv6</h2>${hostCommands(i)}
 <p>Gõ từng dòng sau ở dấu $ của xv6. ${i===3?"Thoát QEMU của traps trước khi khởi động bản cow.":""}</p>
 ${i===3?"<b>Nhánh traps</b>"+pre("bttest\nalarmtest")+"<b>Nhánh cow</b>"+pre("cowtest\nusertests -q"):pre(l.run)}
 <details><summary>Đối chiếu với lần chạy QEMU trên bản sao</summary>${pre(g.evidence)}<p>${g.explain}</p><p>${l.check}</p></details>
 <h2 id="cases">Nếu thay một điều kiện thì sao?</h2>
 ${g.cases.map(([q,answers],j)=>`<div class="box quiz" data-index="${j}"><h3>${q}</h3>${answers.map((a,k)=>`<button value="${k}">${a}</button>`).join("")}<p role="status"></p></div>`).join("")}
 <article><small>Đóng mã nguồn · Tự trình bày</small><h3>${g.rebuild[0]}</h3><p>${g.rebuild[1]}</p><details><summary>Kiểm tra lập luận</summary><p>${g.rebuild[2]}</p></details></article>
 ${jump("contents","↑ Trở lại mục lục")}
 <p class="lead">${l.next}</p>${go(i+2,i===3?"Luyện vấn đáp":"Sang Lab "+(i+2))}`;
}
function review(){
 return `<small>Ôn không nhìn tài liệu</small><h1>Đến lượt bạn giải thích</h1>
 <p>Với mỗi câu, nêu điều kiện ban đầu, hàm quyết định kết quả và một ví dụ nếu thay đổi điều kiện. Nói xong hãy mở gợi ý.</p>
 <button id="pick">Bốc câu hỏi</button><div id="card" aria-live="polite"></div>
 <h2>Câu hỏi nối bốn lab</h2>
 ${question([,,,,"find tạo con rồi chạy grep. Phần nào được giữ, phần nào thay đổi?","fork tạo PID mới và bảng trang riêng. Trong bản cow, nhiều khung được chia sẻ ban đầu. exec giữ PID con nhưng thay ảnh chương trình. Trong bản syscall, chính sách sandbox theo tiến trình vẫn còn. Đây là so sánh các nhánh học riêng."])}
 ${question([,,,,"read(fd, buf, n) có thể liên quan COW dù user chưa ghi buf không?","Có. fd là đầu vào của tiện ích. ecall đưa yêu cầu vào kernel. buf là VA cần dịch qua bảng trang. Khi copyout trả dữ liệu vào buf của con, phải đảm bảo không sửa khung đang được chia sẻ với cha."])}
 ${question([,,,,"Cùng vào usertrap, vì sao epc có ba cách xử lý?","ecall đã được phục vụ nên đi tiếp. Timer cần giữ điểm bị ngắt để quay lại sau handler. Lệnh ghi COW chưa xong nên sau khi sửa ánh xạ phải chạy lại."])}
 <h2>Ngân hàng câu hỏi</h2>${labs.map((l,i)=>`<h3><a href="#lab${i+1}">Lab ${i+1} · ${l.title}</a></h3>${l.topics.map(question).join("")}`).join("")}`;
}
let current;
function render(){
 const [key,part]=location.hash.slice(1).split("/");
 let n=keys.indexOf(key);
 if(n<0)n=0;
 function move(){
  const el=part && document.getElementById(part);
  if(el && main.contains(el)){
   el.tabIndex=-1;
   el.focus({preventScroll:true});
   el.scrollIntoView();
  }else{
   main.focus({preventScroll:true});
   window.scrollTo(0,0);
  }
 }
 if(current===n){move();return;}
 current=n;
 document.querySelectorAll("nav a").forEach((a,i)=>i===n?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 main.innerHTML=n===0?home():n===5?review():lesson(n-1);
 document.title=(n>0&&n<5?"Lab "+n+" · ":"")+main.querySelector("h1").textContent+" | xv6";
 if(n===5){
  let deck=[];
  document.querySelector("#pick").onclick=()=>{
   if(!deck.length)deck=topics.slice();
   const {t,i}=deck.splice(Math.floor(Math.random()*deck.length),1)[0];
   document.querySelector("#card").innerHTML=`<article><small>Lab ${i+1} · còn ${deck.length} câu</small><h3>${t[5]}</h3><details><summary>Xem gợi ý</summary><p>${t[6]}</p><code>${t[1]}</code><p><a href="#lab${i+1}/part${labs[i].topics.indexOf(t)}">Đọc lại đúng mục này →</a></p></details></article>`;
  };
 }else if(n){
  let k=0;
  const [,names,notes]=labs[n-1].trace;
  experiments[n-1](document.querySelector("#experiment"));
  main.querySelectorAll(".quiz").forEach(box=>{
   const [,,correct,reason]=guides[n-1].cases[box.dataset.index];
   box.onclick=({target})=>{
    if(target.tagName!=="BUTTON")return;
    const ok=Number(target.value)===correct;
    box.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b===target));
    box.querySelector("p").textContent=(ok?"Đúng. ":"Chưa đúng. ")+reason;
   };
  });
  const prev=document.querySelector("#prev"),next=document.querySelector("#next");
  function step(){
   document.querySelector("#scene").innerHTML=flow(names,k)+"<p><b>"+(k+1)+" / "+names.length+"</b> · "+notes[k]+"</p>";
   prev.disabled=!k;
   next.textContent=k===names.length-1?"Xem lại ↻":"Bước tiếp →";
  }
  prev.onclick=()=>{k--;step()};
  next.onclick=()=>{k=(k+1)%names.length;step()};
  step();
 }
 move();
}
main.onchange=({target:t})=>{
 if(t.type!=="checkbox" || !t.closest("article"))return;
 if(t.checked)done.add(t.value);else done.delete(t.value);
 try{localStorage.setItem(t.value,t.checked?"yes":"no")}catch{}
 progress();
};
window.addEventListener("hashchange",render);
progress();
render();
