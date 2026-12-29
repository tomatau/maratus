//! Maratus's options, as `maratus.json` holds them.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fmt;
use std::str::FromStr;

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

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Layout {
    Nested,
    Flat,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum FileNaming {
    KebabCase,
    MatchExport,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Style {
    CssFiles,
    CssModules,
    TailwindCss,
}

// So a flag takes the same names as the file.
impl FromStr for Layout {
    type Err = serde_json::Error;

    fn from_str(name: &str) -> Result<Self, Self::Err> {
        Self::deserialize(Value::String(name.into()))
    }
}

impl FromStr for Style {
    type Err = serde_json::Error;

    fn from_str(name: &str) -> Result<Self, Self::Err> {
        Self::deserialize(Value::String(name.into()))
    }
}

#[derive(Debug)]
pub enum ConfigError {
    Syntax(serde_json::Error),
    MissingComponentsDir,
    Value {
        key: &'static str,
        source: serde_json::Error,
    },
}

impl fmt::Display for ConfigError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Syntax(source) => write!(formatter, "not a config: {source}"),
            Self::MissingComponentsDir => formatter.write_str("componentsDir is required"),
            Self::Value { key, source } => write!(formatter, "invalid {key}: {source}"),
        }
    }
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

impl Default for Config {
    /// What `init` saves without prompts.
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
        }
    }
}

impl Config {
    /// Reads a config file's text. A missing or empty option takes its default,
    /// except `srcDir`, which then means the config's own folder.
    #[expect(dead_code, reason = "`add` reads the config")]
    pub fn parse(text: &str) -> Result<Self, ConfigError> {
        let file: Raw = serde_json::from_str(text).map_err(ConfigError::Syntax)?;
        let defaults = Self::default();
        let layout = file.layout.unwrap_or_default();
        let filenames = file.filenames.unwrap_or_default();

        Ok(Self {
            src_dir: file.src_dir.unwrap_or_default(),
            components_dir: filled(file.components_dir).ok_or(ConfigError::MissingComponentsDir)?,
            lib_dir: filled(file.lib_dir).unwrap_or(defaults.lib_dir),
            theme_dir: filled(file.theme_dir).unwrap_or(defaults.theme_dir),
            format_command: filled(file.format_command).unwrap_or(defaults.format_command),
            layout: LayoutOptions {
                kind: choice("layout.kind", layout.kind, defaults.layout.kind)?,
                barrel: layout.barrel.unwrap_or(defaults.layout.barrel),
            },
            filenames: FileNames {
                lib: choice("filenames.lib", filenames.lib, defaults.filenames.lib)?,
                hooks: choice("filenames.hooks", filenames.hooks, defaults.filenames.hooks)?,
                components: choice(
                    "filenames.components",
                    filenames.components,
                    defaults.filenames.components,
                )?,
            },
            style: choice("style", file.style, defaults.style)?,
        })
    }

    pub fn to_json(&self) -> String {
        let json = serde_json::to_string_pretty(self).expect("a config always serialises");
        json + "\n"
    }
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
    T::deserialize(Value::String(name)).map_err(|source| ConfigError::Value { key, source })
}
