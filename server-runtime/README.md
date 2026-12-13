> Legacy compatibility integration. New deployments should use the native
> `/api/admin/server-manager/*` controller in BE `develop` (`fd12671` or later).
> Do not install this old gateway interception for a new native-BE deployment.
> Existing installations can remain during migration; see the main README.

# Kết nối trang Điều khiển server với VM

Trang /admin/server-control chỉ giữ trạng thái hiển thị trong bộ nhớ. Nó dùng phiên đăng nhập của web để gọi /api/admin/server-manager/* tại cùng API base URL với BE. Cấu hình, Git, build, backup, job và log vẫn nằm trên VM.

## Luồng hoạt động

1. FE gửi Bearer access token qua axiosInstance, có refresh token theo cơ chế hiện tại.
2. API gateway trên VM gọi GET /api/users/me của BE để xác thực JWT/phiên/tình trạng tài khoản; dùng role do BE đọc từ database.
3. Chỉ role admin được chuyển tiếp tới Agent 127.0.0.1:8787.
4. Agent xử lý job bằng các worker hiện có. FE nhận id và poll trạng thái; tác vụ không phụ thuộc việc trình duyệt còn mở.

Module gateway nằm trong thư mục này để toàn bộ mã tích hợp được version cùng nhánh merge/2web. Nó chạy phía server, không được import vào Vite/browser và không chứa .env hay token quản trị riêng. BE không cần đổi source: kiểm tra xác thực sử dụng route hiện hữu của BE. Module được gắn vào gateway HTTP của relay, không sửa giao thức UDP.

## Cài vào VM hiện tại

Chép ba file sau vào một thư mục riêng trong VM:

- manager-agent-client.cjs
- server-manager-proxy.cjs
- Install-VMBridge.ps1

Chạy Install-VMBridge.ps1 bằng tài khoản quản trị Windows trong VM. Script kiểm tra không có phòng/kết nối/tác vụ quản trị đang chạy, sao lưu gateway cũ, kiểm tra cú pháp, cài module vào C:\TrollArena\Relay, rồi khởi động lại đúng task TrollArena-Relay. Nếu kiểm tra sau cài thất bại, script khôi phục gateway cũ.

Module chỉ phụ thuộc Node built-in. Giữ Node có global fetch và dịch vụ Agent hiện tại chạy ở loopback. Các lần deploy BE/FE sau không ghi đè module trong thư mục Relay. Thông tin cài/backup nằm tại C:\TrollArena\Relay\bridge-install.json.

Khi cập nhật gateway gốc của relay trong tương lai, giữ hook SERVER_MANAGER_WEB_BRIDGE_V1 hoặc chạy lại installer sau khi kiểm tra thay đổi.

## Cấu hình FE

    VITE_API_BASE_URL=https://api-capstone-mini.kaelvercula.me

Đây là URL công khai, không có thông tin đăng nhập. Production gọi trực tiếp URL này.
Trên nhánh fix/local-BE-FE, npm run dev/dev:local chuyển /api tới BE local
127.0.0.1:3000 (đổi cổng bằng DEV_LOCAL_API_TARGET). Proxy giữ Origin của trình
duyệt để BE kiểm tra đúng FRONTEND_URL. Muốn dùng BE public trực tiếp, chạy
npm run dev:vm. Không cài gateway legacy này trên máy dev.

## API

- GET /api/admin/server-manager/overview
- GET /api/admin/server-manager/jobs/:id
- POST /api/admin/server-manager/jobs
- POST /api/admin/server-manager/rooms/:id/close
- GET /api/admin/server-manager/client-builds/:id/download
- GET /api/admin/server-manager/env?app=BE|FE

POST jobs giữ contract Agent cũ: target GAME|CLIENT|BE|FE, action Branches|Build|Deploy|Backup|Rollback|Probe|Status|SaveEnv tùy target. Branch dùng branch, build server có duration tính bằng giây, deploy/rollback server có version. SaveEnv gửi env và chỉ lưu trên VM; cần deploy riêng để áp dụng.

Role admin bao gồm quyền build/deploy, đóng phòng và đọc/sửa cấu hình. Các request này được đánh dấu sensitive để axios không ghi nội dung/log cấu hình vào console trong development. API trả no-store; không lưu dữ liệu quản lý vào localStorage/sessionStorage.

CORS của cầu nối được xác nhận qua chính BE. Thêm domain FE vào cấu hình CORS/FRONTEND_URL của BE khi dùng domain mới. Trình duyệt không nhận cleanup token, credential Git hay đường dẫn kết nối Agent.

## Kiểm tra

npm test kiểm tra 401/403, admin, CORS/preflight, giới hạn action/field, luồng ZIP và cấu hình với backend giả lập. npm run build kiểm tra bundle FE. Với VM thật, kiểm tra request chưa đăng nhập trả 401, tài khoản người chơi trả 403, admin nạp được overview và danh sách nhánh. Build/deploy thực tế có ảnh hưởng dịch vụ, chỉ chạy sau khi đã chọn đúng nhánh và xác nhận trên UI.

## Local FE with the native BE API

Use `npm run dev:vm` and a VM admin account when only FE runs locally. If BE also
runs locally, use `npm run dev:local` and configure `SERVER_MANAGER_REMOTE_*`
on that local BE as described in the main README. Do not install this legacy
gateway on the developer laptop or expose the private VM agent.
Login and management use the
same BE origin; there is no separate management target. The old
`DEV_SERVER_MANAGER_API_TARGET` setting is ignored. See the main README for
local BE testing and the native BE deployment prerequisite.
