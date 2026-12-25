package codemods

import "os"

type RewriteInternalImportsOptions struct {
	Packages []RewriteInternalImportsPackage `json:"packages"`
}

type RewriteImportsFileNames struct {
	Lib        string `json:"lib,omitempty"`
	Hooks      string `json:"hooks,omitempty"`
	Components string `json:"components,omitempty"`
}

type RewriteInternalImportsPackage struct {
	PackageName       string                  `json:"packageName"`
	ImportPackageName string                  `json:"importPackageName,omitempty"`
	SourceDir         string                  `json:"sourceDir"`
	DestinationDir    string                  `json:"destinationDir"`
	Barrel            bool                    `json:"barrel"`
	FileNames         RewriteImportsFileNames `json:"fileNames"`
}

func RewriteInternalImportsBatch(
	runnerCommand RunnerCommand,
	codemodPackageName string,
	codemodExportName string,
	files []File,
	options RewriteInternalImportsOptions,
) ([]File, error) {
	if len(options.Packages) == 0 || len(files) == 0 {
		return files, nil
	}

	output, err := rewriteInternalImportsOutput(
		runnerCommand,
		codemodPackageName,
		codemodExportName,
		files,
		options,
	)
	if err != nil {
		return nil, err
	}

	return output.Files, nil
}

func rewriteInternalImportsOutput(
	runnerCommand RunnerCommand,
	codemodPackageName string,
	codemodExportName string,
	files []File,
	options RewriteInternalImportsOptions,
) (Output, error) {
	manifest := Manifest[RewriteInternalImportsOptions]{
		CodemodPackageName: codemodPackageName,
		CodemodExportName:  codemodExportName,
		Files:              files,
		Options:            options,
	}

	manifestFilePath, err := WriteManifest(
		"maratus-rewrite-internal-imports-*.json",
		manifest,
	)
	if err != nil {
		return Output{}, err
	}
	defer os.Remove(manifestFilePath)

	command := RunnerCommand{
		Args: append(append([]string(nil), runnerCommand.Args...), manifestFilePath),
		Dir:  runnerCommand.Dir,
	}
	return RunManifest(command)
}
