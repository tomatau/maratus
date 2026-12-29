use crate::utils::files::{self, FilesError};
use crate::utils::process::Runner;
use std::ffi::OsStr;
use std::io;
use std::path::{Path, PathBuf};

#[derive(Clone, Copy)]
pub enum PackageManager {
    Bun,
    Pnpm,
    Npm,
    Yarn,
    Deno,
}

impl PackageManager {
    pub fn detect(project: &Path) -> Result<Self, FilesError> {
        for (lockfile, manager) in [
            ("bun.lock", Self::Bun),
            ("bun.lockb", Self::Bun),
            ("pnpm-lock.yaml", Self::Pnpm),
            ("package-lock.json", Self::Npm),
            ("yarn.lock", Self::Yarn),
            ("deno.lock", Self::Deno),
        ] {
            if files::exists(&project.join(lockfile))? {
                return Ok(manager);
            }
        }
        Ok(Self::Npm)
    }

    pub fn prepare(self, folder: &Path) -> Result<(), FilesError> {
        files::write(&folder.join("package.json"), "{\"private\":true}\n")?;
        if let Self::Yarn = self {
            files::write(&folder.join("yarn.lock"), "")?;
            files::write(&folder.join(".yarnrc.yml"), "nodeLinker: node-modules\n")?;
        }
        Ok(())
    }

    pub fn install(
        self,
        runner: &Runner,
        folder: &Path,
        first: &str,
        rest: &[String],
    ) -> Result<(), InstallError> {
        let (program, verb) = match self {
            Self::Bun => ("bun", "add"),
            Self::Pnpm => ("pnpm", "add"),
            Self::Npm => ("npm", "install"),
            Self::Yarn => ("yarn", "add"),
            Self::Deno => ("deno", "add"),
        };
        let specs = std::iter::once(first).chain(rest.iter().map(String::as_str));
        let args: Vec<_> = std::iter::once(verb.to_owned())
            .chain(specs.map(|spec| {
                if let Self::Deno = self {
                    format!("npm:{spec}")
                } else {
                    spec.to_owned()
                }
            }))
            .collect();
        let args: Vec<_> = args.iter().map(OsStr::new).collect();
        let output = runner
            .output(Path::new(program), &args, folder)
            .map_err(|error| InstallError::Run { program, error })?;
        if output.status.success() {
            return Ok(());
        }
        let message = String::from_utf8_lossy(if output.stderr.is_empty() {
            &output.stdout
        } else {
            &output.stderr
        });
        Err(InstallError::Failed {
            program,
            specs: std::iter::once(first)
                .chain(rest.iter().map(String::as_str))
                .collect::<Vec<_>>()
                .join(" "),
            status: output.status,
            message: message.trim().to_owned(),
        })
    }

    pub fn package_path(self, folder: &Path, package: &str) -> Result<PathBuf, FilesError> {
        let path = Path::new("node_modules").join(package);
        let hoisted = match self {
            Self::Pnpm => Some("node_modules/.pnpm"),
            Self::Deno => Some("node_modules/.deno"),
            Self::Bun | Self::Npm | Self::Yarn => None,
        };
        if let Some(hoisted) = hoisted
            && !files::exists(&folder.join(&path))?
        {
            return Ok(Path::new(hoisted).join(path));
        }
        Ok(path)
    }
}

#[derive(Debug, thiserror::Error)]
pub enum InstallError {
    #[error("cannot run {program}: {error}")]
    Run {
        program: &'static str,
        error: io::Error,
    },
    #[error("{program} could not install {specs} ({status}): {message}")]
    Failed {
        program: &'static str,
        specs: String,
        status: std::process::ExitStatus,
        message: String,
    },
}
