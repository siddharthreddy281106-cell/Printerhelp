use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativePrinterCapabilities {
    pub supports_color: bool,
    pub supports_duplex: bool,
    pub supported_paper_sizes: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativePrinterInfo {
    pub system_name: String,
    pub display_name: String,
    pub is_default: bool,
    pub is_online: bool,
    pub is_available: bool,
    pub capabilities: NativePrinterCapabilities,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativePrintRequest {
    pub job_id: String,
    pub printer_name: String,
    pub signed_download_url: String,
    pub sanitized_filename: String,
    pub copies: u32,
    pub color_mode: String,
    pub sides: String,
    pub paper_size: String,
    pub page_range: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativePrintResult {
    pub windows_job_id: Option<u32>,
    pub status: String,
}

#[tauri::command]
fn list_windows_printers() -> Result<Vec<NativePrinterInfo>, String> {
    #[cfg(target_os = "windows")]
    {
        // Enumerate installed Windows printers via Win32 EnumPrintersW + GetDefaultPrinterW
        // Implementation completed in Phase 3 on Windows build runner.
        Err("Windows Print Spooler enumeration binding pending Phase 3 compilation on Windows.".into())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("Windows Print Spooler is only available on Windows 10/11.".into())
    }
}

#[tauri::command]
fn test_printer_connectivity(printer_name: String) -> Result<bool, String> {
    if printer_name.trim().is_empty() {
        return Err("Printer name is required.".into());
    }
    #[cfg(target_os = "windows")]
    {
        let _ = printer_name;
        Err("Win32 OpenPrinter connectivity check pending Phase 3 compilation on Windows.".into())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = printer_name;
        Err("Windows Print Spooler is only available on Windows 10/11.".into())
    }
}

#[tauri::command]
async fn print_pdf_job(request: NativePrintRequest) -> Result<NativePrintResult, String> {
    if request.printer_name.trim().is_empty() || request.signed_download_url.trim().is_empty() {
        return Err("Missing printer name or signed document URL.".into());
    }
    #[cfg(target_os = "windows")]
    {
        let _ = request;
        Err("Win32 PDF spooling pipeline pending Phase 3 compilation on Windows.".into())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = request;
        Err("Native Windows printing requires running on Windows 10/11.".into())
    }
}

#[tauri::command]
fn cancel_windows_print_job(printer_name: String, windows_job_id: u32) -> Result<(), String> {
    let _ = (printer_name, windows_job_id);
    Err("Windows print job cancellation is only available on Windows 10/11.".into())
}

#[tauri::command]
fn get_app_runtime_info() -> serde_json::Value {
    serde_json::json!({
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "appVersion": env!("CARGO_PKG_VERSION"),
    })
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .invoke_handler(tauri::generate_handler![
            list_windows_printers,
            test_printer_connectivity,
            print_pdf_job,
            cancel_windows_print_job,
            get_app_runtime_info,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Printerhelp desktop application");
}
