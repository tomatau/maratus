package addcmd

import (
	"maratus/cli/internal/codemods"
	"maratus/cli/internal/manifest"
	"maratus/cli/internal/project"
	"maratus/cli/internal/source"
)

func libRewritePackages(
	proj project.Project,
	dependencies []string,
) []codemods.RewriteInternalImportsPackage {
	packages := make([]codemods.RewriteInternalImportsPackage, 0, len(dependencies))
	for _, dependency := range dependencies {
		packageRoot := project.ResolveInstalledLibPackageRoot(proj, dependency)
		packages = append(packages, codemods.RewriteInternalImportsPackage{
			PackageName:    dependency,
			SourceDir:      source.ResolveSourceDir(packageRoot),
			DestinationDir: project.ResolveLibPackageDir(proj, dependency),
			Barrel:         proj.Config.Layout.Barrel,
			FileNames: codemods.RewriteImportsFileNames{
				Lib: string(proj.Config.FileNames.Lib),
			},
		})
	}

	return packages
}

func resolveCodemod(
	proj project.Project,
	codemodName string,
) (manifest.Codemod, error) {
	return manifest.ResolveCodemod(proj.RegistryManifestPath, codemodName)
}

func resolveCodemodRunnerCommand(proj project.Project) (codemods.RunnerCommand, error) {
	command, err := project.ResolveProjectPackageRunCommand(
		proj,
		codemods.RunnerPackageName,
		codemods.RunnerBinaryName,
		nil,
	)
	if err != nil {
		return codemods.RunnerCommand{}, err
	}

	return codemods.RunnerCommand{
		Args: command.Args,
		Dir:  command.Dir,
	}, nil
}
