//! One run of the codemod runner: a request file in, and a reply out.

use super::protocol::{Mismatch, Reply, Request};
use super::{CodemodRunner, RUNNER_ENTRY};
use crate::utils::files::{self, FilesError};
use crate::utils::process;
use std::collections::BTreeMap;
use std::io;
use std::path::Path;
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

impl CodemodRunner<'_> {
  pub(super) fn exchange(
    &self,
    request: &Request<'_>,
  ) -> Result<BTreeMap<String, String>, ExchangeError> {
    let request_path = self.workspace.join("codemod-request.json");
    let json = serde_json::to_vec(request).map_err(ExchangeError::Encode)?;
    files::write(&request_path, json).map_err(ExchangeError::Files)?;
    let output = self.run(&request_path)?;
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

  fn run(&self, request_path: &Path) -> Result<Output, ExchangeError> {
    let mut shim = self.workspace.join("node_modules/.bin").join(RUNNER_BINARY);
    if cfg!(windows) {
      shim.set_extension("cmd");
    }
    if files::is_file(&shim).map_err(ExchangeError::Files)? {
      self
        .runner
        .output(&shim, &[request_path.as_os_str()], self.folder)
    } else {
      // Some managers link only direct dependencies into node_modules/.bin.
      self.runner.fallback(&format!(
        "starting the codemod runner through node, because {} is missing",
        shim.display()
      ));
      let entry = self.folder.join(self.runner_package).join(RUNNER_ENTRY);
      self.runner.output(
        Path::new("node"),
        &[entry.as_os_str(), request_path.as_os_str()],
        self.folder,
      )
    }
    .map_err(ExchangeError::Run)
  }
}
