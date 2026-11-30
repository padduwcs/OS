/* Buổi 6. Mỗi tình huống tính sẵn các trạng thái độc lập để có thể lùi và làm lại. */
(() => {
  const copy = (value) => structuredClone(value);
  const stats = (items) => `<dl class="sim-state">${items.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const table = (caption, heads, rows) => `<div class="tbl-wrap b6-table-wrap"><table class="tbl"><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, ...cells]) => `<tr><th scope="row">${h}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const strip = (blocks, selected = [], read = [], links = null) => `<ol class="b6-block-strip" aria-label="Các khối trên thiết bị">${blocks.map((id) => `<li class="${selected.includes(id) ? 'b6-now ' : ''}${read.includes(id) ? 'b6-read' : ''}"><small>khối</small><b>${id}</b>${links ? `<span class="b6-next-link">→ ${read.includes(id) ? links.get(id) : '?'}</span>` : ''}<span>${read.includes(id) ? 'đã đọc' : 'chưa đọc'}</span></li>`).join('')}</ol>`;
  const record = (frames, state, title, note) => frames.push({ ...copy(state), title, note });

  function openTrace(scenario) {
    const frames = [];
    const s = { phase: 'start', an: null, binh: null, opened: [], metadata: false, cache: false, reads: 0, last: 'Chưa có yêu cầu' };
    const add = (title, note) => record(frames, s, title, note);
    add('Chưa mở báo cáo', 'Hai bảng tiến trình rỗng. Tên trên thư mục vẫn tồn tại dù không ai mở tệp.');
    s.phase = 'lookup'; s.metadata = true; s.last = 'Tên → inode 42';
    add('Phân giải tên và xét quyền', 'Kernel tìm inode 42 qua đường dẫn, kiểm tra quyền đọc và chuẩn bị metadata dùng chung trên RAM.');
    s.phase = 'open'; s.an = 0; s.opened.push('An'); s.last = 'An: open → fd 3';
    add('An nhận descriptor 3', 'Bảng của An giữ một lần mở ở vị trí 0. Đối tượng dùng chung không có một độ lệch tập thể cho mọi lần mở.');
    if (scenario === 0) {
      s.binh = 0; s.opened.push('Bình'); s.last = 'Bình: open độc lập → fd 3';
      add('Bình mở cùng tệp', 'Số 3 ở bảng của Bình là thẻ riêng. Trong tình huống này cả hai cùng trỏ inode 42 nhưng có hai vị trí độc lập.');
    }
    s.phase = 'read'; s.cache = true; s.reads = 1; s.an = 100; s.last = 'An: read 100 byte';
    add('An đọc byte 0–99', 'Khối logic 0 ở khối thiết bị 80 chưa cache nên được nạp một lần. Vị trí của An tăng lên 100; vị trí của Bình không đổi.');
    if (scenario === 0) {
      s.binh = 40; s.last = 'Bình: read 40 byte';
      add('Bình đọc byte 0–39', 'Dữ liệu đã ở cache. Bình bắt đầu từ vị trí 0 của lần mở riêng và kết thúc ở 40. An vẫn ở 100; không có lần đọc khối dữ liệu mới.');
    } else {
      s.an = 140; s.last = 'An: read tiếp 40 byte';
      add('An đọc byte 100–139', 'Vẫn trong khối đầu đã cache. Vị trí của An tăng từ 100 lên 140; số lần nạp khối dữ liệu giữ nguyên là 1.');
    }
    s.phase = 'close'; s.an = null; s.last = 'An: close';
    add('An đóng thẻ', scenario === 0 ? 'Mục của An được trả. Bình vẫn dùng tệp, nên metadata đang hoạt động còn được giữ.' : 'Không còn lần mở trong ví dụ. Metadata không còn cần vì các thẻ này; cache dữ liệu có thể được giữ lại để dùng sau.');
    if (scenario === 0) {
      s.binh = null; s.last = 'Bình: close';
      add('Bình đóng thẻ cuối', 'Không còn lần mở trong ví dụ. Đóng thẻ không xóa tên hay nội dung báo cáo; cache có thể vẫn giữ khối vừa đọc.');
    }
    return frames;
  }

  function openView(f) {
    const count = Number(f.an !== null) + Number(f.binh !== null);
    const pointer = (who, offset) => `<div class="b6-pointer"><b>${who}</b><span>${offset === null ? f.opened.includes(who) ? 'đã đóng thẻ' : 'chưa mở' : `fd 3 · vị trí ${offset}`}</span><div class="b6-offset" aria-label="Vị trí trong 200 byte đầu"><i style="--offset:${offset === null ? 0 : offset / 2}%"></i></div><small class="b6-offset-scale"><span>0</span><span>200 byte</span></small></div>`;
    return `<div class="b6-open">
      <div class="b6-pointers">${pointer('An', f.an)}${pointer('Bình', f.binh)}</div>
      <svg class="b6-open-arrows" viewBox="0 0 400 60" preserveAspectRatio="none" role="img" aria-label="Các lần mở độc lập cùng tham chiếu inode 42">
        <path class="${f.an !== null ? 'ln-acc' : 'ln-dash'}" d="M100 0V20L200 50"/>
        <path class="${f.binh !== null ? 'ln-ok' : 'ln-dash'}" d="M300 0V20L200 50"/>
        <path class="${count ? 'ln-acc' : 'ln-dash'}" d="M200 50V60"/>
      </svg>
      <div class="b6-inode"><b>Metadata dùng chung · inode 42</b><span>${!f.metadata ? 'Chưa được nạp trong ví dụ' : f.phase === 'close' && !count ? 'Không còn lần mở; bản metadata có thể được cache' : 'Đã được tìm trên RAM'}</span><small>10.000 byte · khối logic 0 → thiết bị 80 · ${count} lần mở</small></div>
      <div class="b6-cache ${f.cache ? 'b6-cached' : ''}"><b>Cache dữ liệu · khối 80</b><span>${f.cache ? 'byte 0–4.095 đã ở RAM' : 'chưa có dữ liệu'}</span></div>
    </div>${stats([['Thao tác vừa thực hiện', f.last], ['Nạp khối dữ liệu từ ổ', f.reads], ['Phạm vi đếm', 'Không đếm I/O metadata']])}`;
  }

  const methods = ['Liên tục', 'Liên kết', 'FAT đã cache', 'Chỉ mục lạnh'];
  function allocationTrace(method, targetIndex) {
    const target = [1, 3][targetIndex];
    const physical = method === 0 ? [8, 9, 10, 11, 12] : [9, 16, 1, 10, 25];
    const s = { method, target, physical, known: method === 3 ? [] : [physical[0]], touched: [], active: [], chain: [], indexRead: false, reads: 0, address: null, done: false };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add(`Yêu cầu khối logic ${target}`, 'Mô tả tệp đã ở RAM, dữ liệu chưa cache. Đếm từng lần đọc khối trên thiết bị; số khối logic bắt đầu từ 0.');
    if (method === 0) {
      s.address = physical[0] + target; s.chain = [physical[0], s.address]; s.known = physical.slice();
      add('Tính trực tiếp địa chỉ', `Khối đầu 8, nên khối logic ${target} ở 8 + ${target} = ${s.address}. Không cần đọc khối dữ liệu đứng trước.`);
    } else if (method === 1) {
      for (let i = 0; i <= target; i += 1) {
        const id = physical[i];
        s.active = [id]; s.touched.push(id); s.chain.push(id); s.reads += 1;
        if (i < physical.length - 1) s.known.push(physical[i + 1]);
        if (i + 1 === target) s.address = physical[i + 1];
        if (i === target) { s.address = id; s.done = true; }
        add(`Đọc khối ${id} · logic ${i}`, i === target ? `Đã tới dữ liệu đích. Tổng ${s.reads} lần đọc vì phải đi qua mọi con trỏ trước đó.` : `Dữ liệu khối này không phải đích nhưng cần đọc con trỏ tiếp theo tới ${physical[i + 1]}.`);
      }
      return frames;
    } else if (method === 2) {
      for (let i = 0; i <= target; i += 1) {
        s.chain.push(physical[i]);
        if (i < target) s.known.push(physical[i + 1]);
        if (i + 1 === target) s.address = physical[i + 1];
        if (i === target) s.address = physical[i];
        add(i === target ? 'FAT đã xác định khối đích' : `Tra FAT ở mục ${physical[i]}`, i === target ? `Khối logic ${target} ở ${s.address}. Mọi lần lần chuỗi vừa rồi diễn ra trên bảng FAT đã ở RAM.` : `FAT[${physical[i]}] = ${physical[i + 1]}. Chưa đọc khối nội dung nào từ thiết bị.`);
      }
    } else {
      s.reads = 1; s.indexRead = true; s.known = physical.slice();
      add('Đọc khối chỉ mục 19', 'Bảng chưa có trong cache, nên lần đọc metadata này cũng tính một I/O thiết bị.');
      s.address = physical[target]; s.chain = [19, s.address];
      add(`Tra mục ${target} trong bảng`, `Mục ${target} chứa ${s.address}. Không cần lần qua các khối nội dung logic 0 đến ${target - 1}.`);
    }
    s.active = [s.address]; s.touched.push(s.address); s.reads += 1; s.done = true;
    add('Đọc dữ liệu đích', `Khối ${s.address} chứa khối logic ${target}. Tổng ${s.reads} lần đọc thiết bị theo đúng giả định cache của lựa chọn này.`);
    return frames;
  }

  function allocationView(f) {
    const route = f.chain.slice();
    if ([1, 2].includes(f.method) && route.length < f.known.length && route.length && !f.done) route.push(f.physical[route.length]);
    const entries = f.physical.map((id, i) => `<li class="${i === f.target ? 'b6-target' : ''}"><small>logic ${i}</small><b>${f.known.includes(id) ? id : '?'}</b></li>`).join('');
    const links = new Map(f.physical.map((id, i) => [id, f.physical[i + 1] ?? 'EOF']));
    const fat = f.method === 2 ? table('FAT ở RAM, xếp theo số khối thiết bị. Giá trị mỗi mục là khối tiếp, không phải vị trí logic.', ['Mục FAT', 'Khối tiếp'], [...links].sort(([a], [b]) => a - b).map(([id, next]) => [`FAT[${id}]`, next])) : '';
    const index = f.method === 3 ? `<div class="b6-index-block ${f.indexRead ? 'b6-read' : ''}"><b>Khối chỉ mục 19 · ${f.indexRead ? 'đã đọc' : 'chưa đọc'}</b><ol class="b6-addresses">${entries}</ol></div>` : `<ol class="b6-addresses" aria-label="Ánh xạ đã biết hoặc cần lần theo">${entries}</ol>`;
    return `<div class="b6-board"><p class="b6-key">${methods[f.method]} · đích logic ${f.target}. Dấu ? là địa chỉ chưa xác định được ở bước này; ô viền đậm là đích.</p>${index}<p class="b6-key">Các khối nội dung trên thiết bị, xếp theo số khối; nhãn “đã đọc” mới tính I/O.${f.method === 1 ? ' Mũi tên trong khối là con trỏ kế tiếp, chỉ biết sau khi đọc khối ấy.' : ''}</p>${strip(f.physical.slice().sort((a, b) => a - b), f.active, f.touched, f.method === 1 ? links : null)}<p class="b6-trail">Đường đang theo: <b>${route.length ? route.join(' → ') : f.method === 3 ? 'khối chỉ mục 19' : `khối đầu ${f.physical[0]}`}</b></p>${fat}</div>${stats([['Đọc thiết bị', f.reads], ['Địa chỉ đích', f.address ?? 'chưa biết'], ['Trạng thái', f.done ? 'Đã có dữ liệu đích' : f.address !== null ? 'Đã biết địa chỉ; chưa đọc dữ liệu đích' : 'Đang tìm']])}`;
  }

  function groupingTrace(scenario) {
    const wanted = [3, 5][scenario];
    const s = { wanted, ram: [3, 4, 5, 8], allocated: [], pending: null, reads: 0, copied: false, active: null };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add('Nhóm đầu đã ở RAM', 'Ba địa chỉ 3, 4, 5 có thể cấp ngay. Địa chỉ cuối 8 dẫn tới khối chứa nhóm tiếp theo, chưa được đọc.');
    while (s.allocated.length < wanted) {
      if (s.ram.length === 1) {
        s.pending = s.ram[0]; s.ram = [12, 13, 14, 15]; s.reads += 1; s.copied = true; s.active = 8;
        add('Đọc khối 8, giữ nhóm sau trong RAM', 'Đã lấy [12,13,14,15] ra khỏi khối 8. Chưa giao 8 cho dữ liệu; nó đang chờ được cấp. Địa chỉ cuối của nhóm mới là 15.');
        s.allocated.push(s.pending); s.pending = null;
        add('Bây giờ mới cấp khối 8', 'Tệp nhận khối 8 vì các địa chỉ từng nằm trong nó đã được giữ ở RAM. Ghi nội dung mới vào 8 không làm mất đường tới nhóm sau.');
      } else {
        const id = s.ram.shift(); s.allocated.push(id); s.active = id;
        add(`Cấp khối ${id}`, `Lấy địa chỉ ${id} từ RAM; không đọc nội dung khối này để tìm nhóm. Đã cấp ${s.allocated.length}/${wanted} khối.`);
      }
    }
    s.active = null;
    add('Đủ số khối yêu cầu', `Tệp nhận ${s.allocated.join(', ')}. RAM còn [${s.ram.join(',')}]; mục cuối ${s.ram.at(-1)} vẫn dẫn tới nhóm tiếp theo. Đã đọc ${s.reads} khối mang nhóm trong lượt này.`);
    return frames;
  }

  function groupingView(f) {
    const queue = (ids, label, carrier = false) => `<ol class="b6-group-addresses" aria-label="${label}">${ids.map((id, i) => `<li class="${carrier && i === ids.length - 1 ? 'b6-group-carrier' : ''}"><b>${id}</b><span>${carrier && i === ids.length - 1 ? 'dẫn nhóm sau' : 'có thể cấp'}</span></li>`).join('')}</ol>`;
    const allocated = f.allocated.map((id) => `<li class="${f.active === id ? 'b6-now' : ''}"><b>${id}</b><span>đã cấp</span></li>`).join('');
    const carrierUsed = f.allocated.includes(8);
    return `<div class="b6-board">
      <p class="b6-key"><b>Địa chỉ đang giữ trong RAM</b> · mục cuối có vai trò dẫn tới nhóm sau.</p>
      ${queue(f.ram, 'Nhóm địa chỉ trong RAM', true)}
      <div class="b6-group-transfer ${f.pending !== null ? 'b6-read' : ''}">${f.pending !== null ? '↑ Đã chép nhóm vào RAM; khối 8 đang chờ được cấp.' : f.copied ? '↑ Nhóm sau đã chuyển vào RAM trước khi tái sử dụng 8.' : '↑ Khi chỉ còn địa chỉ 8, cần đọc khối này để lấy nhóm sau.'}</div>
      <div class="b6-group-storage ${f.active === 8 ? 'b6-now' : ''}"><b>Khối 8 trên thiết bị</b>${carrierUsed ? '<p>Đã cấp cho tệp. Các địa chỉ cũ đã được giữ trong RAM.</p>' : `${queue([12, 13, 14, 15], 'Nhóm địa chỉ lưu trong khối 8', true)}<small>${f.copied ? 'Đã đọc và sao các địa chỉ lên RAM.' : 'Chưa đọc trong lượt này.'}</small>`}</div>
      <p class="b6-key"><b>Các khối đã giao cho tệp, theo thứ tự cấp</b></p>
      <ol class="b6-group-allocated" aria-label="Khối đã cấp">${allocated || '<li class="b6-empty">Chưa có</li>'}</ol>
    </div>${stats([['Yêu cầu', `${f.wanted} khối`], ['Đã cấp', `${f.allocated.length}/${f.wanted}`], ['Đọc khối mang nhóm', f.reads]])}`;
  }

  function freeTrace(scenario) {
    const wanted = [3, 5][scenario];
    const s = { wanted, bits: Array.from({ length: 16 }, (_, i) => [2, 3, 4, 7, 8, 12, 13, 14, 15].includes(i) ? 1 : 0), scan: -1, run: [], chosen: [], result: 'Chưa quét', released: false };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add('Trước khi cấp phát', `Cần ${wanted} khối liên tiếp. Quy ước sách: 1 = rảnh, 0 = đã cấp. Có 9 khối rảnh nhưng dải dài nhất ban đầu chỉ có 4.`);
    function attempt() {
      s.run = [];
      for (let i = 0; i < s.bits.length; i += 1) {
        s.scan = i;
        if (s.bits[i]) s.run.push(i); else s.run = [];
        add(`Xét bit ${i}`, s.bits[i] ? `Bit 1: dải đang xét dài ${s.run.length}, bắt đầu tại ${s.run[0]}.` : 'Bit 0: khối đã cấp; dải ứng viên bị ngắt.');
        if (s.run.length === wanted) {
          s.chosen = s.run.slice(); s.chosen.forEach((id) => { s.bits[id] = 0; });
          s.result = `Đã cấp ${s.chosen[0]}–${s.chosen.at(-1)}`;
          add('Đánh dấu cả dải là bận', `First fit chọn dải đầu đủ dài. Các bit ${s.chosen.join(', ')} chuyển từ 1 sang 0; còn ${s.bits.reduce((a, b) => a + b, 0)} khối rảnh.`);
          return true;
        }
      }
      s.result = 'Chưa cấp được'; s.run = []; s.scan = -1;
      add('Không có dải đủ dài', `Tổng chỗ trống vẫn là ${s.bits.reduce((a, b) => a + b, 0)} khối, nhưng không có ${wanted} khối liên tiếp. Chưa thay bit nào.`);
      return false;
    }
    const success = attempt();
    s.bits[5] = s.bits[6] = 1; s.released = true; s.scan = -1; s.run = [];
    add('Tệp khác trả khối 5 và 6', success ? 'Hai bit này chuyển thành 1. Dải đã cấp 2–4 vẫn bận; các khối 5–8 nay liền nhau và rảnh.' : 'Hai bit này chuyển thành 1. Các vùng 2–4, 5–6 và 7–8 ghép thành dải rảnh 2–8.');
    if (!success) attempt();
    return frames;
  }

  function freeView(f) {
    const blocks = f.bits.map((bit, i) => `<li class="${bit ? 'b6-free' : 'b6-used'}${f.scan === i ? ' b6-now' : ''}${f.chosen.includes(i) ? ' b6-allocated' : ''}${f.run.includes(i) ? ' b6-candidate' : ''}"><small>${i}</small><b>${bit}</b><span>${f.chosen.includes(i) ? 'mới cấp' : bit ? 'rảnh' : 'bận'}</span></li>`).join('');
    const ranges = [];
    for (let i = 0; i < f.bits.length; i += 1) {
      if (!f.bits[i]) continue;
      const start = i;
      while (f.bits[i + 1] === 1) i += 1;
      ranges.push(`(${start}, ${i - start + 1})`);
    }
    return `<div class="b6-board"><p class="b6-key">Số nhỏ là số khối; số lớn là bit. Viền đậm: vị trí đang quét. Cấp phát first fit từ trái qua phải.</p><ol class="b6-bitmap" aria-label="Bitmap 16 khối">${blocks}</ol><p class="b6-trail">Cùng chỗ trống viết bằng counting: <b>${ranges.join(' · ') || 'không còn'}</b></p></div>${stats([['Yêu cầu', `${f.wanted} khối liền nhau`], ['Tổng rảnh', f.bits.reduce((a, b) => a + b, 0)], ['Kết quả', f.result]])}`;
  }

  function journalTrace(scenario) {
    const s = { log: false, commit: false, bitmap: false, inode: false, directory: false, crashed: false, complete: false, stage: 0 };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add('Trạng thái ban đầu hợp lệ', 'Khối 8 rảnh; inode 43 chưa cấp; tên nhap.txt chưa tồn tại. Chỉ mô phỏng metadata của một giao dịch.');
    s.log = true; s.stage = 1;
    add('Ghi nhật ký xuống lưu trữ bền vững', 'Nhật ký ghi đủ ba ý định: bit 8 = 0, inode 43 → khối 8, nhap.txt → inode 43. Chưa có commit; vị trí chính chưa đổi.');
    if (scenario !== 0) {
      s.commit = true; s.stage = 2;
      add('Commit đã bền vững', 'Giao dịch được chấp nhận. Nếu vị trí chính chưa đầy đủ khi crash, phục hồi có căn cứ phát lại.');
      if (scenario === 2) {
        s.bitmap = true; s.stage = 3;
        add('Áp dụng riêng bitmap', 'Bit 8 ở vị trí chính đã thành 0. Inode và thư mục còn cũ: trạng thái đang dang dở nhưng đã có nhật ký commit.');
      }
    }
    s.crashed = true;
    add('Mất điện', 'RAM bị mất. Hình chỉ giữ các giá trị đã tới vị trí chính và nhật ký bền vững; không dùng ý định chưa ghi trên RAM để đoán.');
    s.crashed = false;
    add('Khởi động lại, đọc nhật ký', s.commit ? 'Tìm thấy giao dịch có commit, cần bảo đảm cả ba cập nhật được áp dụng.' : 'Không có commit. Theo mô hình này chưa ghi vị trí chính, nên bỏ giao dịch không hoàn chỉnh.');
    if (s.commit) {
      const changes = [['bitmap', 'Đặt lại bit 8 = 0', 'Nếu bit đã là 0 thì giữ nguyên, không trừ thêm một khối rảnh lần nữa.'], ['inode', 'Đặt inode 43 → khối 8', 'Mô tả tệp được khôi phục tới giá trị đích của giao dịch.'], ['directory', 'Đặt nhap.txt → inode 43', 'Tên, inode và bitmap giờ đồng ý về việc khối 8 thuộc tệp mới.']];
      changes.forEach(([key, title, note]) => { s[key] = true; add(title, note); });
    } else s.log = false;
    s.complete = true; s.stage = 4;
    add('Phục hồi hoàn tất', s.commit ? 'Tệp mới tồn tại theo giao dịch đã commit. Nhật ký có thể thu hồi khi cập nhật chính đã an toàn.' : 'Giữ trạng thái ban đầu: chưa có tệp mới và khối 8 còn rảnh. Ghi ý định chưa đồng nghĩa giao dịch đã được chấp nhận.');
    return frames;
  }

  function journalView(f) {
    const rows = [['Bitmap ở vị trí chính', f.bitmap ? 'bit 8 = 0 · bận' : 'bit 8 = 1 · rảnh'], ['FCB ở vị trí chính', f.inode ? 'inode 43 → 8' : 'inode 43 chưa cấp'], ['Thư mục ở vị trí chính', f.directory ? 'nhap.txt → 43' : 'nhap.txt chưa có']];
    return `<div class="b6-board${f.crashed ? ' b6-crash' : ''}"><ol class="b6-phases"><li class="${f.log ? 'b6-read' : ''}">Nhật ký</li><li class="${f.commit ? 'b6-read' : ''}">Commit</li><li class="${f.bitmap || f.inode || f.directory ? 'b6-read' : ''}">Áp dụng</li><li class="${f.complete ? 'b6-read' : ''}">Hợp lệ cuối</li></ol><div class="b6-journal"><b>Vùng nhật ký bền vững</b><code>${f.log ? 'T: bit8=0; inode43→8; nhap.txt→43' : 'Không có giao dịch cần giữ'}</code><span class="${f.commit ? 'b6-success' : ''}">${f.commit ? 'COMMIT ✓' : 'chưa có COMMIT'}</span></div>${table('Ba cấu trúc ở vị trí chính; chúng có thể đang dang dở trước phục hồi.', ['Cấu trúc', 'Giá trị đã lưu'], rows)}</div>${stats([['Máy', f.crashed ? 'Mất điện · RAM mất' : 'Đang hoạt động'], ['Nhất quán vị trí chính', (f.bitmap === f.inode && f.inode === f.directory) ? 'Có' : 'Chưa'], ['Phạm vi bảo đảm', 'Metadata; không mô phỏng byte nội dung']])}`;
  }

  function snapshotTrace(scenario) {
    const s = { live: ['A', 'B', 'C'], snap: null, clone: null, newBlock: false, freed: false };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add('Bản hiện hành dùng A, B, C', 'Cây metadata được rút thành ba con trỏ dữ liệu để dễ nhìn. Chưa có snapshot hoặc clone.');
    s.snap = s.live.slice();
    add('Tạo snapshot', 'Giữ gốc cũ để tham chiếu A, B, C. Các khối dữ liệu vẫn dùng chung, không nhân ba khối nội dung.');
    if (scenario === 1) {
      s.clone = s.snap.slice();
      add('Tạo clone từ snapshot', 'Clone là một nhánh có thể ghi. Ban đầu nó cùng dùng A, B, C với bản hiện hành và snapshot.');
    }
    s.newBlock = true;
    add('Ghi nội dung B′ vào khối mới', 'Chưa công bố nhánh mới nên các gốc vẫn chỉ B. Việc ghi không phá phiên bản cũ.');
    if (scenario === 0) s.live[1] = 'B′'; else s.clone[1] = 'B′';
    add('Công bố nhánh đã sửa', scenario === 0 ? 'Bản hiện hành chuyển sang B′; snapshot vẫn giữ B. A và C được chia sẻ.' : 'Chỉ clone chuyển sang B′. Bản hiện hành và snapshot vẫn giữ B.');
    s.snap = null;
    s.freed = ![...(s.live || []), ...(s.clone || [])].includes('B');
    add('Xóa snapshot', s.freed ? 'Không còn nhánh nào cần B, nên B được trả về kho trống. A và C vẫn cần cho bản hiện hành.' : 'B chưa rảnh: bản hiện hành vẫn dùng B. Xóa snapshot không xóa bản hiện hành hoặc clone.');
    return frames;
  }

  function snapshotView(f) {
    const versions = [['Hiện hành', f.live], ['Snapshot', f.snap], ['Clone', f.clone]];
    const blockX = { A: 90, B: 250, 'B′': 410, C: 570 };
    const colors = ['ln-acc', 'ln-violet', 'ln-ok'];
    const paths = versions.flatMap(([name, ids], row) => ids ? ids.map((id) => `<path class="${colors[row]}" d="M${90 + row * 240} ${62 + row * 8}C${90 + row * 240} 125 ${blockX[id]} 135 ${blockX[id]} 168"/>`) : []).join('');
    const blocks = ['A', 'B', 'B′', 'C'].map((id) => {
      const exists = id !== 'B′' || f.newBlock;
      const refs = versions.filter(([, ids]) => ids?.includes(id)).map(([name]) => name);
      return `<g class="${!exists || (id === 'B' && f.freed) ? 'b6-dim' : ''}"><rect class="${id === 'B′' ? 'nd-ok' : 'nd-soft'}" x="${blockX[id] - 43}" y="170" width="86" height="46" rx="5"/><text x="${blockX[id]}" y="198" text-anchor="middle">${id}</text><text x="${blockX[id]}" y="238" text-anchor="middle" class="annotation">${!exists ? 'chưa ghi' : f.freed && id === 'B' ? 'đã trả' : id === 'B′' && !refs.length ? 'chờ công bố' : `${refs.length} nhánh giữ`}</text></g>`;
    }).join('');
    const roots = versions.map(([name, ids], i) => `<g class="${ids ? '' : 'b6-dim'}"><circle class="${['nd-acc', 'nd-violet', 'nd-ok'][i]}" cx="${90 + i * 240}" cy="42" r="20"/><text x="${90 + i * 240}" y="16" text-anchor="middle">${name}</text><text x="${90 + i * 240}" y="47" text-anchor="middle">${ids ? 'gốc' : '—'}</text></g>`).join('');
    return `<div class="b6-board"><div class="b6-svg-scroll"><svg class="teaching-svg b6-snapshot-svg" viewBox="0 0 660 252" role="img" aria-label="Các phiên bản và khối còn được tham chiếu">${paths}${roots}${blocks}</svg></div><div class="b6-version-list">${versions.map(([name, ids]) => `<p><b>${name}:</b> ${ids ? ids.join(' · ') : 'không có'}</p>`).join('')}</div></div>${stats([['Khối nội dung khác nhau còn giữ', 3 + Number(f.newBlock) - Number(f.freed)], ['Khối B cũ', f.freed ? 'Đã trả' : 'Còn được giữ'], ['Mô hình', 'Bỏ qua các khối metadata trung gian']])}`;
  }

  function semanticsTrace(scenario) {
    const s = { scenario, shared: 10, an: 'chưa mở', binh: 'chưa mở', bValue: null, observations: [], event: -1 };
    const frames = [];
    const add = (title, note) => { s.event += 1; record(frames, s, title, note); };
    add('Tệp được công bố với giá trị 10', scenario === 2 ? 'Trong lựa chọn bất biến, tên đã công bố không được đổi nội dung hoặc tái dùng cho nội dung mới.' : 'Chưa có bên nào sửa; giả định các thao tác sau diễn ra theo thứ tự và không có bên ghi khác.');
    s.binh = 'mở phiên ban đầu'; s.bValue = 10;
    add('Bình mở tệp', 'Phiên Bình bắt đầu khi giá trị là 10.');
    s.an = scenario === 2 ? 'không được sửa tên cũ' : 'mở và ghi 20';
    if (scenario === 0) { s.shared = 20; s.bValue = 20; }
    add(scenario === 2 ? 'An thử ghi cùng tên: bị từ chối' : 'An ghi 20', scenario === 0 ? 'Bản nội dung chung được cập nhật ngay; các bên đang mở có thể quan sát 20.' : scenario === 1 ? '20 nằm trong bản nội dung phiên An; phiên Bình vẫn có bản nội dung 10.' : 'Muốn công bố 20 phải tạo tên/phiên bản khác. Tên đang xét vẫn là 10.');
    s.observations.push(s.bValue);
    add('Bình đọc trước khi An đóng', `Bình thấy ${s.bValue}. Đây là quan sát thứ nhất trên trục thời gian.`);
    s.an = 'đã đóng';
    if (scenario === 1) s.shared = 20;
    add('An đóng', scenario === 1 ? 'Các phiên bắt đầu sau mốc này có thể thấy 20. Phiên Bình đã mở không tự đổi bản nội dung.' : scenario === 2 ? 'Không có sửa đổi hợp lệ trên tên cũ để công bố.' : 'Giá trị 20 đã có thể thấy từ sau lần ghi, không cần đợi close.');
    s.observations.push(s.bValue);
    add('Bình đọc trong phiên cũ', `Bình vẫn thấy ${s.bValue} theo ngữ nghĩa đang chọn.`);
    s.binh = 'đóng rồi mở lại'; s.bValue = s.shared;
    s.observations.push(s.bValue);
    add('Bình mở lại cùng tên rồi đọc', scenario === 1 ? 'Phiên mới bắt đầu sau khi An đóng nên nhận 20.' : scenario === 2 ? 'Cùng tên bất biến vẫn cho 10. Phiên bản mới 20 phải có tên khác và không được đọc trong chuỗi này.' : 'Vẫn nhận bản nội dung chung 20.');
    return frames;
  }

  function semanticsView(f) {
    const labels = ['Trước close', 'Phiên cũ sau close', 'Mở lại tên cũ'];
    return `<div class="b6-board"><div class="b6-semantic-state"><div><b>An</b><span>${f.an}</span></div><div><b>Bình</b><span>${f.binh}</span></div><div><b>Tên dùng cho phiên mới</b><span>${f.shared}</span></div></div><div class="b6-observations" aria-label="Ba lần Bình đọc theo thời gian">${labels.map((label, i) => `<div class="${f.observations.length === i + 1 ? 'b6-now' : ''}"><small>${i + 1}. ${label}</small><b>${f.observations[i] ?? '…'}</b></div>`).join('')}</div><p class="b6-key">Thời gian đi từ trái sang phải; chỉ điền số khi Bình thực sự đọc tới mốc đó.</p></div>${stats([['Ngữ nghĩa', ['UNIX', 'Theo phiên', 'Bất biến'][f.scenario]], ['Số lần Bình đã đọc', f.observations.length], ['Phạm vi', 'Quan sát nội dung, không đo độ bền trên ổ']])}`;
  }

  function nfsTrace(scenario) {
    const s = { scenario, calls: [], handle: 'H0 · gốc /nhom', cache: [], bytes: null, delivered: false, offset: 0 };
    const frames = [];
    const add = (title, note) => record(frames, s, title, note);
    add('Mount đã hoàn tất', 'Máy khách có H0 của thư mục server:/export/nhom, gắn tại /nhom. Không đếm RPC mount hoặc xác thực phụ.');
    s.calls.push({ label: 'LOOKUP(H0, OS)', reply: 'H1', lost: false }); s.handle = 'H1 · thư mục OS'; s.cache.push('OS → H1');
    add('Tra thành phần OS', 'Một LOOKUP từ xa dùng handle thư mục và một tên thành phần, nhận handle thư mục OS.');
    s.calls.push({ label: 'LOOKUP(H1, baocao.txt)', reply: 'H2', lost: false }); s.handle = 'H2 · baocao.txt'; s.cache.push('baocao.txt → H2');
    add('Tra thành phần baocao.txt', 'LOOKUP thứ hai nhận handle tệp. Máy khách kiểm soát từng bước để nhận ra các mount xếp tầng nếu có.');
    s.calls.push({ label: 'READ(H2, 0, 100)', reply: '100 byte', lost: scenario === 2 });
    if (scenario === 2) {
      add('Máy chủ đã đọc, phản hồi bị mất', 'Máy chủ đã xử lý READ nhưng An chưa nhận dữ liệu. Offset bên máy khách vẫn 0. Giả định tệp không đổi trong toàn tình huống.');
      add('Hết thời gian đợi', 'Không nhận phản hồi không chứng minh server chưa xử lý. Máy khách chuẩn bị gửi lại cùng yêu cầu đọc.');
      s.calls.push({ label: 'READ(H2, 0, 100) · thử lại', reply: '100 byte', lost: false });
    }
    s.delivered = true; s.bytes = '0–99'; s.offset = 100; s.cache.push('thuộc tính hợp lệ', 'dữ liệu byte 0–99');
    add(scenario === 2 ? 'Nhận phản hồi lần thử lại' : 'Nhận dữ liệu READ', scenario === 2 ? 'Vẫn đọc byte 0–99, không phải 100–199. NFSv3 không giữ con trỏ phiên trên server để tự dịch lần thử lại.' : 'READ thứ nhất lấy byte 0–99. Sau khi trả cho ứng dụng, máy khách tiến offset của lần mở tới 100.');
    if (scenario === 1) {
      s.offset = 0;
      add('Ứng dụng quay về đầu', 'Chỉ đổi vị trí cục bộ về 0. Đã cache tra tên, thuộc tính và dữ liệu; giả định chúng còn hợp lệ, không có bên ghi khác.');
      s.offset = 100;
      add('Đọc lại từ cache', 'Không gửi RPC mới. Byte 0–99 được lấy từ cache và trả cho ứng dụng; số RPC logic vẫn là 3.');
    }
    return frames;
  }

  function nfsView(f) {
    const h = 78 + Math.max(3, f.calls.length) * 58;
    const exchange = f.calls.map(({ label, reply, lost }, i) => {
      const y = 73 + i * 58;
      return `<g><path class="ln-acc" d="M65 ${y}H575l-7 -4m7 4l-7 4"/><text x="320" y="${y - 9}" text-anchor="middle" class="b6-rpc-label">${label}</text><path class="${lost ? 'ln-min' : 'ln-ok'}" d="M575 ${y + 20}H65l7 -4m-7 4l7 4" ${lost ? 'stroke-dasharray="5 4"' : ''}/><text x="320" y="${y + 35}" text-anchor="middle" class="annotation">${lost ? '× phản hồi mất; máy chủ đã xử lý' : `← ${reply}`}</text></g>`;
    }).join('');
    return `<div class="b6-board"><div class="b6-svg-scroll"><svg class="teaching-svg b6-nfs-svg" viewBox="0 0 640 ${h}" role="img" aria-label="Trục trao đổi RPC giữa máy khách và máy chủ"><text x="65" y="23" text-anchor="middle" class="t-b">Máy An</text><text x="575" y="23" text-anchor="middle" class="t-b">Server</text><path class="ln-dash" d="M65 35V${h - 9}M575 35V${h - 9}"/>${exchange}</svg></div><p class="b6-key">Thời gian đi xuống. Mũi tên xanh dương: yêu cầu; xanh lá: phản hồi; đỏ kèm dấu ×: phản hồi mất.</p><div class="b6-cache b6-cached"><b>Cache máy khách</b><span>${f.cache.join(' · ') || 'chưa có tra tên hoặc dữ liệu'}</span></div></div>${stats([['RPC yêu cầu đã gửi', f.calls.length], ['Handle đang biết', f.handle], ['Byte đã giao ứng dụng', f.bytes ?? 'chưa có'], ['Offset lần mở ở máy khách', f.offset]])}`;
  }

  const labs = {
    open: { title: 'Tên tệp, bảng mở và hai vị trí đọc', subtitle: 'Báo cáo 10.000 byte; khối 4 KiB. Hai lần mở độc lập, chỉ đọc, không có sửa đồng thời.', controls: [['Tình huống', ['Hai lần mở độc lập', 'An đọc lại cùng khối']]], trace: openTrace, view: openView },
    allocation: { title: 'Đi tới một khối logic bằng bốn đường', subtitle: 'Báo cáo đã tăng tới 20.000 byte, 5 khối 4 KiB. FCB và FAT ở RAM; dữ liệu và bảng chỉ mục 19 chưa cache. Đếm I/O khối, không đếm mở tệp.', controls: [['Cách cấp phát', methods], ['Đích cần đọc', ['Khối logic 1', 'Khối logic 3']]], trace: allocationTrace, view: allocationView },
    free: { title: 'Quét bitmap và ghép các dải trống', subtitle: '16 khối, first fit từ khối 0; sau lần thử đầu, tệp khác giải phóng khối 5 và 6. Các thao tác được tuần tự hóa.', controls: [['Tình huống', ['Cấp 3 khối liên tiếp', 'Cấp 5 khối liên tiếp']]], trace: freeTrace, view: freeView },
    grouping: { title: 'Hết nhóm địa chỉ thì lấy nhóm nào?', subtitle: 'Nhóm [3,4,5,8] đã ở RAM; khối 8 chứa [12,13,14,15]. Chọn lấy từ đầu nhóm. Chỉ đếm đọc khối mang nhóm, không đếm ghi dữ liệu hay metadata phục hồi.', controls: [['Tình huống', ['Cấp 3 khối', 'Cấp 5 khối']]], trace: groupingTrace, view: groupingView },
    journal: { title: 'Mất điện ở đâu thì giao dịch còn lại?', subtitle: 'Mô hình redo metadata: vị trí chính chỉ ghi sau commit; các giá trị nhật ký và commit được coi bền vững ở bước ghi tương ứng.', controls: [['Thời điểm sự cố', ['Trước commit', 'Sau commit, chưa áp dụng', 'Sau khi áp dụng bitmap']]], trace: journalTrace, view: journalView },
    snapshot: { title: 'Ai còn giữ khối B?', subtitle: 'Minh họa nguyên lý WAFL; cây metadata rút thành con trỏ dữ liệu. Khối chỉ được trả khi không còn phiên bản cần giữ.', controls: [['Tình huống', ['Sửa bản hiện hành', 'Tạo clone rồi sửa clone']]], trace: snapshotTrace, view: snapshotView },
    semantics: { title: 'Bình nhìn thấy 10 hay 20?', subtitle: 'Một tệp, một người ghi, các thao tác theo thứ tự. Bình mở trước khi An sửa. Bất biến: tên đã được công bố chia sẻ.', controls: [['Ngữ nghĩa', ['UNIX', 'Theo phiên', 'Bất biến']]], trace: semanticsTrace, view: semanticsView },
    nfs: { title: 'Đường đi của /nhom/OS/baocao.txt', subtitle: 'NFSv3 theo mô hình sách. Mount đã xong; lần đọc đầu cache lạnh; yêu cầu 100 byte ở offset 0, tệp không đổi. Không đếm RPC phụ.', controls: [['Tình huống', ['Cache lạnh', 'Đọc lại, cache hợp lệ', 'Mất phản hồi READ']]], trace: nfsTrace, view: nfsView },
  };

  function mount(host, lab) {
    const titleId = `${host.id}-title`;
    host.innerHTML = `<section class="sim b6-lab" aria-labelledby="${titleId}"><div class="sim-h"><div class="ttl" id="${titleId}">${lab.title}<small>${lab.subtitle}</small></div><div class="sim-ctl b6-options">${lab.controls.map(([name, options], i) => `<label for="${host.id}-select-${i}">${name}<select id="${host.id}-select-${i}">${options.map((option) => `<option>${option}</option>`).join('')}</select></label>`).join('')}</div></div><div class="sim-ctl lab-steps"></div><p class="sim-note" aria-live="polite" aria-atomic="true"></p><div class="lab-view"></div></section>`;
    const selects = [...host.querySelectorAll('select')];
    const view = host.querySelector('.lab-view');
    const note = host.querySelector('.sim-note');
    let frames;
    const reset = window.mountLabSteps(host, (index) => {
      const frame = frames[index];
      note.innerHTML = `<b>${frame.title}.</b> ${frame.note}`;
      view.innerHTML = lab.view(frame);
    }, { play: true });
    const load = () => {
      frames = lab.trace(...selects.map((select) => select.selectedIndex));
      reset(frames.length);
    };
    selects.forEach((select) => select.addEventListener('change', load));
    load();
  }

  document.querySelectorAll('[data-lab]').forEach((host) => mount(host, labs[host.dataset.lab]));
})();
