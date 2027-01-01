// Messages for the @tw-material/file-browser component (it renders its own
// built-in action labels via react-intl, using ids like
// "Fb.actions.<actionId>.button.name" / "Fb.actionGroups.<group>").
// Pass these through the <FileBrowser i18n={{ messages, locale }} /> prop.

export const fbMessages: Record<string, string> = {
  "Fb.fileList.nothingToShow": "Không có gì để hiển thị",
  "Fb.fileList.selected": "Đã chọn",

  "Fb.actionGroups.Options": "Tùy chọn",
  "Fb.actionGroups.Sort": "Kiểu sắp xếp",
  "Fb.actionGroups.View": "Kiểu hiển thị",
  "Fb.actionGroups.Add": "Thêm mới",
  "Fb.actionGroups.Actions": "Hành động",
  "Fb.actionGroups.OpenOptions": "Mở bằng",

  "Fb.actions.open_parent_folder.button.name": "Đi lên thư mục cha",
  "Fb.actions.open_parent_folder.button.tooltip": "Đi lên thư mục cha",
  "Fb.actions.open_selection.button.name": "Mở mục đã chọn",
  "Fb.actions.select_all_files.button.name": "Chọn tất cả tệp",
  "Fb.actions.clear_selection.button.name": "Bỏ chọn",
  "Fb.actions.enable_list_view.button.name": "Chế độ danh sách",
  "Fb.actions.enable_grid_view.button.name": "Chế độ lưới",
  "Fb.actions.enable_tile_view.button.name": "Chế độ ô lớn",
  "Fb.actions.sort_files_by_name.button.name": "Sắp xếp theo tên",
  "Fb.actions.sort_files_by_size.button.name": "Sắp xếp theo kích thước",
  "Fb.actions.sort_files_by_date.button.name": "Sắp xếp theo ngày",
  "Fb.actions.toggle_hidden_files.button.name": "Hiện tệp ẩn",
  "Fb.actions.toggle_show_folders_first.button.name": "Hiện thư mục trước",
  "Fb.actions.select_mode.button.name": "Chế độ chọn",
  "Fb.actions.create_folder.button.name": "Tạo thư mục",
  "Fb.actions.upload_files.button.name": "Tải tệp lên",
  "Fb.actions.upload_files.button.tooltip": "Tải tệp lên",
  "Fb.actions.download_files.button.name": "Tải xuống",
  "Fb.actions.delete_files.button.name": "Xóa",
  "Fb.actions.paste_files.button.name": "Dán",
  "Fb.actions.cut_files.button.name": "Cắt",
  "Fb.actions.rename_file.button.name": "Đổi tên",
};

export default fbMessages;
