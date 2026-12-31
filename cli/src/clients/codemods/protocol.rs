//! What the codemod runner reads and writes, as JSON.

use crate::config::FileNaming;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SourceFile {
  pub path: String,
  pub source_text: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileOption {
  pub path: String,
  pub file_name_kind: FileNaming,
  pub rewritten_path: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackageOption {
  pub package_name: String,
  #[serde(skip_serializing_if = "Option::is_none")]
  pub import_package_name: Option<String>,
  pub source_dir: String,
  pub destination_dir: String,
  pub barrel: bool,
  pub file_names: BTreeMap<&'static str, FileNaming>,
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum Options {
  Internal { packages: Vec<PackageOption> },
  Relative { files: Vec<FileOption> },
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Request<'a> {
  pub codemod_package_name: &'a str,
  pub codemod_export_name: &'a str,
  pub files: Vec<SourceFile>,
  pub options: Options,
}

#[derive(Deserialize)]
pub struct Reply {
  files: Vec<SourceFile>,
}

/// How a reply's paths differ from the request's.
#[derive(Debug)]
pub struct Mismatch {
  missing: Vec<String>,
  /// Paths not requested, or answered again.
  extra: Vec<String>,
}

impl fmt::Display for Mismatch {
  fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
    let listed = |paths: &[String]| match paths {
      [] => "none".to_owned(),
      paths => paths.join(", "),
    };
    let (missing, extra) = (listed(&self.missing), listed(&self.extra));
    write!(formatter, "missing {missing}; extra {extra}")
  }
}

impl Reply {
  /// The text of each file, when the reply holds exactly those of `request`.
  pub fn answering(
    self,
    request: &Request<'_>,
  ) -> Result<BTreeMap<String, String>, Mismatch> {
    let mut unanswered: BTreeSet<_> = request
      .files
      .iter()
      .map(|file| file.path.as_str())
      .collect();
    let mut files = BTreeMap::new();
    let mut extra = Vec::new();
    for file in self.files {
      if unanswered.remove(file.path.as_str()) {
        files.insert(file.path, file.source_text);
      } else {
        extra.push(file.path);
      }
    }
    if unanswered.is_empty() && extra.is_empty() {
      return Ok(files);
    }
    let missing = unanswered.into_iter().map(str::to_owned).collect();
    Err(Mismatch { missing, extra })
  }
}
