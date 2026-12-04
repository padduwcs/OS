# OS · Hệ điều hành

Bài giảng Hệ điều hành bằng tiếng Việt cho người mới bắt đầu, bám theo *Operating System Concepts*, 10th Edition (Silberschatz, Galvin, Gagne, 2018). Lộ trình gồm 9 buổi; tám buổi hiện có bao quát Chapter 1–19.

| Buổi | Chương | Nội dung |
| --- | --- | --- |
| [1](https://padduwcs.github.io/OS/buoi-1.html) | Chapter 1–2 | Introduction & Operating-System Structures |
| [2](https://padduwcs.github.io/OS/buoi-2.html) | Chapter 3–5 | Processes, Threads & Concurrency, CPU Scheduling |
| [3](https://padduwcs.github.io/OS/buoi-3.html) | Chapter 6–8 | Synchronization Tools, Synchronization Examples, Deadlocks |
| [4](https://padduwcs.github.io/OS/buoi-4.html) | Chapter 9–10 | Main Memory & Virtual Memory |
| [5](https://padduwcs.github.io/OS/buoi-5.html) | Chapter 11–12 | Mass-Storage Structure & I/O Systems |
| [6](https://padduwcs.github.io/OS/buoi-6.html) | Chapter 13–15 | File-System Interface, Implementation & Internals |
| [7](https://padduwcs.github.io/OS/buoi-7.html) | Chapter 16–17 | Security & Protection |
| [8](https://padduwcs.github.io/OS/buoi-8.html) | Chapter 18–19 | Virtual Machines, Networks & Distributed Systems |
| 9 | Chapter 20–21 | The Linux System & Windows 10 |

Mỗi buổi đi từ một tình huống cụ thể, đặt vấn đề trước khi đưa ra cơ chế, và giữ tên chương, tên mục cùng thuật ngữ gốc của giáo trình kèm chú thích tiếng Việt. Trang có hình minh họa, mô phỏng từng bước với câu hỏi “Đoán trước”, bài tập tự kiểm tra có lời giải và bảng thuật ngữ Anh–Việt.

Buổi 4 có 8 mô phỏng, 16 bài tập có lời giải và 99 thuật ngữ. Phần bảng trang lần theo cùng một ánh xạ qua ba cấu trúc; phần slab phân biệt trả ô với trả trang, còn ma trận và ghim trang cho thấy thứ tự truy cập cùng I/O ảnh hưởng bộ nhớ thế nào. [Bảng đối chiếu và kết quả kiểm tra Buổi 4](docs/buoi-4-audit.txt) ghi 70 mục/tiểu mục của Chapter 9–10 cùng giả định của các ví dụ.

Buổi 5 có 6 mô phỏng, 21 bài tập có lời giải và 130 thuật ngữ. Phần RAID lần theo từng lượt đọc/ghi để cập nhật parity; phần I/O phân biệt trạng thái luồng, yêu cầu đang giữ và số byte thực nhận. [Bảng đối chiếu và kết quả kiểm tra Buổi 5](docs/buoi-5-audit.txt) ghi 64 mục/tiểu mục của Chapter 11–12 cùng phạm vi các ví dụ.

Buổi 6 có 8 mô phỏng, 17 bài tập có lời giải và 102 thuật ngữ. Phần cấp phát đi từ liên tục tới liên kết, FAT và chỉ mục; phần quản lý chỗ trống có ví dụ cùng mô phỏng chuyển nhóm trong grouping. [Bảng đối chiếu giáo trình và kết quả kiểm tra](docs/buoi-6-audit.txt) ghi chi tiết 74 mục/tiểu mục của Chapter 13–15 cùng các giả định của mô phỏng.

Buổi 7 có 8 mô phỏng, 16 bài tập có lời giải và 133 thuật ngữ. Bài giảng đi từ cổng nộp bài tới mật mã, xác thực và kiểm soát quyền; phân biệt bản ghi cảnh báo với số vụ xâm nhập, ACL khi cấp quyền với thẻ đã cấp, và quyền đọc với quyền truyền quyền. [Bảng đối chiếu giáo trình và kết quả kiểm tra Buổi 7](docs/buoi-7-audit.txt) ghi 63 mục/tiểu mục Chapter 16–17, bao gồm bốn mục nhỏ không có trong bookmark.

Buổi 8 có 9 mô phỏng, 17 bài tập có lời giải và 136 hàng thuật ngữ. Bài giảng phân biệt hai tầng quản lý tài nguyên máy ảo, DNS với ARP, dữ liệu TCP đã nhận với ACK đã về, và cập nhật bản chính với vô hiệu cache khác. [Bảng đối chiếu và kết quả kiểm tra Buổi 8](docs/buoi-8-audit.txt) ghi 71 mục/tiểu mục Chapter 18–19, gồm 11 tiêu đề nhỏ không có trong bookmark.

Trang dùng HTML, CSS và JavaScript thuần. Để xem bản cục bộ, mở `index.html` trong trình duyệt. GitHub Pages phục vụ các tệp ở thư mục gốc nhánh `main`. Giao diện dựa trên [CSAI](https://github.com/padduwcs/CSAI).

Giáo trình PDF chỉ dùng cục bộ để đối chiếu và không được đưa lên repo (`*.pdf` nằm trong `.gitignore`).
