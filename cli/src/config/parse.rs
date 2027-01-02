//! Reads a config file's text.

use super::{Config, FileNames, LayoutOptions};
use serde::Deserialize;
use serde_json::Value;

#[derive(Debug, thiserror::Error)]
pub enum ConfigError {
  #[error("not a config: {0}")]
  Syntax(serde_json::Error),
  #[error("componentsDir is required")]
  MissingComponentsDir,
  #[error("invalid {key}: {source}")]
  Value {
    key: String,
    source: serde_json::Error,
  },
}

// What a file may hold. Unknown keys, such as `$schema`, are ignored.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Raw {
  src_dir: Option<String>,
  components_dir: Option<String>,
  lib_dir: Option<String>,
  theme_dir: Option<String>,
  format_command: Option<String>,
  layout: Option<RawLayout>,
  filenames: Option<RawFileNames>,
  style: Option<Value>,
  package_manager: Option<Value>,
}

#[derive(Default, Deserialize)]
struct RawLayout {
  kind: Option<Value>,
  barrel: Option<bool>,
}

#[derive(Default, Deserialize)]
struct RawFileNames {
  lib: Option<Value>,
  hooks: Option<Value>,
  components: Option<Value>,
}

impl Config {
  /// A missing or empty option takes its default, except `srcDir`, which then
  /// means the config's own folder.
  pub fn parse(text: &str) -> Result<Self, ConfigError> {
    let file = read(text)?;
    let defaults = Self::default();

    Ok(Self {
      src_dir: file.src_dir.unwrap_or_default(),
      components_dir: filled(file.components_dir)
        .ok_or(ConfigError::MissingComponentsDir)?,
      lib_dir: filled(file.lib_dir).unwrap_or(defaults.lib_dir),
      theme_dir: filled(file.theme_dir).unwrap_or(defaults.theme_dir),
      format_command: filled(file.format_command)
        .unwrap_or(defaults.format_command),
      layout: layout(file.layout.unwrap_or_default(), defaults.layout)?,
      filenames: filenames(
        file.filenames.unwrap_or_default(),
        defaults.filenames,
      )?,
      style: choice("style", file.style, defaults.style)?,
      package_manager: choice(
        "packageManager",
        file.package_manager,
        defaults.package_manager,
      )?,
    })
  }
}

fn layout(
  raw: RawLayout,
  default: LayoutOptions,
) -> Result<LayoutOptions, ConfigError> {
  Ok(LayoutOptions {
    kind: choice("layout.kind", raw.kind, default.kind)?,
    barrel: raw.barrel.unwrap_or(default.barrel),
  })
}

fn filenames(
  raw: RawFileNames,
  default: FileNames,
) -> Result<FileNames, ConfigError> {
  Ok(FileNames {
    lib: choice("filenames.lib", raw.lib, default.lib)?,
    hooks: choice("filenames.hooks", raw.hooks, default.hooks)?,
    components: choice(
      "filenames.components",
      raw.components,
      default.components,
    )?,
  })
}

/// A value of the wrong type is reported by its key.
fn read(text: &str) -> Result<Raw, ConfigError> {
  let mut json = serde_json::Deserializer::from_str(text);
  let file = serde_path_to_error::deserialize(&mut json).map_err(|error| {
    let key = error.path().to_string();
    let source = error.into_inner();
    if key == "." || !source.is_data() {
      ConfigError::Syntax(source)
    } else {
      ConfigError::Value { key, source }
    }
  })?;
  json.end().map_err(ConfigError::Syntax)?;
  Ok(file)
}

fn filled(value: Option<String>) -> Option<String> {
  value.filter(|value| !value.is_empty())
}

fn choice<T: for<'de> Deserialize<'de>>(
  key: &'static str,
  value: Option<Value>,
  default: T,
) -> Result<T, ConfigError> {
  let name = match value {
    None => return Ok(default),
    Some(Value::String(name)) if name.is_empty() => return Ok(default),
    Some(Value::String(name)) => name,
    // Read as a name, so the error lists the allowed ones.
    Some(other) => other.to_string(),
  };
  T::deserialize(Value::String(name)).map_err(|source| ConfigError::Value {
    key: key.into(),
    source,
  })
}
