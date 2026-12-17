const guides=[
{
 rebuild:["Nếu đường dẫn ban đầu đã là một tệp thì sao?","Giả sử có hai tệp a/b và c/b. Với lệnh find a/b b -exec grep hello, chương trình có cần duyệt thư mục a không? Lần lượt giải thích main, find và run_exec làm gì.","Không cần. main đã nhận đường dẫn a/b, tên cần tìm là b và lệnh cần chạy là grep hello. find mở thẳng a/b và so phần tên cuối cùng với b. Vì tên khớp, run_exec tạo tiến trình con để chạy grep hello a/b. Sau khi đợi con, cha thấy a/b là tệp nên chỉ việc đóng fd rồi trở về."],
 start:"Nếu bạn chưa quen C, hãy đọc sleep trước. main nhận argc là số từ và argv là mảng con trỏ đến từng chuỗi. Chỉ số bắt đầu từ 0. Trong shell, dấu | nối đầu ra của lệnh bên trái với đầu vào của lệnh bên phải.",
 terms:"Một tiến trình là một chương trình đang chạy cùng bộ nhớ, thanh ghi và các tệp đang mở. Trong từng tiến trình, fd 0 thường là đầu vào, 1 là đầu ra, 2 là nơi báo lỗi. fork tạo tiến trình con. exec nạp chương trình khác vào tiến trình gọi nó. wait giúp cha chờ và thu trạng thái con.",
 diagram:[["Shell tách từ","find  .  b  -exec  grep  hello"],["find giữ","thư mục .   ·   tên b"],["Con nhận","grep  hello  ./a/b  NULL"],["Cha giữ","vị trí đang duyệt trong cây"]],
 task:"Trong run_exec, cả cha lẫn con đều chạy tiếp sau dòng gọi fork. Bạn có thể dựa vào giá trị trả về của fork để nhận ra đoạn nào chỉ con mới chạy.",
 evidence:"sleep 5   → trở lại dấu $ sau khi chờ\nsixfive   → 6 rồi 10 ở dòng tiếp theo\nmemdump   → Example 1 in 61810 rồi 2026\nfind . b  → ./a/b\nfind . b -exec grep hello  → hello",
 explain:"Trong lần chạy này chỉ có a/b. Để khớp tình huống đầu khóa, tạo thêm thư mục c bằng mkdir c và chạy echo bye > c/b. Dự đoán hai đường dẫn cho find thường, một dòng hello cho dạng -exec. Tên tệp và nội dung là hai điều kiện khác nhau.",
 cases:[
 ["Hai lần read lần lượt trả «1» và «2,7». Khi hết tệp, sixfive in gì?",["Chỉ 12","Không có số nào","12 và 7"],0,"Giữ số đang đọc qua biên khối. Dấu phẩy kết thúc 12, còn 7 không chia hết cho 5 hay 6."],
 ["Con gọi exec thành công. Ai trở lại vòng duyệt sau khi grep kết thúc?",["Con quay lại sau exec","Cha sau wait","Cả hai"],1,"Con đã thay ảnh chương trình. Chỉ cha còn ngăn xếp find."]]
},
{
 rebuild:["Vì sao cat vẫn bị giới hạn sau exec?","sandbox gọi interpose trước khi chạy cat. Đến lúc cat gọi open thì chương trình sandbox trong tiến trình con đã bị thay thế. Vậy kernel còn nhớ giới hạn đó ở đâu?","Hàm sys_interpose trong kernel/sysproc.c lưu các giới hạn vào struct proc của tiến trình con. exec thay chương trình đang chạy nhưng vẫn giữ struct proc ấy. Vì vậy khi cat gọi open, sandbox_denied vẫn đọc được giới hạn mà sandbox đã đặt."],
 start:"Ứng dụng chạy ở chế độ user với quyền hạn chế. Muốn mở tệp, nó yêu cầu kernel qua một system call. Trên RISC-V, ecall là lệnh chuyển quyền có chủ đích. Trap là tên chung cho lần CPU chuyển sang trình xử lý vì một sự kiện như vậy.",
 terms:"Thanh ghi là ô nhớ nhỏ trong CPU. Khi vào kernel, mã chuyển tiếp lưu trạng thái user trong trapframe. a7 mang số dịch vụ. a0 có thể mang đối số đầu khi đi và kết quả khi về. epc ghi địa chỉ lệnh để quay lại.",
 diagram:[["sandbox cha","fork → wait"],["sandbox con","interpose(32768, \"-\") → exec cat"],["cat ở user","a7 = 15   ·   a0 = địa chỉ README"],["Kernel","32768 & (1 << 15) = 32768"],["Quay về cat","a0 = −1   ·   không có fd mới"]],
 task:"Nếu muốn biết vì sao chỉ cat bị chặn còn shell vẫn chạy lệnh khác bình thường, bạn mở thêm user/sandbox.c. Hai dòng cần xem là dòng gọi fork và dòng gọi interpose trong nhánh pid == 0.",
 evidence:"cat README                         → nội dung tệp\nsandbox 32768 - echo hello         → hello\nsandbox 32768 - cat README         → cat: cannot open README\nsandbox 32768 README cat README    → nội dung tệp",
 explain:"Trong mask, mỗi bit ứng với một số hiệu. Bit 0 có giá trị 1, bit 1 có giá trị 2, bit 15 có giá trị 32768. Phép & giữ những bit cùng bật. Shell cha không đăng ký interpose nên vẫn đọc được README sau khi cat con bị chặn.",
 cases:[
 ["Chỉ bật bit 15, không có ngoại lệ. Vì sao echo hello vẫn in?",["echo tự tắt mask","echo dùng write trên fd có sẵn","Mọi lệnh con đều được miễn"],1,"Mask xét từng syscall. write là số 16. open bị chặn không làm đóng fd 1."],
 ["Mask 128, ngoại lệ là dấu -. cat README dừng ở đâu trước?",["Khi đọc dữ liệu","Khi mở README","Ngay khi sandbox con gọi exec"],2,"128 = 1 << 7. SYS_exec là 7 nên cat còn chưa bắt đầu."]]
},
{
 rebuild:["Tự dịch một địa chỉ mới","Đổi VA thành 0x202ABC. Giả sử lá 4 KiB chứa PTE 0x20000417. Tính ba chỉ số, PA và quyền. Nếu chỉ giữ nguyên PTE nhưng thay bảng gốc, bạn còn chắc tìm thấy lá ấy không?","Ba chỉ số vẫn là 0, 1, 2. PPN = 0x80001, đầu khung = 0x80001000. Ghép độ lệch 0xABC được 0x80001ABC. Cờ 0x17 gồm V, R, W, U. Không có X. Bảng gốc khác có thể dẫn tới khung khác hoặc không có ánh xạ."],
 start:"Địa chỉ mà chương trình nhìn thấy gọi là địa chỉ ảo (VA). Vị trí tương ứng trong RAM có địa chỉ vật lý (PA). Với trang thường của xv6, cứ 4096 byte liên tiếp trong không gian địa chỉ ảo tạo thành một trang. RAM cũng chia thành các khung cùng kích thước. Bảng trang của mỗi tiến trình ghi trang nào ứng với khung nào. Vị trí của byte trong trang gọi là độ lệch và được giữ nguyên khi dịch.",
 terms:"0x là cách viết số hệ 16. Mỗi chữ số biểu diễn 4 bit, nên ba chữ số cuối chứa 12 bit độ lệch. Sv39 dùng 39 bit địa chỉ để dịch. 27 bit phía trên chia thành ba chỉ số. Mỗi chỉ số chọn một trong 512 mục. Một mục (PTE) dài 8 byte nên cả bảng vừa một trang 4096 byte.",
 diagram:[["VA 0x202123","L2 = 0  │  L1 = 1  │  L0 = 2  │  +0x123"],["Bảng gốc","mục 0 → bảng cấp 1"],["Bảng cấp 1","mục 1 → bảng cấp 0"],["Bảng cấp 0","mục 2 → khung K nếu lá hợp lệ"],["PA","địa chỉ đầu khung K + 0x123"]],
 task:"Các số 1 và 2 trong sơ đồ trên đến từ đâu? Lấy 0x202123 trừ đi độ lệch 0x123 rồi chia cho 4096, ta được số trang 514. Vì mỗi bảng có 512 mục nên 514 = 1 × 512 + 2. Thử làm lại với địa chỉ 0x123 trong ví dụ tiếp theo.",
 evidence:"vmprint_test: done\npgaccess_test starting\npgaccess_test: OK\nugetpid_test starting\nusertrap(): unexpected scause 0xd pid=3\n            sepc=0x6e0 stval=0x3fffffd000",
 explain:"0xd là 13, lỗi khi đọc trang. stval cho biết địa chỉ vừa truy cập. Đối chiếu USYSCALL = MAXVA − 3 × 4096 với 0x3fffffd000. ugetpid trong user/ulib.c đã có sẵn. Phần ánh xạ phía kernel là bài tự làm. main chưa tới ksuper_test, nên lần chạy này chưa đánh giá superpage.",
 cases:[
 ["Hai VA 0x2FFF và 0x3000 cách nhau một byte. Điều nào chắc chắn đúng với trang 4 KiB?",["Cần tra hai trang ảo khác nhau","Hai PA liên tiếp","Cùng độ lệch"],0,"Độ lệch đổi từ 0xFFF về 0. Hai khung vật lý có thể cách xa nhau."],
 ["Đã gọi pgaccess thành công. Chạm trang 2 ba lần rồi lấy mẫu lại, chỉ xét 8 trang dữ liệu. Mask là gì?",["0x03","0x04","0x0C"],1,"Mỗi trang có một bit. Bit 2 tương ứng 1 << 2. A không đếm số lần."]]
},
{
 rebuild:["Lệnh read cũng có thể khiến kernel phải chép trang không?","Giả sử sau fork, tiến trình con muốn thay byte đầu của buf. Nó có thể gán trực tiếp vào buf[0] hoặc gọi read(fd, buf, 1) để đọc một byte từ tệp. Trong mỗi trường hợp, ai thực sự ghi vào buf?","Phép gán của user có thể gây store fault, đi qua usertrap tới vmfault rồi chạy lại lệnh. read đi vào bằng ecall, kernel có thể dùng copyout và gọi vmfault để xử lý COW trước khi chép byte. Khi read trả về, không chạy lại ecall. Cả hai đường phải bảo toàn byte cũ của cha."],
 start:"Nhớ lại trapframe ở Lab 2 và quyền W ở Lab 3. Khi có trap, trước hết đọc scause để biết lý do. Với lỗi truy cập bộ nhớ, stval cho biết địa chỉ liên quan. Câu hỏi tiếp theo là lệnh gây trap đã hoàn tất chưa.",
 terms:"Handler là hàm xử lý sự kiện. Alarm cho phép tạm chạy hàm user khi đủ tick rồi phục hồi trạng thái cũ. Copy-on-write (COW) trì hoãn sao chép dữ liệu cho đến khi cần ghi. ref là số tham chiếu tới khung vật lý. Trong mô hình chỉ có cha và con.",
 diagram:[["ecall · 8","phục vụ yêu cầu → epc + 4"],["Timer user","giữ điểm bị ngắt → có thể chạy handler"],["Load fault · 13","lỗi đọc → kiểm tra ánh xạ"],["Store fault · 15","ghi COW hợp lệ → sửa PTE → thử lại"]],
 task:"Ba mục đầu dùng nhánh traps. Phần mô phỏng bên dưới minh họa nhánh cow. Nếu muốn đọc theo thứ tự đề bài, bạn có thể chọn Assembly trong mục lục và quay lại đây sau khi học xong Alarm.",
 evidence:"bttest → backtrace:\n0x0000000080001f36 → sys_pause  (kernel/sysproc.c:74)\n0x0000000080001e18 → syscall    (kernel/syscall.c:150)\n0x0000000080001b52 → usertrap   (kernel/trap.c:81)",
 explain:"Đây là địa chỉ trong một bản build traps. Trên Linux, chạy riscv64-linux-gnu-addr2line -f -e kernel/kernel rồi nhập lần lượt địa chỉ từ bttest của bạn. Nhấn Ctrl+D khi xong. Đọc từ dưới lên để kể thứ tự gọi, từ trên xuống để lần về hàm gọi.",
 cases:[
 ["Cha và con cùng trỏ A sau fork. Con thoát trước, cha ghi. Cần sao chép bao nhiêu trang dữ liệu cho lần ghi này?",["Một trang vì W vẫn tắt","Hai trang","Không cần sao chép"],2,"Nếu A chỉ còn một tham chiếu và là COW, cha vẫn có thể gặp fault nhưng chỉ cần khôi phục W."],
 ["Handler đã chạy đúng lúc nhưng phép tính sau đó sai. Ngoài epc, vì sao cần quan tâm a0?",["syscall ghi kết quả trả về vào a0","a0 luôn chứa số tick","a0 trỏ tới bảng trang"],0,"Khôi phục trapframe rồi trả sai giá trị từ sys_sigreturn vẫn có thể làm thay đổi a0 bị ngắt."]]
}
];
