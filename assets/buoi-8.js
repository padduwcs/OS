/* Buổi 8: mô hình thu nhỏ; mỗi frame là bản chụp độc lập để lùi/làm lại. */
(() => {
  const copy = (x) => structuredClone(x);
  const save = (out, s, title, note) => out.push({ ...copy(s), title, note });
  const stats = (pairs) => `<dl class="sim-state b8-stats">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const table = (caption, heads, rows) => `<p class="b8-hint">Bảng rộng: kéo ngang trong khung để xem hết các cột.</p><div class="tbl-wrap b8-table" tabindex="0"><table class="tbl"><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, ...cells]) => `<tr><th scope="row">${h}</th>${cells.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const flow = (items, active) => `<ol class="b8-flow">${items.map(([name, detail], i) => `<li class="${i === active ? 'b8-current' : ''}"><b>${name}</b><span>${detail}</span></li>`).join('')}</ol>`;
  const num = (x) => Number(x.toFixed(4)).toLocaleString('vi-VN', { maximumFractionDigits: 4 });
  const version = (v) => v === null ? 'chưa có' : `v${v}`;

  function interceptTrace(instruction, method) {
    const out = []; const popf = instruction === 1;
    const s = { popf, method, where: 'Guest', guest: popf ? 'IF ảo = 1' : 'timer ảo: chưa đặt', host: popf ? 'IF host = 1' : 'timer bảo vệ host: giữ quyền VMM', traps: 0, translations: 0, exits: 0, stage: 0, result: 'Chưa có kết luận' };
    const add = (t, n) => save(out, s, t, n);
    add('Guest đang ở kernel ảo', `Yêu cầu: ${popf ? 'POPF muốn IF khách = 0' : 'đặt timer khách sau 5 đơn vị'}. ${method === 2 ? 'Mô hình hardware assistance cấu hình sự kiện này gây VM exit.' : 'Guest thực thi ở user mode thật của mô hình hai chế độ.'}`);
    if (method === 0 && popf) {
      s.stage = 1;
      add('Lệnh chạy nhưng không trap', 'POPF kiểu x86 cũ ở user mode thật không thay cờ được bảo vệ. VMM không được gọi để sửa trạng thái khách.');
      s.result = '× Không tái tạo đúng yêu cầu khách'; s.stage = 3;
      add('Chỉ chờ trap là chưa đủ', 'IF ảo vẫn 1 trong mô hình, không phải 0 như khách yêu cầu. Chưa có trap nào để VMM thực hiện lời giải.');
      return out;
    }
    if (method === 1) {
      s.where = 'Bộ dịch của VMM'; s.stage = 1;
      add('Đọc trước khối lệnh kernel khách', 'VMM phát hiện lệnh cần thay trước khi cho khối mã được thực thi. Không chờ một trap của POPF.');
      s.translations = 1; s.stage = 2;
      add('Sinh đoạn thay thế an toàn', 'Một bản dịch cho thao tác nhạy cảm được giữ trong cache. Lệnh thường của khối không cần dịch thành bộ giả lập toàn CPU.');
    } else {
      s.where = 'VMM'; s.stage = 1;
      if (method === 0) s.traps = 1; else s.exits = 1;
      add(method === 0 ? 'Lệnh đặc quyền phát trap' : 'CPU lưu guest và VM exit', 'VMM đã nhận quyền điều khiển. Bước này chưa cập nhật tài nguyên khách.');
    }
    s.guest = popf ? 'IF ảo = 0' : 'timer ảo: hạn sau 5 đơn vị'; s.where = 'VMM / mã thay thế'; s.stage = 2;
    add('Thực hiện tác dụng trên trạng thái khách', 'Chỉ thay phần trạng thái tương ứng của guest; không trao quyền tắt bảo vệ host. Mô hình chỉ minh họa một thao tác và không đo chu kỳ CPU.');
    s.where = 'Guest'; s.stage = 3; s.result = '✓ Tái tạo đúng yêu cầu khách';
    add('Guest tiếp tục', 'Trạng thái ảo khớp yêu cầu. Các con số chỉ đếm sự kiện của lần xử lý này, không so hiệu năng giữa ba kỹ thuật.');
    return out;
  }
  function interceptView(f) {
    return flow([['Kernel khách', f.guest], ['Nhận quyền kiểm soát', ['Trap nếu có', 'Xem trước mã', 'VM exit đã cấu hình'][f.method]], ['Tác động được kiểm soát', f.host], ['Kết quả', f.result]], f.stage) + stats([['Nơi xử lý', f.where], ['Trap lệnh đặc quyền', f.traps], ['Bản dịch đã sinh', f.translations], ['VM exit', f.exits], ['Trạng thái guest', f.guest], ['Kết luận', f.result]]);
  }
  function cpuTrace(choice) {
    const out = []; const s = { cores: choice + 1, time: 0, used: [0, 0], done: [null, null], bars: [], active: [], finished: false };
    const add = (t, n) => save(out, s, t, n);
    add('Hai guest đều sẵn sàng', 'A và B mỗi bên một vCPU, cần 4 ms CPU; quantum 2 ms; bỏ I/O và overhead. Time là mốc cuối các đoạn đã thực hiện.');
    if (choice === 0) {
      [0, 1, 0, 1].forEach((g) => {
        const start = s.time; s.time += 2; s.used[g] += 2; s.active = [g]; s.bars.push({ core: 0, g, start, end: s.time });
        if (s.used[g] === 4) s.done[g] = s.time;
        add(`${['A', 'B'][g]} chạy [${start},${s.time})`, `Đoạn vừa chạy dài 2 ms. ${['A', 'B'][g]} đã dùng ${s.used[g]} ms CPU; ${s.done[g] === null ? 'còn cần 2 ms, chưa hoàn tất.' : `hoàn tất ở mốc thực ${s.time} ms.`}`);
      });
    } else {
      [2, 4].forEach((end) => {
        [0, 1].forEach((g) => { s.bars.push({ core: g, g, start: end - 2, end }); s.used[g] += 2; if (end === 4) s.done[g] = end; });
        s.time = end; s.active = [0, 1];
        add(`Hai CPU chạy tới ${end} ms`, `A và B thực sự chạy đồng thời trên hai CPU. Mỗi guest đã dùng ${end} ms CPU; ${end === 4 ? 'cả hai hoàn tất.' : 'mỗi việc còn 2 ms.'}`);
      });
    }
    s.finished = true; s.active = [];
    add('Hoàn tất cả hai việc', 'Tổng công việc là 8 ms CPU trong cả hai nhánh. Số CPU thật thay đổi thời gian thực để hoàn tất, không đổi lượng công việc đã giả định.');
    return out;
  }
  function cpuView(f) {
    const scale = 65;
    const bars = f.bars.map((b) => `<g><rect class="${b.g ? 'nd-violet' : 'nd-acc'}" x="${100 + b.start * scale}" y="${50 + b.core * 75}" width="${(b.end - b.start) * scale}" height="38"/><text x="${100 + (b.start + b.end) * scale / 2}" y="${75 + b.core * 75}" text-anchor="middle">${['A', 'B'][b.g]}</text></g>`).join('');
    return `<div class="b8-svg-scroll" tabindex="0"><svg class="teaching-svg" viewBox="0 0 650 ${f.cores === 1 ? 150 : 225}" role="img" aria-label="Lịch các đoạn đã chạy trên CPU vật lý, mỗi đơn vị là ms">${Array.from({ length: f.cores }, (_, i) => `<text x="12" y="${75 + i * 75}">pCPU ${i}</text><path class="ln" d="M100 ${95 + i * 75}H620"/>`).join('')}${bars}${Array.from({ length: 9 }, (_, i) => `<text x="${100 + i * scale}" y="${f.cores === 1 ? 125 : 200}" text-anchor="middle">${i}</text>`).join('')}</svg></div><p class="b8-key">Trục ngang: thời gian thực (ms). Chỉ vẽ đoạn đã chạy; A và B là hai guest khác nhau. Trên điện thoại, kéo ngang trong sơ đồ để xem hết trục tới 8 ms.</p>${table('CPU đã dùng và mốc hoàn tất.', ['Guest', 'Đã dùng CPU', 'Còn cần CPU', 'Hoàn tất ở mốc thực'], ['A', 'B'].map((g, i) => [g, `${f.used[i]} ms`, `${4 - f.used[i]} ms`, f.done[i] === null ? 'chưa xong' : `${f.done[i]} ms`]))}${stats([['CPU vật lý', f.cores], ['Thời gian thực đã qua', `${f.time} ms`], ['Tổng CPU đã dùng', `${f.used[0] + f.used[1]} ms`], ['Việc đã xong', f.done.filter((x) => x !== null).length]])}`;
  }
  function memoryTrace(choice) {
    const out = []; const balloon = choice === 2;
    const s = { balloon, stage: 0, page: null, offset: null, gp: null, hp: null, address: null, a: 6, b: 2, free: 0, pinned: 0, result: 'Chưa có kết quả cuối' };
    const add = (t, n) => save(out, s, t, n);
    if (balloon) {
      add('Tám frame đều đang cấp', 'A giữ 6, B giữ 2; bóng trong A chưa phồng. Mọi frame host bằng nhau; bỏ chi phí VMM.');
      s.stage = 1;
      add('VMM yêu cầu bóng A lấy hai trang', 'Chưa rút frame ở bước ra lệnh. Driver trong guest phải thực hiện cấp phát và ghim trước.');
      s.pinned = 2; s.stage = 2;
      add('Driver cấp và ghim hai trang bóng', 'Guest tự xử lý áp lực để có hai trang. Tổng phân bổ thật vẫn A6+B2=8 ở bước này. Bóng báo đúng hai trang này cho VMM.');
      s.a = 4; s.free = 2; s.stage = 3;
      add('VMM thu hai frame nền', 'Hai trang guest của bóng vẫn bị ghim, nhưng frame host nền đã được thu hồi. Hiện A4+B2=6 frame đang cấp, còn 2 rảnh.');
      s.b = 4; s.free = 0; s.stage = 4; s.result = 'A4 + B4 = 8 frame';
      add('Cấp hai frame thu được cho B', 'Tổng RAM không đổi. Guest A không được tự tái dùng trang bóng trong khi các frame nền đã dùng cho B. Mô hình dừng ở trạng thái phân bổ mới.');
    } else {
      add('Địa chỉ ảo 2.500 byte', 'Hai tầng có trang 1 KiB, bảng một mức. Không TLB, không huge page; page 2→guest frame 5, guest frame 5→host frame 9 nếu có.');
      s.page = 2; s.offset = 452; s.stage = 1;
      add('Tách số trang và offset', '2.500 = 2 × 1.024 + 452. Chỉ phần số trang dùng tra bảng, offset đo bằng byte trong trang.');
      s.gp = 5; s.stage = 2;
      add('Tra bảng guest: page 2 → frame 5', 'Địa chỉ vật lý khách là 5 × 1.024 + 452 = 5.572. Chưa phải địa chỉ RAM host.');
      if (choice === 1) {
        s.stage = 3; s.result = 'VMM xử lý thiếu ánh xạ tầng hai';
        add('Không có ánh xạ tầng VMM', 'Bảng guest đã tra thành công. Không thể tự đặt host frame hay đọc RAM; sự kiện thiếu ánh xạ được chuyển cho VMM xử lý. Mô hình dừng trước khi cấp bổ sung.');
      } else {
        s.hp = 9; s.stage = 3;
        add('Tra tầng VMM: frame 5 → frame 9', 'Offset 452 giữ nguyên. Đã có số frame host nhưng còn phải ghép địa chỉ.');
        s.address = 9668; s.stage = 4; s.result = 'Địa chỉ host 9.668 byte';
        add('Ghép địa chỉ cuối', '9 × 1.024 + 452 = 9.668. Đây là địa chỉ trên host của dữ liệu yêu cầu, không phải số thứ tự frame.');
      }
    }
    return out;
  }
  function memoryView(f) {
    if (f.balloon) return flow([['VMM', 'Yêu cầu thu hai frame từ A'], ['Guest A', `${f.pinned} trang bóng đã cấp và ghim`], ['Phân bổ thật', `A ${f.a} · B ${f.b} · rảnh ${f.free}`]], Math.min(2, f.stage)) + stats([['Frame đang cấp cho A', f.a], ['Frame đang cấp cho B', f.b], ['Frame host rảnh', f.free], ['Trang bóng A đang ghim', f.pinned], ['Tổng frame host', f.a + f.b + f.free], ['Kết quả', f.result]]);
    return flow([['Địa chỉ ảo', `2.500 byte → page ${f.page ?? '?'} + offset ${f.offset ?? '?'}`], ['Bảng guest', `page 2 → frame ${f.gp ?? '?'} khách`], ['Bảng VMM', `frame khách 5 → ${f.hp === null ? 'chưa có kết quả host' : 'frame host 9'}`], ['RAM host', f.address === null ? 'chưa được đọc' : `${num(f.address)} byte`]], Math.min(3, f.stage)) + stats([['Kích thước trang', '1.024 byte'], ['Offset', f.offset === null ? 'chưa tách' : `${f.offset} byte`], ['Guest frame', f.gp ?? 'chưa tra'], ['Host frame', f.hp ?? 'chưa có'], ['Địa chỉ cuối', f.address === null ? 'chưa có' : `${num(f.address)} byte`], ['Kết quả', f.result]]);
  }
  function migrationTrace(choice) {
    const out = []; const high = choice === 1;
    const s = { source: Array(8).fill(1), target: Array(8).fill(null), dirty: [], sent: 0, elapsed: 0, downtime: 0, sourceState: 'đang chạy', targetState: 'chưa tạo', round: 0, active: [], action: 'none', finished: false };
    const add = (t, n) => save(out, s, t, n);
    const send = (ids) => { ids.forEach((i) => { s.target[i] = s.source[i]; }); s.sent += ids.length; s.elapsed += ids.length / 4; s.dirty = []; s.active = ids; s.action = 'send'; };
    const mutate = (ids) => { ids.forEach((i) => { s.source[i] += 1; }); s.dirty = ids; s.active = ids; s.action = 'write'; };
    add('Guest chạy ở nguồn S', '8 trang × 1 MiB: P0,P1 chỉ đọc; P2–P7 có thể ghi. Shared disk, CPU/thiết bị tương thích, mạng di chuyển MAC; băng thông hiệu dụng 4 MiB/s.');
    add('Nguồn xin phép và kết nối đích', 'Giả định đích chấp nhận cùng VMM tương thích; chưa gửi trang nào.');
    s.targetState = 'đã tạo, chưa chạy';
    add('Đích tạo VCPU và bảng trạng thái', 'Chỉ nguồn được chạy workload. Các ô trống ở đích chưa có bản sao.');
    send([0, 1]); add('Gửi hai trang chỉ đọc', '2 MiB mất 0,5 s truyền. Hai trang này không bị guest sửa trong mô hình.');
    send([2, 3, 4, 5, 6, 7]); add('Gửi sáu trang có thể ghi', 'Thêm 6 MiB mất 1,5 s. Tổng 8 MiB đã gửi, nhưng guest chưa bị dừng.');
    mutate(high ? [2, 3, 4, 5] : [2, 3]); add('Guest sửa sau lượt sao ban đầu', `${s.dirty.length} trang có phiên bản mới tại nguồn. Các bản ở đích của chúng đã cũ; chỉ đếm dirty sau lượt sao này.`);
    const rounds = high ? 2 : 1;
    for (let i = 0; i < rounds; i += 1) {
      const ids = [...s.dirty]; s.round += 1; send(ids);
      add(`Vòng chép lại ${s.round}`, `Gửi ${ids.length} MiB, mất ${ids.length / 4} s truyền. Dirty vừa gửi đã được làm sạch tại mốc này.`);
      mutate(high ? [2, 3, 4, 5] : [2]);
      add(`Guest tiếp tục ghi sau vòng ${s.round}`, high ? 'Bốn trang lại dirty. Tập dirty không co sau mỗi vòng; mô hình chỉ cho hai vòng trước khi buộc dừng.' : 'Chỉ P2 lại dirty. Còn 1 MiB để gửi khi chuyển trạng thái cuối.');
    }
    s.sourceState = 'đã tạm dừng'; s.active = [];
    add('Freeze guest nguồn', 'Không còn ghi mới. Chưa cho guest đích chạy trước khi nhận phần dữ liệu và CPU cuối.');
    const last = [...s.dirty]; send(last); s.downtime = last.length / 4;
    add('Gửi dirty cuối và trạng thái CPU', `Dữ liệu cuối ${last.length} MiB mất ${num(s.downtime)} s; overhead CPU, mạng và thiết bị bị bỏ qua. Tổng truyền ${s.sent} MiB.`);
    s.targetState = 'đang chạy'; s.active = [];
    add('Đích tiếp tục guest', 'Mọi phiên bản RAM đích khớp nguồn đã dừng. Nguồn vẫn giữ bản dừng tới khi nhận xác nhận.');
    add('Nguồn nhận xác nhận đích đã chạy', 'Đã có cơ sở kết thúc bản nguồn; không chạy đồng thời hai workload ghi cùng trạng thái.');
    s.sourceState = 'đã kết thúc'; s.finished = true;
    add('Kết thúc bản nguồn', 'Shared disk vẫn tại chỗ, không cộng dung lượng đĩa vào lượng RAM đã gửi. Thời gian hiển thị chỉ là tổng thời gian truyền dữ liệu của mô hình.');
    return out;
  }
  function migrationView(f) {
    return `<div class="b8-pair">${[['Nguồn S', f.source, f.sourceState], ['Đích T', f.target, f.targetState]].map(([title, pages, status]) => `<div><h5>${title} · ${status}</h5><ol class="b8-pages">${pages.map((v, i) => `<li class="${f.active.includes(i) && (title === 'Nguồn S' || f.action === 'send') ? 'b8-current' : ''} ${title === 'Nguồn S' && f.dirty.includes(i) ? 'b8-dirty' : ''}"><b>P${i}</b><span>${version(v)}</span><small>${i < 2 ? 'chỉ đọc' : title === 'Nguồn S' && f.dirty.includes(i) ? 'dirty' : 'R/W'}</small></li>`).join('')}</ol></div>`).join('')}</div><p class="b8-key">Viền đậm: trang vừa gửi/sửa. Dirty: phiên bản ở nguồn mới hơn bản đã gửi. Mỗi ô 1 MiB, không phải kích thước trang của CPU thật.</p>${stats([['Tổng đã gửi', `${f.sent} MiB`], ['Thời gian truyền cộng dồn', `${num(f.elapsed)} s`], ['Dirty còn lại', `${f.dirty.length} trang`], ['Thời gian truyền khi dừng', `${num(f.downtime)} s`], ['Nguồn', f.sourceState], ['Đích', f.targetState]])}`;
  }
  function routeTrace(location, warm) {
    const out = []; const remote = location === 1; const destination = remote ? '10.0.1.20' : '10.0.0.20';
    const s = { remote, destination, ip: null, nextHop: null, dns: 0, arp: [], frames: [], status: 'chưa hoàn tất đường đi', active: 0, delivered: false };
    const add = (t, n) => save(out, s, t, n);
    add('An muốn tới nopbai.lop.test', 'An 10.0.0.10/24; gateway 10.0.0.1. Một router, hai LAN; MAC viết tắt A,R0,R1,S. Không NAT, ARP cache ban đầu trống.');
    if (warm === 1) { s.ip = destination; s.status = 'đã phân giải tên'; add('Resolver trả từ cache còn hạn', `Đã có ánh xạ tên→${destination}; không phát truy vấn tới các name server trong cây.`); }
    else {
      s.dns = 1; add('Resolver hỏi root', 'Hỏi về nopbai.lop.test. Chưa biết IP kho; đang tìm nơi có thẩm quyền tiếp theo.');
      add('Root giới thiệu máy chủ test', 'Nhận địa chỉ name server cho test, chưa phải địa chỉ dịch vụ nộp bài.');
      s.dns = 2; add('Resolver hỏi máy chủ test', 'Dùng giới thiệu vừa nhận để đi tiếp xuống cây.');
      add('Máy chủ test giới thiệu lop.test', 'Nhận địa chỉ name server của vùng lop.test. Mô hình bỏ truy vấn phụ lấy địa chỉ name server.');
      s.dns = 3; add('Resolver hỏi vùng lop.test', 'Hỏi bản ghi địa chỉ của nopbai.lop.test trong vùng có thẩm quyền.');
      s.ip = destination; s.status = 'đã phân giải tên'; add('Nhận câu trả lời và cache', `DNS hoàn tất với ${destination}. Ta đếm ba truy vấn tới cây, không đếm lời nhờ resolver của ứng dụng.`);
    }
    s.nextHop = remote ? '10.0.0.1' : destination; s.active = 1; s.status = 'đã chọn next hop';
    add('Chọn next hop bằng bảng định tuyến', remote ? 'Đích ngoài /24. Frame chặng đầu gửi gateway, gói IP vẫn đích kho 10.0.1.20.' : 'Đích cùng /24. Có thể gửi trực tiếp trên LAN, không dùng router cho gói này.');
    s.arp.push({ lan: 'LAN 0', ip: s.nextHop, mac: null });
    add('ARP broadcast trong LAN 0', `Hỏi MAC của ${s.nextHop}. Broadcast này không được router chuyển sang LAN 1.`);
    s.arp[0].mac = remote ? 'R0' : 'S'; s.status = 'đã biết MAC chặng đầu';
    add('Nhận ARP reply và lưu cache', `Đã có ánh xạ ${s.nextHop}→${s.arp[0].mac}. Đây là ánh xạ IP→MAC, khác cache DNS.`);
    s.frames.push({ lan: 'LAN 0', src: 'A', dst: remote ? 'R0' : 'S', srcIP: '10.0.0.10', dstIP: destination });
    s.active = remote ? 2 : 3; s.status = remote ? 'frame đã tới router' : 'frame đã tới kho';
    add('Giao frame chặng đầu', remote ? 'Router nhận frame A→R0, tháo vỏ liên kết. Kho chưa nhận được dữ liệu.' : 'Kho cùng LAN nhận frame A→S. Chưa mô tả việc giao lên tiến trình.');
    if (remote) {
      add('Router chọn giao diện ra LAN 1', 'Tuyến trực tiếp tới mạng 10.0.1.0/24; IP đích không đổi, TTL sẽ giảm trong IP thật.');
      s.arp.push({ lan: 'LAN 1', ip: destination, mac: null });
      add('Router ARP kho ở LAN 1', 'Chỉ các máy trong LAN 1 thấy câu hỏi ARP này; không yêu cầu An biết MAC kho ở xa.');
      s.arp[1].mac = 'S'; add('Kho trả MAC S', 'Router giữ cặp IP–MAC trên giao diện ra. Đã có đủ thông tin đóng frame chặng kế.');
      s.frames.push({ lan: 'LAN 1', src: 'R1', dst: 'S', srcIP: '10.0.0.10', dstIP: destination }); s.active = 3; s.status = 'frame đã tới kho';
      add('Giao frame mới tới kho', 'Vỏ Ethernet đổi thành R1→S. Hai địa chỉ IP đầu cuối vẫn là An→kho trong mô hình không NAT.');
    }
    s.status = 'đã tới host và chọn port 80'; s.delivered = true;
    add('Giao lên đầu dịch vụ', 'Sau xử lý IP/transport, port 80 của ví dụ chọn dịch vụ. Mô phỏng chỉ theo một gói, không mô phỏng bắt tay TCP hay bảo đảm toàn bài đã được ghi bền.');
    return out;
  }
  function routeView(f) {
    return flow([['Tên dịch vụ', 'nopbai.lop.test'], ['IP và next hop', `${f.ip ?? 'chưa biết IP'} · next ${f.nextHop ?? '?'}`], ['Router', f.remote ? 'cần đổi frame ở LAN 1' : 'không đi qua ở nhánh cùng LAN'], ['Kho', f.delivered ? 'đã giao lên đầu dịch vụ' : 'chưa hoàn tất đường đi']], f.active) + table('ARP cache đã quan sát; ô chờ chưa phải kết quả.', ['LAN', 'IP được hỏi', 'MAC đã nhận'], f.arp.map((a) => [a.lan, a.ip, a.mac ?? 'đang chờ reply'])) + table('Các frame đã giao theo thứ tự.', ['Chặng', 'MAC nguồn → đích', 'IP nguồn → đích'], f.frames.map((a) => [a.lan, `${a.src} → ${a.dst}`, `${a.srcIP} → ${a.dstIP}`])) + stats([['Truy vấn DNS tới cây', f.dns], ['Lượt hỏi ARP', f.arp.length], ['Frame dữ liệu đã giao', f.frames.length], ['IP kho', f.ip ?? 'chưa phân giải'], ['Next hop của An', f.nextHop ?? 'chưa chọn'], ['Trạng thái', f.status]]);
  }

  function transportTrace(choice) {
    const tcp = choice >= 3; const fault = choice % 3;
    const out = []; const s = { tcp, fault, log: [], sent: 0, received: [], app: [], buffer: [], next: 100, senderAck: null, pending: [], duplicates: 0, ack: null, finished: false };
    const add = (t, n) => save(out, s, t, n);
    const event = (what, detail) => s.log.push([s.log.length + 1, what, detail]);
    const transmit = (seq, retry = false) => { s.sent += 1; if (!s.pending.includes(seq)) s.pending.push(seq); event(`${retry ? 'Gửi lại' : 'Gửi'} ${'ABCD'[seq - 100]}`, `seq ${seq}, 1 byte`); };
    const receive = (seq) => {
      if (seq < s.next || s.buffer.includes(seq)) { s.duplicates += 1; event('Nhận bản trùng', `seq ${seq}; không giao lại`); }
      else { s.received.push(seq); s.buffer.push(seq); s.buffer.sort((a, b) => a - b); event(`Nhận ${'ABCD'[seq - 100]}`, `seq ${seq}`); }
      while (s.buffer.includes(s.next)) { s.buffer.splice(s.buffer.indexOf(s.next), 1); s.app.push('ABCD'[s.next - 100]); s.next += 1; }
      s.ack = s.next;
    };
    const acknowledge = () => { s.senderAck = s.next; s.pending = s.pending.filter((seq) => seq >= s.senderAck); event('ACK tới bên gửi', `ACK ${s.senderAck}`); };
    add(tcp ? 'Kết nối TCP đã thiết lập' : 'UDP chưa cần lập kết nối', 'Payload A,B,C,D: mỗi phần đúng 1 byte. Không bảo mật, không lỗi bit. TCP: seq100–103, cửa sổ đủ rộng, bỏ bắt tay/đóng; UDP giữ datagram riêng.');
    if (!tcp) {
      ['A', 'B', 'C', 'D'].forEach((letter) => { s.sent += 1; event(`Gửi datagram ${letter}`, 'chưa kết luận đã nhận'); add(`Gửi ${letter}`, 'UDP không chờ ACK hay giữ cơ chế gửi lại thay ứng dụng.'); });
      if (fault === 1) { event('B mất trên đường', 'không được giao'); add('Datagram B bị mất', 'Chưa có cơ chế UDP nào tự xin lại B.'); }
      const order = fault === 2 ? ['A', 'C', 'B', 'D'] : fault === 1 ? ['A', 'C', 'D'] : ['A', 'B', 'C', 'D'];
      order.forEach((letter) => { s.received.push(letter); s.app.push(letter); event(`Nhận ${letter}`, 'giao datagram cho ứng dụng'); add(`Ứng dụng nhận datagram ${letter}`, `Thứ tự hiện có: ${s.app.join('')}. Mô hình ứng dụng không tự sắp lại hay yêu cầu truyền bổ sung.`); });
      s.finished = true; add('UDP đã hết các datagram của kịch bản', 'Hết kịch bản không đồng nghĩa đủ dữ liệu theo thứ tự. Ứng dụng tự quyết định xử lý thiếu hoặc đảo thứ tự.');
      return out;
    }
    transmit(100); add('Gửi A, seq100', 'Bên gửi giữ byte chưa được xác nhận.');
    receive(100); add('Nhận A, tạo ACK101', 'A đã giao ứng dụng; ACK101 đang chờ tới bên gửi.');
    acknowledge(); add('Bên gửi nhận ACK101', 'Đã xác nhận byte100, mong byte101 tiếp theo.');
    transmit(101); add('Gửi B, seq101', 'B còn ở trạng thái chưa được xác nhận.');
    if (fault === 1) {
      event('B mất trên đường', 'seq101 chưa tới'); add('Mất byte B', 'Timer sẽ được dùng khi bên gửi không nhận được xác nhận cần thiết.');
      transmit(102); add('Gửi C trong cửa sổ', 'Không cần chờ từng segment được ACK riêng mới được gửi tiếp.');
      receive(102); add('C tới nhưng còn lỗ byte101', 'C giữ trong buffer. Ứng dụng vẫn chỉ có A; ACK tích lũy vẫn 101.');
      acknowledge(); add('ACK101 chưa lấp lỗ', 'Bên gửi vẫn giữ B và C chưa được ACK tích lũy qua.');
      event('Timeout B', 'gửi lại byte101'); add('Hết hạn chờ B', 'Mô hình dùng timeout cố định, bỏ thuật toán ước lượng RTT và fast retransmit.');
      transmit(101, true); add('Gửi lại B', 'Đây là lần phát dữ liệu thứ hai cho cùng byte101.');
      receive(101); add('B tới, giao B rồi C', 'Dải byte100–102 liên tục. Ứng dụng có ABC, buffer hết C và ACK thành 103.');
      acknowledge(); add('Bên gửi nhận ACK103', 'Đã xác nhận cả B và C bằng một ACK tích lũy.');
    } else {
      receive(101); add('Nhận B, tạo ACK102', 'Ứng dụng có AB; byte101 chưa được bên gửi biết đã nhận tới khi ACK về.');
      acknowledge(); add('Bên gửi nhận ACK102', 'Không còn chờ B.');
      transmit(102); add('Gửi C, seq102', 'Mỗi segment của mô hình mang 1 byte.');
      receive(102); add('Nhận C, tạo ACK103', 'Ứng dụng có ABC theo thứ tự.');
      acknowledge(); add('Bên gửi nhận ACK103', 'Đã xác nhận tới byte102.');
    }
    transmit(103); add('Gửi D, seq103', 'Bên gửi vẫn giữ bản D trong khi chờ ACK.');
    receive(103); add('Nhận D, tạo ACK104', 'Ứng dụng đã có ABCD. Bên gửi chưa nhận được ACK cuối ở bước này.');
    if (fault === 2) {
      event('ACK104 bị mất', 'dữ liệu D không bị mất'); add('Mất ACK cuối', 'Ứng dụng đã đủ 4 byte nhưng bên gửi vẫn chờ xác nhận D.');
      event('Timeout D', 'chưa thấy ACK104'); add('Hết hạn chờ D', 'Không thấy ACK không chứng minh bên nhận chưa có byte.');
      transmit(103, true); add('Gửi lại D', 'Số lần phát dữ liệu tăng, số byte riêng biệt ứng dụng nhận chưa tăng.');
      receive(103); add('Bỏ D trùng và gửi ACK104 lại', 'next vẫn104, ứng dụng vẫn ABCD. Bản trùng không được giao lần hai.');
    }
    acknowledge(); s.finished = true; add('Bên gửi nhận ACK104', 'Mọi byte của mô hình đã được xác nhận. Không suy ra ứng dụng đã ghi bền xuống đĩa.');
    return out;
  }
  function transportView(f) {
    return `<div class="b8-pair"><div><h5>Ứng dụng bên nhận</h5><p class="b8-payload">${f.app.join(' · ') || 'chưa có byte'}</p><p>Đã giao: ${f.app.length} byte</p></div><div><h5>${f.tcp ? 'Buffer TCP chờ lỗ' : 'UDP không tự sắp lại'}</h5><p class="b8-payload">${f.tcp ? f.buffer.map((seq) => `${'ABCD'[seq - 100]}(${seq})`).join(' · ') || 'rỗng' : 'thứ tự tới = thứ tự giao'}</p></div></div>${table('Nhật ký đã xảy ra; seq/ACK chỉ có ý nghĩa TCP trong mô hình.', ['Lượt', 'Sự kiện', 'Dữ liệu hoặc kết quả'], f.log)}${stats([['Giao thức', f.tcp ? 'TCP' : 'UDP'], ['Lần phát dữ liệu', f.sent], ['Byte đã giao ứng dụng', f.app.length], ['ACK gần nhất bên gửi thấy', f.tcp ? f.senderAck ?? 'chưa có ACK dữ liệu' : 'không có ACK UDP'], ['Byte còn chờ ACK', f.tcp ? f.pending.join(', ') || 'không còn' : 'UDP không theo dõi'], ['Bản dữ liệu trùng đã bỏ', f.duplicates]])}`;
  }

  function failureTrace(choice) {
    const out = []; const truth = ['B đã sập', 'Link A–B đứt, B còn chạy', 'B còn chạy nhưng trả lời chậm'][choice];
    const s = { truth, time: 0, known: 'Vừa nhận I-am-up của B', last: 0, messages: [], result: 'chưa nghi ngờ' };
    const add = (t, n) => save(out, s, t, n);
    add('Heartbeat cuối ở t = 0', 'Chu kỳ dự kiến 1 s, hạn chờ 3 s. Sự thật kịch bản chỉ cho người học thấy, không tự đi vào hiểu biết của A.');
    [1, 2].forEach((t) => { s.time = t; s.known = 'Chưa có heartbeat mới; còn trong hạn'; add(`t = ${t}: im lặng`, 'A chưa thể đọc trạng thái bên trong B.'); });
    s.time = 3; s.known = 'Không nhận heartbeat trong 3 s'; s.result = 'Nghi có lỗi hoặc chậm';
    add('Hết hạn chờ tại t = 3', 'Ba tình huống cho cùng quan sát. Không có bằng chứng chắc B đã chết.');
    s.messages.push(['A → C → B', 'Are-you-up?', 'đã gửi, chờ reply']);
    add('Thăm dò qua C', 'Giả định có đường thay thế. Chưa chuyển quyền ghi hoặc bầu điều phối viên để tránh tự coi nghi ngờ là bằng chứng duy nhất.');
    if (choice === 0) {
      s.time = 6; s.known = 'Không phản hồi cả đường qua C đúng hạn'; s.result = 'Vẫn chưa phân biệt chắc nguyên nhân từ im lặng';
      add('Hết hạn cả thăm dò', 'Người kể biết B sập; riêng A chỉ có sự vắng mặt thông điệp. Hệ thống cần chính sách chịu lỗi phù hợp để quyết định bước tiếp.');
    } else {
      s.time = choice === 1 ? 4 : 5; s.last = s.time;
      s.messages[0][2] = 'đã trả lời'; s.messages.push(['B → C → A', 'I-am-up', `nhận tại t=${s.time}`]);
      s.known = 'B đã trả lời qua C'; s.result = choice === 1 ? 'Có thể dùng đường qua C theo kịch bản' : 'Phản hồi chậm đã tới';
      add('A nhận bằng chứng B còn trả lời', choice === 1 ? 'Trong kịch bản chỉ link trực tiếp hỏng, A có thể chuyển đường. Phản hồi chứng tỏ đường thay thế hoạt động và B trả lời được tại mốc đó.' : 'Timeout trước đó không biến B thành nút đã sập. Phải xét chính sách timeout, tải và thông tin trạng thái.');
      add('Cập nhật trước khi nhận lại vai trò', 'Mô phỏng dừng ở quan sát/phục hồi liên lạc. Routing, nhật ký và trách nhiệm cần đồng bộ theo thiết kế, không tự cho hai bộ điều phối ghi cùng lúc.');
    }
    return out;
  }
  function failureView(f) {
    return `<div class="b8-pair"><div><h5>Sự thật của kịch bản</h5><p>${f.truth}</p><small>Thông tin cho người học, không phải A tự biết.</small></div><div class="b8-current"><h5>A biết từ thông điệp</h5><p>${f.known}</p></div></div>${table('Thăm dò đã gửi/nhận.', ['Đường', 'Thông điệp', 'Trạng thái'], f.messages)}${stats([['Thời điểm', `${f.time} s`], ['Heartbeat/reply cuối A nhận', `${f.last} s`], ['Hạn chờ ban đầu', '3 s'], ['Kết luận của A', f.result]])}`;
  }
  function dfsTrace(choice) {
    const out = []; const s = { servers: [['X'], ['X', 'Y'], ['Y'], []], live: [true, true, true, true], locations: null, received: [], readBytes: 0, repairBytes: 0, active: -1, phase: 'chưa hỏi metadata' };
    const add = (t, n) => save(out, s, t, n);
    add('Hai chunk, hai bản mỗi chunk', 'X,Y mỗi chunk 4 MiB. D1:X, D2:X/Y, D3:Y; D4 rảnh. Bỏ lỗi metadata, checksum, rack và thời gian truyền.');
    s.phase = 'đang hỏi metadata'; add('Client hỏi vị trí X và Y', 'Chưa đọc chunk. Metadata không cần gửi toàn bộ nội dung tệp.');
    s.locations = ['X: D1, D2', 'Y: D2, D3']; s.phase = 'đã nhận vị trí'; add('Metadata trả danh sách', 'Client có thể chọn data server trực tiếp. Danh sách nhận được có thể cũ nếu máy hỏng ngay sau đó.');
    if (choice === 1) { s.live[1] = false; s.active = 1; add('D2 hỏng sau lần tra', 'Mỗi chunk chỉ còn một bản sống. Byte trên D2 không được đếm là bản sẵn dùng.'); add('Đường tới D2 không phục vụ được', 'Client cần chọn bản còn truy cập được. Mô hình đã biết D1/D3 sống; không gán timeout thành bằng chứng tổng quát nút chết.'); }
    s.active = 0; s.received.push('X'); s.readBytes += 4; s.phase = 'đọc dữ liệu'; add('Đọc X trực tiếp từ D1', 'Client đã có 4 MiB nhưng còn thiếu Y. Metadata không nằm trên đường payload này.');
    s.active = 2; s.received.push('Y'); s.readBytes += 4; s.phase = 'đã đọc đủ'; add('Đọc Y trực tiếp từ D3', choice === 1 ? 'Client có đủ 8 MiB. Dư thừa chưa phục hồi: X và Y vẫn chỉ có một bản sống.' : 'Client có đủ 8 MiB; cả hai chunk vẫn có hai bản sống.');
    if (choice === 1) {
      s.active = 3; s.servers[3].push('X'); s.repairBytes += 4; add('Chép X: D1 → D4', 'X trở lại hai bản sống, Y vẫn một. Chép sửa bản sao không tăng dữ liệu ứng dụng đã đọc.');
      s.servers[3].push('Y'); s.repairBytes += 4; add('Chép Y: D3 → D4', 'Đã có hai bản sống mỗi chunk. Giả định sao và xác nhận thành công trước khi ghi nhận vị trí mới.');
      s.locations = ['X: D1, D4', 'Y: D3, D4']; add('Cập nhật bố trí sống sau phục hồi', 'Danh sách mới loại D2 khỏi các nơi có thể dùng. Không xóa nội dung logic X/Y; thay các nơi giữ bản sao sẵn sàng.');
    }
    s.active = -1; s.phase = choice === 1 ? 'đọc đủ và phục hồi hệ số 2' : 'đọc đủ, giữ hệ số 2'; add('Hoàn tất kịch bản', 'Hệ số nhân 2 là giả định thu nhỏ; sách nêu ví dụ 3. Hỏng thêm nơi giữ cùng chunk có thể làm mất khả dụng, nên không suy chịu mọi lỗi.');
    return out;
  }
  function dfsView(f) {
    const replicas = (chunk) => f.servers.reduce((n, chunks, i) => n + Number(f.live[i] && chunks.includes(chunk)), 0);
    const alive = ['X', 'Y'].reduce((n, chunk) => n + replicas(chunk), 0);
    return `<div class="b8-servers">${f.servers.map((chunks, i) => `<div class="${f.active === i ? 'b8-current' : ''} ${f.live[i] ? '' : 'b8-dirty'}"><h5>D${i + 1} · ${f.live[i] ? 'sống' : 'hỏng'}</h5><p>${chunks.join(' · ') || 'rảnh'}</p><small>${chunks.length * 4} MiB ${f.live[i] ? 'payload sẵn dùng' : 'không được dùng'}</small></div>`).join('')}</div><p class="b8-key">Metadata client đã nhận: ${f.locations?.join('; ') ?? 'chưa có'}. Chỉ đếm bản trên server sống.</p>${stats([['Chunk client đã đọc', f.received.join(', ') || 'chưa có'], ['Dữ liệu client đã đọc', `${f.readBytes} MiB`], ['Dữ liệu chép phục hồi', `${f.repairBytes} MiB`], ['Bản sống X / Y', `${replicas('X')} / ${replicas('Y')}`], ['Tổng payload sống', `${alive * 4} MiB`], ['Trạng thái', f.phase]])}`;
  }

  function cacheTrace(policy, validation, crash) {
    const out = []; const callback = validation === 1;
    const s = { policy, callback, crash, server: 1, a: 1, aDirty: false, aUp: true, b: 1, bValid: true, writes: 0, invalidations: 0, checks: 0, lost: 0, reads: [], events: [], finished: false };
    const add = (t, n) => save(out, s, t, n);
    const log = (event, result) => s.events.push([s.events.length + 1, event, result]);
    const notify = () => {
      if (!callback) return;
      s.bValid = false; s.invalidations += 1; log('Callback đã tới B', 'cache B invalid');
      add('Bình nhận vô hiệu hóa', 'Thông báo tới sau commit, trước lần đọc kế theo giả định lịch. Nó không mang bản mới; Bình cần tải khi đọc.');
    };
    const commit = () => {
      s.server = s.a; s.writes += 1; s.aDirty = false; log(`Server commit v${s.server}`, 'đã bền và xác nhận');
      add(`Bản chính đã bền v${s.server}`, 'Giả định server không lỗi và xác nhận chỉ sau lưu bền. Bước này chưa tự cập nhật cache Bình; nếu dùng callback, thông báo ở bước kế.');
      notify();
    };
    const readB = (label) => {
      if (!s.bValid) { s.b = s.server; s.bValid = true; log('B tải lại', `v${s.b}`); add('Bình tải vì cache invalid', 'Đọc bản chính hiện tại, không thể lấy bản sửa An chưa gửi.'); }
      s.reads.push(s.b); log(label, `B đọc v${s.b}`);
      add(label, `Bình dùng v${s.b}; server hiện v${s.server}. ${s.b === s.server ? 'Hai bản trùng tại thời điểm này.' : 'Cache cũ hơn bản chính, vẫn được chính sách theo kỳ cho dùng trước lượt kiểm tra kế.'}`);
    };
    add('Cả ba nơi cùng v1', 'Một block, cache RAM. An sửa v2 rồi v3; không lỗi server/mạng. Bình kiểm tra theo kỳ hoặc nhận callback trước lần đọc kế.');
    s.a = 2; s.aDirty = true; log('An ghi local', 'v2 dirty'); add('An sửa v2 tại cache', policy === 0 ? 'Write-through chưa hoàn tất cho tới commit ở bước kế.' : 'Lời ghi local hoàn tất, chưa có commit tại server.');
    if (policy === 0) commit();
    readB('Bình đọc sau lần sửa thứ nhất');
    s.a = 3; s.aDirty = true; log('An ghi local', 'v3 thay v2'); add('An sửa tiếp v3', policy === 0 ? 'Cần commit thứ hai trước khi hoàn tất write-through.' : 'v2 bị ghi đè tại cache, có thể gộp tới v3 nếu sống tới mốc flush/close.');
    if (policy === 0) commit();
    readB('Bình đọc trước mốc gửi trả');
    if (crash === 1) {
      s.lost = s.aDirty ? 2 : 0; s.aUp = false; s.a = null; s.aDirty = false; log('Client An sập', `mất ${s.lost} lần ghi local chưa commit`);
      add('An sập trước flush/close của chính sách trả sau', policy === 0 ? 'Hai write-through đã được xác nhận trong lịch này; server giữ v3.' : 'RAM An mất khi còn dirty. Chưa commit v2/v3; server vẫn v1. Không thực hiện flush thay cho một client đã sập.');
    } else if (policy !== 0) {
      log(policy === 1 ? 'Tới kỳ flush' : 'An gọi close', 'bắt đầu gửi v3');
      add(policy === 1 ? 'Tới kỳ flush đã định' : 'An đóng tệp', 'Chỉ gửi v3 cuối cùng. Chưa được gọi hoàn tất bền trước khi server commit.');
      commit();
    } else add('Đã hoàn tất hai lần ghi xuyên', 'Không cần một lượt gửi trả riêng cho v2/v3 trong lịch này.');
    readB('Bình đọc sau sự kiện trên');
    if (!callback) {
      s.checks += 1; log('B kiểm tra theo kỳ', `so cache v${s.b} với server v${s.server}`);
      if (s.b !== s.server) s.bValid = false;
      add('Tới kỳ Bình kiểm tra phiên bản', s.bValid ? 'Bản cache vẫn trùng server, tiếp tục dùng.' : 'Đã phát hiện khác phiên bản; đánh dấu invalid trước khi tải lại.');
      readB('Bình đọc sau kiểm tra');
    }
    s.finished = true; add('Hoàn tất lịch truy cập', 'Đếm cập nhật bền tại server, không đếm từng ghi local hay từng byte truyền. Lỗi và thứ tự thông báo khác có thể cần cơ chế bổ sung.');
    return out;
  }
  function cacheView(f) {
    return `<div class="b8-caches"><div><h5>An · ${f.aUp ? 'đang chạy' : 'đã sập'}</h5><p class="b8-payload">${version(f.a)}</p><small>${f.aDirty ? 'dirty, chưa commit' : f.aUp ? 'không còn dirty' : 'RAM đã mất'}</small></div><div><h5>Bản chính server</h5><p class="b8-payload">v${f.server}</p><small>${f.writes} cập nhật bền đã xác nhận</small></div><div class="${!f.bValid ? 'b8-dirty' : ''}"><h5>Cache Bình</h5><p class="b8-payload">v${f.b}</p><small>${f.bValid ? f.b === f.server ? 'được dùng, đang trùng server' : 'được dùng trước kỳ kiểm tra; đang cũ' : 'invalid, phải tải trước khi đọc'}</small></div></div><p class="b8-key">Các lần Bình đã đọc: ${f.reads.map((v) => `v${v}`).join(' → ') || 'chưa đọc'}. Commit khác thông báo vô hiệu cache.</p>${table('Các sự kiện đã thực hiện.', ['Lượt', 'Sự kiện', 'Kết quả'], f.events)}${stats([['Phiên bản bền server', `v${f.server}`], ['Cập nhật bền tại server', f.writes], ['Callback đã tới Bình', f.invalidations], ['Lượt Bình kiểm tra theo kỳ', f.checks], ['Lần ghi local chưa bền khi sập', f.lost], ['Client An', f.aUp ? 'đang chạy' : 'đã sập']])}`;
  }

  const labs = {
    intercept: { title: 'Lệnh khách đi qua ranh giới nào?', subtitle: 'Một thao tác: POPF kiểu x86 cũ hoặc timer đặc quyền. Hỗ trợ phần cứng giả định thao tác này gây VM exit. IF là cờ cho phép ngắt trong mô hình.', controls: [['Lệnh khách', ['Đặt timer đặc quyền', 'POPF nhạy cảm kiểu x86 cũ']], ['Cách xử lý', ['Trap-and-emulate', 'Binary translation', 'Hardware assistance']]], trace: interceptTrace, view: interceptView },
    cpu: { title: 'VCPU đang chờ hay CPU đang chạy?', subtitle: 'A/B mỗi việc 4 ms CPU, quantum 2 ms. CPU thật tương đương, không I/O hay overhead; hai CPU dành riêng một CPU mỗi guest.', controls: [['CPU vật lý', ['1 pCPU · chia RR', '2 pCPU · chạy đồng thời']]], trace: cpuTrace, view: cpuView },
    memory: { title: 'Bảng nào, trang nào, frame nào?', subtitle: 'Dịch: địa chỉ 2.500 byte, trang 1 KiB, guest 2→5, host 5→9; không TLB. Balloon: 8 frame host, A giữ 6/B giữ 2, thu 2 từ A; hai bài toán riêng.', controls: [['Tình huống', ['Dịch đủ hai bảng', 'Thiếu ánh xạ tầng VMM', 'Balloon thu 2 frame']]], trace: memoryTrace, view: memoryView },
    migration: { title: 'Đã gửi đủ RAM có nghĩa đã xong?', subtitle: '8 trang × 1 MiB, P0/P1 chỉ đọc; 4 MiB/s, shared disk. Ít ghi: dirty 2→1; nhiều ghi: dirty 4 mỗi vòng, dừng sau 2 vòng.', controls: [['Ghi trong khi sao', ['Ít ghi · dirty co lại', 'Nhiều ghi · dirty không co']]], trace: migrationTrace, view: migrationView },
    route: { title: 'Từ tên đến IP rồi từng frame', subtitle: 'IPv4 /24, 1 router, MAC A/R0/R1/S là nhãn. ARP cache đầu trống; cây DNS root→test→lop.test, không truy vấn phụ, không NAT.', controls: [['Vị trí kho', ['Cùng LAN · 10.0.0.20', 'Khác LAN · 10.0.1.20']], ['DNS resolver', ['Cache lạnh', 'Cache ấm còn hạn']]], trace: routeTrace, view: routeView },
    transport: { title: 'Đã nhận dữ liệu hay đã được xác nhận?', subtitle: 'A/B/C/D, mỗi phần 1 byte; TCP seq 100–103, ACK là byte kế. Cửa sổ đủ rộng; bỏ bắt tay, đóng và thuật toán timeout. UDP không tự sửa lỗi.', controls: [['Kịch bản', ['UDP · không mất', 'UDP · mất B', 'UDP · thứ tự A,C,B,D', 'TCP · không mất', 'TCP · mất B, C tới trước', 'TCP · mất ACK cuối']]], trace: transportTrace, view: transportView },
    failure: { title: 'Im lặng cho biết được điều gì?', subtitle: 'Heartbeat mỗi 1 s, hạn 3 s từ t = 0; thăm dò qua C. Sự thật được hiển thị riêng, không coi đó là kiến thức sẵn có của A.', controls: [['Sự thật của tình huống', ['B đã sập', 'Link trực tiếp đứt', 'B trả lời chậm']]], trace: failureTrace, view: failureView },
    dfs: { title: 'Đọc đủ khác phục hồi đủ bản sao', subtitle: 'X/Y mỗi 4 MiB, hệ số 2. D1: X; D2: X/Y; D3: Y; D4: rảnh. Bỏ lỗi metadata/mạng, checksum và bố trí rack; chỉ đếm payload bản sống.', controls: [['Sự kiện', ['Không hỏng máy', 'D2 hỏng sau tra metadata']]], trace: dfsTrace, view: dfsView },
    cache: { title: 'Ghi ở đâu và ai đã biết bản mới?', subtitle: 'Một block RAM v1; An sửa v2 rồi v3. Server không lỗi, commit đã bền; callback tới trước lượt đọc kế. An sập sau hai lần ghi, trước flush/close ở nhánh trả sau.', controls: [['Chính sách ghi', ['Write-through', 'Delayed write · theo kỳ', 'Write-on-close']], ['Cache Bình', ['Kiểm tra theo kỳ', 'Server báo vô hiệu']], ['Client An', ['Không lỗi', 'Sập trước flush/close']]], trace: cacheTrace, view: cacheView },
  };
  function mount(host, lab) {
    const titleId = `${host.id}-title`;
    host.innerHTML = `<section class="sim b8-lab" aria-labelledby="${titleId}"><div class="sim-h"><div class="ttl" id="${titleId}">${lab.title}<small>${lab.subtitle}</small></div><div class="sim-ctl b8-options">${lab.controls.map(([name, options], i) => `<label for="${host.id}-select-${i}">${name}<select id="${host.id}-select-${i}">${options.map((option) => `<option>${option}</option>`).join('')}</select></label>`).join('')}</div></div><div class="sim-ctl lab-steps"></div><p class="sim-note" aria-live="polite" aria-atomic="true"></p><div class="lab-view b8-board"></div></section>`;
    const selects = [...host.querySelectorAll('select')];
    const view = host.querySelector('.lab-view'); const note = host.querySelector('.sim-note'); let frames;
    const reset = window.mountLabSteps(host, (index) => { const f = frames[index]; note.innerHTML = `<b>${f.title}.</b> ${f.note}`; view.innerHTML = lab.view(f); }, { play: true });
    const load = () => { frames = lab.trace(...selects.map((select) => select.selectedIndex)); reset(frames.length); };
    selects.forEach((select) => select.addEventListener('change', load)); load();
  }
  document.querySelectorAll('[data-lab]').forEach((host) => mount(host, labs[host.dataset.lab]));
})();
