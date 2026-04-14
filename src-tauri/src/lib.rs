use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutEvent, ShortcutState};

const GLOBAL_SHORTCUT_EVENT: &str = "global-shortcut-trigger";

#[derive(Default)]
struct ShortcutRegistrationState {
  enabled: Mutex<bool>,
}

#[derive(Clone, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum ShortcutPayload {
  Pad { pad_id: u8 },
  Panic,
  ToggleLock,
}

fn emit_shortcut(app: &AppHandle, payload: ShortcutPayload) {
  let _ = app.emit(GLOBAL_SHORTCUT_EVENT, payload);
}

fn payload_from_shortcut(shortcut: &Shortcut) -> Option<ShortcutPayload> {
  match shortcut.key {
    Code::Digit1 => Some(ShortcutPayload::Pad { pad_id: 1 }),
    Code::Digit2 => Some(ShortcutPayload::Pad { pad_id: 2 }),
    Code::Digit3 => Some(ShortcutPayload::Pad { pad_id: 3 }),
    Code::Digit4 => Some(ShortcutPayload::Pad { pad_id: 4 }),
    Code::KeyQ => Some(ShortcutPayload::Pad { pad_id: 5 }),
    Code::KeyW => Some(ShortcutPayload::Pad { pad_id: 6 }),
    Code::KeyE => Some(ShortcutPayload::Pad { pad_id: 7 }),
    Code::KeyR => Some(ShortcutPayload::Pad { pad_id: 8 }),
    Code::KeyA => Some(ShortcutPayload::Pad { pad_id: 9 }),
    Code::KeyS => Some(ShortcutPayload::Pad { pad_id: 10 }),
    Code::KeyD => Some(ShortcutPayload::Pad { pad_id: 11 }),
    Code::KeyF => Some(ShortcutPayload::Pad { pad_id: 12 }),
    Code::KeyZ => Some(ShortcutPayload::Pad { pad_id: 13 }),
    Code::KeyX => Some(ShortcutPayload::Pad { pad_id: 14 }),
    Code::KeyC => Some(ShortcutPayload::Pad { pad_id: 15 }),
    Code::KeyV => Some(ShortcutPayload::Pad { pad_id: 16 }),
    Code::Space => Some(ShortcutPayload::Panic),
    Code::KeyM => Some(ShortcutPayload::ToggleLock),
    _ => None
  }
}

fn shortcuts() -> [Shortcut; 18] {
  [
    Shortcut::new(None, Code::Digit1),
    Shortcut::new(None, Code::Digit2),
    Shortcut::new(None, Code::Digit3),
    Shortcut::new(None, Code::Digit4),
    Shortcut::new(None, Code::KeyQ),
    Shortcut::new(None, Code::KeyW),
    Shortcut::new(None, Code::KeyE),
    Shortcut::new(None, Code::KeyR),
    Shortcut::new(None, Code::KeyA),
    Shortcut::new(None, Code::KeyS),
    Shortcut::new(None, Code::KeyD),
    Shortcut::new(None, Code::KeyF),
    Shortcut::new(None, Code::KeyZ),
    Shortcut::new(None, Code::KeyX),
    Shortcut::new(None, Code::KeyC),
    Shortcut::new(None, Code::KeyV),
    Shortcut::new(None, Code::Space),
    Shortcut::new(None, Code::KeyM)
  ]
}

fn register_shortcuts(app: &AppHandle) {
  let global_shortcut = app.global_shortcut();
  for shortcut in shortcuts() {
    if let Err(error) = global_shortcut.register(shortcut) {
      eprintln!("failed to register global shortcut: {error}");
    }
  }
}

fn unregister_shortcuts(app: &AppHandle) {
  let global_shortcut = app.global_shortcut();
  for shortcut in shortcuts() {
    if let Err(error) = global_shortcut.unregister(shortcut) {
      eprintln!("failed to unregister global shortcut: {error}");
    }
  }
}

fn handle_shortcut(app: &AppHandle, shortcut: &Shortcut, event: ShortcutEvent) {
  if event.state != ShortcutState::Pressed {
    return;
  }

  if let Some(payload) = payload_from_shortcut(shortcut) {
    emit_shortcut(app, payload);
  }
}

#[tauri::command]
fn set_global_shortcuts_enabled(
  app: AppHandle,
  state: State<'_, ShortcutRegistrationState>,
  enabled: bool
) -> Result<(), String> {
  let mut current = state.enabled.lock().map_err(|error| error.to_string())?;
  if *current == enabled {
    return Ok(());
  }

  if enabled {
    register_shortcuts(&app);
  } else {
    unregister_shortcuts(&app);
  }

  *current = enabled;
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(ShortcutRegistrationState::default())
    .plugin(
      tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, shortcut, event| handle_shortcut(app, shortcut, event))
        .build()
    )
    .invoke_handler(tauri::generate_handler![set_global_shortcuts_enabled])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
