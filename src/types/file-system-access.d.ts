/**
 * 專案使用的 TypeScript DOM 型別尚未收錄 File System Access API。
 * 只補這個工作區實際呼叫的選擇資料夾與讀寫授權。
 */

/** 向瀏覽器詢問或要求檔案控制代碼權限時的範圍。 */
interface FileSystemHandlePermissionDescriptor {
  /** read 只能列檔；這個工作區存版本需要 readwrite。 */
  mode?: 'read' | 'readwrite';
}

interface FileSystemHandle {
  /**
   * 查詢目前權限，不會彈出授權視窗。
   * @param descriptor 要查的讀寫範圍。
   * @returns granted、prompt 或 denied。
   */
  queryPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>;
  /**
   * 向使用者要求權限。必須發生在點擊之類的使用者動作裡。
   * @param descriptor 要取得的讀寫範圍。
   * @returns 使用者決定後的權限狀態。
   */
  requestPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>;
}

interface Window {
  /**
   * 開啟系統的資料夾選擇視窗。
   * @param options 記住的選擇器 id，以及要的讀寫模式。
   * @returns 使用者選取的資料夾。
   */
  showDirectoryPicker(options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: FileSystemHandle | string;
  }): Promise<FileSystemDirectoryHandle>;
}
