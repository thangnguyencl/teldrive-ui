// Centralized Vietnamese translations for the login / bootstrap flow and its
// status & error messages. No i18n framework is present in this project, so
// this module is the single source of user-facing strings for auth screens.
//
// NOTE: keys are semantic identifiers; values are Vietnamese text. English
// strings are kept for reference in the `en` table (not exported by default).

export const vi = {
  // Shared status / generic
  loading: "Đang xử lý…",
  pleaseWait: "Vui lòng chờ…",
  retry: "Thử lại",
  next: "Tiếp tục",
  login: "Đăng nhập",
  requestFailed: "Yêu cầu thất bại",
  serverUnreachable:
    "Không thể kết nối máy chủ. Hãy kiểm tra Teldrive đang chạy rồi thử lại.",

  // Password login form
  signIn: "Đăng nhập",
  username: "Tên đăng nhập",
  password: "Mật khẩu",
  usernameAndPasswordRequired: "Cần nhập tên đăng nhập và mật khẩu",
  invalidCredentials: "Tên đăng nhập hoặc mật khẩu không đúng",
  tooManyAttempts: "Quá nhiều lần thử. Vui lòng thử lại sau.",
  usernameRequired: "Cần nhập tên đăng nhập",
  passwordRequired: "Cần nhập mật khẩu",
  usernameInvalid:
    "Tên đăng nhập 3-64 ký tự: chữ, số, dấu chấm, gạch ngang, gạch dưới hoặc @ (không khoảng trắng)",
  passwordTooShort: "Mật khẩu phải có ít nhất 8 ký tự",

  // Bootstrap (create admin account)
  bootstrapTitle: "Tạo tài khoản quản trị",
  bootstrapDescription:
    "Xác thực tài khoản Telegram một lần, sau đó chọn tên đăng nhập và mật khẩu bạn sẽ dùng để đăng nhập về sau.",
  displayName: "Tên hiển thị",
  continueWithTelegram: "Tiếp tục với Telegram",
  changeCredentials: "Đổi thông tin",
  fixHighlightedFields: "Hãy sửa các trường được đánh dấu để tiếp tục.",

  // Telegram branch
  phoneNumber: "Số điện thoại",
  otpCode: "Mã OTP",
  twoFactorPassword: "Mật khẩu 2FA",
  phoneLogin: "Đăng nhập bằng SĐT",
  qrLogin: "Đăng nhập bằng QR",
  invalidOtp: "Mã OTP không đúng",
  attemptExpired: "Phiên đăng nhập đã hết hạn. Vui lòng thử lại.",
  userNotAllowed: "Người dùng không được phép",
  passwordAuthRequired: "Cần đăng nhập bằng tên đăng nhập và mật khẩu",

  // Server error messages (mapped by message/code)
  invalidCredentialsServer: "Thông tin đăng nhập không hợp lệ",
  bootstrapAlreadyCompleted: "Tài khoản quản trị đã được tạo trước đó",
  usernameAlreadyTaken: "Tên đăng nhập đã được sử dụng",
  telegramAuthNotAuthenticated: "Chưa xác thực Telegram xong",
  authAttemptConsumed: "Phiên xác thực đã được sử dụng",
  authAttemptNotBootstrap: "Phiên xác thực không thuộc quá trình khởi tạo",
  telegramSessionUnavailable: "Không có phiên Telegram khả dụng",
  passwordAuthDisabled: "Đăng nhập bằng mật khẩu đang tắt",

  // Phone picker
  searchCountry: "Tìm quốc gia…",
  countryCode: "Mã quốc gia",

  // Navigation / layout
  navMyDrive: "Tệp của tôi",
  navRecent: "Gần đây",
  navShared: "Đã chia sẻ",
  navStorage: "Dung lượng",
  appName: "Teldrive",
  searchPlaceholder: "Tìm kiếm… (Ctrl+K)",
  searchAria: "tìm kiếm",

  // Settings shell & tabs
  settingsTitle: "Cài đặt",
  tabGeneral: "Chung",
  tabAppearance: "Giao diện",
  tabAccount: "Tài khoản",
  tabInfo: "Thông tin",

  // Settings – General
  settingsUploads: "Tải lên",
  settingsUploadsDesc: "Cấu hình hành vi tải lên",
  settingsDisplay: "Hiển thị",
  settingsDisplayDesc: "Tùy chỉnh cách hiển thị nội dung",
  settingsSecurity: "Bảo mật",
  settingsSecurityDesc: "Cấu hình tùy chọn bảo mật",
  settingsOther: "Khác",
  settingsOtherDesc: "Các tùy chọn khác",
  resetAllSettings: "Đặt lại tất cả cài đặt",

  fieldUploadConcurrency: "Số luồng tải lên",
  fieldUploadConcurrencyDesc: "Số phần tải lên đồng thời",
  fieldUploadRetries: "Số lần thử lại khi tải lên",
  fieldUploadRetriesDesc: "Số lần thử lại cho mỗi phần tải lên",
  fieldUploadRetryDelay: "Độ trễ thử lại khi tải lên",
  fieldUploadRetryDelayDesc: "Độ trễ giữa các lần thử lại (mili giây)",
  fieldResizerHost: "Máy chủ thu nhỏ ảnh",
  fieldResizerHostDesc: "Máy chủ thu nhỏ ảnh (resizer) để thay đổi kích thước ảnh",
  fieldPageSize: "Kích thước trang",
  fieldPageSizeDesc: "Số mục trên mỗi trang",
  fieldSplitFileSize: "Kích thước chia tệp",
  fieldSplitFileSizeDesc: "Kích thước chia tệp cho tải lên nhiều phần",
  fieldEncryptFiles: "Mã hóa tệp",
  fieldEncryptFilesDesc: "Mã hóa tệp trước khi tải lên",
  fieldRandomChunking: "Chia khối ngẫu nhiên",
  fieldRandomChunkingDesc: "Ngẫu nhiên hóa tên các khối tệp",
  fieldRcloneProxy: "Proxy media Rclone",
  fieldRcloneProxyDesc: "Phát tệp trực tiếp từ Rclone Webdav",
  invalidUrl: "URL không hợp lệ",
  invalidFormat: "Định dạng không hợp lệ",
  invalidSettingValue: "Giá trị không hợp lệ cho cài đặt:",

  // Settings – Appearance
  themeMode: "Chế độ giao diện",
  themeModeDesc: "Chọn cách ứng dụng hiển thị với bạn.",
  themeLight: "Sáng",
  themeDark: "Tối",
  themeSystem: "Theo hệ thống",
  primaryColor: "Màu chính",
  primaryColorDesc: "Cá nhân hóa ứng dụng với màu yêu thích của bạn.",
  reset: "Đặt lại",
  toggleTheme: "Chuyển đổi giao diện",
  themeMenu: "Menu giao diện",
  chooseColor: "Chọn màu",

  // Settings – Info
  uiInformation: "Thông tin giao diện",
  version: "Phiên bản",
  development: "Bản phát triển",
  serverInformation: "Thông tin máy chủ",
  couldNotLoadServerVersion: "Không thể tải phiên bản máy chủ.",
  notAvailable: "Không có",

  // Settings – Account / bots / channels / sessions
  manageBots: "Quản lý bot",
  manageBotsDesc: "Thêm nhiều bot để tăng tốc độ tải lên.",
  invalidTokenFormat: "Định dạng token không hợp lệ",
  unknown: "Không xác định",
  current: "Hiện tại",
  created: "Đã tạo",
  location: "Vị trí",
  createChannel: "Tạo kênh",
  channelName: "Tên kênh",
  close: "Đóng",
  download: "Tải xuống",
  nextFile: "Tệp tiếp theo",
  prevFile: "Tệp trước đó",
  creating: "Đang tạo…",
  create: "Tạo",
  channelAdded: "Đã thêm kênh",
  channelDeleted: "Đã xóa kênh",
  deleteChannel: "Xóa kênh",
  deleteChannelConfirm: "Bạn có chắc muốn xóa kênh này?",
  removeAllBots: "Xóa tất cả bot",
  removeAllBotsConfirm: "Bạn có chắc muốn xóa tất cả bot?",
  actionCannotUndo: "Hành động này không thể hoàn tác.",
  cancel: "Hủy",
  reauthTitle: "Kết nối lại Telegram (OTP)",
  delete: "Xóa",
  sync: "Đồng bộ",
  reauthDesc: "Xác thực lại bằng mã OTP Telegram để làm mới phiên Telegram cho tài khoản này (dùng khi chuyển VPS hoặc phiên Telegram hết hạn). Mật khẩu đăng nhập và dữ liệu tệp không thay đổi.",
  reauthButton: "Đăng nhập lại Telegram (OTP)",
  reauthConnectButton: "Kết nối lại Telegram (OTP)",
  reauthSendCode: "Gửi mã OTP",
  reauthVerifyOtp: "Xác minh OTP",
  reauthVerifyPassword: "Xác minh mật khẩu 2FA",
  reauthWorking: "Đang xử lý…",
  reauthSuccess: "Đã làm mới phiên Telegram",
  phoneRequired: "Vui lòng nhập số điện thoại",
  otpRequired: "Vui lòng nhập mã OTP",
  twoFactorRequired: "Vui lòng nhập mật khẩu 2FA Telegram",
  no: "Không",
  yes: "Có",
  allBotsRemoved: "Đã xóa tất cả bot",
  failedRemoveBots: "Không thể xóa bot",
  channelsSynced: "Đã đồng bộ kênh",
  syncFailed: "Đồng bộ thất bại: lỗi không xác định.",
  tokensCopied: "Đã sao chép token",
  botsAdded: "Đã thêm bot",
  defaultChannelUpdated: "Đã cập nhật kênh mặc định",
  failedUpdateDefaultChannel: "Không thể cập nhật kênh mặc định: lỗi không xác định.",
  enterTokens: "Nhập token (mỗi dòng một token)",
  addBots: "Thêm bot",
  activeBots: "Bot đang hoạt động",
  copyAll: "Sao chép tất cả",
  removeAll: "Xóa tất cả",
  channels: "Kênh",
  channelsDesc: "Quản lý kênh đích.",
  selectDefaultChannel: "Chọn kênh mặc định",
  noChannels: "Không tìm thấy kênh. Nhấn nút đồng bộ để tải kênh từ Telegram.",
  activeSessions: "Phiên đang hoạt động",
  activeSessionsDesc: "Các thiết bị đang đăng nhập vào tài khoản của bạn.",

  // File operations / modals
  rename: "Đổi tên",
  createFolder: "Tạo thư mục",
  folderNameOrPath: "Tên hoặc đường dẫn thư mục",
  deleteFiles: "Xóa tệp",
  deleteConfirm: (n: number) => `Bạn có chắc muốn xóa ${n} tệp?`,
  shareFiles: "Chia sẻ tệp",
  setExpirationDate: "Đặt ngày hết hạn",
  linkExpirationDate: "Ngày hết hạn liên kết",
  setLinkPassword: "Đặt mật khẩu liên kết",
  publicLinkPassword: "Mật khẩu liên kết công khai",
  sharingOn: "Đang bật chia sẻ",
  sharingOff: "Đang tắt chia sẻ",
  moveSuccess: (n: number) => `Đã di chuyển ${n} tệp`,
  openInVlc: "VLC",
  openInPot: "PotPlayer",
  share: "Chia sẻ",
  copyLink: "Sao chép liên kết",
  uploadFolder: "Tải thư mục lên",

  // Search menu
  last7Days: "7 ngày qua",
  last30Days: "30 ngày qua",
  last90Days: "90 ngày qua",
  customDate: "Tùy chọn",
  keywords: "Từ khóa",
  keywordsPlaceholder: "Tên tệp hoặc regex…",
  exactMatch: "Khớp chính xác",
  regularExpression: "Biểu thức chính quy",
  categories: "Danh mục",
  locationLabel: "Vị trí",
  currentFolder: "Thư mục hiện tại",
  everywhere: "Mọi nơi",
  specificPath: "Đường dẫn cụ thể (vd. /Movies)",
  dateModified: "Ngày sửa đổi",
  fromDate: "Từ",
  toDate: "Đến",
  search: "Tìm kiếm",
  catArchive: "Lưu trữ",
  catAudio: "Âm thanh",
  catImage: "Hình ảnh",
  catVideo: "Video",
  catDocument: "Tài liệu",
  catFolder: "Thư mục",
  catOther: "Khác",

  // Storage view
  totalStorage: "Tổng dung lượng",
  totalStorageDesc: "Tổng quan dung lượng ổ đĩa của bạn",
  usedSpace: "Đã dùng",
  totalFiles: "Tổng số tệp",
  uploadActivity: "Hoạt động tải lên",
  uploaded: "Đã tải lên",
  filesCount: (n: number) => `${n} tệp`,

  // Upload UI
  uploadComplete: "Tải lên hoàn tất",
  uploading: "Đang tải lên…",
  uploadOk: "Xong",
  contextMenu: "Tùy chọn tệp",
  showPassword: "Hiện mật khẩu",
  hidePassword: "Ẩn mật khẩu",
  uploadClose: "Đóng",
  uploadExpand: "Mở rộng",
  uploadCollapse: "Thu gọn",
  uploadSummaryDone: "Đã tải lên",
  uploadFailedCount: "Thất bại",
  uploadFiles: "Tải tệp lên",
  cancelUpload: "Hủy tải lên",
  failed: "Thất bại",
  albumCover: "Ảnh bìa album",
  unknownArtist: "Nghệ sĩ không xác định",
  unknownTitle: "Tiêu đề không xác định",
  progress: "tiến độ",
  volume: "âm lượng",

  // Share access page
  passwordProtected: "Liên kết này được bảo vệ bằng mật khẩu",
  enterPassword: "Nhập mật khẩu",
  invalidPassword: "Mật khẩu không hợp lệ",
  unlock: "Mở khóa",

  // Profile
  loggedInAs: "Đang đăng nhập bằng",
  settings: "Cài đặt",
  logout: "Đăng xuất",
  profileMenu: "Menu tài khoản",

  // Errors / misc
  error: "Lỗi",
  genericError: "Đã xảy ra lỗi",
  untitledFolder: "Thư mục chưa đặt tên",
  uploadFailed: "Tải lên thất bại",
  // Backup & Restore
  tabBackup: "Sao lưu",
  backupExportTitle: "Sao lưu dữ liệu",
  backupExportDesc: "Tạo gói .tar.gz chứa manifest.json, metadata.json và ghi chú cấu hình để khôi phục sang bản cài mới.",
  backupExportNote: "Gói sao lưu không chứa mật khẩu hay khóa bí mật. Các phần tệp chỉ trỏ tới message ID trong kênh Telegram, nên khi khôi phục bạn cần có quyền truy cập các kênh đã liệt kê.",
  backupExportButton: "Xuất gói sao lưu (.tar.gz)",
  backupMetadataOnlyNote: "Lưu ý: gói sao lưu mặc định chỉ chứa metadata (manifest.json, metadata.json, CONFIG_README.txt) — không phải bản dump cơ sở dữ liệu đầy đủ, không thay thế pg_dump.",
  backupIncludeDbDump: "Kèm dump cơ sở dữ liệu PostgreSQL (postgres.dump)",
  backupIncludeDbDumpDesc: "Thêm tệp SQL dump đầy đủ (pg_dump) vào gói. Chậm hơn và gói sẽ lớn hơn; dùng khi muốn khôi phục toàn bộ trạng thái DB.",
  backupBundleHasDbDump: "Gói có kèm dump cơ sở dữ liệu (postgres.dump)",
  backupBundleHasDbDumpDesc: "Có thể chọn nạp lại toàn bộ CSDL (users/password_hash, files, channels, bots, kv, scan_tasks, ...) trước khi áp metadata.",
  backupRestoreDbDump: "Khôi phục kèm DB dump (ghi đè CSDL hiện tại)",
  backupDbRestored: "Đã nạp DB dump",
  backupExporting: "Đang xuất…",
  backupExported: "Đã xuất gói sao lưu",
  backupExportFailed: "Xuất gói sao lưu thất bại",
  backupImportTitle: "Khôi phục dữ liệu",
  backupImportDesc: "Chọn gói .tar.gz đã sao lưu, xem trước nội dung, sau đó khôi phục vào tài khoản đang đăng nhập.",
  backupChooseFile: "Chọn tệp .tar.gz",
  backupChangeFile: "Chọn tệp khác",
  backupSelectedFile: "Tệp đã chọn",
  backupPreviewLoading: "Đang kiểm tra gói sao lưu…",
  backupPreviewFailed: "Không đọc được gói sao lưu",
  backupCompatible: "Tương thích – có thể khôi phục",
  backupIncompatible: "Không tương thích với phiên bản hiện tại",
  backupIncompatibleHint: "Gói sao lưu được tạo bởi phiên bản Teldrive mới hơn. Hãy nâng cấp máy chủ rồi thử lại.",
  backupStatFolders: "Thư mục",
  backupStatFiles: "Tệp",
  backupStatSize: "Tổng dung lượng",
  backupStatSchema: "Schema",
  backupExportedAt: "Thời điểm xuất",
  backupSourceUser: "Người dùng gốc",
  backupTargetUser: "Khôi phục vào",
  backupCurrentAdmin: "Quản trị hiện tại",
  backupRemapNote: "Mọi thư mục và tệp sẽ được gán cho tài khoản quản trị đang đăng nhập (user_id được remap).",
  backupNoSessionTitle: "Không có phiên Telegram",
  backupNoSessionDesc: "Teldrive chưa có phiên Telegram hợp lệ cho tài khoản này. Tệp vẫn được khôi phục nhưng sẽ không thể tải/stream cho tới khi bạn đăng nhập Telegram lại.",
  backupChannelsTitle: "Kênh Telegram cần quyền truy cập",
  backupChannelsDesc: "Các tệp chỉ trỏ tới message ID trong những kênh dưới đây. Tài khoản Telegram của bạn phải là thành viên có quyền đọc các kênh này.",
  backupChannelOk: "Có quyền",
  backupChannelMissing: "Thiếu quyền",
  backupChannelUnknown: "Kênh không tên",
  backupMissingChannelsWarn: "Kênh thiếu quyền truy cập",
  backupImportButton: "Khôi phục",
  backupImporting: "Đang khôi phục…",
  backupImportFailed: "Khôi phục thất bại",
  backupImported: "Khôi phục hoàn tất",
  backupConfirmTitle: "Xác nhận khôi phục",
  backupConfirmDesc: "Dữ liệu trong gói sẽ được thêm vào tài khoản hiện tại. Các mục trùng tên trong cùng thư mục sẽ được cập nhật thay vì nhân bản. Bạn có chắc muốn tiếp tục?",
  backupConfirmYes: "Khôi phục ngay",
  backupReportTitle: "Kết quả khôi phục",
  backupReportSummary: "Đã khôi phục",
  backupRemappedTo: "Gán cho người dùng",
  backupFrom: "từ",
  backupChannelsNeeded: "Kênh cần quyền truy cập",
  backupChannelSectionTitle: "Sao lưu lên kênh Telegram",
  backupChannelSectionDesc: "Gửi gói sao lưu trực tiếp lên một kênh Telegram bằng phiên MTProto của tài khoản (không giới hạn 50 MB của Bot API, không phụ thuộc Cloudflare).",
  backupSendToChannel: "Gửi bản sao lưu lên kênh Telegram",
  backupSendToChannelDesc: "Dùng phiên Telegram hiện có để upload gói lên kênh; file có tên teldrive-backup_<thời-gian>_<meta|pgdump>.tar.gz kèm caption chứa phiên bản, thời gian, cờ postgres.dump, dung lượng và sha256.",
  backupChannelSelect: "Kênh đích",
  backupChannelSelectPlaceholder: "Chọn kênh…",
  backupChannelCustomId: "Hoặc nhập Channel/Chat ID riêng",
  backupChannelCustomIdPlaceholder: "Ví dụ: -1001234567890 hoặc 3993163254",
  backupChannelNoChannels: "Chưa có kênh nào trong tab Tài khoản. Hãy nhập Channel ID ở dưới hoặc đồng bộ kênh trước.",
  backupChannelRequired: "Vui lòng chọn kênh hoặc nhập Channel ID",
  backupChannelSendButton: "Gửi lên kênh Telegram",
  backupChannelSending: "Đang gửi lên Telegram…",
  backupChannelSent: "Đã gửi bản sao lưu lên kênh Telegram",
  backupChannelSendFailed: "Gửi bản sao lưu lên kênh thất bại",
  backupChannelSendResultTitle: "Đã gửi bản sao lưu lên kênh",
  backupChannelSendResultChannel: "Kênh",
  backupChannelSendResultMessageId: "Message ID",
  backupChannelSendResultFileName: "Tệp",
  backupChannelSendResultSize: "Dung lượng",
  backupChannelSendResultSha: "SHA-256",
  backupChannelSendResultCaption: "Caption",
  backupChannelSecurityNote: "Cảnh báo bảo mật: nếu bật kèm postgres.dump, gói chứa password_hash, session/bot token và dữ liệu CSDL nhạy cảm — hãy chỉ gửi vào kênh riêng tư mà bạn là quản trị viên duy nhất.",
  backupChannelSearchLatest: "Tự tìm bản sao lưu mới nhất trên kênh",
  backupChannelSearching: "Đang quét lịch sử kênh…",
  backupChannelNotFound: "Không tìm thấy bản sao lưu teldrive-backup_* hợp lệ trên kênh này",
  backupChannelSearchFailed: "Quét kênh Telegram thất bại",
  backupChannelLatestTitle: "Bản sao lưu mới nhất trên kênh",
  backupChannelLatestFile: "Tên tệp",
  backupChannelLatestTime: "Thời gian tạo",
  backupChannelLatestSize: "Dung lượng",
  backupChannelLatestHasDbDump: "Kèm postgres.dump",
  backupChannelLatestSha: "SHA-256",
  backupChannelLatestMessageId: "Message ID",
  backupChannelLatestYes: "Có",
  backupChannelLatestNo: "Không",
  backupChannelRestoreFromChannel: "Tải về & khôi phục từ kênh",
  backupChannelRestoring: "Đang tải và khôi phục từ kênh…",
  backupChannelRestoreConfirmTitle: "Xác nhận khôi phục từ kênh Telegram",
  backupChannelRestoreConfirmDesc: "Bản sao lưu sẽ được tải từ kênh Telegram về máy chủ rồi khôi phục vào tài khoản hiện tại. Kiểm tra kỹ tên tệp, dung lượng và có kèm postgres.dump hay không trước khi tiếp tục.",
  backupChannelRestored: "Đã khôi phục từ kênh Telegram",
  backupChannelRestoreFailed: "Khôi phục từ kênh thất bại",
  backupChannelRestoreAlreadySelected: "Đang khôi phục bản sao lưu từ kênh Telegram",
  backupChannelUseThisChannel: "Dùng kênh này",
  backupChannelScanChannel: "Kênh cần quét",
  backupChannelStepChoose: "1. Chọn kênh (hoặc nhập Channel ID)",
  backupChannelStepLatest: "2. Tìm bản sao lưu mới nhất",
  backupChannelStepRestore: "3. Xem trước & khôi phục",
  backupJobStageQueued: "Đang xếp hàng…",
  backupJobStagePackaging: "Đang đóng gói bản sao lưu (có thể mất lâu nếu kèm postgres.dump)…",
  backupJobStageResolvingChannel: "Đang kiểm tra kênh Telegram…",
  backupJobStageUploading: "Đang tải lên kênh Telegram…",
  backupJobStageSearching: "Đang tìm bản sao lưu trên kênh…",
  backupJobStageDownloading: "Đang tải bản sao lưu từ kênh…",
  backupJobStageRestoring: "Đang khôi phục dữ liệu…",
  backupJobStageDone: "Hoàn tất",
  backupJobStageFailed: "Thất bại",
  backupChannelJobTimeout: "Quá thời gian chờ xử lý (job vẫn có thể đang chạy nền). Hãy kiểm tra lại kênh trước khi thử lại.",
  backupChannelSendCanceled: "Đã huỷ theo dõi tiến trình gửi",
  backupChannelRestoreCanceled: "Đã huỷ theo dõi tiến trình khôi phục",
  backupChannelRetry: "Thử lại",
  backupChannelCancel: "Huỷ",
  backupChannelCancelJob: "Huỷ / đóng",
  backupChannelDbDumpSlowWarning: "Khi bật kèm postgres.dump, việc tạo dump + tải lên có thể mất vài chục giây đến vài phút (tùy dung lượng CSDL). Tiến trình chạy nền trên máy chủ nên trình duyệt có thể đóng mà không làm mất job; bạn vẫn có thể tải lại trang và kiểm tra kênh.",
  backupChannelIdHint: "Hỗ trợ cả dạng -100xxxxxxxxxx (supergroup của Telegram) và ID kênh trong Teldrive (ví dụ 3993163254).",
  backupChannelInvalidId: "Channel ID không hợp lệ",

} as const;

export type AuthMessageKey = keyof typeof vi;

/**
 * Look up a Vietnamese string by semantic key.
 * Function-valued entries (e.g. pluralised messages) must be called via
 * `tFn(key)(arg)`; `t` is typed to only accept string entries.
 */
export function t<K extends {
  [P in keyof typeof vi]: (typeof vi)[P] extends string ? P : never;
}[keyof typeof vi]>(key: K): string {
  return vi[key] as string;
}

/** Resolve a function-valued translation (e.g. message with a count). */
export function tFn<K extends {
  [P in keyof typeof vi]: (typeof vi)[P] extends (...args: never[]) => string ? P : never;
}[keyof typeof vi]>(key: K): (typeof vi)[K] {
  return vi[key];
}

/**
 * Translate a server-supplied error message (English) into Vietnamese when
 * it matches a known message. Unknown messages are returned unchanged so the
 * real server error is never hidden.
 */
const SERVER_MESSAGES: Record<string, string> = {
  "invalid credentials": vi.invalidCredentialsServer,
  "bootstrap already completed": vi.bootstrapAlreadyCompleted,
  "username already taken": vi.usernameAlreadyTaken,
  "telegram auth attempt is not authenticated": vi.telegramAuthNotAuthenticated,
  "auth attempt already consumed": vi.authAttemptConsumed,
  "auth attempt was not created for bootstrap": vi.authAttemptNotBootstrap,
  "no telegram session available": vi.telegramSessionUnavailable,
  "telegram account does not match the signed-in user": "Tài khoản Telegram không khớp với tài khoản đang đăng nhập",
  "password auth disabled": vi.passwordAuthDisabled,
  "user not allowed": vi.userNotAllowed,
  "password auth required": vi.passwordAuthRequired,
  "Authorization is required": vi.passwordAuthRequired,
};

export function translateServerMessage(message: string): string {
  const trimmed = message.trim();
  if (SERVER_MESSAGES[trimmed]) {
    return SERVER_MESSAGES[trimmed];
  }
  if (trimmed === "PHONE_CODE_INVALID") {
    return vi.invalidOtp;
  }
  return message;
}

export default vi;
