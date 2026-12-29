use crate::config::FileNaming;
use crate::utils::files::{self, FilesError};
use crate::utils::process::Runner;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::io;
use std::path::Path;

pub const INTERNAL: &str = "rewrite-internal-imports";
pub const RELATIVE: &str = "rewrite-relative-imports";
pub const RUNNER_PACKAGE: &str = "@maratus/codemod-runner";
const RUNNER_BINARY: &str = "maratus-codemod-runner";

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
struct Request<'a> {
    codemod_package_name: &'a str,
    codemod_export_name: &'a str,
    files: Vec<SourceFile>,
    options: Options,
}

#[derive(Deserialize)]
struct Reply {
    files: Vec<SourceFile>,
}

pub struct CodemodRunner<'a> {
    pub runner: &'a Runner,
    pub folder: &'a Path,
    pub runner_package: &'a Path,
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

    fn exchange(&self, request: &Request<'_>) -> Result<BTreeMap<String, String>, ExchangeError> {
        let request_path = self.folder.join("codemod-request.json");
        let json = serde_json::to_vec(request).map_err(ExchangeError::Encode)?;
        files::write(&request_path, json).map_err(ExchangeError::Files)?;
        let mut shim = self.folder.join("node_modules/.bin").join(RUNNER_BINARY);
        if cfg!(windows) {
            shim.set_extension("cmd");
        }
        let output = if files::is_file(&shim).map_err(ExchangeError::Files)? {
            self.runner
                .output(&shim, &[request_path.as_os_str()], self.folder)
        } else {
            // Some managers link only direct dependencies into node_modules/.bin.
            let entry = self.folder.join(self.runner_package).join("dist/cli.mjs");
            self.runner.output(
                Path::new("node"),
                &[entry.as_os_str(), request_path.as_os_str()],
                self.folder,
            )
        }
        .map_err(ExchangeError::Run)?;
        if !output.status.success() {
            return Err(ExchangeError::Failed(
                output.status,
                String::from_utf8_lossy(&output.stderr).trim().to_owned(),
            ));
        }
        let reply: Reply = serde_json::from_slice(&output.stdout).map_err(ExchangeError::Decode)?;
        let expected: BTreeSet<_> = request
            .files
            .iter()
            .map(|file| file.path.as_str())
            .collect();
        let count = reply.files.len();
        let files: BTreeMap<_, _> = reply
            .files
            .into_iter()
            .map(|file| (file.path, file.source_text))
            .collect();
        if count != expected.len()
            || files.len() != expected.len()
            || !files.keys().all(|path| expected.contains(path.as_str()))
        {
            return Err(ExchangeError::UnexpectedFiles);
        }
        Ok(files)
    }
}

#[derive(Debug, thiserror::Error)]
#[error("codemod {package}: {error}")]
pub struct CodemodError {
    package: String,
    error: ExchangeError,
}

#[derive(Debug, thiserror::Error)]
enum ExchangeError {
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
    #[error("reply must include exactly the requested paths")]
    UnexpectedFiles,
}
