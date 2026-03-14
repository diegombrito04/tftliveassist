use tauri::Manager;

#[tauri::command]
fn set_overlay_window_visibility(app: tauri::AppHandle, visible: bool) -> Result<(), String> {
    let overlay = app
        .get_webview_window("overlay")
        .ok_or_else(|| "Overlay window is not available".to_string())?;

    if visible {
        overlay.show().map_err(|error| error.to_string())?;
    } else {
        overlay.hide().map_err(|error| error.to_string())?;
    }

    Ok(())
}

#[tauri::command]
fn is_overlay_window_visible(app: tauri::AppHandle) -> Result<bool, String> {
    let overlay = app
        .get_webview_window("overlay")
        .ok_or_else(|| "Overlay window is not available".to_string())?;

    overlay.is_visible().map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            set_overlay_window_visibility,
            is_overlay_window_visible
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
