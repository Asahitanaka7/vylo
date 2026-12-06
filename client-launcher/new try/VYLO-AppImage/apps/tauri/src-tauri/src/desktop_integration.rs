#[cfg(target_os = "linux")]
use std::fs;
use std::path::Path;
#[cfg(target_os = "linux")]
use std::path::PathBuf;

#[cfg(any(target_os = "linux", test))]
fn desktop_exec_path(path: &Path) -> Result<String, String> {
    let path = path
        .to_str()
        .ok_or("The AppImage path must use valid UTF-8 characters.")?;
    if path.contains('\n') || path.contains('\r') {
        return Err("The AppImage path cannot be represented in a desktop entry.".into());
    }
    Ok(format!(
        "\"{}\"",
        path.replace('\\', "\\\\")
            .replace('"', "\\\"")
            .replace('%', "%%")
    ))
}

#[cfg(target_os = "linux")]
pub fn register_appimage_entry(app: &tauri::AppHandle) -> Result<(), String> {
    let Some(appimage) = std::env::var_os("APPIMAGE").map(PathBuf::from) else {
        return Ok(());
    };
    let application_id = &app.config().identifier;
    let application_name = app.config().product_name.as_deref().unwrap_or("VYLO");
    let appimage = fs::canonicalize(&appimage)
        .map_err(|error| format!("Could not resolve the application image path: {error}"))?;
    if !appimage.is_file() {
        return Err("The AppImage path is not a file.".into());
    }
    let appdir = std::env::var_os("APPDIR")
        .map(PathBuf::from)
        .ok_or("The AppImage runtime did not provide APPDIR.")?;
    let bundled_icon = appdir.join(format!(
        "usr/share/icons/hicolor/256x256/apps/{application_id}.png"
    ));
    if !bundled_icon.is_file() {
        return Err("The AppImage does not contain its application icon.".into());
    }
    let data_dir = dirs::data_local_dir().ok_or("Could not find the XDG data directory.")?;
    let applications_dir = data_dir.join("applications");
    let icon_dir = data_dir.join("icons/hicolor/256x256/apps");
    fs::create_dir_all(&applications_dir)
        .map_err(|error| format!("Could not create the applications menu entry: {error}"))?;
    fs::create_dir_all(&icon_dir)
        .map_err(|error| format!("Could not create the application icon directory: {error}"))?;
    fs::copy(bundled_icon, icon_dir.join(format!("{application_id}.png")))
        .map_err(|error| format!("Could not install the application icon: {error}"))?;

    let executable = desktop_exec_path(&appimage)?;
    let entry = format!(
        "[Desktop Entry]\nType=Application\nName={application_name}\nComment={application_name} Minecraft launcher\nExec={executable} %U\nIcon={application_id}\nCategories=Game;\nTerminal=false\n"
    );
    fs::write(
        applications_dir.join(format!("{application_id}.desktop")),
        entry,
    )
    .map_err(|error| format!("Could not register the application in the menu: {error}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn desktop_exec_path_quotes_special_characters() {
        assert_eq!(
            desktop_exec_path(Path::new("/home/test/VYLO % beta/launcher")).unwrap(),
            "\"/home/test/VYLO %% beta/launcher\""
        );
        assert!(desktop_exec_path(Path::new("/home/test/VYLO\nlauncher")).is_err());
    }
}
