//! The options that have a fixed set of answers.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::str::FromStr;

/// What a message offers for `packageManager`.
pub const PACKAGE_MANAGERS: &str = "bun, deno, npm, pnpm, or yarn";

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

#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum PackageManager {
  Bun,
  Deno,
  Npm,
  Pnpm,
  Yarn,
}

impl PackageManager {
  /// What a person calls it, and its program.
  pub fn name(self) -> &'static str {
    match self {
      Self::Bun => "bun",
      Self::Pnpm => "pnpm",
      Self::Npm => "npm",
      Self::Yarn => "yarn",
      Self::Deno => "deno",
    }
  }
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

impl FromStr for PackageManager {
  type Err = serde_json::Error;

  fn from_str(name: &str) -> Result<Self, Self::Err> {
    Self::deserialize(Value::String(name.into()))
  }
}
