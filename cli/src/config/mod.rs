//! Maratus's options, as `maratus.json` holds them.

mod choices;
mod parse;
pub mod repository;

pub use choices::{
  FileNaming, Layout, PACKAGE_MANAGERS, PackageManager, Style,
};
pub use parse::ConfigError;

use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Config {
  pub src_dir: String,
  pub components_dir: String,
  pub lib_dir: String,
  pub theme_dir: String,
  /// `:` formats nothing.
  pub format_command: String,
  pub layout: LayoutOptions,
  pub filenames: FileNames,
  pub style: Style,
  /// `init` always saves one, but a person may leave it out.
  pub package_manager: Option<PackageManager>,
}

#[derive(Debug, Serialize)]
pub struct LayoutOptions {
  pub kind: Layout,
  pub barrel: bool,
}

#[derive(Debug, Serialize)]
pub struct FileNames {
  pub lib: FileNaming,
  pub hooks: FileNaming,
  pub components: FileNaming,
}

impl Default for Config {
  /// What `init` saves without prompts, apart from `package_manager`, which
  /// has no default.
  fn default() -> Self {
    Self {
      src_dir: "src".into(),
      components_dir: "components".into(),
      lib_dir: "lib".into(),
      theme_dir: "styles".into(),
      format_command: ":".into(),
      layout: LayoutOptions {
        kind: Layout::Nested,
        barrel: false,
      },
      filenames: FileNames {
        lib: FileNaming::KebabCase,
        hooks: FileNaming::KebabCase,
        components: FileNaming::MatchExport,
      },
      style: Style::CssFiles,
      package_manager: None,
    }
  }
}

impl Config {
  pub fn to_json(&self) -> String {
    let json =
      serde_json::to_string_pretty(self).expect("a config always serialises");
    json + "\n"
  }
}
