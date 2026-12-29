mod rewrites;

use super::{
  AddError,
  gather::{FetchedPackage, Input},
};
use crate::clients::codemods::{CodemodRunner, RUNNER_PACKAGE};
use crate::config::FileNaming;
use crate::domains::{
  change::{self, Change, ChangeError, Planned},
  imports,
  package::{Additions, Kind, PackageName, PackagePath},
  placement::{self, Placement, ProjectPath},
  record::{Component, Record},
  theme,
};
use crate::utils::{files, paths, process::Runner};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

pub struct Plan {
  pub change: Change,
  pub record_file: PathBuf,
  /// `name@range` for each npm package the project does not declare.
  pub npm_packages: Vec<String>,
  /// What `record_file` held when the record was read.
  pub record_seen: Option<String>,
  /// The theme file, when it changes.
  pub theme: Option<Theme>,
}

pub struct Theme {
  pub path: PathBuf,
  pub seen: Option<String>,
  pub linked: bool,
  pub text: String,
}

struct StagedFile<'a> {
  source: &'a PackagePath,
  destination: ProjectPath,
  naming: FileNaming,
  has_relative_import: bool,
  body: Body,
}

enum Body {
  Script(String),
  Asset(Vec<u8>),
}

pub fn plan(
  runner: &Runner,
  project: &Path,
  input: &Input,
  mut record: Record,
  overwrite: bool,
) -> Result<Plan, AddError> {
  let tokens = input
    .packages
    .iter()
    .flat_map(|package| package.theme_tokens.iter().cloned())
    .collect();
  let seen = input.current.theme.as_deref();
  let theme = theme::add_tokens(seen, input.config.style, &tokens)
    .map_err(|error| AddError::Theme(input.theme_file.clone(), error))?
    .map(|text| Theme {
      path: input.theme_file.clone(),
      seen: seen.map(str::to_owned),
      linked: input.current.theme_linked,
      text,
    });

  let placement = Placement::new(&input.config, &input.config_folder);
  files::check_destination(&input.config_folder, &input.record_file)?;
  let mut staged = BTreeMap::new();
  for package in &input.packages {
    let entries = stage_package(&placement, package)?;
    for file in &entries {
      let root = placement.package_root(package.name.kind);
      files::check_destination(root, file.destination.path())?;
    }
    staged.insert(package.name.clone(), entries);
  }
  placement::check_distinct(
    staged
      .values()
      .flatten()
      .map(|file| file.destination.path()),
  )?;

  let workspace = input.workspace.path();
  let runner_package = input.manager.package_path(workspace, RUNNER_PACKAGE)?;
  let codemods = CodemodRunner {
    runner,
    folder: workspace,
    runner_package: &runner_package,
  };
  rewrites::relative(&codemods, &input.relative, &placement, &mut staged)?;
  rewrites::internal(&codemods, input, project, &placement, &mut staged)?;
  let npm_packages = npm_packages(input, &staged)?;
  let files = staged
    .into_iter()
    .flat_map(|(name, files)| {
      let package = name.installed_as();
      files.into_iter().map(move |file| (package.clone(), file))
    })
    .map(|(package, file)| {
      let bytes = match file.body {
        Body::Script(text) => text.into_bytes(),
        Body::Asset(bytes) => bytes,
      };
      let on_disk = files::read_bytes_if_present(file.destination.path())?;
      Ok(Planned {
        path: file.destination,
        package,
        incoming: bytes,
        on_disk,
      })
    })
    .collect::<Result<_, AddError>>()?;

  for package in &input.packages {
    if let Kind::Component = package.name.kind {
      let component = Component {
        package: package.name.installed_as(),
        version: package.version.clone(),
        style: input.config.style,
      };
      record.set_component(package.name.name.clone(), component);
    }
  }
  let change = change::change(record, &input.config_folder, files, overwrite)
    .map_err(|error| match error {
    ChangeError::Blocked(blocked) => {
      let shown = blocked.iter().map(|path| paths::relative(path, project));
      AddError::blocked(shown)
    }
    error => error.into(),
  })?;
  Ok(Plan {
    change,
    record_file: input.record_file.clone(),
    record_seen: input.current.record_text.clone(),
    npm_packages,
    theme,
  })
}

fn stage_package<'a>(
  placement: &Placement<'_>,
  package: &'a FetchedPackage,
) -> Result<Vec<StagedFile<'a>>, PlanError> {
  package
    .files
    .iter()
    .filter(|(path, _)| {
      placement.barrel(package.name.kind) || !path.is_barrel()
    })
    .map(|(path, bytes)| {
      let (body, exports_hook, has_relative_import) =
        if imports::is_source(path.path()) {
          let text = std::str::from_utf8(bytes).map_err(|error| {
            PlanError::SourceText(package.source.join(path.path()), error)
          })?;
          let source = imports::inspect(text);
          let has_relative =
            source.imports.iter().any(|name| imports::is_relative(name));
          (
            Body::Script(text.to_owned()),
            source.exports_hook,
            has_relative,
          )
        } else {
          (Body::Asset(bytes.clone()), false, false)
        };
      let naming = placement.naming(package.name.kind, exports_hook);
      let destination =
        ProjectPath::new(placement, &package.name, path, naming);
      Ok(StagedFile {
        source: path,
        destination,
        naming,
        has_relative_import,
        body,
      })
    })
    .collect()
}

/// Checks what the rewritten files import, and lists the npm packages that the
/// project does not declare.
fn npm_packages(
  input: &Input,
  staged: &BTreeMap<PackageName, Vec<StagedFile<'_>>>,
) -> Result<Vec<String>, AddError> {
  let written = staged
    .values()
    .flatten()
    .map(|file| file.destination.path())
    .collect();
  let mut additions = Additions::default();
  for package in &input.packages {
    for file in &staged[&package.name] {
      let Body::Script(text) = &file.body else {
        continue;
      };
      let specifiers = imports::inspect(text).imports;
      let path = file.destination.path();
      let used =
        imports::external(path, &specifiers, &written, &package.dependencies)?;
      for name in used {
        if !input.current.dependencies.declares(name) {
          let range = package.dependencies.range(name);
          let range = range.expect("an external import is declared");
          additions.require(name, range, &package.name)?;
        }
      }
    }
  }
  Ok(additions.specs())
}

#[derive(Debug, thiserror::Error)]
pub enum PlanError {
  #[error("cannot read source file {}: {}", .0.display(), .1)]
  SourceText(PathBuf, std::str::Utf8Error),
  #[error("cannot express {} as a relative codemod path", .0.display())]
  WirePath(PathBuf),
}
