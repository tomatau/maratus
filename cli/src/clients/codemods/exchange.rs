//! One run of the codemod runner: a request file in, and a reply out.

use super::protocol::{Mismatch, Reply, Request};
use super::{CodemodRunner, Start};
use crate::utils::files::{self, FilesError};
use crate::utils::process::{self, Runner};
use std::collections::BTreeMap;
use std::io;
use std::path::{Path, PathBuf};
use std::process::Output;

const RUNNER_BINARY: &str = "maratus-codemod-runner";

#[derive(Debug, thiserror::Error)]
pub enum ExchangeError {
  #[error("cannot encode request: {0}")]
  Encode(serde_json::Error),
  #[error("cannot read reply: {0}")]
  Decode(serde_json::Error),
  #[error("{0}")]
  Files(FilesError),
  #[error("cannot run: {0}")]
  Run(io::Error),
  #[error("failed ({0}): {1}")]
  Failed(std::process::ExitStatus, String),
  #[error("reply must include exactly the requested paths: {0}")]
  UnexpectedFiles(Mismatch),
}

impl Start {
  /// Some managers link only direct dependencies into `node_modules/.bin`.
  pub fn installed(runner: &Runner, workspace: &Path, entry: PathBuf) -> Self {
    let bin = workspace.join("node_modules/.bin");
    if let Some(shim) = process::program_in(&bin, RUNNER_BINARY) {
      return Self::Shim(shim);
    }
    runner.fallback(&format!(
      "codemods will run through node, because {} is missing",
      bin.join(RUNNER_BINARY).display()
    ));
    Self::Node(entry)
  }
}

impl CodemodRunner {
  pub(super) fn exchange(
    &self,
    runner: &Runner,
    request: &Request<'_>,
  ) -> Result<BTreeMap<String, String>, ExchangeError> {
    let request_path = self.workspace.path().join("codemod-request.json");
    let json = serde_json::to_vec(request).map_err(ExchangeError::Encode)?;
    files::write(&request_path, json).map_err(ExchangeError::Files)?;
    let output = self.run(runner, &request_path)?;
    if !output.status.success() {
      let said = process::said(&output);
      return Err(ExchangeError::Failed(output.status, said));
    }
    let reply: Reply =
      serde_json::from_slice(&output.stdout).map_err(ExchangeError::Decode)?;
    reply
      .answering(request)
      .map_err(ExchangeError::UnexpectedFiles)
  }

  fn run(
    &self,
    runner: &Runner,
    request: &Path,
  ) -> Result<Output, ExchangeError> {
    match &self.start {
      Start::Shim(shim) => {
        runner.output(shim, &[request.as_os_str()], &self.folder)
      }
      Start::Node(entry) => runner.output(
        Path::new("node"),
        &[entry.as_os_str(), request.as_os_str()],
        &self.folder,
      ),
    }
    .map_err(ExchangeError::Run)
  }
}
