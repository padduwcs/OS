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
  return `<small>Hệ điều hành · xv6</small><h1>Thực hành Lab 1–4</h1>
  <p class="lead">Giả sử bạn có hai tệp cùng tên <code>b</code>, một tệp nằm trong thư mục <code>a</code>, tệp kia nằm trong <code>c</code>. Bạn nhớ có lần mình viết chữ <code>hello</code> vào một trong hai tệp, nhưng quên mất là tệp nào.</p>
  ${pre("$ find . b -exec grep hello\nhello")}
  <p>Lệnh chạy được, nhưng nhìn kết quả thì vẫn chưa biết chữ <code>hello</code> nằm ở đâu. Vì sao?</p>
  <details><summary>Xem thử find đã gọi grep thế nào</summary>
  <p>Mỗi lần gặp một tệp tên <code>b</code>, <code>find</code> lại chạy <code>grep</code> với đúng một đường dẫn. Nếu tệp đầu chứa <code>hello</code> còn tệp sau chứa <code>bye</code>, chạy riêng từng lệnh sẽ thấy ngay chuyện gì xảy ra.</p>
  ${pre("$ grep hello ./a/b\nhello\n$ grep hello ./c/b\n$")}
  <p>Trong xv6, <code>grep</code> chỉ in dòng khớp. Lúc chạy cả hai lượt, bạn vẫn chỉ thấy một dòng. Muốn biết đường dẫn, bạn có thể chạy <code>find . b</code> trước rồi kiểm tra từng tệp như trên.</p></details>
  <p>Lab 1 giải thích cách <code>find</code> chạy được hai lượt <code>grep</code>. Đến Lab 2 và 3, ta sẽ xem chuyện gì xảy ra khi <code>grep</code> nhờ hệ điều hành mở tệp và đọc dữ liệu vào bộ nhớ. Lab 4 quay lại thời điểm <code>find</code> vừa tạo tiến trình con. Liệu lúc ấy có cần chép toàn bộ bộ nhớ của cha cho con?</p>
  <details><summary>Lần đầu chạy xv6 trên Windows</summary>
  <p>Máy cần có WSL với Git, Make, trình biên dịch RISC-V và QEMU. Ví dụ, để chạy Lab 2 trong Ubuntu, mở terminal và gõ lần lượt các lệnh sau.</p>
  ${pre("cd /mnt/d/HK1_2627/OS/Lab2/OS-Project-XV6\ngit branch --show-current\nmake qemu")}
  <p>Dòng thứ hai cho biết bạn đang ở nhánh nào. Với Lab 2, kết quả cần là <code>syscall</code>. Nếu đang ở nhánh khác, mở mục <b>Chạy QEMU</b> trong bài để tạo bản riêng.</p>
  <p>Khi thấy <code>init: starting sh</code> và dấu <code>$</code>, bạn đã vào xv6. Gõ <code>ls</code> để xem các chương trình có sẵn. Để về lại Ubuntu, nhấn Ctrl+A, thả ra rồi nhấn X.</p>
  <p>Các ví dụ tương tác trên web dùng dữ liệu mẫu. Muốn xem chính chương trình của mình in ra gì, bạn chạy lệnh trong xv6. Đường dẫn đến mã nguồn trong bài tính từ thư mục OS.</p></details>
  <h2>Chọn bài để ôn</h2>
  ${labs.map((l,i)=>`<article><small>Lab ${i+1}</small><h3><a href="#lab${i+1}">${l.title}</a></h3><p>${l.intro}</p></article>`).join("")}
  <h2>Nếu còn sáu buổi trước khi vấn đáp</h2>
  <p>Bốn buổi đầu, mỗi buổi ôn một lab. Với bài đã từng làm, thử đoán kết quả trước khi mở code. Chẳng hạn, nếu bỏ <code>wait</code> thì <code>find</code> còn tìm được tệp thứ hai không? Chỗ nào bạn chưa giải thích được thì mở đúng hàm đó ra đọc.</p>
  <p>Buổi thứ năm, tự vẽ lại những gì xảy ra từ lúc gõ lệnh đầu trang đến khi thấy chữ <code>hello</code>. Buổi cuối, vào <a href="#review">phần vấn đáp</a>, thử trả lời thành tiếng rồi mới xem gợi ý. Nếu nhớ tên hàm nhưng chưa kể được nó làm gì, lấy một ví dụ có số liệu cụ thể rồi thử lại.</p>${go(1,"Bắt đầu với Lab 1")}`;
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
 <div class="toc" id="contents"><b>Trong bài này</b>
 ${jump("intro","Nền tảng")}${jump("steps","Mô phỏng")}${jump("experiment","Thử trên web")}
 ${l.topics.map(([title],j)=>jump("part"+j,title.split(" · ")[0]==="Tự làm"?title.split(" · ")[1]:title.split(" · ")[0])).join("")}
 ${jump("run","Chạy QEMU")}${jump("cases","Câu hỏi")}</div>
 <h2 id="intro">Trước khi đọc mã</h2><p>${g.start}</p><p>${g.terms}</p>
 <dl>${g.diagram.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
 <h2>Nên đọc file nào trước?</h2><code class="path">${l.root}</code>${flow(l.map.split(" → "))}<p>${l.guide}</p>
 <p>${g.task}</p>
 <section class="box sim" id="steps"><small>Mô phỏng từng bước</small><h3>${l.trace[0]}</h3><div id="scene" aria-live="polite"></div>
 <button id="prev">← Trước</button> <button id="next">Bước tiếp →</button></section>
 <section class="box" id="experiment"></section>
 <h2>Đọc từng phần trong code</h2>
 ${topics.filter(x=>x.i===i).map(({t,j,id})=>`<article id="part${j}"><small>0${i+1} / 0${j+1}</small>　${jump("contents","↑ Mục lục")}<h3>${t[0]}</h3><code class="path">${t[1]}</code><p>${t[2]}</p>${pre(t[3])}<p>${t[4]}</p>${question(t)}
 <label><input type="checkbox" value="${id}" ${done.has(id)?"checked":""}> Đã ôn phần này</label></article>`).join("")}
 <h2 id="run">Chạy thử trong xv6</h2>${hostCommands(i)}
 <p>Gõ từng dòng sau ở dấu $ của xv6. ${i===3?"Thoát QEMU của traps trước khi khởi động bản cow.":""}</p>
 ${i===3?"<b>Nhánh traps</b>"+pre("bttest\nalarmtest")+"<b>Nhánh cow</b>"+pre("cowtest\nusertests -q"):pre(l.run)}
 <details><summary>Xem kết quả chạy trên QEMU</summary>${pre(g.evidence)}<p>${g.explain}</p><p>${l.check}</p></details>
 <h2 id="cases">Câu hỏi ôn tập</h2>
 ${g.cases.map(([q,answers],j)=>`<div class="box quiz" data-index="${j}"><h3>${q}</h3>${answers.map((a,k)=>`<button value="${k}">${a}</button>`).join("")}<p role="status"></p></div>`).join("")}
 <article><small>Luyện vấn đáp</small><h3>${g.rebuild[0]}</h3><p>${g.rebuild[1]}</p><details><summary>Gợi ý trả lời</summary><p>${g.rebuild[2]}</p></details></article>
 ${jump("contents","↑ Trở lại mục lục")}
 <p class="lead">${l.next}</p>${go(i+2,i===3?"Luyện vấn đáp":"Sang Lab "+(i+2))}`;
}
function review(){
 return `<small>Lab 1–4</small><h1>Luyện vấn đáp</h1>
 <p>Thử trả lời như khi thầy cô hỏi trực tiếp. Nếu câu trả lời chỉ có tên hàm, bạn có thể nói thêm một câu về dữ liệu mà hàm đó đọc hoặc thay đổi.</p>
 <button id="pick">Bốc câu hỏi</button><div id="card" aria-live="polite"></div>
 <h2>Câu hỏi tổng hợp</h2>
 ${question([,,,,"find tạo con rồi chạy grep. Phần nào được giữ, phần nào thay đổi?","fork tạo PID mới và bảng trang riêng. Trong bản cow, nhiều khung được chia sẻ ban đầu. exec giữ PID con nhưng thay ảnh chương trình. Trong bản syscall, chính sách sandbox theo tiến trình vẫn còn. Đây là so sánh các nhánh học riêng."])}
 ${question([,,,,"read(fd, buf, n) có thể liên quan COW dù user chưa ghi buf không?","Có. fd là đầu vào của tiện ích. ecall đưa yêu cầu vào kernel. buf là VA cần dịch qua bảng trang. Khi copyout trả dữ liệu vào buf của con, phải đảm bảo không sửa khung đang được chia sẻ với cha."])}
 ${question([,,,,"Cùng vào usertrap, vì sao epc có ba cách xử lý?","ecall đã được phục vụ nên đi tiếp. Timer cần giữ điểm bị ngắt để quay lại sau handler. Lệnh ghi COW chưa xong nên sau khi sửa ánh xạ phải chạy lại."])}
 <h2>Ôn theo từng lab</h2>${labs.map((l,i)=>`<h3><a href="#lab${i+1}">Lab ${i+1} · ${l.title}</a></h3>${l.topics.map(question).join("")}`).join("")}`;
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
