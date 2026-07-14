# Workflow Tạo Hosting Riêng Trên VPS Bằng SFTP

Workflow này dùng khi khách muốn tạo một "hosting riêng" bên trong VPS hiện tại để bên thiết kế upload source website, nhưng không được cấp quyền root/VPS.

## Mục Tiêu

- Tạo môi trường hosting riêng cho một website trên VPS hiện tại.
- Cấp tài khoản riêng cho từng người upload source qua SFTP.
- Không cấp quyền root, sudo, SSH shell, Docker, Nginx toàn server.
- Nếu 2 email cùng một dự án, mỗi người vẫn có user riêng nhưng cùng được ghi vào chung thư mục website.

## Câu Hỏi Cần Chốt Với Khách

Gửi khách:

```text
Xác nhận thêm:

1. Domain website cần đưa lên VPS là gì?
2. Source website là WordPress/PHP, Laravel, Node/Next, hay HTML tĩnh?
3. Bên thiết kế upload bằng SFTP/FileZilla được không?
```

## Phương Án Đề Xuất

Mặc định dùng:

```text
SFTP-only user + thư mục website riêng + Nginx/SSL riêng
```

Không mặc định cài HestiaCP/aaPanel trên VPS đang chạy dịch vụ khác, vì panel có thể đụng vào Nginx/Apache, Docker, port 80/443, firewall và SSL hiện có.

Chỉ cân nhắc panel khi:

- Khách cần giao diện giống cPanel.
- Website là WordPress/PHP truyền thống.
- Đã snapshot/backup VPS trước khi cài.
- Chấp nhận rủi ro xung đột với dịch vụ hiện tại.

## Tin Nhắn Xác Nhận Với Khách

```text
Dạ được anh. Em sẽ tạo một hosting riêng trên VPS hiện tại theo hướng an toàn: tạo thư mục website riêng và tài khoản SFTP riêng cho 2 bạn thiết kế upload source, không cấp quyền root/quản trị VPS.

Anh gửi em domain website và loại source bên thiết kế dùng giúp em: WordPress/PHP, Laravel, Node hay HTML tĩnh ạ.
```

Nếu cần hỏi thêm về 2 email:

```text
Dạ anh cho em hỏi thêm: 2 email này cùng upload cho một website hay mỗi email một website riêng ạ? Nếu cùng một website, em sẽ tạo 2 tài khoản SFTP riêng nhưng cùng quyền vào chung thư mục source.
```

## Checklist Trước Khi Làm

- Xác nhận domain website.
- Xác nhận loại source: HTML tĩnh, PHP/WordPress, Laravel, Node/Next, Docker.
- Xác nhận 2 email cùng một website hay khác website.
- Xác nhận cách đăng nhập: SFTP bằng password tạm hay SSH public key.
- Tạo snapshot/backup VPS trên Hostinger trước khi sửa Nginx/SSH.
- Kiểm tra VPS đang chạy gì: Docker, Nginx, Apache, database, app production.
- Kiểm tra port 80/443 đang được dùng bởi Nginx host hay container.

## Mô Hình Quyền

Ví dụ 2 email cùng một website:

```text
huudungvu@gmail.com      -> user: huudungvu
phuongnt.mkt1@gmail.com -> user: phuongnt_mkt1

Website root:
/var/www/company-site/public
```

Quyền được cấp:

- Upload, sửa, xóa file trong thư mục website được chỉ định.
- Đăng nhập bằng SFTP/FileZilla.

Quyền không được cấp:

- Không SSH shell.
- Không sudo/root.
- Không quản lý Docker.
- Không sửa Nginx/firewall/system service.
- Không truy cập source của dự án khác.

## Setup SFTP-only Có Chroot

> Cần chạy bằng user có quyền sudo/root trên VPS. Đổi `company-site`, domain và username theo dự án thật.

Tạo group:

```bash
sudo groupadd sftp_company_site
```

Tạo thư mục hosting:

```bash
sudo mkdir -p /var/www/company-site/public
sudo chown root:root /var/www/company-site
sudo chmod 755 /var/www/company-site
sudo chown root:sftp_company_site /var/www/company-site/public
sudo chmod 775 /var/www/company-site/public
```

Tạo user cho từng người:

```bash
sudo adduser huudungvu
sudo adduser phuongnt_mkt1
sudo usermod -aG sftp_company_site huudungvu
sudo usermod -aG sftp_company_site phuongnt_mkt1
```

Khóa shell để user không SSH vào chạy lệnh:

```bash
sudo usermod -s /usr/sbin/nologin huudungvu
sudo usermod -s /usr/sbin/nologin phuongnt_mkt1
```

Thêm cấu hình SFTP chroot vào cuối file `/etc/ssh/sshd_config`:

```sshconfig
Match Group sftp_company_site
    ChrootDirectory /var/www/company-site
    ForceCommand internal-sftp
    AllowTcpForwarding no
    X11Forwarding no
    PermitTunnel no
```

Kiểm tra cấu hình SSH trước khi restart:

```bash
sudo sshd -t
sudo systemctl restart ssh
```

Sau khi đăng nhập SFTP, user sẽ thấy thư mục:

```text
/public
```

Bên thiết kế upload source vào:

```text
/public
```

## Đăng Nhập Bằng SSH Key

Nếu bên thiết kế gửi SSH public key, tạo `authorized_keys`:

```bash
sudo mkdir -p /home/huudungvu/.ssh
sudo nano /home/huudungvu/.ssh/authorized_keys
sudo chown -R huudungvu:huudungvu /home/huudungvu/.ssh
sudo chmod 700 /home/huudungvu/.ssh
sudo chmod 600 /home/huudungvu/.ssh/authorized_keys
```

Làm tương tự cho user còn lại.

Nếu dùng password tạm, yêu cầu đổi password sau khi bàn giao.

## Nginx Cho Website Tĩnh/PHP

Ví dụ domain `example.com`:

```nginx
server {
    listen 80;
    server_name example.com www.example.com;

    root /var/www/company-site/public;
    index index.html index.htm index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
}
```

Kiểm tra và reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Cấp SSL nếu domain đã trỏ DNS về VPS:

```bash
sudo certbot --nginx -d example.com -d www.example.com
```

## Nếu Source Là Node/Next/Docker

SFTP-only chỉ phù hợp cho upload file. Nếu source cần build/run app:

- Không cho bên thiết kế tự chạy lệnh trên VPS.
- Yêu cầu họ gửi build artifact hoặc Docker image.
- Mình tự cấu hình Docker Compose/Nginx deploy.
- Nếu cần CI/CD, dùng GitHub Actions/Docker registry thay vì cấp shell.

## Bàn Giao Cho Bên Thiết Kế

Gửi riêng từng người:

```text
Host: <IP_VPS hoặc domain>
Protocol: SFTP
Port: 22
Username: <username>
Password/SSH key: <thông tin riêng>
Upload folder: /public
```

Nhắc họ:

```text
Tài khoản này chỉ dùng để upload source website. Không có quyền SSH shell/root/VPS.
```

## Gợi Ý Quản Lý Sau Khi Tạo

Kiểm tra user:

```bash
getent group sftp_company_site
```

Thu hồi quyền một người:

```bash
sudo gpasswd -d huudungvu sftp_company_site
sudo usermod -L huudungvu
```

Xem dung lượng website:

```bash
sudo du -sh /var/www/company-site
```

Backup thư mục website:

```bash
sudo tar -czf /root/company-site-backup.tar.gz /var/www/company-site
```

## Rủi Ro Và Cách Giảm

Rủi ro:

- Upload source lỗi làm website không chạy.
- Upload file độc hại nếu source không được kiểm tra.
- Làm đầy disk VPS.
- Xung đột Nginx/SSL nếu cấu hình sai.
- PHP/WordPress plugin/theme có lỗ hổng.

Cách giảm:

- Snapshot VPS trước khi setup.
- Không cấp root/sudo.
- Chroot SFTP vào đúng thư mục website.
- Database riêng nếu website cần DB.
- Theo dõi disk bằng `df -h`, `du -sh`, `ncdu`.
- Kiểm tra Nginx bằng `nginx -t` trước khi reload.
