//! The project's own formatter.

use crate::utils::process::{self, Runner};
use std::ffi::OsStr;
use std::io;
use std::path::{Path, PathBuf};

/// The characters of file paths in one run. A Windows `.cmd` shim takes about
/// 8,000 in all.
const FILES_PER_RUN: usize = 6_000;

#[derive(Debug, thiserror::Error)]
pub enum FormatterError {
    #[error("cannot run it: {0}")]
    Run(io::Error),
    #[error("{status}: {output}")]
    Failed {
        status: std::process::ExitStatus,
        output: String,
    },
}

/// Runs `program` in the project, with `args` then `files`, over as many runs
/// as the files need.
pub fn run(
    runner: &Runner,
    project: &Path,
    program: &str,
    args: &[String],
    files: &[PathBuf],
) -> Result<(), FormatterError> {
    let program = find(project, program);
    for batch in batches(files) {
        let args: Vec<_> = args
            .iter()
            .map(OsStr::new)
            .chain(batch.iter().map(|file| file.as_os_str()))
            .collect();
        let output = runner
            .output(&program, &args, project)
            .map_err(FormatterError::Run)?;
        if !output.status.success() {
            let said = [output.stdout, output.stderr].concat();
            return Err(FormatterError::Failed {
                status: output.status,
                output: String::from_utf8_lossy(&said).trim().to_owned(),
            });
        }
    }
    Ok(())
}

/// A name with no folder is the project's own program first, or that of a
/// parent folder, and else whatever `PATH` has.
fn find(project: &Path, program: &str) -> PathBuf {
    if Path::new(program).components().count() > 1 {
        return project.join(program);
    }
    project
        .ancestors()
        .find_map(|folder| process::program_in(&folder.join("node_modules/.bin"), program))
        .unwrap_or_else(|| program.into())
}

fn batches(files: &[PathBuf]) -> Vec<&[PathBuf]> {
    let mut batches = Vec::new();
    let (mut start, mut length) = (0, 0);
    for (at, file) in files.iter().enumerate() {
        // A space, and the quotes a shim may need.
        let added = file.as_os_str().len() + 3;
        if length + added > FILES_PER_RUN && at > start {
            batches.push(&files[start..at]);
            (start, length) = (at, 0);
        }
        length += added;
    }
    if start < files.len() {
        batches.push(&files[start..]);
    }
    batches
}
