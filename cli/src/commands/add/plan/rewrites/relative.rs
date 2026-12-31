//! Imports within one package, whose files may move or be renamed.

use super::{relative_to, wire};
use crate::clients::codemods::{
  CodemodRunner, FileOption, Options, SourceFile,
};
use crate::commands::add::{
  AddError,
  plan::stage::{Body, StagedFile, StagedPackage},
};
use crate::domains::{catalogue::Codemod, placement::Placement};
use crate::utils::process::Runner;
use std::path::Path;

pub fn rewrite(
  runner: &Runner,
  codemods: &CodemodRunner,
  codemod: &Codemod,
  placement: &Placement<'_>,
  staged: &mut [StagedPackage<'_>],
) -> Result<(), AddError> {
  for StagedPackage { package, files } in staged {
    if !files.iter().any(|file| file.has_relative_import) {
      continue;
    }
    let (request, graph) =
      request(files, &placement.destination(&package.name))?;
    let mut reply = codemods.rewrite(
      runner,
      &codemod.release.package,
      &codemod.export_name,
      request,
      Options::Relative { files: graph },
    )?;
    for file in files {
      if let Some(source_text) = reply.remove(&wire(file.source.path())?) {
        file.body = Body::Script(source_text);
      }
    }
  }
  Ok(())
}

/// The scripts to rewrite, and where each of the package's files goes.
fn request(
  files: &[StagedFile<'_>],
  base: &Path,
) -> Result<(Vec<SourceFile>, Vec<FileOption>), AddError> {
  let mut request = Vec::new();
  let mut graph = Vec::new();
  for file in files {
    let path = wire(file.source.path())?;
    let rewritten_path = relative_to(file.destination.path(), base)?;
    if let Some(source_text) = file.script() {
      request.push(SourceFile {
        path: path.clone(),
        source_text: source_text.to_owned(),
      });
    }
    graph.push(FileOption {
      path,
      rewritten_path,
      file_name_kind: file.naming,
    });
  }
  Ok((request, graph))
}
