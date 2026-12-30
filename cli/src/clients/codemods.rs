mod exchange;
mod protocol;

pub use protocol::{FileOption, Options, PackageOption, SourceFile};

use crate::utils::process::Runner;
use exchange::ExchangeError;
use protocol::Request;
use std::collections::BTreeMap;
use std::path::Path;

pub const INTERNAL: &str = "rewrite-internal-imports";
pub const RELATIVE: &str = "rewrite-relative-imports";
pub const RUNNER_PACKAGE: &str = "@maratus/codemod-runner";
pub const RUNNER_ENTRY: &str = "dist/cli.mjs";

pub struct CodemodRunner<'a> {
  pub runner: &'a Runner,
  pub folder: &'a Path,
  pub runner_package: &'a Path,
  pub workspace: &'a Path,
}

impl CodemodRunner<'_> {
  pub fn rewrite(
    &self,
    package: &str,
    export: &str,
    files: Vec<SourceFile>,
    options: Options,
  ) -> Result<BTreeMap<String, String>, CodemodError> {
    if files.is_empty() {
      return Ok(BTreeMap::new());
    }
    let request = Request {
      codemod_package_name: package,
      codemod_export_name: export,
      files,
      options,
    };
    let result = self.exchange(&request).map_err(|error| CodemodError {
      package: package.to_owned(),
      error,
    })?;
    Ok(result)
  }
}

#[derive(Debug, thiserror::Error)]
#[error("codemod {package}: {error}")]
pub struct CodemodError {
  package: String,
  error: ExchangeError,
}
