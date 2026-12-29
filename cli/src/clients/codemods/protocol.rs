//! What the codemod runner reads and writes, as JSON.

use crate::config::FileNaming;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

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

impl Reply {
  /// The text of each file, when the reply holds exactly those of `request`.
  pub fn answering(
    self,
    request: &Request<'_>,
  ) -> Option<BTreeMap<String, String>> {
    let expected: BTreeSet<_> = request
      .files
      .iter()
      .map(|file| file.path.as_str())
      .collect();
    let count = self.files.len();
    let files: BTreeMap<_, _> = self
      .files
      .into_iter()
      .map(|file| (file.path, file.source_text))
      .collect();
    let exact = count == expected.len()
      && files.len() == expected.len()
      && files.keys().all(|path| expected.contains(path.as_str()));
    exact.then_some(files)
  }
}
